import en from "../content/en_a1_01.json";
import ru from "../content/ru_a1_01.json";
import core from "../content/a1_core.json";
import more from "../content/a1_more.json";
import themes from "../content/a1_themes.json";
import themes2 from "../content/a2_themes.json";
import themes3 from "../content/b1_themes.json";
import themes4 from "../content/b2_themes.json";
import a2 from "../content/a2_core.json";
const extra = (course, col) => ({ course, items: core.map((w, i) => ({ id: `${course}-a1-c${i}`, word: w[col], uz: w[1], status: "draft" })) });
const pack = (course, col, rows, id, level) => ({ course, items: rows.map((w, i) => ({ id: `${course}-${id}${i}`, word: w[col], uz: w[2], level, status: "draft" })) });
const topic = (course, col) => ({ course, items: themes.map((w, i) => ({ id: `${course}-t${i}`, theme: w[0], word: w[col], uz: w[3], example: w[col + 3], tr: w[6] || "", level: "A1", status: "draft" })) });
const topic2 = (course, col) => ({ course, items: themes2.map((w, i) => ({ id: `${course}-u${i}`, theme: w[0], word: w[col], uz: w[3], example: w[col + 3], tr: (course === "en" && w[7]) || w[6] || "", level: "A2", status: "draft" })) });
const topic3 = (course, col) => ({ course, items: themes3.map((w, i) => ({ id: `${course}-v${i}`, theme: w[0], word: w[col], uz: w[3], example: w[col + 3], tr: w[6] || "", level: "B1", status: "draft" })) });
const topic4 = (course, col) => ({ course, items: themes4.map((w, i) => ({ id: `${course}-x${i}`, theme: w[0], word: w[col], uz: w[3], example: w[col + 3], tr: w[6] || "", level: "B2", status: "draft" })) });
const LESSONS = [en, extra("en", 0), pack("en", 0, more, "m", "A1"), topic("en", 1), pack("en", 0, a2, "b", "A2"), topic2("en", 1), topic3("en", 1), topic4("en", 1),
  ru, extra("ru", 2), pack("ru", 1, more, "m", "A1"), topic("ru", 2), pack("ru", 1, a2, "b", "A2"), topic2("ru", 2), topic3("ru", 2), topic4("ru", 2)];
import extra2 from "../content/extra.json";
import a1ex from "../content/a1_examples.json";
import a2ex from "../content/a2_examples.json";
import reading from "../content/reading.json";
import practice from "../content/practice.json";
const AVATARS = { "🙂": 0, "🐱": 20, "🦊": 30, "🐼": 30, "🦁": 50, "🦉": 50, "🚀": 80, "👑": 200 };
const PRICES = { night: 0, ocean: 30, candy: 60, forest: 80, sunset: 100, day: 100, gold: 150, boost: 40, freeze: 50, hints: 30, ...AVATARS };
// [показатель, цель, награда монетами]
const ACH = [["learned",10,10],["learned",50,20],["learned",150,40],["learned",300,80],["learned",600,150],
  ["xp",100,5],["xp",1000,30],["xp",5000,100],["streak",3,15],["streak",7,40],["streak",30,200],
  ["levels",1,10],["levels",10,50],["levels",30,150],["practice",10,15],["practice",50,60],["exams",1,30],["exams",4,120],["correct",100,20],["correct",1000,100]];
const GOAL = 20, GOAL_PAY = 15; // дневная цель: верные ответы -> монеты

