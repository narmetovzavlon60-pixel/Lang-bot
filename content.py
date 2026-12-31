"""Уроки из content/*.json держим в памяти (это и есть кэш)."""
import json
from config import ROOT, ALLOW_DRAFT

def load(allow_draft=ALLOW_DRAFT):
    items = {}
    for f in sorted((ROOT / "content").glob("*.json")):
        lesson = json.loads(f.read_text(encoding="utf-8"))
        for it in lesson["items"]:
            if it.get("status") != "verified" and not allow_draft:
                continue
            if it["id"] in items:
                raise ValueError(f"Повтор id {it['id']} в {f.name}")
            items[it["id"]] = {**it, "course": lesson["course"], "level": lesson["level"]}
    return items
