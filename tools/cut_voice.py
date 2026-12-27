#!/usr/bin/env python3
"""A single ElevenLabs recording with the whole script → one file per moment.

1. python3 tools/cut_voice.py --text           prints the text to paste into ElevenLabs
2. python3 tools/cut_voice.py audio.mp3        cuts the audio and adds it to the presentation
With --only id1 id2 it does the same for those moments only.
"""
import argparse, json, re, subprocess, sys, tempfile
from pathlib import Path

from generate_voices import CONFIG, MANIFEST, VOICES, duration, master, pronounce, script

PAUSE = "[long pause]"


def silences(file):
    """Quiet stretches (start, end) of at least 0.25 s."""
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(file), "-af", "loudnorm,silencedetect=n=-38dB:d=0.25", "-f", "null", "-"],
                       capture_output=True, text=True, check=True).stderr
    starts = [float(x) for x in re.findall(r"silence_start: (-?[\d.]+)", r)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", r)]
    return list(zip(starts, ends))


def cuts(quiet, total, lengths):
    """Chooses the silences that separate moments: long ones, placed where each moment's letters suggest."""
    n = len(lengths)
    start = quiet[0][1] if quiet and quiet[0][0] <= 0.05 else 0.0
    end = quiet[-1][0] if quiet and quiet[-1][1] >= total - 0.1 else total
    middle = [s for s in quiet if s[0] > start and s[1] < end]
    if len(middle) < n - 1: sys.exit(f"There are only {len(middle)} pauses and {n - 1} are needed. Is the audio complete?")
    # Seconds per letter, leaving out the longest pauses, which are the separations
    between = sum(sorted((b - a for a, b in middle), reverse=True)[:n - 1])
    pace = (end - start - between) / sum(lengths)
    # Dynamic programming: layer[i] = (cost, path) when moment k ends at silence i
    points = middle + [(end, total)]
    layer = {-1: (0.0, [])}
    for k, letters in enumerate(lengths):
        last, following = k == n - 1, {}
        for i, (a, b) in enumerate(points):
            if last != (i == len(points) - 1): continue
            for j, (cost, path) in layer.items():
                if j >= i: continue
                d = a - (start if j < 0 else points[j][1])
                expected = letters * pace
                c = cost + ((d - expected) / (0.25 * expected + 0.4)) ** 2 - (0 if last else 3 * min(b - a, 2.5))
                if i not in following or c < following[i][0]: following[i] = (c, path + [i])
        layer = following
        if not layer: sys.exit("Could not separate the moments: the audio does not seem to match the script.")
    path = min(layer.values())[1]
    stretches, since = [], start
    for i in path:
        stretches.append((max(0, since - 0.1), points[i][0] + 0.2))
        since = points[i][1]
    return stretches, pace


def main():
    a = argparse.ArgumentParser()
    a.add_argument("audio", nargs="?")
    a.add_argument("--text", action="store_true", help="print the text to paste into ElevenLabs")
    a.add_argument("--only", nargs="+", metavar="ID")
    a = a.parse_args()
    moments = [(i, t) for i, t in script() if not a.only or i in a.only]
    if not moments: sys.exit("None of those moments exist")
    if a.text:
        print(f"\n\n{PAUSE}\n\n".join(pronounce([t for _, t in moments])))
        return
    if not a.audio: sys.exit("Missing the audio (or --text)")

    stretches, pace = cuts(silences(a.audio), duration(a.audio), [len(t) for t in pronounce([t for _, t in moments])])
    mf = json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {}
    audio_filter = json.loads(CONFIG.read_text()).get("filter")
    doubtful = []
    for (id_, text), (start, end) in zip(moments, stretches):
        with tempfile.NamedTemporaryFile(suffix=".wav") as t:
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{start:.3f}", "-to", f"{end:.3f}", "-i", a.audio, "-ac", "1", t.name], check=True)
            master(t.name, VOICES / f"{id_}.mp3", audio_filter)
        mf[id_] = {"file": f"{id_}.mp3", "text": text, "fixed": True}
        ratio = (end - start - 0.3) / (len(text) * pace)
        if not 0.6 < ratio < 1.6: doubtful.append(id_)
        print(f"✓ {id_} ({end - start:.1f} s): {text[:50]}")
    ids = [i for i, _ in script()]
    MANIFEST.write_text(json.dumps({i: mf[i] for i in ids if i in mf}, ensure_ascii=False, indent=1) + "\n")
    if doubtful: print("⚠ Listen to these, the cut may be shifted:", ", ".join(doubtful))


if __name__ == "__main__":
    main()
