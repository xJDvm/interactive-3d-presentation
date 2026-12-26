#!/usr/bin/env python3
"""Graba la voz de la Luna. La voz elegida está en herramientas/voz.json.

Lee los textos de privado/contenido.ts (o ejemplo/contenido.ts) y solo rehace los momentos cuyo
texto o cuya voz cambiaron. Preparación y opciones: docs/voces.md
Uso:  python3 herramientas/generar_voces.py [--todo] [--solo id ...] [--revisar]
"""
import argparse, asyncio, hashlib, json, os, re, subprocess, sys, tempfile, urllib.request, wave
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
# Tu versión (privado/, ignorada por git) si existe; si no, el ejemplo
CARPETA = RAIZ / ("privado" if (RAIZ / "privado" / "contenido.ts").exists() else "ejemplo")
VOCES = CARPETA / "public" / "voces"
MODELOS = RAIZ / "modelos-voz"
CONFIG = next(f for f in (CARPETA / "voz.json", RAIZ / "herramientas" / "voz.json") if f.exists())
MANIFIESTO = VOCES / "manifiesto.json"
KOKORO = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/"


def guion():
    js = "import('./src/contenido/historia.ts').then(m=>console.log(JSON.stringify(m.LINEAS)))"
    r = subprocess.run(["npx", "tsx", "-e", js], cwd=RAIZ, capture_output=True, text=True)
    if r.returncode: sys.exit(r.stderr)
    return json.loads(r.stdout)


def suena(textos):
    """Los textos como hay que leerlos: con los cambios de SUENA (contenido.ts)."""
    js = "import('./src/contenido/historia.ts').then(m=>console.log(JSON.stringify(JSON.parse(process.env.TEXTOS).map(m.suena))))"
    r = subprocess.run(["npx", "tsx", "-e", js], cwd=RAIZ, capture_output=True, text=True, env={**os.environ, "TEXTOS": json.dumps(textos)})
    if r.returncode: sys.exit(r.stderr)
    return json.loads(r.stdout)


def bajar(nombre):
    destino = MODELOS / nombre
    if not destino.exists():
        MODELOS.mkdir(exist_ok=True)
        print("Bajando", nombre, "(solo la primera vez)…")
        parcial = destino.with_suffix(".parcial")
        urllib.request.urlretrieve(KOKORO + nombre, parcial)
        parcial.rename(destino)
    return str(destino)


# Cada motor devuelve una función decir(texto, archivo) que escribe el audio crudo.

def motor_kokoro(c):
    import soundfile
    from kokoro_onnx import Kokoro
    k = Kokoro(bajar("kokoro-v1.0.onnx"), bajar("voices-v1.0.bin"))
    # "voz" puede ser un nombre o una mezcla: {"ef_dora": 0.6, "af_heart": 0.4}
    pesos = c["voz"] if isinstance(c["voz"], dict) else {c["voz"]: 1}
    estilo = sum(k.get_voice_style(n) * p for n, p in pesos.items()).astype("float32")

    def decir(texto, archivo):
        audio, hz = k.create(texto, voice=estilo, speed=c.get("velocidad", 1), lang="es-419")
        soundfile.write(archivo, audio, hz, format="WAV")
    return decir


def motor_edge(c):
    import edge_tts
    ritmo = f"{round((c.get('velocidad', 1) - 1) * 100):+d}%"

    def decir(texto, archivo):
        asyncio.run(edge_tts.Communicate(texto, c["voz"], rate=ritmo, pitch=c.get("tono", "+0Hz")).save(archivo))
    return decir


def motor_qwen(c):
    """Solo en Mac con Apple Silicon. Copia siempre la misma muestra, así la Luna no cambia de voz entre momentos."""
    import mlx.core as mx
    import numpy as np
    import soundfile
    from mlx_audio.tts.utils import load_model
    modelo = load_model(c["modelo"])
    muestra = str(RAIZ / c["muestra"])

    # Frase por frase: en textos largos el modelo va bajando el tono y parece otra voz
    def frases(texto):
        juntas = []
        for f in re.split(r"(?<=[.!?…])\s+", texto):
            # Una frase muy corta sola ("¡Ay!") sale rara: va con la siguiente
            if juntas and len(juntas[-1]) < 20: juntas[-1] += " " + f
            else: juntas.append(f)
        return juntas

    def decir(texto, archivo):
        trozos = []
        for f in frases(texto):
            mx.random.seed(c.get("semilla", 7))
            for p in modelo.generate(text=f, ref_audio=muestra, ref_text=c["texto_muestra"], lang_code="Spanish"):
                trozos.append(np.array(p.audio, dtype="float32"))
                hz = p.sample_rate
            trozos.append(np.zeros(int(hz * 0.35), dtype="float32"))
        soundfile.write(archivo, np.concatenate(trozos), hz, format="WAV")
    return decir


