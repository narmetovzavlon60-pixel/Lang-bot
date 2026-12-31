"""Порционная генерация уроков.
  python tools/batch.py make en A1 20   -> todo_en_A1.csv (заполнить uz, example)
  python tools/batch.py build todo_en_A1.csv en A1   -> content/*.json (draft)
"""
import csv, json, sys, time
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent

def used(course):
    out = set()
    for f in (ROOT / "content").glob(f"{course}_*.json"):
        out |= {i["word"].lower() for i in json.loads(f.read_text(encoding="utf-8"))["items"]}
    return out

def make(course, level, n):
    seen, rows = used(course), []
    with open(ROOT / f"data/words_{course}.csv", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            if r["level"] == level and r["word"].lower() not in seen:
                seen.add(r["word"].lower())
                rows.append(r)
    rows.sort(key=lambda r: int(r["rank"] or 99999))
    out = ROOT / f"todo_{course}_{level}.csv"
    with open(out, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(["word", "hint", "uz", "example", "source"])
        w.writerows([r["word"], r["hint"], "", "", r["source"]] for r in rows[:int(n)])
    print(out, len(rows[:int(n)]))

def build(path, course, level):
    stamp = time.strftime("%m%d%H%M%S")
    with open(path, encoding="utf-8-sig") as f:
        rows = [r for r in csv.DictReader(f) if r["uz"].strip()]
    items = [{"id": f"{course}-{level}-{stamp}-{i}", "word": r["word"].strip(), "uz": r["uz"].strip(),
              "example": r["example"].strip(), "accept": [], "status": "draft",
              "source": r["source"]} for i, r in enumerate(rows)]
    out = ROOT / f"content/{course}_{level}_{stamp}.json"
    out.write_text(json.dumps({"course": course, "level": level, "items": items},
                              ensure_ascii=False, indent=1), encoding="utf-8")
    print(out, len(items))

if __name__ == "__main__":
    {"make": make, "build": build}[sys.argv[1]](*sys.argv[2:])
