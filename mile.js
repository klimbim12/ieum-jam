// 이음마일리지와 내 캐릭터 꾸미기 (index.html 이 불러요. 그림과 물건 목록은 avatar.js)
//   mile/{uid}    내 통장: b 잔액, own 산 물건, s 곡, r 후기, t 수다 글, q 수다 댓글(이 둘은 처음 받을 때 생겨요), g 게임한 날, c 댓글, e 반응한 후기, ed 오늘 반응 수, op 방금 한 일. 본인만 읽어요
//   avatars/{uid} 캐릭터 모양. 모두에게 보여요
//   settings/mileage 적립표. 관리자 화면에서 바꿔요
// 한도와 잔액은 보안 규칙이 다시 확인해요. 규칙을 게시하기 전에는 통장이 읽히지 않아서 화면에 아무것도 안 보여요
import { CAT, COLOR, FIRST, DEFS, avatar, backdrop, faceImg, item, price, tag, owned, pack, unpack, whoFace, watchFaces } from "./avatar.js?v=3";

export const BASE = { song: 100, review: 100, game: 10, comment: 20, react: 5, talk: 100, reply: 30, gift: 200, songMax: 3, reviewMax: 1, gameMax: 10, commentMax: 2, reactMax: 2, talkMax: 7, replyMax: 10 };
const TALK_FROM = Date.parse("2026-12-26T00:00:00+09:00"), TALK_MIN = 20, REPLY_MIN = 5; // 수다는 이날부터 쓴 것만, 글자 수가 이만큼은 돼야. 보안 규칙과 같은 값이에요
const REVIEW_MIN = 20, PLAYED = "ieum-played";
const kst = ms => new Date(ms + 9 * 36e5), monOf = ms => { const d = kst(ms); return d.getUTCFullYear() + "-" + (d.getUTCMonth() + 1); }, dayOf = ms => monOf(ms) + "-" + kst(ms).getUTCDate();
const num = n => Number(n).toLocaleString("ko-KR");

