"""Times a film that nobody has read yet, so its scenes can be cut first: each line gets the pace of the lines already spoken.

python3 tools/guess.py loop    writes its timings to src/generated/voice.json. `bun run voice` replaces them with the real ones.
"""
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parents[1]
CARD = 1.5  # as in voice.py

film = sys.argv[1]
voice_file = HERE / "src/generated/voice.json"
timings = json.loads(voice_file.read_text())
count = lambda text: len(text.split())
spoken = [line for name, lines in timings.items() if name != film for line in lines]
pace = sum(count(line["text"]) for line in spoken) / sum(line["seconds"] for line in spoken)

timings[film] = []
for line in json.loads((HERE / f"script/{film}.json").read_text()):
    text = line["text"]
    starts = [0, *(m.end() for m in re.finditer(r"[.,?!:] ", text))]
    timings[film].append({"scene": line["scene"], "id": line["id"], "text": text, "seconds": round(count(text) / pace, 3), "beats": [round(count(text[:at]) / pace, 2) for at in starts], "lead": line.get("lead", 0), "gap": line.get("gap", 0.3), "card": CARD if "chapter" in line else 0, "chapter": line.get("chapter", ""), "under": line.get("under", "")})
voice_file.write_text(json.dumps(dict(sorted(timings.items())), indent=1) + "\n")
print(film, round(sum(l["card"] + l["lead"] + l["seconds"] + l["gap"] for l in timings[film]), 1), f"s, at {pace:.2f} words a second")
