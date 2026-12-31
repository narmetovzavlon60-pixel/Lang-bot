import html, json, time
from aiogram import Router, F, BaseMiddleware
from aiogram.filters import Command, CommandStart
from aiogram.types import Message, CallbackQuery, InlineKeyboardButton as B, InlineKeyboardMarkup as KB
import engine

router = Router()
esc = html.escape

class RateLimit(BaseMiddleware):
    def __init__(self, gap=0.4):
        self.gap, self.last = gap, {}

    async def __call__(self, handler, event, data):
        uid, now = data["event_from_user"].id, time.monotonic()
        if now - self.last.get(uid, 0) < self.gap:
            if isinstance(event, CallbackQuery):
                await event.answer("Biroz sekinroq 🙂")
            return
        self.last[uid] = now
        return await handler(event, data)

def menu():
    return KB(inline_keyboard=[
        [B(text="▶️ Darsni boshlash", callback_data="go")],
        [B(text="🇬🇧 Ingliz tili", callback_data="c:en"), B(text="🇷🇺 Rus tili", callback_data="c:ru")]])

async def show(msg: Message, q, items):
    if q == "limit":
        return await msg.answer("Bugun yetarlicha shug‘ullandingiz 👏 Ertaga davom etamiz!")
    if q == "empty":
        return await msg.answer("Hozircha takrorlanadigan so‘z yo‘q. Keyinroq keling!", reply_markup=menu())
    if q.get("done"):
        return await msg.answer(f"🏁 Blok tugadi: {q['ok']}/{q['n']} to‘g‘ri.\n5 daqiqa dam oling: "
                                "ko‘zingizni uzoqqa qarating, suv iching.", reply_markup=menu())
    it = items[q["item"]]
    if q["kind"] == "choice":
        text = f"<b>{esc(it['word'])}</b> — o‘zbekcha qanday?"
    else:
        text = f"<b>{esc(it['uz'])}</b> — " + ("so‘zni yozing ✍️" if q["kind"] == "type" else "qaysi biri?")
    if q["new"]:
        text = f"🆕 {esc(it['word'])} = {esc(it['uz'])}\n<i>{esc(it.get('example', ''))}</i>\n\n" + text
    rows = [[B(text=o, callback_data=f"a:{q['qid']}:{n}")] for n, o in enumerate(q["options"])]
    await msg.answer(text, reply_markup=KB(inline_keyboard=rows) if rows else None)

async def respond(msg, uid, given, db, items):
    r = engine.answer(db, uid, items, given)
    if not r:
        return await msg.answer("Darsni boshlang:", reply_markup=menu())
    fb = "✅ To‘g‘ri! +10 XP" if r["ok"] else f"❌ To‘g‘ri javob: <b>{esc(r['target'])}</b> (+2 XP)"
    await msg.answer(fb)
    await show(msg, engine.next_question(db, uid, items, r["block"]), items)

@router.message(CommandStart())
async def start(m: Message, db):
    engine.user(db, m.from_user.id, m.from_user.first_name)
    await m.answer("Assalomu alaykum! Qaysi tilni o‘rganamiz?\n/stats — natijalar, /errors — xatolar",
                   reply_markup=menu())

@router.message(Command("stats"))
async def stats(m: Message, db):
    u = engine.user(db, m.from_user.id)
    await m.answer(f"⭐ XP: {u['xp']}\n🔥 Ketma-ket kunlar: {u['streak']}\n📦 Bugungi bloklar: {u['blocks']}")

@router.message(Command("errors"))
async def errors(m: Message, db, items):
    rows = db.execute("SELECT item_id, COUNT(*) n FROM answers WHERE user_id=? AND ok=0 "
                      "GROUP BY item_id ORDER BY n DESC LIMIT 10", (m.from_user.id,))
    text = "\n".join(f"{esc(items[r['item_id']]['word'])} — {esc(items[r['item_id']]['uz'])} ({r['n']})"
                     for r in rows if r["item_id"] in items)
    await m.answer(text or "Xatolar yo‘q 👍")

@router.callback_query(F.data.startswith("c:"))
async def course(c: CallbackQuery, db):
    engine.user(db, c.from_user.id, c.from_user.first_name)
    db.execute("UPDATE users SET course=?, state=NULL WHERE id=?", (c.data[2:], c.from_user.id))
    db.commit()
    await c.answer("Tanlandi ✅")

@router.callback_query(F.data == "go")
async def go(c: CallbackQuery, db, items):
    await c.answer()
    engine.user(db, c.from_user.id, c.from_user.first_name)
    await show(c.message, engine.next_question(db, c.from_user.id, items), items)

@router.callback_query(F.data.startswith("a:"))
async def choose(c: CallbackQuery, db, items):
    u = engine.user(db, c.from_user.id)
    q = json.loads(u["state"]) if u["state"] else None
    _, qid, n = c.data.split(":")
    if not q or q["qid"] != qid:
        return await c.answer("Bu savol eskirgan")
    await c.answer()
    await respond(c.message, c.from_user.id, q["options"][int(n)], db, items)

@router.message(F.text & ~F.text.startswith("/"))
async def typed(m: Message, db, items):
    u = engine.user(db, m.from_user.id)
    q = json.loads(u["state"]) if u["state"] else None
    if q and q["kind"] != "type":
        return await m.answer("Tugmalardan birini tanlang ☝️")
    await respond(m, m.from_user.id, m.text, db, items)