const DAYS = [0, 1, 3, 7, 14, 30, 60, 120], BLOCK = 25, NEW = 10, BACKLOG = 40;
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS extras(user_id INTEGER PRIMARY KEY, avatar TEXT DEFAULT '🙂', avatars TEXT DEFAULT '🙂', hints INTEGER DEFAULT 3)`,
  `CREATE TABLE IF NOT EXISTS claims(user_id INTEGER, key TEXT, PRIMARY KEY(user_id,key))`,
  `CREATE TABLE IF NOT EXISTS results(user_id INTEGER, course TEXT, level TEXT, best INTEGER, PRIMARY KEY(user_id,course,level))`,
  `CREATE TABLE IF NOT EXISTS players(user_id INTEGER PRIMARY KEY, name TEXT)`,
  `CREATE TABLE IF NOT EXISTS practice(user_id INTEGER, day TEXT, n INTEGER, PRIMARY KEY(user_id,day))`,
  `CREATE TABLE IF NOT EXISTS wallet(user_id INTEGER PRIMARY KEY, coins INTEGER DEFAULT 0, theme TEXT DEFAULT 'night',
   owned TEXT DEFAULT 'night', boost_until INTEGER DEFAULT 0, freeze INTEGER DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, course TEXT DEFAULT 'en', xp INTEGER DEFAULT 0,
   streak INTEGER DEFAULT 0, streak_day TEXT, day TEXT, blocks INTEGER DEFAULT 0, state TEXT)`,
  `CREATE TABLE IF NOT EXISTS cards(user_id INTEGER, item_id TEXT, box INTEGER, due INTEGER, lapses INTEGER,
   PRIMARY KEY(user_id,item_id))`,
  `CREATE TABLE IF NOT EXISTS answers(id INTEGER PRIMARY KEY, user_id INTEGER, item_id TEXT, ok INTEGER, ts INTEGER)`,
  `CREATE INDEX IF NOT EXISTS answers_user ON answers(user_id,ts)`,
];

// примеры A1 с переводом: ru-слово берёт пример по своему английскому двойнику
const byId = Object.fromEntries(LESSONS.flatMap(l => l.items.map(i => [i.id, i])));
for (const l of LESSONS) for (const i of l.items) {
  const ex = (!i.level || i.level === "A1") && !i.theme && a1ex[byId[i.id.replace(/^ru/, "en")]?.word];
  if (ex) Object.assign(i, { example: ex[l.course === "en" ? 0 : 1], tr: ex[l.course === "en" ? 3 : 2] });
  // у A2 оба примера означают одно и то же, перевод общий
  const ex2 = i.level === "A2" && !i.theme && a2ex[byId[i.id.replace(/^ru/, "en")]?.word];
  if (ex2) Object.assign(i, { example: ex2[l.course === "en" ? 0 : 1], tr: (l.course === "en" && ex2[3]) || ex2[2] });
}
const cache = {};
const items = env => cache[env.ALLOW_DRAFT] ||= Object.fromEntries(LESSONS.flatMap(l => l.items
  .filter(i => i.status === "verified" || env.ALLOW_DRAFT === "1")
  .map(i => [i.id, { ...i, course: l.course }])));
const sql = (env, q, ...a) => env.DB.prepare(q).bind(...a);
const day = (shift = 0) => new Date(Date.now() + 5 * 3600e3 + shift * 864e5).toISOString().slice(0, 10); // Toshkent
const norm = s => s.toLowerCase().trim().replace(/ё/g, "е").replace(/[‘’ʻʼ`´]/g, "'").replace(/\s+/g, " ").replace(/[.!?]+$/, "");
const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(x => x[1]);

async function user(env, id) {
  const get = () => sql(env, "SELECT * FROM users WHERE id=?", id).first();
  let u = await get();
  if (u?.day === day()) return u;
  await env.DB.batch([sql(env, "INSERT OR IGNORE INTO users(id) VALUES(?)", id),
    sql(env, "UPDATE users SET day=?, blocks=0, state=NULL WHERE id=?", day(), id)]);
  return get();
}

// уровень = до 10 слов одной темы и одной ступени
const levelCache = new WeakMap(); // уровни считаем один раз, а не на каждый запрос
function levelKeys(all, course) {
  const memo = levelCache.get(all) || levelCache.set(all, {}).get(all);
  if (memo[course]) return memo[course];
  const group = k => (all[k].level || "A1") + (all[k].theme || ""), parts = [];
  for (const k of Object.keys(all).filter(k => all[k].course === course)) {
    const last = parts.at(-1);
    if (last && last.length < 10 && group(last[0]) === group(k)) last.push(k); else parts.push([k]);
  }
  // хвост из 1–3 слов присоединяем к предыдущему уровню той же темы
  for (let i = parts.length - 1; i > 0; i--)
    if (parts[i].length < 4 && group(parts[i][0]) === group(parts[i - 1][0])) parts[i - 1].push(...parts.splice(i, 1)[0]);
  return (memo[course] = parts);
}

