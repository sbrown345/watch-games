# /// script
# requires-python = ">=3.10,<3.14"
# dependencies = ["kokoro-onnx==0.5.0", "soundfile", "numpy"]
# ///
"""Speaks script/*.json with Kokoro, on this computer. Only lines whose words, voice or speed changed are made again.

uv run tools/voice.py            every film
"""
import hashlib
import json
import os
import re
import urllib.request
from pathlib import Path

import numpy as np
import soundfile as sf

VOICE, SPEED = "bf_emma", 1.0
LOUDNESS = 0.09  # RMS of the spoken part
CARD = 1.5  # seconds a chapter's title holds the film up
PAUSE = 0.22  # seconds, where a script line has a |
HERE = Path(__file__).resolve().parents[1]
MODEL = Path(os.environ.get("KOKORO", Path.home() / ".cache/kokoro"))
FROM = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/"

kokoro = None


def speak(text):
    global kokoro
    if kokoro is None:
        from kokoro_onnx import Kokoro
        MODEL.mkdir(parents=True, exist_ok=True)
        for name in ("kokoro-v1.0.onnx", "voices-v1.0.bin"):
            if not (MODEL / name).exists():
                print("downloading", name)
                urllib.request.urlretrieve(FROM + name, MODEL / name)
        kokoro = Kokoro(str(MODEL / "kokoro-v1.0.onnx"), str(MODEL / "voices-v1.0.bin"))
    sound, rate = kokoro.create(text, voice=VOICE, speed=SPEED, lang="en-gb")
    loud = np.flatnonzero(np.abs(sound) > 0.01)
    sound = sound[max(0, loud[0] - rate // 50): loud[-1] + rate // 12]
    sound = sound * (LOUDNESS / np.sqrt(np.mean(sound[np.abs(sound) > 0.01] ** 2)))
    return np.clip(sound, -0.95, 0.95), rate


def speak_in_parts(words):
    """Reads each part between | marks by itself, with a pause after it."""
    parts = [speak(part.strip()) for part in words.split("|")]
    rate = parts[0][1]
    pause = np.zeros(int(PAUSE * rate), dtype=parts[0][0].dtype)
    return np.concatenate([piece for sound, _ in parts for piece in (sound, pause)][:-1]), rate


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
# Kokoro reads the comma in 3,500 as a pause.
spoken = lambda text: re.sub(r"(\d+),(\d{3})", lambda m: f"{m[1]} thousand" + (f" {int(m[2])}" if int(m[2]) else ""), text)

timings = {}
for script in sorted((HERE / "script").glob("*.json")):
    out = HERE / "public/voice" / script.stem
    out.mkdir(parents=True, exist_ok=True)
    timings[script.stem] = []
    for line in json.loads(script.read_text()):
        words = spoken(fill(line.get("say", line["text"])))
        stamp = hashlib.sha256(f"{VOICE} {SPEED} {LOUDNESS} {words}".encode()).hexdigest()[:12]
        file, mark = out / f"{line['id']}.wav", out / f"{line['id']}.stamp"
        # A recording of your own: put it in voice/<film>/<id>.wav and it wins.
        mine = HERE / "voice" / script.stem / f"{line['id']}.wav"
        if mine.exists():
            file.write_bytes(mine.read_bytes())
            mark.write_text("own")
        elif not file.exists() or not mark.exists() or mark.read_text() != stamp:
            sf.write(file, *speak_in_parts(words))
            mark.write_text(stamp)
            print("spoke", script.stem, line["id"])
        info = sf.info(file)
        timings[script.stem].append({"scene": line["scene"], "id": line["id"], "text": fill(line["text"]), "seconds": round(info.duration, 3), "beats": beats(file), "lead": line.get("lead", 0), "gap": line.get("gap", 0.3), "card": CARD if "chapter" in line else 0, "chapter": line.get("chapter", ""), "under": line.get("under", "")})
(HERE / "src/generated").mkdir(parents=True, exist_ok=True)
(HERE / "src/generated/voice.json").write_text(json.dumps(timings, indent=1) + "\n")
for name, lines in timings.items():
    print(name, round(sum(l["card"] + l["lead"] + l["seconds"] + l["gap"] for l in lines), 1), "s")