def motor_piper(c):
    from piper import PiperVoice, SynthesisConfig
    voz = PiperVoice.load(str(MODELOS / c["voz"]))
    conf = SynthesisConfig(length_scale=1 / c.get("velocidad", 1), noise_scale=0.75, noise_w_scale=0.9)

    def decir(texto, archivo):
        with wave.open(archivo, "wb") as w: voz.synthesize_wav(texto, w, syn_config=conf)
    return decir


MOTORES = {"kokoro": motor_kokoro, "edge": motor_edge, "qwen": motor_qwen, "piper": motor_piper}


def duracion(archivo):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(archivo)],
                       capture_output=True, text=True, check=True)
    return float(r.stdout)


def masterizar(crudo, salida, filtro):
    """Mismo volumen en todos los momentos, un poco de aire y sin silencios largos en las puntas."""
    recorte = "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05"
    cadena = ",".join(x for x in (recorte, f"areverse,{recorte},areverse,apad=pad_dur=0.15", filtro,
                                  "loudnorm=I=-17:TP=-2", "aresample=44100") if x)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", crudo, "-af", cadena, "-ac", "1", "-b:a", "96k", str(salida)], check=True)


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--todo", action="store_true", help="rehacer todos los momentos")
    a.add_argument("--solo", nargs="+", metavar="ID", help="rehacer solo estos momentos")
    a.add_argument("--revisar", action="store_true", help="decir qué falta grabar, sin grabar nada")
    a = a.parse_args()

    c = json.loads(CONFIG.read_text())
    otras = c.pop("otras", {})  # otra voz para los momentos cuyo id empieza así: {"juego-": {"voz": "em_alex"}}

    def config(id_):
        return {**c, **next((v for k, v in otras.items() if id_.startswith(k)), {})}

    def firma(id_):
        return hashlib.sha1(json.dumps(config(id_), sort_keys=True).encode()).hexdigest()[:8]
    mf = MANIFIESTO
    previo = json.loads(mf.read_text()) if mf.exists() else {}
    momentos = guion()
    desconocidos = set(a.solo or []) - {i for i, _ in momentos}
    if desconocidos: sys.exit(f"No existen esos momentos: {', '.join(sorted(desconocidos))}")

    def al_dia(id_, texto):
        v = previo.get(id_)
        if not v or not (VOCES / v["archivo"]).exists(): return False
        # Los audios puestos a mano ("fijo": true) nunca se pisan
        if v.get("fijo"): return True
        if a.solo: return id_ not in a.solo
        return not a.todo and v["texto"] == texto and v.get("voz") == firma(id_)

    faltan = [(i, t) for i, t in momentos if not al_dia(i, t)]
    for i, t in momentos:
        if previo.get(i, {}).get("fijo") and previo[i]["texto"] != t:
            print(f"⚠ {i} es una grabación fija y su texto cambió: grábalo otra vez o quítale 'fijo'")
    if a.revisar:
        print("Por grabar:", ", ".join(i for i, _ in faltan) or "nada, todo está al día")
        return

    nuevo = {i: {**previo[i], "texto": previo[i]["texto"]} for i, t in momentos if al_dia(i, t)}

    def guardar():
        orden = {i: nuevo[i] for i, _ in momentos if i in nuevo}
        mf.write_text(json.dumps(orden, ensure_ascii=False, indent=1) + "\n")

    VOCES.mkdir(parents=True, exist_ok=True)
    if faltan:
        motores = {}
        for id_, texto in faltan:
            f, cfg = firma(id_), config(id_)
            if f not in motores: motores[f] = MOTORES[cfg["motor"]](cfg)
            with tempfile.NamedTemporaryFile(suffix=".audio") as t:
                motores[f](suena([texto])[0], t.name)
                masterizar(t.name, VOCES / f"{id_}.mp3", cfg.get("filtro"))
            nuevo[id_] = {"archivo": f"{id_}.mp3", "texto": texto, "voz": f}
            guardar()  # si algo se corta a mitad, lo ya grabado no se pierde
            d = duracion(VOCES / f"{id_}.mp3")
            raro = "  ⚠ duración rara, escúchalo" if not 0.035 < d / len(texto) < 0.12 else ""
            print(f"✓ {id_} ({d:.1f} s){raro}")
    guardar()
    for f in VOCES.glob("*.mp3"):
        if f.stem not in {i for i, _ in momentos}: print(f"Sobra {f.name}: ya no está en el guion")
    total = sum(duracion(VOCES / v["archivo"]) for v in nuevo.values())
    print(f"{len(nuevo)} momentos, {sum(len(t) for _, t in momentos)} letras, {total / 60:.1f} minutos de voz")


if __name__ == "__main__":
    main()