async function next(env, id, block, level, known) {
  const u = known || await user(env, id), all = items(env), now = Math.floor(Date.now() / 1000);
  block ||= { n: 0, ok: 0, fresh: 0, last: null };
  const { results } = await sql(env, "SELECT * FROM cards WHERE user_id=?", id).all();
  const pool = Object.keys(all).filter(k => all[k].course === u.course);
  const seen = new Set(results.map(c => c.item_id));
  const due = results.filter(c => c.due <= now && pool.includes(c.item_id) && c.item_id !== block.last)
    .sort((a, b) => a.due - b.due);
  const unseen = pool.filter(k => !seen.has(k));
  const isNew = unseen.length > 0 && block.fresh < NEW && due.length <= BACKLOG;
  if (!block.n && level != null) {
    // играем именно этот уровень: сначала невыученные, пройденный уровень можно повторить целиком
    const part = levelKeys(all, u.course)[level] || [];
    const left = part.filter(k => !(results.find(c => c.item_id === k)?.box > 0));
    block.queue = left.length ? left : shuffle(part);
  }
  const key = block.queue ? block.queue.find(k => all[k]) : isNew ? unseen[0] : due[0]?.item_id;
  const fresh = block.queue ? !seen.has(key) : isNew;
  if (block.n >= BLOCK || !key) {
    if (!block.n) return { end: "Hozircha takrorlanadigan so‘z yo‘q. Keyinroq keling!" };
    await sql(env, "UPDATE users SET blocks=blocks+1, state=NULL WHERE id=?", id).run();
    return { end: `🏁 Blok tugadi: ${block.ok}/${block.n} to‘g‘ri. 5 daqiqa dam oling.` };
  }
  const it = all[key], box = results.find(c => c.item_id === key)?.box || 0;
  const kind = box >= 3 ? "type" : box === 2 ? "reverse" : "choice";
  const field = kind === "choice" ? "uz" : "word";
  const others = [...new Set(Object.values(all).filter(x => x.course === it.course && x[field].split(" (")[0] !== it[field].split(" (")[0]).map(x => x[field]))];
  const options = kind === "type" ? [] : shuffle([...shuffle(others).slice(0, 3), it[field]]);
  const q = {
    qid: crypto.randomUUID().slice(0, 8), item: key, kind, options, isNew: fresh, block,
    text: kind === "choice" ? `${it.word} — o‘zbekcha qanday?` : `${it.uz} — ${kind === "type" ? "so‘zni yozing ✍️" : "qaysi biri?"}`,
    hint: fresh ? `🆕 ${it.word} = ${it.uz}\n${it.example || ""}` : "",
  };
  await sql(env, "UPDATE users SET state=? WHERE id=?", JSON.stringify(q), id).run();
  return q;
}

