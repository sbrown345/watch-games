# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["faster-whisper", "soundfile", "numpy"]
# ///
"""Listens to the narration and prints what it heard under what was meant. Read it for words the voice got wrong.

uv run tools/hear.py
"""
import json
from pathlib import Path

import numpy as np
import soundfile as sf
from faster_whisper import WhisperModel

HERE = Path(__file__).resolve().parents[1]
model = WhisperModel("small.en", device="cpu", compute_type="int8", cpu_threads=8)
for film, lines in json.loads((HERE / "src/generated/voice.json").read_text()).items():
    for line in lines:
        sound, rate = sf.read(HERE / f"public/voice/{film}/{line['id']}.wav", dtype="float32")
        at16k = np.interp(np.arange(0, len(sound), rate / 16000), np.arange(len(sound)), sound).astype("float32")
        heard = " ".join(part.text.strip() for part in model.transcribe(at16k, beam_size=3)[0])
        print(f"{film}/{line['id']}\n  meant {line['text']}\n  heard {heard}")