const CSS = `
#avDlg[open]{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;border-radius:0;background:var(--bg);color:var(--ink);overscroll-behavior:contain}
#avDlg .admbar>div{max-width:1088px}.av-pt{font:400 26px/1.1 "Black Han Sans",sans-serif;color:#ffd24d;white-space:nowrap;margin-left:auto}.av-pt.minus{color:#ff8b6e}.av-pt small{display:block;font:500 12px/1.3 "Noto Sans KR",sans-serif;color:#c9c7c0}
.av-w{max-width:1120px;margin:0 auto;padding:0 16px calc(110px + env(safe-area-inset-bottom))}
.av-nav{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:12px 0}.av-nav button{border:1.5px solid var(--line);background:var(--card)}.av-nav [aria-pressed=true],.av-pill[aria-pressed=true]{background:var(--ink);color:var(--bg);border-color:var(--ink);font-weight:700}
.av-room{position:relative;height:min(44vh,400px);min-height:280px;overflow:hidden;margin:0 -16px;isolation:isolate}.av-room .av-bg{position:absolute;inset:0;width:100%;height:100%}.av-room .av{position:absolute;inset:8px 0 6px;width:100%;height:calc(100% - 14px)}
.av-nm{display:flex;align-items:center;gap:8px;padding:12px 0}.av-nm label{font-weight:700;flex:none}.av-nm input{flex:1}
.av-pill{border:1.5px solid var(--line);background:var(--card);border-radius:99px;padding:0 14px;flex:none}
.av-tabs{display:flex;gap:6px;overflow-x:auto;padding:4px 3px 10px;margin:0 -3px;scrollbar-width:none}
.av-sw{display:grid;grid-template-columns:repeat(8,minmax(0,44px));gap:7px;padding:2px 0 12px}.av-sw button{width:100%;min-height:0;aspect-ratio:1;padding:0;border-radius:50%;border:2px solid var(--line);background:var(--c)}.av-sw [aria-pressed=true]{outline:3px solid var(--acc);outline-offset:2px}
.av-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(98px,1fr));gap:10px}
.av-it{background:var(--card);border:2px solid var(--line);border-radius:16px;padding:0 0 9px;overflow:hidden;display:flex;flex-direction:column;align-items:stretch;text-align:center;font-size:14px;line-height:1.35}
.av-it .th{display:block;background:#fff1c9;height:104px;overflow:hidden;margin-bottom:7px}.av-it .th svg{display:block;width:100%;height:100%}.av-it b{font-weight:500;padding:0 4px}.av-it i{font-style:normal;font-weight:700;color:var(--acc)}.av-it i.own{color:var(--teal)}
.av-it[aria-pressed=true]{border-color:var(--acc);box-shadow:0 0 0 1px var(--acc)}
.av-buy{position:fixed;left:0;right:0;bottom:0;background:#16171c;color:#fff;padding:12px 16px calc(12px + env(safe-area-inset-bottom));z-index:2}.av-buy>div{max-width:1088px;margin:0 auto;display:flex;align-items:center;gap:8px}.av-buy p{margin:0;flex:1;font-size:15px;line-height:1.35}.av-buy p b{color:#ffd24d}.av-buy button{flex:none;padding:0 16px}.av-buy .ghost{border-color:#555862}
#avDlg h3{font:400 24px/1.2 "Black Han Sans",sans-serif;margin:24px 0 10px}
.av-earn{display:grid;gap:10px;margin-top:4px}.av-earn>div{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px 16px;display:grid;grid-template-columns:1fr auto;gap:2px 12px;align-items:center}.av-earn strong{font-size:18px}.av-earn em{font:400 30px/1 "Black Han Sans",sans-serif;color:var(--acc)}.av-earn p{margin:0;color:var(--mute);font-size:15px;grid-column:1/-1}.av-earn button{grid-column:1/-1;margin-top:8px}
.av-bar{height:8px;border-radius:9px;background:var(--line);grid-column:1/-1;margin-top:8px;overflow:hidden}.av-bar u{display:block;height:100%;background:var(--teal)}
.av-list{list-style:none;margin:0;padding:0}.av-list li{border-top:1px solid var(--line);padding:10px 0;display:flex;gap:12px;justify-content:space-between}.av-list li span{overflow-wrap:anywhere}.av-list li strong{flex:none}.av-rule li{display:block}.av-rule b{display:block}
.chip:has(.fc){display:inline-flex;align-items:center}.chip .fc{margin:0 6px 0 -8px}.rvc .who .fc{margin-right:8px}#meBtn .fc{position:absolute;inset:0;width:100%!important;height:100%!important}
@media(min-width:860px){.av-dress{display:grid;grid-template-columns:400px minmax(0,1fr);gap:28px;align-items:start}.av-left{position:sticky;top:76px}.av-room{margin:0;border-radius:22px;height:440px}.av-tabs{flex-wrap:wrap}.av-earn{grid-template-columns:repeat(3,1fr)}.av-two{display:grid;grid-template-columns:1fr 1fr;gap:0 32px}}`;