async function answer(env, id, given, qid) {
  const u = await user(env, id), q = u.state && JSON.parse(u.state), it = q && items(env)[q.item];
  if (!it || (qid && q.qid !== qid)) return null;
  // двойное нажатие: ответ засчитывается только один раз
  const claim = await sql(env, "UPDATE users SET state=NULL WHERE id=? AND state=?", id, u.state).run();
  if (!claim.meta.changes) return null;
  const target = q.kind === "choice" ? it.uz : it.word;
  const ok = [target, ...(q.kind === "type" ? it.accept || [] : [])].map(norm).includes(norm(given));
  const now = Math.floor(Date.now() / 1000);
  const [w, card] = await Promise.all([wallet(env, id),
    sql(env, "SELECT * FROM cards WHERE user_id=? AND item_id=?", id, q.item).first()]);
  const mult = w.boost_until > now ? 2 : 1;
  // повтор раньше срока не растягивает интервал
  const early = ok && card?.box > 0 && card.due > now;
  const box = early ? card.box : ok ? Math.min((card?.box || 0) + 1, 7) : Math.max((card?.box || 0) - 2, 0);
  await env.DB.batch([
    sql(env, "INSERT OR REPLACE INTO cards VALUES(?,?,?,?,?)", id, q.item, box,
      early ? card.due : now + (ok ? DAYS[box] * 86400 : 600), (card?.lapses || 0) + (ok ? 0 : 1)),
    sql(env, "INSERT INTO answers(user_id,item_id,ok,ts) VALUES(?,?,?,?)", id, q.item, ok ? 1 : 0, now),
    sql(env, "UPDATE users SET xp=xp+? WHERE id=?", (ok ? 10 : 2) * mult, id),
    sql(env, "UPDATE wallet SET coins=coins+? WHERE user_id=?", ok ? mult : 0, id),
  ]);
  const midnight = Date.parse(day() + "T00:00:00+05:00") / 1000;
  const today = u.streak_day === day() ? null
    : await sql(env, "SELECT COUNT(*) n FROM answers WHERE user_id=? AND ts>=?", id, midnight).first();
  if (today?.n >= 10) {
    const saved = u.streak_day === day(-2) && w.freeze > 0;
    if (saved) await sql(env, "UPDATE wallet SET freeze=freeze-1 WHERE user_id=?", id).run();
    await sql(env, "UPDATE users SET streak=?, streak_day=? WHERE id=?",
      saved || u.streak_day === day(-1) ? u.streak + 1 : 1, day(), id).run();
  }
  const b = q.block;
  const rest = b.queue?.filter(k => k !== q.item);
  return { ok, target, user: { ...u, state: null }, block: { queue: rest && (ok ? rest : [...rest, q.item]), n: b.n + 1, ok: b.ok + (ok ? 1 : 0), fresh: b.fresh + (q.isNew ? 1 : 0), last: q.item } };
}

async function wallet(env, id) {
  const get = () => sql(env, "SELECT * FROM wallet WHERE user_id=?", id).first();
  const w = await get();
  if (w) return w;
  await sql(env, "INSERT OR IGNORE INTO wallet(user_id) VALUES(?)", id).run();
  return get();
}

async function extras(env, id) {
  const get = () => sql(env, "SELECT * FROM extras WHERE user_id=?", id).first();
  const x = await get();
  if (x) return x;
  await sql(env, "INSERT OR IGNORE INTO extras(user_id) VALUES(?)", id).run();
  return get();
}

