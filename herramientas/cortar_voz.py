#!/usr/bin/env python3
"""Un solo audio de ElevenLabs con todo el guion → un archivo por momento.

1. python3 herramientas/cortar_voz.py --texto        escribe el texto para pegar en ElevenLabs
2. python3 herramientas/cortar_voz.py audio.mp3      corta el audio y lo pone en la presentación
Con --solo id1 id2 se hace lo mismo solo con esos momentos.
"""
import argparse, json, re, subprocess, sys, tempfile
from pathlib import Path

from generar_voces import CONFIG, MANIFIESTO, VOCES, duracion, guion, masterizar, suena

PAUSA = "[long pause]"


def silencios(archivo):
    """Tramos callados (inicio, fin) de al menos 0,25 s."""
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(archivo), "-af", "loudnorm,silencedetect=n=-38dB:d=0.25", "-f", "null", "-"],
                       capture_output=True, text=True, check=True).stderr
    inicios = [float(x) for x in re.findall(r"silence_start: (-?[\d.]+)", r)]
    fines = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", r)]
    return list(zip(inicios, fines))


def cortes(callados, total, largos):
    """Elige los silencios que separan momentos: largos y donde toca según las letras de cada uno."""
    n = len(largos)
    inicio = callados[0][1] if callados and callados[0][0] <= 0.05 else 0.0
    fin = callados[-1][0] if callados and callados[-1][1] >= total - 0.1 else total
    medio = [s for s in callados if s[0] > inicio and s[1] < fin]
    if len(medio) < n - 1: sys.exit(f"Solo hay {len(medio)} pausas y hacen falta {n - 1}. ¿Está completo el audio?")
    # Segundos por letra, sin contar las pausas más largas, que son las separaciones
    entre = sum(sorted((b - a for a, b in medio), reverse=True)[:n - 1])
    ritmo = (fin - inicio - entre) / sum(largos)
    # Programación dinámica: mejor[i] = (costo, camino) terminando el momento k en el silencio i
    puntos = medio + [(fin, total)]
    capa = {-1: (0.0, [])}
    for k, letras in enumerate(largos):
        ultimo, nueva = k == n - 1, {}
        for i, (a, b) in enumerate(puntos):
            if ultimo != (i == len(puntos) - 1): continue
            for j, (costo, camino) in capa.items():
                if j >= i: continue
                d = a - (inicio if j < 0 else puntos[j][1])
                esperado = letras * ritmo
                c = costo + ((d - esperado) / (0.25 * esperado + 0.4)) ** 2 - (0 if ultimo else 3 * min(b - a, 2.5))
                if i not in nueva or c < nueva[i][0]: nueva[i] = (c, camino + [i])
        capa = nueva
        if not capa: sys.exit("No pude separar los momentos: el audio no parece coincidir con el guion.")
    camino = min(capa.values())[1]
    tramos, desde = [], inicio
    for i in camino:
        tramos.append((max(0, desde - 0.1), puntos[i][0] + 0.2))
        desde = puntos[i][1]
    return tramos, ritmo


def main():
    a = argparse.ArgumentParser()
    a.add_argument("audio", nargs="?")
    a.add_argument("--texto", action="store_true", help="escribir el texto para pegar en ElevenLabs")
    a.add_argument("--solo", nargs="+", metavar="ID")
    a = a.parse_args()
    momentos = [(i, t) for i, t in guion() if not a.solo or i in a.solo]
    if not momentos: sys.exit("No existe ninguno de esos momentos")
    if a.texto:
        print(f"\n\n{PAUSA}\n\n".join(suena([t for _, t in momentos])))
        return
    if not a.audio: sys.exit("Falta el audio (o --texto)")

    tramos, ritmo = cortes(silencios(a.audio), duracion(a.audio), [len(t) for t in suena([t for _, t in momentos])])
    mf = json.loads(MANIFIESTO.read_text()) if MANIFIESTO.exists() else {}
    filtro = json.loads(CONFIG.read_text()).get("filtro")
    dudosos = []
    for (id_, texto), (ini, fin) in zip(momentos, tramos):
        with tempfile.NamedTemporaryFile(suffix=".wav") as t:
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{ini:.3f}", "-to", f"{fin:.3f}", "-i", a.audio, "-ac", "1", t.name], check=True)
            masterizar(t.name, VOCES / f"{id_}.mp3", filtro)
        mf[id_] = {"archivo": f"{id_}.mp3", "texto": texto, "fijo": True}
        proporcion = (fin - ini - 0.3) / (len(texto) * ritmo)
        if not 0.6 < proporcion < 1.6: dudosos.append(id_)
        print(f"✓ {id_} ({fin - ini:.1f} s): {texto[:50]}")
    ids = [i for i, _ in guion()]
    MANIFIESTO.write_text(json.dumps({i: mf[i] for i in ids if i in mf}, ensure_ascii=False, indent=1) + "\n")
    if dudosos: print("⚠ Escucha estos, el corte puede estar corrido:", ", ".join(dudosos))


if __name__ == "__main__":
    main()
