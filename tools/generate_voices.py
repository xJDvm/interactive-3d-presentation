#!/usr/bin/env python3
"""Records the Moon's voice. The chosen voice is in tools/voice.json.

Reads the texts from private/content.ts (or example/content.ts) and only redoes the moments whose
text or voice changed. Setup and options: docs/voices.md
Usage:  python3 tools/generate_voices.py [--all] [--only id ...] [--check]
"""
import argparse, asyncio, hashlib, json, os, re, subprocess, sys, tempfile, urllib.request, wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
# Your version (private/, ignored by git) if it exists; otherwise, the example
FOLDER = ROOT / ("private" if (ROOT / "private" / "content.ts").exists() else "example")
VOICES = FOLDER / "public" / "voices"
MODELS = ROOT / "voice-models"
CONFIG = next(f for f in (FOLDER / "voice.json", ROOT / "tools" / "voice.json") if f.exists())
MANIFEST = VOICES / "manifest.json"
KOKORO = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/"


def script():
    js = "import('./src/content/story.ts').then(m=>console.log(JSON.stringify(m.LINES)))"
    r = subprocess.run(["npx", "tsx", "-e", js], cwd=ROOT, capture_output=True, text=True)
    if r.returncode: sys.exit(r.stderr)
    return json.loads(r.stdout)


def pronounce(texts):
    """The texts as they should be read: with the replacements of PRONOUNCED (content.ts)."""
    js = "import('./src/content/story.ts').then(m=>console.log(JSON.stringify(JSON.parse(process.env.TEXTS).map(m.pronounce))))"
    r = subprocess.run(["npx", "tsx", "-e", js], cwd=ROOT, capture_output=True, text=True, env={**os.environ, "TEXTS": json.dumps(texts)})
    if r.returncode: sys.exit(r.stderr)
    return json.loads(r.stdout)


def download(name):
    target = MODELS / name
    if not target.exists():
        MODELS.mkdir(exist_ok=True)
        print("Downloading", name, "(first time only)…")
        partial = target.with_suffix(".partial")
        urllib.request.urlretrieve(KOKORO + name, partial)
        partial.rename(target)
    return str(target)


# Each engine returns a function say(text, file) that writes the raw audio.

def kokoro_engine(c):
    import soundfile
    from kokoro_onnx import Kokoro
    k = Kokoro(download("kokoro-v1.0.onnx"), download("voices-v1.0.bin"))
    # "voice" can be a name or a blend: {"ef_dora": 0.6, "af_heart": 0.4}
    weights = c["voice"] if isinstance(c["voice"], dict) else {c["voice"]: 1}
    style = sum(k.get_voice_style(n) * p for n, p in weights.items()).astype("float32")

    def say(text, file):
        audio, hz = k.create(text, voice=style, speed=c.get("speed", 1), lang="es-419")
        soundfile.write(file, audio, hz, format="WAV")
    return say


def edge_engine(c):
    import edge_tts
    rate = f"{round((c.get('speed', 1) - 1) * 100):+d}%"

    def say(text, file):
        asyncio.run(edge_tts.Communicate(text, c["voice"], rate=rate, pitch=c.get("pitch", "+0Hz")).save(file))
    return say


def qwen_engine(c):
    """Only on a Mac with Apple Silicon. Always copies the same sample, so the Moon keeps her voice between moments."""
    import mlx.core as mx
    import numpy as np
    import soundfile
    from mlx_audio.tts.utils import load_model
    model = load_model(c["model"])
    sample = str(ROOT / c["sample"])

    # Sentence by sentence: in long texts the model lowers its pitch and sounds like another voice
    def sentences(text):
        joined = []
        for f in re.split(r"(?<=[.!?…])\s+", text):
            # A very short sentence alone ("¡Ay!") sounds odd: it goes with the next one
            if joined and len(joined[-1]) < 20: joined[-1] += " " + f
            else: joined.append(f)
        return joined

    def say(text, file):
        pieces = []
        for f in sentences(text):
            mx.random.seed(c.get("seed", 7))
            for p in model.generate(text=f, ref_audio=sample, ref_text=c["sample_text"], lang_code="Spanish"):
                pieces.append(np.array(p.audio, dtype="float32"))
                hz = p.sample_rate
            pieces.append(np.zeros(int(hz * 0.35), dtype="float32"))
        soundfile.write(file, np.concatenate(pieces), hz, format="WAV")
    return say