async function profile(env, id, buy, claim) {
  const u = await user(env, id), now = Math.floor(Date.now() / 1000);
  let w = await wallet(env, id);
  let x = await extras(env, id);
  const avatar = Object.hasOwn(AVATARS, buy || "");
  if (avatar || buy === "hints") {
    if (avatar && x.avatars.split(",").includes(buy)) await sql(env, "UPDATE extras SET avatar=? WHERE user_id=?", buy, id).run();
    else if (w.coins >= PRICES[buy]) {
      // сначала атомарное списание, товар выдаём только если оно прошло
      const paid = await sql(env, "UPDATE wallet SET coins=coins-? WHERE user_id=? AND coins>=?", PRICES[buy], id, PRICES[buy]).run();
      if (paid.meta.changes) await (avatar
        ? sql(env, "UPDATE extras SET avatar=?1, avatars=avatars||','||?1 WHERE user_id=?2", buy, id)
        : sql(env, "UPDATE extras SET hints=hints+3 WHERE user_id=?", id)).run();
    }
    x = await extras(env, id); w = await wallet(env, id);
  } else if (Object.hasOwn(PRICES, buy || "")) {
    const owned = w.owned.split(","), isTheme = !["boost", "freeze"].includes(buy), price = PRICES[buy];
    if (isTheme && owned.includes(buy)) await sql(env, "UPDATE wallet SET theme=? WHERE user_id=?", buy, id).run();
    else {
      const set = isTheme ? "theme=?1, owned=owned||','||?1" : buy === "boost" ? "boost_until=MAX(boost_until,?1)+900" : "freeze=freeze+1";
      const args = isTheme ? [buy] : buy === "boost" ? [now] : [];
      // списание и выдача одним запросом: двойное нажатие не уведёт баланс в минус
      await sql(env, `UPDATE wallet SET coins=coins-${price}, ${set} WHERE user_id=${Number(id)} AND coins>=${price}`, ...args).run();
    }
    w = await wallet(env, id);
  }
  const all = items(env);
  const midnight = Date.parse(day() + "T00:00:00+05:00") / 1000;
  const [cards, practiced, counts, passed, taken] = await env.DB.batch([
    sql(env, "SELECT item_id FROM cards WHERE user_id=? AND box>0", id),
    sql(env, "SELECT COALESCE(SUM(n),0) n FROM practice WHERE user_id=?", id),
    sql(env, "SELECT COUNT(*) total, COALESCE(SUM(ts>=?),0) today FROM answers WHERE user_id=? AND ok=1", midnight, id),
    sql(env, "SELECT COUNT(*) n FROM results WHERE user_id=? AND best>=80", id),
    sql(env, "SELECT key FROM claims WHERE user_id=?", id)]);
  const results = cards.results, pr = practiced.results[0];
  // серия сгорает, если пропущен день (заморозка спасает один)
  const alive = u.streak_day >= day(-1) || (u.streak_day === day(-2) && w.freeze > 0);
  const done = new Set(results.map(c => c.item_id)), levels = [];
  for (const part of levelKeys(all, u.course)) {
    levels.push({ done: part.filter(k => done.has(k)).length, total: part.length, level: all[part[0]].level || "A1", theme: all[part[0]].theme || "" });
  }
  const count = counts.results[0], exams = passed.results[0], claimed = taken;
  const got = new Set(claimed.results.map(r => r.key));
  const value = { learned: done.size, xp: u.xp, streak: alive ? u.streak : 0, practice: pr.n, exams: exams.n, correct: count.total,
    levels: levels.filter(l => l.done === l.total).length };
  const ach = ACH.map(([m, goal, pay]) => ({ key: m + goal, m, goal, pay, value: Math.min(value[m], goal), claimed: got.has(m + goal) }));
  const daily = { goal: GOAL, pay: GOAL_PAY, value: Math.min(count.today, GOAL), claimed: got.has("day:" + day()) };
  const item = claim === "daily" ? { key: "day:" + day(), pay: GOAL_PAY, value: daily.value, goal: GOAL, claimed: daily.claimed } : ach.find(a => a.key === claim);
  if (item && !item.claimed && item.value >= item.goal) {
    // первичный ключ не даст получить награду дважды
    const r = await sql(env, "INSERT OR IGNORE INTO claims VALUES(?,?)", id, item.key).run();
    if (r.meta.changes) { await sql(env, "UPDATE wallet SET coins=coins+? WHERE user_id=?", item.pay, id).run(); return profile(env, id); }
  }
  return { ...w, avatar: x.avatar, avatars: x.avatars, hints: x.hints, ach, daily, learned: done.size, practice: pr.n, xp: u.xp, streak: alive ? u.streak : 0, course: u.course, levels, prices: PRICES, boost: Math.max(0, w.boost_until - now) };
}

const setCourse = async (env, id, c) => {
  await user(env, id);
  await sql(env, "UPDATE users SET course=?, state=NULL WHERE id=?", c === "ru" ? "ru" : "en", id).run();
};
let ready; // таблицы проверяем один раз на запущенный экземпляр, а не на каждый запрос
const stats = async (env, id) => { const u = await user(env, id); return `⭐ XP: ${u.xp}  🔥 Kunlar: ${u.streak}  📦 Bloklar: ${u.blocks}`; };