// F: firestore 함수들, track: 저장이 늦으면 알려 주는 포장, say(글, 잘됐는지), myName(), changed(): 화면 다시 그리기, go(어디): 이음 화면으로
// reviews 가 거짓이면 후기로 쌓는 칸(후기, 댓글, 반응)을 안 보여요. 이미 받은 것은 기록에 그대로 나와요
export function createMile({ mn, F, db, reviews, dlg, esc, track, say, myName, nm, changed, go }) {
  let uid = null, M = null, cfg = null, looks = {}, un = [], ready = false, busy = false, posts = null, bad = new Set(), gone = new Set(); // gone: 방금 지워서 아직 목록에 남아 있을 수 있는 글
  let view = "dress", tab = "hair", tryOn = {}, look = null, saveT = 0, paying = false, named = false; // named: 이름이 서버에 저장됐는지. 규칙은 이름이 있는 회원에게만 통장을 만들어 줘요
  document.head.insertAdjacentHTML("beforeend", `<style>${CSS}</style>`);
  const C = () => ({ ...BASE, ...cfg }), ref = () => F.doc(db, "mile", uid), today = () => kst(Date.now()).getUTCDate();

  function stop() {
    un.forEach(f => f()); un = []; clearTimeout(saveT); saveT = 0;
    uid = M = cfg = posts = look = null; looks = {}; ready = busy = paying = named = looked = false; bad = new Set(); gone = new Set(); tryOn = {};
    if (dlg.open) dlg.close(); dlg.innerHTML = "";
  }
  function start(u) {
    stop(); uid = u;
    const quiet = e => { if (e.code !== "permission-denied") console.error(e); };
    un = [
      F.onSnapshot(F.doc(db, "users", u), { includeMetadataChanges: true }, s => { const was = named; named = s.exists() && !!s.data().name && !s.metadata.hasPendingWrites && !s.metadata.fromCache; if (named && !was) sync(); }, quiet),
      F.onSnapshot(ref(), s => {
        if (s.metadata.hasPendingWrites || (s.metadata.fromCache && !s.exists())) return;
        M = s.data() || null; ready = true; sync(); draw(); changed();
      }, e => { quiet(e); ready = false; changed(); }),
      F.onSnapshot(F.doc(db, "settings", "mileage"), s => { cfg = s.data() || {}; bad.clear(); sync(); draw(); changed(); }, e => { quiet(e); }),
      F.onSnapshot(F.collection(db, "avatars"), s => { looks = {}; s.forEach(d => looks[d.id] = d.data()); if (saveT) looks[uid] = packed(); else look = null; draw(); changed(); }, quiet)
    ];
  }

  // 통장을 한 번 고쳐요. make(지금 통장) 이 바뀔 칸을 주고, also(tx) 는 꼭 함께 저장할 다른 글이에요
  async function write(make, also) {
    const u = uid, r = ref();
    const next = await track(() => F.runTransaction(db, async tx => {
      const now = (await tx.get(r)).data(), patch = make(now); let v = null;
      if (patch) { v = { ...now, ...patch }; tx.set(r, v); }
      also?.(tx); return v;
    }))();
    if (next && uid === u) M = next;
    return next;
  }
  const F1 = c => ({ reviews: "r", reviewComments: "c", lounge: "t", loungeComments: "q" })[c] || "s"; // 모아 둔 곳 → 통장 칸
  const keyOf = (c, id, r) => F1(c) === "s" ? c + ":" + id : r ? r + ":" + id : id; // r: 수다 댓글이면 어느 글에 달았는지
  const find = (f, key) => M && Object.keys(M[f] || {}).find(m => key in M[f][m]);
  const count = (f, m) => { const x = M[f]?.[m]; return Array.isArray(x) ? x.length : Object.keys(x || {}).length; };

  // 아직 안 받은 것을 찾아 하나씩 받아요: 첫 선물, 내가 올린 곡과 후기, 오늘 한 게임
  function nextEarn() {
    const c = C();
    if (!M) return bad.has("gift") || !named ? null : { id: "gift", amt: c.gift, make: now => now ? null : { b: c.gift, own: [], s: {}, r: {}, g: {}, c: {}, e: {}, ed: { d: "", n: 0 }, op: { k: "gift" } } };
    const list = [
      ...posts.songs.map(p => ({ ...p, f: "s", key: p.c + ":" + p.id, amt: c.song, max: c.songMax, op: { k: "song", c: p.c, id: p.id } })),
      ...posts.comments.map(p => ({ ...p, f: "c", day: 1, key: p.id, amt: c.comment, max: c.commentMax, op: { k: "comment", id: p.id } })),
      ...posts.talks.filter(p => p.at >= TALK_FROM && [...p.x].length >= TALK_MIN).map(p => ({ ...p, f: "t", day: 1, key: p.id, amt: c.talk, max: c.talkMax, op: { k: "talk", id: p.id } })),
      ...posts.replies.filter(p => p.at >= TALK_FROM && [...p.x].length >= REPLY_MIN).map(p => ({ ...p, f: "q", day: 1, key: p.r + ":" + p.id, amt: c.reply, max: c.replyMax, op: { k: "reply", id: p.id } })),
      ...posts.reviews.filter(p => [...p.x].length >= REVIEW_MIN).map(p => ({ ...p, f: "r", key: p.id, amt: c.review, max: c.reviewMax, op: { k: "review", id: p.id } }))
    ].filter(p => p.at && p.amt > 0).sort((a, b) => a.at - b.at);
    for (const p of list) {
      const m = (p.day ? dayOf : monOf)(p.at); if (bad.has(p.key) || gone.has(p.key) || find(p.f, p.key) || count(p.f, m) >= p.max) continue;
      return { id: p.key, amt: p.amt, make: now => p.key in (now[p.f]?.[m] || {}) ? null : { b: now.b + p.amt, [p.f]: { ...now[p.f], [m]: { ...now[p.f]?.[m], [p.key]: p.amt } }, op: p.op } };
    }
    let played = null; try { played = localStorage.getItem(PLAYED); } catch (e) {}
    if (played && !bad.has("game")) {
      const m = monOf(Date.now()), d = today(), days = M.g[m] || [];
      if (days.includes(d) || days.length >= c.gameMax || !c.game) { unplay(); return null; }
      return { id: "game", amt: c.game, done: unplay, make: now => (now.g[m] || []).includes(d) ? null : { b: now.b + c.game, g: { ...now.g, [m]: [...(now.g[m] || []), d] }, op: { k: "game" } } };
    }
    return null;
  }
  // 다른 회원의 후기에 반응을 남겼을 때 불러요. 한 후기에 한 번, 하루 한도까지만 쌓여요
  async function reacted(id) {
    const c = C(), d = dayOf(Date.now()), used = () => M.ed.d === d ? M.ed.n : 0;
    if (!ready || !M || !cfg || !c.react || M.e[id] || used() >= c.reactMax) return;
    try {
      const v = await write(now => {
        const n = now.ed.d === d ? now.ed.n : 0; if (now.e[id] || n >= c.reactMax) return null;
        return { b: now.b + c.react, e: { ...now.e, [id]: [d, c.react] }, ed: { d, n: n + 1 }, op: { k: "react", id } };
      });
      if (v) { say(`✓ 이음마일리지 ${num(c.react)}이 쌓였어요`, true); draw(); changed(); }
    } catch (e) { console.warn("mile react", e); }
  }
  // 그 후기에 남긴 내 반응이 하나도 안 남게 될 때: 받은 마일리지도 함께 빼요
  async function unreact(id, del) {
    let amt = 0;
    await write(now => {
      amt = 0; if (!now?.e[id]) return null;
      const { [id]: v, ...e } = now.e; amt = v[1];
      return { b: now.b - amt, e, ed: v[0] === now.ed.d ? { d: now.ed.d, n: now.ed.n - 1 } : now.ed, op: { k: "noreact", id } };
    }, del);
    draw(); changed(); return amt;
  }
  const unplay = () => { try { localStorage.removeItem(PLAYED); } catch (e) {} };
  async function sync() {
    if (!ready || !cfg || !posts || busy) return;
    busy = true; const u = uid; let sum = 0, gift = false;
    try {
      for (let e; uid === u && (e = nextEarn());) {
        try { if (await write(e.make)) { sum += e.amt; if (e.id === "gift") gift = true; } e.done?.(); if (e.id === "gift" && !M) break; }
        catch (er) { console.warn("mile", e.id, er); bad.add(e.id); } // 규칙이 안 받아 준 것은 다시 열 때까지 또 해 보지 않아요
      }
    } finally { if (uid === u) busy = false; }
    if (uid !== u) return;
    if (sum) { say(gift ? `✓ 이음마일리지가 열렸어요! ${num(sum)}을 받았어요. 오른쪽 위 내 메뉴에서 캐릭터를 꾸며 보세요` : `✓ 이음마일리지 ${num(sum)}이 쌓였어요`, true); draw(); changed(); }
  }

  // 내 글을 내가 지울 때: 받은 마일리지를 빼는 것과 지우는 것을 한 번에 저장해요. 뺀 만큼을 돌려줘요
  async function drop(c, id, del, r) {
    const f = F1(c), key = keyOf(c, id, r); let amt = 0;
    gone.add(key);
    await write(now => {
      const m = Object.keys(now?.[f] || {}).find(m => key in now[f][m]); amt = 0; if (!m) return null;
      const { [key]: v, ...rest } = now[f][m]; amt = v;
      return { b: now.b - v, [f]: { ...now[f], [m]: rest }, op: f === "s" ? { k: "nosong", c, id, m } : { k: { r: "noreview", c: "nocomment", t: "notalk", q: "noreply" }[f], id, m, ...(r && { r }) } };
    }, del).catch(e => { gone.delete(key); throw e; });
    draw(); changed(); return amt;
  }
  // 운영자가 지운 내 수다 글과 댓글: 이음을 열 때 하루 한 번, 최근 14일 것 가운데 화면에 없는 것이 정말 지워졌는지 보고 받은 마일리지를 빼요
  // 글이 통째로 지워져서 함께 사라진 댓글은 그대로 둬요
  let looked = false;
  async function lookGone() {
    if (looked || !ready || !M || !posts?.talkOn) return; looked = true;
    const u = uid, box = "ieum-mile-look-" + u, day = dayOf(Date.now()), from = Date.now() - 14 * 864e5; let sum = 0;
    try { if (localStorage.getItem(box) === day) return; } catch (e) {}
    const here = new Set([...posts.talks.map(p => p.id), ...posts.replies.map(p => p.r + ":" + p.id)]), old = d => { const [y, m, n] = d.split("-"); return Date.UTC(y, m - 1, n) < from; };
    const keys = f => Object.entries(M[f] || {}).filter(([d]) => !old(d)).flatMap(([, x]) => Object.keys(x)).filter(k => !here.has(k)).slice(-60);
    const none = async (c, id) => !(await F.getDocFromServer(F.doc(db, c, id))).exists();
    try {
      for (const id of keys("t")) if (await none("lounge", id)) { if (uid !== u) return; sum += await drop("lounge", id); }
      for (const k of keys("q")) { const [r, id] = k.split(":"); if (await none("loungeComments", id) && !await none("lounge", r)) { if (uid !== u) return; sum += await drop("loungeComments", id, null, r); } }
      if (uid === u) localStorage.setItem(box, day);
    } catch (e) { console.warn("mile look", e); }
    if (sum && uid === u) say(`${mn("l")}에서 지워진 글로 받은 이음마일리지 ${num(sum)}이 빠졌어요`, true);
  }

  // ----- 꾸미기 화면 -----
  const $ = s => dlg.querySelector(s);
  const mine = () => look = look || (looks[uid] ? unpack(looks[uid]) : { ...FIRST, name: [...(myName() || "")].slice(0, 8).join("") });
  const packed = () => pack(mine(), M?.own || []);
  function save(now) {
    clearTimeout(saveT); saveT = 0; looks[uid] = packed(); changed();
    const send = () => { saveT = 0; track(F.setDoc)(F.doc(db, "avatars", uid), packed()).catch(e => { console.error(e); say("캐릭터를 저장하지 못했어요. 잠시 뒤 다시 해 주세요."); }); };
    if (now) send(); else saveT = setTimeout(send, 900);
  }
  function open(v) {
    if (!ready || !M) return; view = v || "dress"; tryOn = {}; look = null;
    dlg.innerHTML = `${DEFS}<div class="admbar"><div><h2 id="avT">내 캐릭터</h2><div class="av-pt" aria-live="polite"></div><button type="button" data-x>‹ 이음으로</button></div></div>
      <div class="av-w"><div class="av-nav"><button type="button" data-v="dress">꾸미기</button><button type="button" data-v="earn">이음마일리지</button></div>
      <section class="av-dress" data-s="dress"><div class="av-left"><div class="av-room"></div>
        <div class="av-nm"><label for="avName">이름</label><input id="avName" maxlength="8" autocomplete="off" placeholder="8자까지"><button type="button" class="av-pill" data-sign>이름판</button></div></div>
        <div><div class="av-tabs"></div><div class="av-sw"></div><p class="hint av-tip" style="margin:0 0 10px"></p><div class="av-grid"></div></div></section>
      <section data-s="earn"></section></div>
      <div class="av-buy" hidden><div><p></p><button type="button" class="ghost" data-undo>벗기</button><button type="button" class="pri" data-pay></button></div></div>`;
    $("#avName").value = mine().name;
    $("#avName").oninput = e => { mine().name = [...e.target.value].slice(0, 8).join(""); draw(); save(); };
    if (!dlg.open) dlg.showModal(); draw(); dlg.scrollTop = 0;
  }
  const press = b => `aria-pressed="${!!b}"`;
  function draw() {
    if (!dlg.open || !M) return;
    const o = { ...mine(), ...tryOn }, pt = $(".av-pt");
    pt.innerHTML = `<small>이음마일리지</small>${num(M.b)}`; pt.classList.toggle("minus", M.b < 0);
    dlg.querySelectorAll(".av-nav [data-v]").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === view));
    dlg.querySelectorAll("[data-s]").forEach(s => s.hidden = s.dataset.s !== view);
    view === "dress" ? drawDress(o) : drawEarn();
    const t = Object.entries(tryOn), sum = t.reduce((a, [k, i]) => a + price(k, i), 0), lack = sum - M.b;
    $(".av-buy").hidden = !t.length || view !== "dress";
    $(".av-buy p").innerHTML = `${t.map(([k, i]) => item(k, i).n).join(", ")}<br><b>${num(sum)}</b>${lack > 0 ? ` (${num(lack)} 모자라요)` : ""}`;
    $("[data-pay]").textContent = paying ? "사는 중…" : lack > 0 ? "모으는 법 보기" : "사기"; $("[data-pay]").disabled = paying;
  }
  function drawDress(o) {
    $(".av-room").innerHTML = backdrop(o.stage) + avatar(o, { label: "내 캐릭터" });
    $("[data-sign]").setAttribute("aria-pressed", !!o.sign);
    const tabs = $(".av-tabs"), sx = tabs.scrollLeft;
    tabs.innerHTML = Object.entries(CAT).map(([k, c]) => `<button type="button" class="av-pill" data-tab="${k}" ${press(k === tab)}>${c[0]}</button>`).join(""); tabs.scrollLeft = sx;
    const sw = tab === "hair" ? "hc" : ["face", "shape", "ear", "nose"].includes(tab) ? "skin" : tab === "top" && item("top", o.top).c ? "tc" : "";
    $(".av-sw").hidden = !sw;
    $(".av-sw").innerHTML = sw ? COLOR[sw][1].map((c, i) => `<button type="button" style="--c:${c}" data-c="${sw}:${i}" aria-label="${COLOR[sw][0]} ${i + 1}" ${press(o[sw] === i)}></button>`).join("") : "";
    const shut = ["joy", "sing", "star"].includes(o.face), skirt = item("top", o.top).skirt;
    const tip = tab === "bot" && skirt ? "지금 입은 옷은 치마까지 한 벌이라 바지가 안 보여요. 다른 옷으로 갈아입으면 보여요."
      : tab === "ey" && shut ? "지금 표정은 눈을 감거나 별눈이에요. 눈을 고르면 표정이 '방긋'으로 바뀌어요."
      : tab === "ear" && (o.hair === "bob" || o.hat === "phones") ? "지금 머리나 헤드폰이 귀를 가려요. 다른 것으로 바꾸면 보여요." : "";
    $(".av-tip").textContent = tip; $(".av-tip").hidden = !tip;
    $(".av-grid").innerHTML = Object.entries(CAT[tab][1]).map(([k, m]) => {
      const l = { ...o, [tab]: k }; // 고르는 것이 잘 보이게 다른 것은 잠깐 벗겨요
      if (["hair", "shape", "ear"].includes(tab)) l.hat = "no";
      if (tab === "ey") { l.face = "smile"; l.eye = "no"; } if (tab === "nose") l.eye = "no";
      if (tab === "shape" || tab === "ear") { l.eye = "no"; l.hair = "neat"; }
      if (tab !== "spk") l.spk = "no"; if (tab !== "pal") l.pal = "no"; if (!["inst", "spk", "pal"].includes(tab)) l.inst = "no";
      if (tab === "bot" && skirt) l.top = "hood";
      const own = owned(M.own, tab, k);
      return `<button type="button" class="av-it" data-i="${k}" ${press(o[tab] === k)}><span class="th">${tab === "stage" ? backdrop(k) : avatar(l, { box: CAT[tab][2] })}</span><b>${m.n}</b><i class="${own ? "own" : ""}">${!m.p ? "무료" : own ? "내 것" : num(m.p)}</i></button>`;
    }).join("");
  }
  function drawEarn() {
    const c = C(), m = monOf(Date.now()), mo = m.split("-")[1], done = (M.g[m] || []).includes(today());
    const card = (n, amt, max, unit, used, d, b, to, w = mo + "월에") => amt && max ? `<div><strong>${n}</strong><em>+${num(amt)}</em><p>${d}</p><div class="av-bar"><u style="width:${Math.min(100, used / max * 100)}%"></u></div><p>${w} ${used} / ${max}${unit}</p><button type="button" class="ghost" data-go-to="${to}">${b}</button></div>` : "";
    const title = key => { const [a, b] = key.split(":"), s = posts?.names?.[b || a]; return s ? esc(s) : "지워진 곡"; };
    // 댓글과 반응은 날마다 적혀 있어서 달마다 모아 보여요
    const rows = [], by = {}, add = (d, f, v) => { const k = d.split("-").slice(0, 2).join("-"), x = by[k] = by[k] || { c: [0, 0], e: [0, 0], t: [0, 0], q: [0, 0] }; x[f][0]++; x[f][1] += v; };
    for (const f of ["c", "t", "q"]) Object.entries(M[f] || {}).forEach(([d, x]) => Object.values(x).forEach(v => add(d, f, v))); Object.values(M.e).forEach(([d, v]) => add(d, "e", v));
    for (const k of [...new Set([...Object.keys(M.s), ...Object.keys(M.r), ...Object.keys(M.g), ...Object.keys(by)])].sort((a, b) => { const [y, n] = a.split("-"), [z, k] = b.split("-"); return z - y || k - n; })) {
      const [y, n] = k.split("-"), g = (M.g[k] || []).length, w = `${y}년 ${n}월`;
      Object.entries(M.s[k] || {}).forEach(([key, v]) => rows.push([`${w} · 곡 ${title(key)}`, v]));
      Object.values(M.r[k] || {}).forEach(v => rows.push([`${w} · 후기`, v]));
      if (by[k]?.t[0]) rows.push([`${w} · 수다 글 ${by[k].t[0]}개`, by[k].t[1]]);
      if (by[k]?.q[0]) rows.push([`${w} · 수다 댓글 ${by[k].q[0]}개`, by[k].q[1]]);
      if (by[k]?.c[0]) rows.push([`${w} · 후기 댓글 ${by[k].c[0]}개`, by[k].c[1]]);
      if (by[k]?.e[0]) rows.push([`${w} · 반응 ${by[k].e[0]}번`, by[k].e[1]]);
      if (g) rows.push([`${w} · 게임한 날 ${g}일`, ""]);
    }
    const spent = M.own.map(x => { const [k, i, p] = x.split(":"); return [`산 물건 · ${CAT[k]?.[1][i]?.n || "없어진 물건"}`, -p]; }).reverse();
    const li = ([t, v]) => `<li><span>${t}</span><strong>${v === "" ? "" : (v > 0 ? "+" : "") + num(v)}</strong></li>`;
    $("[data-s=earn]").innerHTML = `<div class="av-earn">
      ${card("수다에 글 쓰기", c.talk, c.talkMax, "개", count("t", dayOf(Date.now())), `${esc(mn("l"))}에 ${TALK_MIN}자 이상 쓴 글이 하루에 ${c.talkMax}개까지 쌓여요.`, "글 쓰러 가기", "talk", "오늘")}
      ${card("수다에 댓글 달기", c.reply, c.replyMax, "개", count("q", dayOf(Date.now())), `다른 회원의 글에 ${REPLY_MIN}자 이상 단 댓글이 하루에 ${c.replyMax}개까지 쌓여요.`, "댓글 달러 가기", "talk", "오늘")}
      ${card("곡 올리기", c.song, c.songMax, "곡", count("s", m), `1부와 2부를 합쳐 한 달에 ${c.songMax}곡까지 쌓여요.`, "곡 올리러 가기", "song")}
      ${!reviews ? "" : card("후기 쓰기", c.review, c.reviewMax, "번", count("r", m), `한 달에 ${c.reviewMax}번, ${REVIEW_MIN}자 이상 쓴 후기에 쌓여요.`, "후기 쓰러 가기", "review")}
      ${card("게임하기", c.game, c.gameMax, "일", count("g", m), `아무 게임이나 하루에 한 번, 한 달에 ${c.gameMax}일까지 쌓여요.`, done ? "오늘은 받았어요. 그래도 한판?" : esc(mn("g")) + " 가기", "game")}
      ${!reviews ? "" : card("댓글 달기", c.comment, c.commentMax, "개", count("c", dayOf(Date.now())), `다른 회원의 후기에 단 댓글이 하루에 ${c.commentMax}개까지 쌓여요.`, "댓글 달러 가기", "review", "오늘")}
      ${!reviews ? "" : card("반응 남기기", c.react, c.reactMax, "번", M.ed.d === dayOf(Date.now()) ? M.ed.n : 0, `다른 회원의 후기에 한 번씩, 하루에 ${c.reactMax}번까지 쌓여요.`, "반응하러 가기", "review", "오늘")}</div>
      <div class="av-two"><div><h3>내 기록</h3><ul class="av-list">${[...rows, ...spent].map(li).join("") || `<li><span>아직 기록이 없어요. ${esc(mn("l"))}에 한마디 남겨 보세요!</span></li>`}</ul></div>
      <div><h3>지우면 이렇게 돼요</h3><ul class="av-list av-rule">
        <li><b>내가 올린 곡이나 글, 댓글을 지우${reviews ? "거나 반응을 빼" : ""}면</b>받은 마일리지가 다시 사라져요.</li>
        <li><b>운영자가 내 수다 글이나 댓글을 지워도</b>받은 마일리지가 사라져요.</li>
        <li><b>이미 다 썼다면</b>산 물건은 그대로 두고 마일리지가 마이너스가 돼요. 다시 모을 때까지 새로 살 수 없어요.</li>
        <li><b>다른 회원이 내 곡이나, 내가 댓글 단 글을 지우면</b>마일리지는 그대로예요.</li>
        <li><b>지운 곡을 운영자가 되살리면</b>사라졌던 마일리지도 돌아와요.</li></ul></div></div>`;
  }
  // 입어 본 것을 하나씩 사요. 중간에 끊겨도 산 것까지는 남아요
  async function pay() {
    const t = Object.entries(tryOn), sum = t.reduce((a, [k, i]) => a + price(k, i), 0);
    if (sum > M.b) { view = "earn"; draw(); dlg.scrollTop = 0; return; }
    paying = true; draw(); const u = uid; let got = 0;
    try {
      for (const [k, i] of t) {
        await write(now => owned(now.own, k, i) ? null : { b: now.b - price(k, i), own: [...now.own, tag(k, i)], op: { k: "buy" } });
        if (uid !== u) return;
        mine()[k] = i; delete tryOn[k]; got++;
      }
      say("✓ 샀어요. 이제 언제든 입을 수 있어요", true);
    } catch (e) { console.error(e); if (uid === u) say(got ? "다 사지는 못했어요. 산 것까지는 내 것이에요. 잠시 뒤 다시 해 주세요." : "사지 못했어요. 마일리지는 그대로예요. 잠시 뒤 다시 해 주세요."); }
    if (uid !== u) return;
    paying = false; if (got) save(true); draw();
  }
  dlg.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b || paying) return; const d = b.dataset;
    if ("x" in d) return dlg.close();
    if (d.goTo) { dlg.close(); return go(d.goTo); }
    if ("pay" in d) return pay();
    if (d.v) { view = d.v; dlg.scrollTop = 0; }
    else if (d.tab) tab = d.tab;
    else if (d.c) { const [k, i] = d.c.split(":"); mine()[k] = +i; save(); }
    else if ("sign" in d) { mine().sign = mine().sign ? 0 : 1; save(); }
    else if ("undo" in d) tryOn = {};
    else if (d.i) {
      if (tab === "ey" && ["joy", "sing", "star"].includes(mine().face)) { mine().face = "smile"; save(); }
      if (owned(M.own, tab, d.i)) { mine()[tab] = d.i; delete tryOn[tab]; save(); }
      else if (tryOn[tab] === d.i) delete tryOn[tab]; else tryOn[tab] = d.i;
    } else return;
    draw();
    const sel = d.i ? `[data-i="${d.i}"]` : d.tab ? `[data-tab="${d.tab}"]` : d.c ? `[data-c="${d.c}"]` : "";
    if (sel) $(sel)?.focus({ preventScroll: true });
  });
  dlg.addEventListener("close", () => { if (uid && saveT) save(true); });
  // 게임 화면(같은 주소의 다른 창이나 안쪽 창)에서 한 판 끝냈다고 적어 두면 여기서 받아요
  addEventListener("storage", e => { if (e.key === PLAYED && e.newValue) sync(); });
  addEventListener("pageshow", () => sync()); document.addEventListener("visibilitychange", () => { if (!document.hidden) sync(); });

  watchFaces(u => looks[u], nm); // 얼굴을 누르면 크게 보기
  return {
    start, stop, open, drop, reacted, unreact,
    ready: () => ready && !!M, balance: () => num(M?.b ?? 0), rates: C, ratesReady: () => ready && !!cfg,
    paid: (c, id, r) => !!find(F1(c), keyOf(c, id, r)), paidReact: id => !!M?.e[id],
    face: (u, size, plain) => looks[u] ? whoFace(faceImg(looks[u], size), u, nm(u), plain || u === uid) : "", // plain: 단추 안에 넣는 얼굴
    // 지금 올라와 있는 내 글: songs [{c, id, at}], reviews [{id, at, x}], comments [{id, at}] (다른 회원의 후기에 쓴 것), talks [{id, at, x}] 수다 글, replies [{id, r, at, x}] 다른 회원의 수다 글 r 에 단 댓글, talkOn 수다를 읽었는지, names {id: 제목}
    posts(p) {
      posts = p; const has = new Set([...p.songs.map(s => s.c + ":" + s.id), ...p.reviews.map(r => r.id), ...p.comments.map(x => x.id), ...p.talks.map(x => x.id), ...p.replies.map(x => x.r + ":" + x.id)]);
      for (const k of [...gone, ...bad]) if (!has.has(k) && k !== "gift" && k !== "game") { gone.delete(k); bad.delete(k); } // 목록에서 사라졌으면 되살아났을 때 다시 받아요
      sync(); lookGone();
    }
  };
}