def piper_engine(c):
    from piper import PiperVoice, SynthesisConfig
    voice = PiperVoice.load(str(MODELS / c["voice"]))
    conf = SynthesisConfig(length_scale=1 / c.get("speed", 1), noise_scale=0.75, noise_w_scale=0.9)

    def say(text, file):
        with wave.open(file, "wb") as w: voice.synthesize_wav(text, w, syn_config=conf)
    return say


ENGINES = {"kokoro": kokoro_engine, "edge": edge_engine, "qwen": qwen_engine, "piper": piper_engine}


def duration(file):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(file)],
                       capture_output=True, text=True, check=True)
    return float(r.stdout)


def master(raw, output, audio_filter):
    """Same volume in every moment, a bit of air and no long silences at the ends."""
    trim = "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05"
    chain = ",".join(x for x in (trim, f"areverse,{trim},areverse,apad=pad_dur=0.15", audio_filter,
                                 "loudnorm=I=-17:TP=-2", "aresample=44100") if x)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-af", chain, "-ac", "1", "-b:a", "96k", str(output)], check=True)


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--all", action="store_true", help="redo every moment")
    a.add_argument("--only", nargs="+", metavar="ID", help="redo only these moments")
    a.add_argument("--check", action="store_true", help="say what is left to record, without recording anything")
    a = a.parse_args()

    c = json.loads(CONFIG.read_text())
    others = c.pop("others", {})  # another voice for the moments whose id starts like this: {"game-": {"voice": "em_alex"}}

    def config(id_):
        return {**c, **next((v for k, v in others.items() if id_.startswith(k)), {})}

    def signature(id_):
        return hashlib.sha1(json.dumps(config(id_), sort_keys=True).encode()).hexdigest()[:8]
    mf = MANIFEST
    previous = json.loads(mf.read_text()) if mf.exists() else {}
    moments = script()
    unknown = set(a.only or []) - {i for i, _ in moments}
    if unknown: sys.exit(f"These moments do not exist: {', '.join(sorted(unknown))}")

    def up_to_date(id_, text):
        v = previous.get(id_)
        if not v or not (VOICES / v["file"]).exists(): return False
        # Audio added by hand ("fixed": true) is never overwritten
        if v.get("fixed"): return True
        if a.only: return id_ not in a.only
        return not a.all and v["text"] == text and v.get("voice") == signature(id_)

    pending = [(i, t) for i, t in moments if not up_to_date(i, t)]
    for i, t in moments:
        if previous.get(i, {}).get("fixed") and previous[i]["text"] != t:
            print(f"⚠ {i} is a fixed recording and its text changed: record it again or remove 'fixed'")
    if a.check:
        print("To record:", ", ".join(i for i, _ in pending) or "nothing, everything is up to date")
        return

    updated = {i: {**previous[i], "text": previous[i]["text"]} for i, t in moments if up_to_date(i, t)}

    def save():
        ordered = {i: updated[i] for i, _ in moments if i in updated}
        mf.write_text(json.dumps(ordered, ensure_ascii=False, indent=1) + "\n")

    VOICES.mkdir(parents=True, exist_ok=True)
    if pending:
        engines = {}
        for id_, text in pending:
            f, cfg = signature(id_), config(id_)
            if f not in engines: engines[f] = ENGINES[cfg["engine"]](cfg)
            with tempfile.NamedTemporaryFile(suffix=".audio") as t:
                engines[f](pronounce([text])[0], t.name)
                master(t.name, VOICES / f"{id_}.mp3", cfg.get("filter"))
            updated[id_] = {"file": f"{id_}.mp3", "text": text, "voice": f}
            save()  # if something stops halfway, what is already recorded is not lost
            d = duration(VOICES / f"{id_}.mp3")
            odd = "  ⚠ odd duration, listen to it" if not 0.035 < d / len(text) < 0.12 else ""
            print(f"✓ {id_} ({d:.1f} s){odd}")
    save()
    for f in VOICES.glob("*.mp3"):
        if f.stem not in {i for i, _ in moments}: print(f"Extra file {f.name}: it is no longer in the script")
    total = sum(duration(VOICES / v["file"]) for v in updated.values())
    print(f"{len(updated)} moments, {sum(len(t) for _, t in moments)} letters, {total / 60:.1f} minutes of voice")


if __name__ == "__main__":
    main()