// ---------- чат ----------
const tg = (env, method, body) => fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`,
  { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then(r => r.json());
const menu = url => ({ inline_keyboard: [
  [{ text: "📱 Mini App", web_app: { url } }],
  [{ text: "▶️ Darsni boshlash", callback_data: "go" }],
  [{ text: "🇬🇧 Ingliz tili", callback_data: "c:en" }, { text: "🇷🇺 Rus tili", callback_data: "c:ru" }]] });

async function show(env, chat, q, url) {
  if (q.end) return tg(env, "sendMessage", { chat_id: chat, text: q.end, reply_markup: menu(url) });
  return tg(env, "sendMessage", { chat_id: chat, text: (q.hint ? q.hint + "\n\n" : "") + q.text,
    reply_markup: q.options.length ? { inline_keyboard: q.options.map((o, i) => [{ text: o, callback_data: `a:${q.qid}:${i}` }]) } : undefined });
}

async function update(env, up, url) {
  const c = up.callback_query, m = c ? c.message : up.message;
  if (!m || m.chat.type !== "private") return;
  const id = m.chat.id, say = text => tg(env, "sendMessage", { chat_id: id, text });
  let given = m.text, qid;
  if (c) {
    await tg(env, "answerCallbackQuery", { callback_query_id: c.id });
    if (c.data === "go") return show(env, id, await next(env, id), url);
    if (c.data.startsWith("c:")) { await setCourse(env, id, c.data.slice(2)); return say("Tanlandi ✅"); }
    const [, q, i] = c.data.split(":"), u = await user(env, id);
    qid = q; given = u.state && JSON.parse(u.state).options[+i];
  } else if (!given) return;
  else if (given.startsWith("/stats")) return say(await stats(env, id));
  else if (given.startsWith("/")) { await user(env, id);
    return tg(env, "sendMessage", { chat_id: id, text: "Assalomu alaykum! Tanlang:", reply_markup: menu(url) }); }
  const r = given && await answer(env, id, given, qid);
  if (!r) return tg(env, "sendMessage", { chat_id: id, text: "Darsni boshlang:", reply_markup: menu(url) });
  await say(r.ok ? "✅ To‘g‘ri! +10 XP" : `❌ To‘g‘ri javob: ${r.target} (+2 XP)`);
  return show(env, id, await next(env, id, r.block, null, r.user), url);
}

// ---------- проверка подписи Mini App ----------
const enc = new TextEncoder();
async function hmac(key, msg) {
  const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(msg)));
}
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
export async function verify(initData, token) {
  const p = new URLSearchParams(initData), hash = p.get("hash");
  p.delete("hash");
  const check = [...p].map(([k, v]) => `${k}=${v}`).sort().join("\n");
  if (hex(await hmac(await hmac(enc.encode("WebAppData"), token), check)) !== hash) return null;
  if (Date.now() / 1000 - Number(p.get("auth_date")) > 86400) return null;
  return JSON.parse(p.get("user") || "null");
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), home = url.origin + "/";
    const secret = hex(await crypto.subtle.digest("SHA-256", enc.encode(env.BOT_TOKEN)));
    if (url.pathname === "/setup") {
      await env.DB.batch(SCHEMA.map(s => env.DB.prepare(s)));
      const hook = await tg(env, "setWebhook", { url: home + "tg", secret_token: secret });
      const button = await tg(env, "setChatMenuButton", { menu_button: { type: "web_app", text: "Dars", web_app: { url: home } } });
      return Response.json({ database: true, webhook: hook.ok, button: button.ok });
    }
    if (req.method !== "POST") return new Response("Not found", { status: 404 });
    if (url.pathname === "/tg") {
      if (req.headers.get("x-telegram-bot-api-secret-token") !== secret) return new Response("no", { status: 403 });
      try { await update(env, await req.json(), home); } catch (e) { console.error(e); }
      return new Response("ok");
    }
    try {
    ready ||= env.DB.batch(SCHEMA.map(s => env.DB.prepare(s))).catch(e => { ready = null; throw e; });
    await ready;
    const body = await req.json(), who = await verify(body.initData || "", env.BOT_TOKEN);
    if (!who) return new Response("auth", { status: 401 });
    if (url.pathname === "/api/hint") {
      await extras(env, who.id);
      const r = await sql(env, "UPDATE extras SET hints=hints-1 WHERE user_id=? AND hints>0", who.id).run();
      return Response.json({ ok: r.meta.changes > 0 });
    }
    if (url.pathname === "/api/top") {
      await sql(env, "INSERT OR REPLACE INTO players VALUES(?,?)", who.id, String(who.first_name || "?").slice(0, 16)).run();
      const d = new Date(day() + "T00:00:00+05:00"), monday = d.getTime() / 1000 - ((new Date(day()).getUTCDay() + 6) % 7) * 86400;
      const query = body.all
        ? sql(env, "SELECT p.user_id id, p.name, u.xp FROM players p JOIN users u ON u.id=p.user_id ORDER BY u.xp DESC")
        : sql(env, "SELECT p.user_id id, p.name, SUM(CASE a.ok WHEN 1 THEN 10 ELSE 2 END) xp FROM answers a JOIN players p ON p.user_id=a.user_id WHERE a.ts>=? GROUP BY p.user_id ORDER BY xp DESC", monday);
      const faces = Object.fromEntries((await sql(env, "SELECT user_id, avatar FROM extras").all()).results.map(e => [e.user_id, e.avatar]));
      const rows = (await query.all()).results.map((r, i) => ({ rank: i + 1, name: `${faces[r.id] || "🙂"} ${r.name}`, xp: r.xp, me: r.id === who.id }));
      return Response.json(rows.filter(r => r.rank <= 20 || r.me));
    }
    if (url.pathname === "/api/state") {
      await env.DB.prepare("INSERT OR REPLACE INTO players VALUES(?,?)").bind(who.id, String(who.first_name || "?").slice(0, 16)).run();
      if (body.course) await setCourse(env, who.id, body.course);
      return Response.json(await profile(env, who.id, body.buy, body.claim));
    }
    if (url.pathname === "/api/practice") {
      const u = await user(env, who.id);
      // задания по старшей ступени, на которой ученик уже отвечал (B1/B2), иначе A1–A2
      const { results: own } = await sql(env, "SELECT item_id FROM cards WHERE user_id=?", who.id).all();
      const everything = items(env);
      const mine = own.map(c => everything[c.item_id]).filter(i => i?.course === u.course).map(i => i.level);
      const stage = mine.includes("B2") ? "B2" : mine.includes("B1") ? "B1" : null;
      const pairs = shuffle(Object.values(everything).filter(i => i.course === u.course && (stage ? i.level === stage : !String(i.level).startsWith("B")))).slice(0, 5).map(i => [i.word, i.uz]);
      const list = Object.values(items(env)).filter(i => i.course === u.course);
      const test = lv => shuffle(list.filter(i => (i.level || "A1") === lv)).slice(0, 12).map(i => [i.word, i.uz]);
      const { results: bad } = await sql(env, "SELECT item_id FROM cards WHERE user_id=? AND lapses>0 AND box<2 ORDER BY lapses DESC LIMIT 40", who.id).all();
      const all = items(env), mistakes = bad.map(b => all[b.item_id]).filter(i => i?.course === u.course).slice(0, 8).map(i => [i.word, i.uz]);
      const { results } = await sql(env, "SELECT level, best FROM results WHERE user_id=? AND course=?", who.id, u.course).all();
      return Response.json({ ...practice[u.course], sentences: practice[u.course][stage ? "sentences_" + stage.toLowerCase() : "sentences"], pairs, mistakes, reading: reading[u.course], ...extra2[u.course],
        test: { A1: test("A1"), A2: test("A2"), B1: test("B1"), B2: test("B2") }, best: Object.fromEntries(results.map(r => [r.level, r.best])) });
    }
    if (url.pathname === "/api/result") {
      const u = await user(env, who.id), score = Math.min(100, Math.max(0, Number(body.score) || 0));
      await sql(env, "INSERT INTO results VALUES(?,?,?,?) ON CONFLICT(user_id,course,level) DO UPDATE SET best=MAX(best,excluded.best)",
        who.id, u.course, ["A2", "B1", "B2", "F", "F2"].includes(body.level) ? body.level : "A1", Math.round(score)).run();
      return Response.json({ ok: true });
    }
    if (url.pathname === "/api/reward") {
      await wallet(env, who.id);
      // награда только за первые 15 упражнений в день, чтобы монеты не накручивали
      const r = await sql(env, "INSERT INTO practice VALUES(?,?,1) ON CONFLICT(user_id,day) DO UPDATE SET n=n+1 WHERE n<15", who.id, day()).run();
      if (r.meta.changes) await env.DB.batch([sql(env, "UPDATE users SET xp=xp+15 WHERE id=?", who.id),
        sql(env, "UPDATE wallet SET coins=coins+3 WHERE user_id=?", who.id)]);
      return Response.json({ paid: r.meta.changes > 0 });
    }
    if (url.pathname === "/api/lesson") {
      const u = await user(env, who.id), all = items(env);
      const ids = levelKeys(all, u.course)[body.level] || [];
      if (!body.done) {
        // грамматика ступени: темы идут по кругу вслед за уровнями
        const stage = all[ids[0]]?.level || "A1";
        const topics = practice[u.course].grammar.filter(g => (g.title.match(/^(A2|B1|B2)/)?.[1] || "A1") === stage);
        const before = levelKeys(all, u.course).slice(0, body.level).filter(p => (all[p[0]].level || "A1") === stage).length;
        // темы идут от простой к сложной вместе с уровнями ступени
        const count = levelKeys(all, u.course).filter(p => (all[p[0]].level || "A1") === stage).length;
        return Response.json({ grammar: topics[Math.floor(before * topics.length / count)],
          words: ids.map(id => ({ id, word: all[id].word, uz: all[id].uz, example: all[id].example || "", tr: all[id].tr || "" })) });
      }
      // итог урока: слово без ошибок уходит на повторение завтра, с ошибкой вернётся через 10 минут
      const wrong = new Set(Array.isArray(body.wrong) ? body.wrong : []), now = Math.floor(Date.now() / 1000);
      const { results } = await sql(env, "SELECT item_id, box FROM cards WHERE user_id=?", who.id).all();
      const learned = new Set(results.filter(c => c.box > 0).map(c => c.item_id));
      const fresh = ids.filter(id => !learned.has(id)), good = fresh.filter(id => !wrong.has(id)).length;
      await wallet(env, who.id);
      if (fresh.length) await env.DB.batch([
        ...fresh.map(id => sql(env, "INSERT OR REPLACE INTO cards VALUES(?,?,?,?,?)", who.id, id,
          wrong.has(id) ? 0 : 1, now + (wrong.has(id) ? 600 : 86400), wrong.has(id) ? 1 : 0)),
        ...fresh.map(id => sql(env, "INSERT INTO answers(user_id,item_id,ok,ts) VALUES(?,?,?,?)", who.id, id, wrong.has(id) ? 0 : 1, now)),
        sql(env, "UPDATE users SET xp=xp+? WHERE id=?", good * 10, who.id),
        sql(env, "UPDATE wallet SET coins=coins+? WHERE user_id=?", good, who.id)]);
      if (u.streak_day !== day() && fresh.length >= 5)
        await sql(env, "UPDATE users SET streak=?, streak_day=? WHERE id=?", u.streak_day === day(-1) ? u.streak + 1 : 1, day(), who.id).run();
      return Response.json({ good, total: fresh.length });
    }
    if (url.pathname === "/api/next") {
      if (body.course) await setCourse(env, who.id, body.course);
      return Response.json({ q: await next(env, who.id, null, Number.isInteger(body.level) ? body.level : null) });
    }
    if (url.pathname === "/api/answer") {
      const r = await answer(env, who.id, String(body.given || "").slice(0, 100), body.qid);
      const q = await next(env, who.id, r?.block, null, r?.user);
      return Response.json({ r: r && { ok: r.ok, target: r.target }, q });
    }
    return new Response("Not found", { status: 404 });
    } catch (e) {
      console.error(e);
      return new Response(String(e.message || e).slice(0, 200), { status: 500 });
    }
  },
};
