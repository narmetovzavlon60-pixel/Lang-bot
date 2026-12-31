"""SRS (коробки Лейтнера), выбор вопроса, проверка, XP и стрики."""
import json, random, time, uuid
from datetime import date, timedelta
from config import BLOCK_SIZE, NEW_PER_BLOCK, BACKLOG_LIMIT, MAX_BLOCKS_PER_DAY

DAYS = [0, 1, 3, 7, 14, 30, 60, 120]
RETRY = 600  # ошибка вернётся через 10 минут

def norm(s):
    s = s.lower().strip().replace("ё", "е")
    for ch in "‘’ʻʼ`´":
        s = s.replace(ch, "'")
    return " ".join(s.split()).rstrip(".!?")

def user(db, uid, name=""):
    db.execute("INSERT OR IGNORE INTO users(id,name) VALUES(?,?)", (uid, name))
    today = date.today().isoformat()
    db.execute("UPDATE users SET day=?, blocks=0, state=NULL WHERE id=? AND day IS NOT ?",
               (today, uid, today))
    db.commit()
    return db.execute("SELECT * FROM users WHERE id=?", (uid,)).fetchone()

def save_state(db, uid, state):
    db.execute("UPDATE users SET state=? WHERE id=?",
               (json.dumps(state, ensure_ascii=False) if state else None, uid))
    db.commit()

def pick(db, uid, items, course, new_done, last=None):
    now = int(time.time())
    pool = {i for i, it in items.items() if it["course"] == course}
    cards = {r["item_id"]: r for r in
             db.execute("SELECT * FROM cards WHERE user_id=?", (uid,)) if r["item_id"] in pool}
    due = sorted((c for c in cards.values() if c["due"] <= now and c["item_id"] != last),
                 key=lambda c: c["due"])
    new = sorted(pool - set(cards), key=lambda i: (items[i]["level"], i))
    if new and new_done < NEW_PER_BLOCK and len(due) <= BACKLOG_LIMIT:
        return new[0], True
    if due:
        return due[0]["item_id"], False
    return None, False

def next_question(db, uid, items, block=None):
    u = user(db, uid)
    if block is None:
        if u["blocks"] >= MAX_BLOCKS_PER_DAY:
            return "limit"
        block = {"n": 0, "ok": 0, "new": 0, "last": None}
    item_id, is_new = pick(db, uid, items, u["course"], block["new"], block["last"])
    if block["n"] >= BLOCK_SIZE or item_id is None:
        return finish(db, uid, block)
    it = items[item_id]
    card = db.execute("SELECT box FROM cards WHERE user_id=? AND item_id=?",
                      (uid, item_id)).fetchone()
    box = card["box"] if card else 0
    kind = "type" if box >= 3 else ("reverse" if box == 2 else "choice")
    field = "uz" if kind == "choice" else "word"
    options = []
    if kind != "type":
        others = list({x[field] for x in items.values()
                       if x["course"] == it["course"] and x[field] != it[field]})
        options = random.sample(others, min(3, len(others))) + [it[field]]
        random.shuffle(options)
    q = {"qid": uuid.uuid4().hex[:8], "item": item_id, "kind": kind,
         "options": options, "new": is_new, "block": block}
    save_state(db, uid, q)
    return q

def finish(db, uid, block):
    save_state(db, uid, None)
    if block["n"] == 0:
        return "empty"
    db.execute("UPDATE users SET blocks=blocks+1 WHERE id=?", (uid,))
    u = db.execute("SELECT * FROM users WHERE id=?", (uid,)).fetchone()
    today, yesterday = date.today(), date.today() - timedelta(days=1)
    midnight = int(time.mktime(today.timetuple()))
    answered = db.execute("SELECT COUNT(*) FROM answers WHERE user_id=? AND ts>=?",
                          (uid, midnight)).fetchone()[0]
    if answered >= 10 and u["streak_day"] != today.isoformat():
        streak = u["streak"] + 1 if u["streak_day"] == yesterday.isoformat() else 1
        db.execute("UPDATE users SET streak=?, streak_day=? WHERE id=?",
                   (streak, today.isoformat(), uid))
    db.commit()
    return {"done": True, "n": block["n"], "ok": block["ok"]}

def answer(db, uid, items, given):
    u = user(db, uid)
    q = json.loads(u["state"]) if u["state"] else None
    if not q or q["item"] not in items:
        return None
    it, now = items[q["item"]], int(time.time())
    target = it["uz"] if q["kind"] == "choice" else it["word"]
    accepted = [target] + (it.get("accept", []) if q["kind"] == "type" else [])
    ok = norm(given) in {norm(a) for a in accepted}
    card = db.execute("SELECT * FROM cards WHERE user_id=? AND item_id=?",
                      (uid, q["item"])).fetchone()
    box, lapses = (card["box"], card["lapses"]) if card else (0, 0)
    if ok:
        box = min(box + 1, len(DAYS) - 1)
        due = now + DAYS[box] * 86400
    else:
        box, lapses, due = max(box - 2, 0), lapses + 1, now + RETRY
    db.execute("INSERT OR REPLACE INTO cards VALUES(?,?,?,?,?)", (uid, q["item"], box, due, lapses))
    db.execute("INSERT INTO answers(user_id,item_id,kind,ok,given,ts) VALUES(?,?,?,?,?,?)",
               (uid, q["item"], q["kind"], int(ok), given[:100], now))
    db.execute("UPDATE users SET xp=xp+?, state=NULL WHERE id=?", (10 if ok else 2, uid))
    db.commit()
    b = q["block"]
    b.update(n=b["n"] + 1, ok=b["ok"] + ok, new=b["new"] + q["new"], last=q["item"])
    return {"ok": ok, "target": target, "item": it, "block": b}
