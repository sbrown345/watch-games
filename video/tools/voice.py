# /// script
# requires-python = ">=3.10"
# dependencies = ["soundfile>=0.12", "numpy"]
# ///
"""Speaks script/*.json with ElevenLabs, through fal.ai. Only lines whose words or voice changed are made again.

FAL_KEY=... uv run tools/voice.py    every film. Without a changed line it needs no key.
"""
import hashlib
import json
import os
import re
import subprocess
import sys
import urllib.request
from pathlib import Path

import numpy as np
import soundfile as sf

MODEL = "elevenlabs/tts/eleven-v4"
VOICE = {"voice": "George", "language_code": "en"}
SPEED = 1.15  # The scenes are cut to this pace. George reads more slowly.
LOUDNESS = 0.09  # RMS of the spoken part
CARD = 1.5  # seconds a chapter's title holds the film up
HERE = Path(__file__).resolve().parents[1]


def speak(words, file):
    key = os.environ.get("FAL_KEY")
    if not key:
        sys.exit(f"{file.stem} has new words, so set FAL_KEY to a key from fal.ai/dashboard/keys")
    ask = urllib.request.Request(f"https://fal.run/{MODEL}", json.dumps({"text": words, **VOICE}).encode(), {"Authorization": f"Key {key}", "Content-Type": "application/json"})
    with urllib.request.urlopen(ask, timeout=120) as answer:
        url = json.load(answer)["audio"]["url"]
    with urllib.request.urlopen(url, timeout=120) as sound:
        file.write_bytes(sound.read())


def trimmed(file):
    """The line at the films' pace, without the silence round it, as loud as the others."""
    rate = 44100
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", file, "-af", f"atempo={SPEED}", "-ac", "1", "-ar", str(rate), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    sound = np.frombuffer(raw, dtype="float32")
    loud = np.flatnonzero(np.abs(sound) > 0.01)
    sound = sound[max(0, loud[0] - rate // 50): loud[-1] + rate // 12]
    sound = sound * (LOUDNESS / np.sqrt(np.mean(sound[np.abs(sound) > 0.01] ** 2)))
    return np.clip(sound, -0.95, 0.95), rate


def beats(file):
    """When each sentence or item of a list starts: after every pause of 0.14 s."""
    sound, rate = sf.read(file)
    step = rate // 100
    loud = [np.abs(sound[i:i + step]).max() > 0.02 for i in range(0, len(sound), step)]
    starts, quiet = [], 99
    for i, on in enumerate(loud):
        if on and quiet >= 14:
            starts.append(round(i / 100, 2))
        quiet = 0 if on else quiet + 1
    return starts


facts_file = HERE / "src/generated/facts.json"
facts = json.loads(facts_file.read_text()) if facts_file.exists() else {}
fill = lambda text: re.sub(r"\$\{(\w+)\}", lambda m: str(facts.get(m[1], "some")), text)
stamps_file = HERE / "voice/stamps.json"
stamps = json.loads(stamps_file.read_text()) if stamps_file.exists() else {}

timings = {}
for script in sorted((HERE / "script").glob("*.json")):
    out = HERE / "public/voice" / script.stem
    out.mkdir(parents=True, exist_ok=True)
    kept = HERE / "voice" / script.stem
    kept.mkdir(parents=True, exist_ok=True)
    timings[script.stem] = []
    for line in json.loads(script.read_text()):
        words = fill(line.get("say", line["text"]))
        stamp = hashlib.sha256(f"{MODEL} {json.dumps(VOICE)} {words}".encode()).hexdigest()[:12]
        file, name = out / f"{line['id']}.wav", f"{script.stem}/{line['id']}"
        # A recording of your own: put it in voice/<film>/<id>.wav and it wins.
        mine, theirs = kept / f"{line['id']}.wav", kept / f"{line['id']}.mp3"
        if mine.exists():
            file.write_bytes(mine.read_bytes())
        else:
            if not theirs.exists() or stamps.get(name) != stamp:
                speak(words, theirs)
                stamps[name] = stamp
                stamps_file.write_text(json.dumps(stamps, indent=1, sort_keys=True) + "\n")
                print("spoke", name)
            sf.write(file, *trimmed(theirs))
        info = sf.info(file)
        timings[script.stem].append({"scene": line["scene"], "id": line["id"], "text": fill(line["text"]), "seconds": round(info.duration, 3), "beats": beats(file), "lead": line.get("lead", 0), "gap": line.get("gap", 0.3), "card": CARD if "chapter" in line else 0, "chapter": line.get("chapter", ""), "under": line.get("under", "")})
(HERE / "src/generated").mkdir(parents=True, exist_ok=True)
(HERE / "src/generated/voice.json").write_text(json.dumps(timings, indent=1) + "\n")
for name, lines in timings.items():
    print(name, round(sum(l["card"] + l["lead"] + l["seconds"] + l["gap"] for l in lines), 1), "s")
