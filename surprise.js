// 깜짝 합주와 곡 상자(화면 이름은 "쉿! 깜짝 합주"): 연주할 수 있는 곡의 파트를 채우면, 두 분만 모여도 익명 대화방이 저절로 열려요. 몇 월 오픈마이크에 할지, 빈자리가 있어도 이대로 할지는 대화방에서 골라요
// 오픈마이크 날 저녁 7시까지 누구인지 서로 몰라요. 회원이 읽는 자리에는 누구인지 적지 않아서, 화면이 아니라 보안 규칙이 가려 줘요
// crew/{곡} { t 제목, a 가수, need 필요한 파트들, f { 자리: 채워진 때 }, v? { 자리: 다른 악기로 채웠을 때 그 악기 }, x? [회원이 더한 자리들], at, o? 대화방이 열린 때, m? 고른 달, g? 빈자리가 있어도 이대로 하기로 했는지, s? 밝혀진 뒤의 2부 곡 } 회원 모두가 읽어요. 곡 이름은 songId 로 만들어서 띄어쓰기만 다른 곡이 또 생기지 않아요
// crew/{곡}/seat/{파트} { u 회원, i 자리 표, at } 본인과 운영자만, 밝혀지는 때부터는 모두 읽어요. 파트마다 한 분이에요
// crewMe/{회원}/in/{곡} { k 내 자리, v? 내 악기, i 자리 표 } 본인만 읽어요. crew 의 f, seat 과 늘 함께 바뀌어야 규칙이 받아 줘요
// crew/{곡}/say/{글} { k 쓴 분의 악기, i 자리 표, x, ts, ed? } 익명 대화방. 그 곡에 자리가 있는 분들만 읽어요. 운영자도 못 읽어요
// 자리 표(i)는 앉을 때마다 새로 만드는 아무 글자예요. 빠진 분과 새로 온 분이 같은 파트여도 글이 섞이지 않아요
// 밝혀지는 때는 저장하지 않고 고른 달(m)의 오픈마이크 날로 계산해요. 날짜가 바뀌면 저절로 따라가고, 회원이 앞당길 수 없어요. 규칙에도 같은 계산이 있어요

const KST = 9 * 36e5, DAY = 864e5, FEW = 3, SHOW = 19; // SHOW: 오픈마이크 날 몇 시에 누구인지 밝혀지는지. 바꾸면 보안 규칙의 crewShow 도 함께 바꿔요
// 상자에 미리 넣어 둔 추천곡 [제목, 가수]. 자리는 모두 보컬, 기타, 베이스, 건반, 드럼이고 다른 악기는 "악기 더하기"로 들어와요. 저장소에는 없고, 누가 첫 파트를 채우면 그때 crew 에 생겨요. 곡을 더하려면 한 줄 더 적어요
const BAND = ["보컬", "기타", "베이스", "건반", "드럼"];
export const SONGS = [
  ["Drowning", "WOODZ"], ["어쩌다 마주친 그대", "송골매"], ["예뻤어", "DAY6"], ["Don't Look Back In Anger", "Oasis"],
  ["나는 나비", "YB"], ["Yellow", "Coldplay"],
  ["고백", "델리스파이스"], ["사랑의 병원으로 놀러 오세요", "자우림"], ["난 유쾌한 당신의 공주를 꿈꾼다", "아일랜드시티"], ["거짓말", "뷰렛"], ["박하사탕", "YB"], ["팬이야", "자우림"], ["나에게로 떠나는 여행", "버즈"], ["시작", "박기영"],
  ["스물다섯, 스물하나", "자우림"], ["너의 의미", "아이유"]
];
// 자리마다 대신할 수 있는 악기. 목록에 없는 것은 직접 적어요. 꼭 필요한 자리 말고 악기를 더하면(NEW) 그 분의 자리가 하나 더 생겨요. 대화방이 열린 뒤에도 더할 수 있어요. 자리는 여덟까지예요 (규칙이 한 번에 확인할 수 있는 수)
const ALT = { 보컬: ["오카리나", "하모니카", "바이올린", "클라리넷", "플루트"], 기타: ["통기타", "일렉기타", "우쿨렐레"], 베이스: ["콘트라베이스", "첼로"], 드럼: ["카혼", "젬베", "탬버린", "쉐이커"], 건반: ["멜로디언"] }, NEW = "+ 악기 더하기", MORE1 = ["바이올린", "하모니카", "오카리나", "클라리넷", "플루트", "카혼", "건반", "첼로"], MAX = 8;
// 띄어쓰기, 문장 부호, 대소문자, 괄호 안의 글을 뺀 이름. 괄호뿐이면 괄호 안을 써요
const bare = x => x.normalize("NFKC").replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();
export const key = x => bare(x.normalize("NFKC").replace(/[([][^)\]]*[)\]]/g, "")) || bare(x);
export const songId = (t, a) => `${key(t)}~${key(a)}`.slice(0, 118);
// 한 글자만 다른지 (빠지거나, 더 있거나, 바뀐 것)
const near = (a, b) => { if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i); };
// 제목과 가수를 바꿔 적었는지
const swap = (t, a, s) => !!key(a) && key(t) === key(s.a) && key(a) === key(s.t);
// 상자에서 같은 곡일지도 모르는 것: 제목이 같거나, 한쪽이 다른 쪽을 품거나(세 글자부터), 한 글자만 다르거나(네 글자부터)
export const alike = (t, l, a = "") => { const k = key(t); return k ? l.filter(s => { const o = key(s.t), n = Math.min(k.length, o.length); return k === o || swap(t, a, s) || (n > 2 && (k.includes(o) || o.includes(k))) || (n > 3 && near(k, o)); }) : []; };

const CSS = `
#sj{margin:0 0 14px}#sjLow{margin:28px 0 14px}#sj:empty,#sjLow:empty{display:none}.sj{background:var(--card);border:1.5px solid var(--acc);border-radius:18px;padding:16px;display:grid;gap:12px;margin:0}.sj>*{margin:0}.sj .cast{margin:0;border-radius:14px}
.sjh{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}.sjh h3{margin:0;font:400 23px/1.25 "Black Han Sans","Noto Sans KR",sans-serif}.sjh p{margin:2px 0 0;font-size:15px;color:var(--mute)}.sjf{flex:none;padding:0 10px;font-size:14px;color:var(--mute);text-decoration:underline}
.sjs{text-align:center;font-size:21px;font-weight:700;line-height:1.35}.sjs small{display:block;font-size:15px;font-weight:400;color:var(--mute)}.sjw{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}.sjw span{display:inline-flex;align-items:center;gap:6px;border:1.5px solid var(--pc);border-radius:99px;padding:4px 12px;font-size:15px}.sjw b{color:var(--pc)}
.sj .hint{text-align:center;font-size:15px}.sj>.pri,.sj>.ghost{width:100%;min-height:50px;font-size:17px}.sj .pick label{position:relative;min-height:44px;font-size:16px}.sj .pick input{position:absolute;inset:0;width:100%;height:100%;min-height:0;margin:0;opacity:0;cursor:pointer}.sj .pick label:has(:checked)::before{content:"✓"}.sj .pick label:has(:focus-visible){outline:3px solid var(--acc);outline-offset:2px}
.sj1{display:flex;align-items:center;justify-content:space-between;gap:10px;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:4px 6px 4px 14px;font-size:15px}.sj1 .ghost{flex:none;min-height:44px}.sj1 span{color:var(--mute)}.sj1 b{color:var(--ink)}
.sj .fl{display:grid;gap:4px;font-weight:700}.sj .fl input{font-weight:400;width:100%}.sjq{font-weight:700}.sjhit{background:var(--bg);border-radius:12px;padding:12px;display:grid;gap:8px}.sjhit:empty{display:none}.sjhit p{margin:0}.sjhit .ghost{min-height:44px;width:100%}.sjerr{font-weight:700;color:var(--acc)}
.sjb{border:1px solid var(--line);border-radius:14px;padding:14px;display:grid;gap:10px}.sjb>*{margin:0}.sjb h4{font-size:19px;line-height:1.35}.sjb h4 small{font-weight:400;font-size:15px;color:var(--mute)}.sjb .ghost,.sjb .pri{min-height:46px;width:100%}.sjb p{font-size:16px}.sjb p.one{font-weight:700;font-size:17px}.sjnew{display:inline-block;background:var(--acc);color:var(--card);font-size:13px;font-weight:700;border-radius:99px;padding:1px 9px;margin-right:6px;vertical-align:2px}
.sjp{display:flex;flex-wrap:wrap;gap:6px}.sjp i{font-style:normal;font-size:15px;font-weight:700;border:1.5px solid var(--pc);background:var(--pc);color:#fff;border-radius:99px;padding:2px 12px}.sjp i.no{background:none;border-style:dashed;color:var(--pc)}
.sjwho{text-align:center;font-weight:700}#sjTalk .msgs p{margin:0}.sjg{display:grid;gap:8px;border:1px solid var(--line);border-radius:14px;padding:12px}.sjg p{margin:0}
.sjm{display:flex;flex-wrap:wrap;gap:8px}.sjm button{min-height:44px;flex:1 1 90px;white-space:nowrap}.sjm [aria-pressed=true]{background:var(--ink);color:var(--card);border-color:var(--ink)}.sj .pick input[type=radio]{appearance:none}.sjo{display:flex;width:100%;min-height:44px;padding:0;background:none;color:inherit;font:inherit;text-align:left;align-items:center;justify-content:space-between;gap:10px}.sjo em{flex:none;font-style:normal;font-size:14px;font-weight:400;color:var(--mute);text-decoration:underline}.sj .cast{cursor:pointer}
#sjBig{width:100%;height:100%;height:100dvh;max-width:none;max-height:none;border-radius:0;background:#11162e;color:#fff;word-break:keep-all;overflow-wrap:break-word;overscroll-behavior:contain;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}#sjBig[open]{display:flex;flex-direction:column}#sjBig .lvst{background:radial-gradient(60% 44% at 50% 100%,#4a5aa8,transparent),linear-gradient(#141a3c,#26336e)}#sjBig .lvt h2{font:400 clamp(34px,min(12vw,12vh),96px)/1.12 "Black Han Sans","Noto Sans KR",sans-serif;margin:0;text-wrap:balance}#sjBig .lvt h2.lg{font-size:clamp(30px,min(9vw,10vh),80px)}#sjBig .lvt h2.xl{font-size:clamp(26px,min(7vw,8vh),64px)}#sjBig .lvt h2:focus{outline:none}#sjBig :focus-visible{outline-color:#ffd24d}#sjBig .lvt p{text-wrap:balance}#sjBig .lvt p+p{font-size:clamp(17px,min(4.6vw,4vh),26px);color:#d5dbf5;margin-top:10px}#sjBig .lvf{grid-template-columns:1fr}#sjBig .lvf button{min-height:56px;font-size:18px}
.sja{position:relative;display:block}.sja::after{content:"?";position:absolute;left:0;right:0;top:20%;text-align:center;font:400 calc(var(--p)*.24)/1 "Black Han Sans","Noto Sans KR",sans-serif;color:#16171c}.sja img{filter:brightness(0) invert(.88) drop-shadow(0 0 9px #ffd24d99)}.sje{display:block;opacity:.32}.sje img{filter:brightness(0) invert(.7)}#sjBig .lvp b{font-size:clamp(12px,calc(var(--p)*.13),22px);padding:0 .4em}#sjBig .lvp i:has(.sje) b{background:none;border:1.5px dashed #aab4da;color:#d5dbf5}#sjTalk .msgs .sys{text-align:center;color:var(--mute);font-size:14px}`;

// cast(회원들, 파트들): 캐릭터 무대, shades(파트들), veil(파트들, 내 파트): 그림자 무대, song(id): 2부에 있는 곡, chat(곡), month(): 지금 모집하는 달, months(): 앞으로의 달 셋, last(달): 그달 오픈마이크 날, names(): 이름이 있는 회원들
// look: 크게 보는 무대에 쓰는 그림. { on(): 그릴 수 있는지, stand(회원, 파트), shade(파트), stage({ name, lines, pics }) }
// box: 2부 맨 위 자리, low: 곡 목록 아래 자리, adm: { box, sum, body } 관리자 화면 자리, outCrew: 자리에서 빠지기(bye.js), outBox: 예전 상자에서 빼기(bye.js)
export function createSurprise({ F, db, esc, track, say, nm, parts, pc, cast, shades, veil, look, tell: ring, seats: told, song, chat, month, months, last, names, needName, isAdmin, outCrew, outBox, box, low, adm, changed }) {
  const { doc, collection, onSnapshot, serverTimestamp } = F, put = track(F.runTransaction), upd = track(F.updateDoc);
  let me = null, un = [], mine, real, songs, unSay = {}, says = {}, talk = null, form = null, must = false, more = false, who = null, armed = "", armedAt = 0, busy = false, enter = "", hello = false;
  document.head.append(Object.assign(document.createElement("style"), { textContent: CSS }));
  const ms = t => t?.toMillis?.() ?? Date.now(), fail = e => { console.error(e); say("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."); };
  const day = t => { const d = new Date(t + KST); return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`; }, cnt = n => ({ 3: "세", 4: "네", 1: "한", 2: "두", 5: "다섯", 6: "여섯", 7: "일곱", 8: "여덟" })[n];
  const showAt = m => Date.parse(last(m)) - KST + SHOW * 36e5, openOn = m => day(showAt(m));
  const clock = m => `${openOn(m)} ${SHOW < 12 ? "아침" : SHOW < 18 ? "낮" : "저녁"} ${SHOW % 12 || 12}시`; // "1월 22일 저녁 7시"
  const rows = s => s.docs.map(d => ({ ...d.data({ serverTimestamps: "estimate" }), id: d.id }));
  const gap = s => s.need.filter(k => !s.f[k]), my = s => mine[s.id]?.k, lab = (s, k) => s.v?.[k] || k, on = s => s.need.filter(k => s.f[k]), labs = s => on(s).map(k => lab(s, k)), done = s => on(s).length > 1 && (!!s.g || !gap(s).length), // on: 채워진 자리들, labs: 그 자리의 악기들, done: 이대로 공연할 수 있는지
    full = (s, k) => lab(s, k) === k ? k : `${lab(s, k)} (${k} 자리)`, past = s => !!s.m && Date.now() >= showAt(s.m), due = s => !s.s && past(s) && done(s);
  const read = k => { try { return JSON.parse(localStorage.getItem(k + me)) || {}; } catch (e) { return {}; } }, note = (k, id, v) => { const x = read(k); if (v) x[id] = v; else delete x[id]; try { localStorage.setItem(k + me, JSON.stringify(x)); } catch (e) {} };
  const FOLD = "om-sjf-", SEEN = "om-sjr-";

  // 쉿! 깜짝 합주는 깜짝 이벤트라서 늘 접힌 채로 시작해요. since: 지난번에 펼쳐 본 때. 그 뒤에 들어온 곡이 새 곡이에요
  let opened = false, since = 0;
  const seenBox = v => { const k = "om-sjb-" + me; try { if (v) localStorage.setItem(k, v); return Number(localStorage.getItem(k)) || 0; } catch (e) { return 0; } }, unfold = () => { if (!opened) { opened = true; seenBox(Date.now()); } };
  function start(u) {
    stop(); me = u; since = seenBox() || seenBox(Date.now()); const off = e => { if (e.code !== "permission-denied") console.error(e); };
    un = [onSnapshot(collection(db, "crew"), s => { real = rows(s); fillBox(); go(); }, off), // 규칙을 게시하기 전에는 songs 가 undefined 로 남아서 아무것도 안 보여요
      onSnapshot(collection(db, "crewMe", u, "in"), s => { mine = Object.fromEntries(rows(s).map(x => [x.id, x])); go(); }, off)];
    move(u);
  }
  function stop() { un.forEach(f => f()); un = []; for (const k in unSay) { unSay[k](); delete unSay[k]; } if (dlg.open) dlg.close(); if (bigD.open) bigD.close(); says = {}; me = talk = form = who = null; mine = real = songs = undefined; more = opened = hello = false; enter = armed = ""; clearTimeout(showT); [box, low].forEach(b => { b.innerHTML = ""; b._h = null; }); adm.box.hidden = true; adm.body.innerHTML = ""; adm.body._h = null; }
  // 저장된 곡에, 아직 아무도 안 채운 미리 넣어 둔 추천곡을 더해요
  const fillBox = () => { songs = [...real, ...SONGS.map(([t, a]) => ({ id: songId(t, a), t, a, need: BAND, f: {}, seed: true, at: { toMillis: () => 0 } })).filter(x => !real.some(s => s.id === x.id))]; };
  const ready = () => !!mine && !!songs, redo = () => { must = true; changed(); };
  // 내 자리가 있는, 대화방이 열린 곡들. 먼저 할 것부터
  const rooms = () => (real || []).filter(s => s.o && mine[s.id]).sort((a, b) => (a.m || "9") < (b.m || "9") ? -1 : (a.m || "9") > (b.m || "9") ? 1 : ms(a.o) - ms(b.o));
  function go() {
    if (!ready()) return; const l = rooms(), has = new Set(l.map(s => s.id)); told?.(Object.keys(mine).sort());
    for (const k in unSay) if (!has.has(k)) { unSay[k](); delete unSay[k]; delete says[k]; if (talk === k) dlg.close(); }
    for (const { id: k } of l) if (!unSay[k]) unSay[k] = onSnapshot(F.query(collection(db, "crew", k, "say"), F.orderBy("ts"), F.limitToLast(300)), s => { says[k] = rows(s); if (talk === k) { note(SEEN, k, Date.now()); drawTalk(); } changed(); }, e => { console.error(e); unSay[k]?.(); delete unSay[k]; });
    if (talk) drawTalk(); if (enter && has.has(enter)) { const id = enter; enter = ""; openTalk(id); if (hello) { hello = false; write(id, hi(mine[id].v || mine[id].k) + (gap(l.find(s => s.id === id)).length ? "" : ". 파트가 다 모였어요!")).catch(fail); } }
    changed();
  }
  const hi = k => `👋 ${k} 함께할게요`; // 열린 대화방에 들어오면 저절로 남는 첫 글
  // 지난번에 모두 빠져서 사라진 대화방의 글은 이번 대화방에 섞지 않아요
  const talks = s => (says[s.id] || []).filter(x => ms(x.ts) >= ms(s.o)), unread = s => { const t = read(SEEN)[s.id] || 0; return talks(s).filter(x => x.i !== mine[s.id]?.i && ms(x.ts) > t); };
  // 예전 상자(box, boxWho)에 채워 둔 파트를 새 자리로 옮겨요. 본인만 옮길 수 있어서 이음을 열 때 스스로 해요
  async function move(u) {
    try {
      for (const d of (await F.getDocsFromServer(F.query(collection(db, "boxWho"), F.where("u", "==", u)))).docs) {
        const w = { ...d.data(), id: d.id }, o = (await F.getDoc(doc(db, "box", w.b))).data(); if (me !== u) return; let done = !o;
        for (const k of done ? [] : w.p) { const x = await claim(w.b, k, { t: o.t, a: o.a, need: o.need }); if (x !== "taken") { done = true; if (x === "open") ring?.("jam", w.b); break; } }
        await outBox(F, db, w); if (!done) say(`${o.t}의 ${w.p.join(", ")} 파트는 그사이 다른 분이 채웠어요`);
      }
    } catch (e) { if (e.code !== "permission-denied") console.warn(e); } // 새 규칙을 게시하기 전이면 그대로 두고 다음에 열 때 다시 해요
  }

  // ----- 자리에 앉기, 빠지기, 밝히기 -----
  // 한 곡에 한 파트씩. 두 번째 분이 앉으면 대화방이 열린 때(o)를 함께 적어요
  // v: 그 자리를 다른 악기로 할 때. k 가 없던 자리면 자리를 하나 더하면서 앉아요
  const claim = (id, k, x, v) => F.runTransaction(db, async tx => {
    const at = doc(db, "crew", id), in1 = doc(db, "crewMe", me, "in", id), s = (await tx.get(at)).data(); if ((await tx.get(in1)).exists()) return "mine";
    if (s?.s || s?.f[k] || (s && due(s))) return "taken"; if (!s && !x) return "gone"; const need = s ? s.need : x.need; const add = !need.includes(k); if (add && need.length >= MAX) return "many"; if (v === k) v = "";
    const i = [...crypto.getRandomValues(new Uint8Array(9))].map(n => n.toString(36).padStart(2, "0")).join(""), now = serverTimestamp(), P = (a, b) => new F.FieldPath(a, b), alone = !s || !on(s).length, first = !alone && !s.o;
    if (s) tx.update(at, P("f", k), now, ...(v ? [P("v", k), v] : []), ...(add ? ["need", [...need, k], "x", [...(s.x || []), k]] : []), ...(first ? ["o", now] : []), ...(past(s) ? ["m", F.deleteField()] : [])); else tx.set(at, { ...x, ...(add && { need: [...need, k], x: [k] }), ...(v && { v: { [k]: v } }), f: { [k]: now }, at: now }); // 지나간 달은 지워야 앉자마자 밝혀지지 않아요
    tx.set(doc(db, "crew", id, "seat", k), { u: me, i, at: now }); tx.set(in1, { k, i, ...(v && { v }) }); return alone ? "ok" : first ? "open" : "in"; // ok: 첫 자리, open: 대화방이 막 열림, in: 이미 열린 대화방에 들어감
  });
  // 밝혀지는 때가 되면 맨 먼저 이음을 연 분의 앱이 2부에 진짜 이름으로 곡을 올려요
  async function reveal(s) {
    const ref = doc(collection(db, "songs")), at = doc(db, "crew", s.id);
    try {
      const w = await Promise.all(on(s).map(async k => (await F.getDocFromServer(doc(at, "seat", k))).data()?.u)); if (!w.every(u => u && names()[u])) return; const l = [...new Set(labs(s))];
      const ok = await F.runTransaction(db, async tx => { const x = (await tx.get(at)).data(); if (!x || x.s) return false; tx.set(ref, { m: s.m, a: s.a, t: s.t, by: me, parts: Object.fromEntries(l.map(k => [k, w.filter((u, i) => labs(s)[i] === k)])), order: l, link: "", ref: "", at: serverTimestamp() }); tx.update(at, { s: ref.id }); return true; });
      if (ok) ring?.("open", s.id);
    } catch (e) { console.warn(e); } // 그사이 다른 분이 먼저 올렸을 수도 있어요. 다음에 열 때 다시 봐요
  }
  // 공연을 했는지는 앱이 알 수 없어서, 공연 다음 날부터 카드에서 물어봐요. 못 했으면 2부의 곡과 함께 다음 오픈마이크로 옮겨요
  const nextM = s => months().find(m => m > s.m && showAt(m) > Date.now());
  const later = s => { const m = nextM(s), w = F.writeBatch(db); w.update(doc(db, "songs", s.s), { m }); w.update(doc(db, "crew", s.id), { m }); return w.commit().then(() => m); };
  // 해체하기: 공연 다음 날부터 함께한 분 누구나. 공연할 때까지는 해체하지 않아요. 2부의 곡은 그대로 두고, 자리를 모두 비워서 상자에서 새로 모일 수 있게 해요. 익명 대화도 지워요
  const over = s => !!s.s && Date.now() >= showAt(s.m) + (24 - SHOW) * 36e5;
  async function part(s) {
    const at = doc(db, "crew", s.id), l = await Promise.all(s.need.map(async k => [k, (await F.getDocFromServer(doc(at, "seat", k))).data()?.u])), all = (await F.getDocs(collection(at, "say"))).docs;
    for (let i = 0; i < all.length; i += 400) { const w = F.writeBatch(db); all.slice(i, i + 400).forEach(d => w.delete(d.ref)); await w.commit(); }
    const w = F.writeBatch(db), no = F.deleteField(); for (const [k, u] of l) if (u) { w.delete(doc(at, "seat", k)); w.delete(doc(db, "crewMe", u, "in", s.id)); }
    w.update(at, { f: {}, need: s.need.filter(k => !s.x?.includes(k)), v: no, x: no, o: no, m: no, g: no, s: no }); await w.commit();
  }
  // 몇 월에 할지 정하지 않은 대화방이 2주 동안 조용하면 해체해요. 함께한 분들의 앱이 이음을 열 때 저마다 자기 자리에서 빠져요. 달을 정했으면 공연할 때까지 그대로 둬요
  const idle = s => !s.s && !due(s) && (!s.m || past(s)), quiet = (s, l) => Math.max(ms(s.o), ...Object.values(s.f).map(ms), ...l.map(x => ms(x.ts))) < Date.now() - 14 * DAY;
  async function fade(s) {
    const l = rows(await F.getDocsFromServer(F.query(collection(db, "crew", s.id, "say"), F.orderBy("ts"), F.limitToLast(1)))); if (!quiet(s, l)) return;
    await outCrew(F, db, me, s.id); say(`${s.t} 대화방은 2주 동안 조용해서 해체했어요. 쉿! 깜짝 합주에서 다시 모일 수 있어요`, true);
  }
  let showT; const showed = new Set();
  function watchShow() {
    clearTimeout(showT); if (!me || !ready()) return;
    real.filter(s => due(s) && !showed.has(s.id + s.m)).forEach(s => { showed.add(s.id + s.m); reveal(s); });
    rooms().filter(s => idle(s) && says[s.id] && quiet(s, says[s.id]) && !showed.has("q" + s.id)).forEach(s => { showed.add("q" + s.id); fade(s).catch(() => new Promise(r => setTimeout(r, 1500)).then(() => fade(s))).catch(e => console.warn(e)); }); // 두 분이 같은 때에 빠지면 한 분이 거절될 수 있어서 한 번 더 해요
    const next = Math.min(...real.filter(s => s.m && !past(s)).map(s => showAt(s.m) - Date.now())); if (next < DAY) showT = setTimeout(() => changed(), next + 1500); // 이음을 켜 둔 채 그때가 되면
  }
  // 밝혀진 뒤의 회원들 (파트 순서대로). 아직이면 null
  const faces = s => { const x = s.s && song(s.s); if (!x) return null; const n = {}; return labs(s).map(k => x.parts[k]?.[n[k] = (n[k] ?? -1) + 1]); };

  // ----- 익명 대화방 -----
  const dlg = Object.assign(document.createElement("dialog"), { id: "sjTalk" }); dlg.setAttribute("aria-labelledby", "sjTT");
  dlg.innerHTML = `<div class="dl"><h2 id="sjTT"></h2><p class="hint" id="sjTH"></p><div id="sjTD"></div><div class="msgs" id="sjTM"></div><form style="display:flex;gap:8px"><input maxlength="300" autocomplete="off" placeholder="메시지 보내기" aria-label="메시지"><button class="pri" style="flex:none;white-space:nowrap">보내기</button></form><div class="row"><button type="button" class="ghost" data-out></button><button type="button" class="ghost" data-shut>닫기</button></div></div>`;
  document.body.append(dlg); const inp = dlg.querySelector("input"), box2 = dlg.querySelector("#sjTM"), days = dlg.querySelector("#sjTD"), outB = dlg.querySelector("[data-out]"); let talkN = -1, cut = "", fix = "", going = 0;
  const hm = t => { const d = new Date(ms(t) + KST); return `${d.getUTCMonth() + 1}/${d.getUTCDate()} ${d.getUTCHours()}:${String(d.getUTCMinutes()).padStart(2, "0")}`; };
  const empty = s => { const g = gap(s); return !g.length ? "" : s.g ? "지금 있는 분들끼리 이대로 하기로 했어요." : `${g.join(", ")} 자리가 비었어요. 쉿! 깜짝 합주에서 새 분을 기다려요.`; };
  function drawTalk() {
    const s = rooms().find(x => x.id === talk); if (!s) return; const k = my(s), l = talks(s), w = faces(s), soon = months().filter(m => showAt(m) > Date.now());
    dlg.querySelector("#sjTT").textContent = `${s.t} 익명 대화방`;
    dlg.querySelector("#sjTH").textContent = w ? "누구인지 밝혀졌어요!" : `나는 ${lab(s, k)} 님이에요. ${s.m && !past(s) ? `서로 누구인지는 ${clock(s.m)}에 밝혀져요.` : "서로 누구인지는 오픈마이크 날 저녁에 밝혀져요."}${empty(s) ? " " + empty(s) : ""}`;
    const h = s.s || due(s) ? "" : `<p style="margin:0;font-weight:700">오픈마이크 2부, 언제 발표할까요?</p><p class="hint" style="margin:2px 0 8px">${s.m && !past(s) ? "정했어요. 다른 날을 누르면 바꿀 수 있어요." : "의논한 뒤 한 분이 눌러 주세요."}</p><div class="sjm">${soon.map(m => `<button type="button" class="ghost" data-m="${m}" aria-pressed="${m === s.m}">${m === s.m ? "✓ " : ""}${openOn(m)}</button>`).join("")}</div>${gap(s).length && on(s).length > 1 && !past(s) ? `<div class="sjm" style="margin:8px 0 0"><button type="button" class="ghost" data-g="${s.g ? "" : 1}">${s.g ? "빈자리를 더 기다리기" : `${gap(s).length > 1 ? "빈자리" : esc(gap(s)[0])} 없이 이대로 하자`}</button></div>` : ""}`; if (days._h !== h) { days._h = h; days.innerHTML = h; }
    outB.hidden = !!s.s || due(s); outB.textContent = going ? "정말 빠질까요?" : "이번엔 어려워요";
    box2.innerHTML = l.length ? l.map(m => { const me1 = m.i === mine[s.id].i, u = w?.[labs(s).indexOf(m.k)]; return `<div class="m${me1 ? " mine" : ""}"><small>${esc(me1 ? "나" : u ? `${nm(u)} (${m.k})` : `${m.k} 님`)} · ${hm(m.ts)}${me1 ? ` <button type="button" class="mdel" data-fix="${esc(m.id)}">수정</button> <button type="button" class="mdel" data-cut="${esc(m.id)}">${cut === m.id ? "정말 지울까요?" : "지우기"}</button>` : ""}</small>${esc(m.x)}</div>`; }).join("") : '<p class="hint">첫인사를 남겨 보세요. 언제 할지, 어떤 키로 할지 이야기해 보세요.</p>';
    if (talkN !== l.length) box2.scrollTop = 1e6; talkN = l.length;
  }
  function openTalk(id) { if (!ready() || dlg.open || !rooms().some(x => x.id === id)) return; talk = id; talkN = -1; cut = fix = ""; going = 0; inp.value = ""; dlg.querySelector(".pri").textContent = "보내기"; note(SEEN, id, Date.now()); drawTalk(); dlg.showModal(); box2.scrollTop = 1e6; }
  dlg.addEventListener("close", () => { if (talk && me && mine?.[talk]) note(SEEN, talk, Date.now()); talk = null; if (me) redo(); });
  const write = (id, x) => track(F.addDoc)(collection(db, "crew", id, "say"), { k: mine[id].v || mine[id].k, i: mine[id].i, x, ts: serverTimestamp() }).then(r => ring?.("say", r.id, id));
  dlg.addEventListener("click", e => {
    if (e.target.closest("[data-shut]")) return dlg.close(); const b = e.target.closest("button"), d = b?.dataset, id = talk; if (!d || !id || busy) return;
    if (d.m) { const s = rooms().find(x => x.id === id); if (!s || s.m === d.m) return; return upd(doc(db, "crew", id), { m: d.m }).then(() => write(id, `📅 ${openOn(d.m)} 오픈마이크 2부에서 발표하기로 했어요`)).catch(fail); }
    if ("g" in d) { const y = !!d.g; return upd(doc(db, "crew", id), { g: y || F.deleteField() }).then(() => write(id, y ? "👍 지금 있는 분들끼리 이대로 하기로 했어요" : "🙋 빈자리를 더 기다리기로 했어요")).catch(fail); }
    if (b === outB) {
      if (!going) { going = Date.now(); return drawTalk(); } if (Date.now() - going < 500) return; const s = rooms().find(x => x.id === id), k = my(s); busy = true;
      return track(outCrew)(F, db, me, id).then(() => { note(SEEN, id); dlg.close(); say(`✓ ${s.t}에서 빠졌어요. ${k} 자리는 다시 비워 두었어요`, true); }).catch(fail).finally(() => { busy = false; going = 0; if (me) redo(); });
    }
    if (d.fix) { fix = d.fix; inp.value = (says[id] || []).find(m => m.id === fix)?.x || ""; dlg.querySelector(".pri").textContent = "고치기"; return inp.focus(); }
    if (d.cut) { if (cut !== d.cut) { cut = d.cut; return drawTalk(); } cut = ""; F.deleteDoc(doc(db, "crew", id, "say", d.cut)).catch(fail); }
  });
  dlg.querySelector("form").addEventListener("submit", e => {
    e.preventDefault(); const x = inp.value.trim(), id = talk; if (!x || !id) return;
    (fix ? upd(doc(db, "crew", id, "say", fix), { x, ed: true }) : write(id, x)).catch(fail);
    fix = inp.value = ""; dlg.querySelector(".pri").textContent = "보내기";
  });

  // ----- 크게 보기: 상자의 곡이나 카드의 무대를 누르면 나와요 -----
  // 밝혀지기 전에는 누구에게나 얼굴 없는 물음표 캐릭터, 빈자리는 흐린 그림자. 밝혀지면 본인 캐릭터와 별명. 켜 둔 채 그때가 되면 저절로 바뀌어요
  const bigD = Object.assign(document.createElement("dialog"), { id: "sjBig" }); bigD.setAttribute("aria-label", "추천곡 무대 크게 보기"); document.body.append(bigD); let bigId = null, bigTo = null;
  function paintBig() {
    if (!bigD.open) return; const s = (songs || []).find(x => x.id === bigId); if (!s || !look.on()) return bigD.close();
    const w = faces(s), n = on(s).length, g = gap(s), mk = my(s), pics = w ? labs(s).map((k, i) => [look.stand(w[i], k), nm(w[i]), w[i] === me]) : s.need.map(k => !s.f[k] ? [`<span class="sje">${look.shade(k)}</span>`, k] : k === mk ? [look.stand(me, lab(s, k)), "나", true] : [`<span class="sja">${look.shade(lab(s, k))}</span>`, lab(s, k)]);
    const st = w ? `누구인지 밝혀졌어요! ${cnt(n)} 분의 깜짝 합주예요.` : !n ? "아직 아무도 없어요. 첫 파트를 채워 주세요!" : `${cnt(n)} 분이 모였어요. ${g.length ? `${g.join(", ")} 자리가 비었어요.` : "누구일까요?"}`;
    const b = s.s ? "" : mk ? (s.o ? ["talk", "익명 대화방에서 대화하기"] : "") : due(s) || (!g.length && !room4(s)) ? "" : ["join", g.length ? "나도 할 수 있어요" : "악기 더해서 함께하기"];
    const h = `<div class="lvst"><div class="lvb"><span>${w ? "깜짝 합주" : "쉿! 깜짝 합주"}</span><button type="button" data-x>닫기</button></div>${look.stage({ name: s.t, lines: [esc(s.a), esc(st)], pics })}</div>${b ? `<div class="lvf"><button type="button" class="lvn" data-b="${b[0]}">${b[1]}</button></div>` : ""}`;
    if (bigD._h !== h) { const f = bigD.contains(document.activeElement) && document.activeElement.dataset; bigD._h = h; bigD.innerHTML = h; if (f) ("x" in f ? bigD.querySelector("[data-x]") : f.b && bigD.querySelector("[data-b]") || bigD.querySelector("h2"))?.focus(); }
  }
  function openBig(id, from) { if (!look.on() || bigD.open) return; bigId = id; bigTo = from || null; bigD._h = null; bigD.showModal(); paintBig(); bigD.querySelector("h2")?.focus(); }
  bigD.addEventListener("click", e => { const d = e.target.closest("button")?.dataset; if (!d) return; const id = bigId; bigD.close(); if (d.b === "talk") openTalk(id); if (d.b === "join") needName(() => join(id)); });
  bigD.addEventListener("close", () => { bigD.innerHTML = ""; if (bigTo) document.querySelector(bigTo)?.focus({ preventScroll: true }); bigId = bigTo = null; });

  // ----- 2부 카드: 내 익명 대화방(box)은 맨 위, 쉿! 깜짝 합주(low)는 곡 목록 아래 -----
  // w 가 없으면 아직 비밀이라 파트만 보여요
  const chips = (s, w) => `<div class="sjw">${(w ? on(s) : s.need).map((k, i) => { const n = !s.f[k] ? "빈자리" : my(s) === k ? "나" : w ? esc(nm(w[i])) : "?"; return `<span style="--pc:${pc(k)}">${n} <b>${esc(full(s, k))}</b></span>`; }).join("")}</div>`;
  const pick = (l, on, k, one) => `<div class="pick" role="${one ? "radiogroup" : "group"}" aria-label="${k === "need" ? "이 곡에 필요한 파트" : "내가 맡을 파트"}">${l.map(x => `<label style="--pc:${pc(x)}"><input type="${one ? "radio" : "checkbox"}" name="sj-${k}" data-sjp="${k}" value="${esc(x)}"${on.includes(x) ? " checked" : ""}>${esc(x)}</label>`).join("")}</div>`;
  const head = (h, p, key) => `<div class="sjh"><div><h3>${h}</h3><p>${p}</p></div>${key ? `<button type="button" class="sjf" data-sj="fold" data-k="${esc(key)}">접기</button>` : ""}</div>`;
  const line = (t, k, id = "") => `<div class="sj1"><span>${t}</span><button type="button" class="ghost" data-sj="${k}" data-k="${esc(id)}">펼치기</button></div>`;
  function roomHtml(s) {
    const w = faces(s); if (s.s && !w && !over(s)) return ""; // 2부의 곡이 지워졌어도 해체는 할 수 있어요
    const c = unread(s).length, n = cnt(on(s).length), st = s.s ? "open" : "room"; if (read(FOLD)[s.id] === st) return line(`<b>깜짝 합주</b> ${esc(s.t)}${c ? ` · 새 글 ${c}` : ""}`, "open", s.id);
    const body = `${w ? cast(w, labs(s)) : veil(labs(s), my(s) && lab(s, my(s)))}<p class="sjs">${esc(s.t)}<small>${esc(s.a)}</small></p>${chips(s, w)}${look.on() ? `<button type="button" class="ghost" data-sj="big" data-k="${esc(s.id)}">무대 크게 보기</button>` : ""}`;
    if (s.s) return `<section class="sj">${head("누구인지 밝혀졌어요!", `${n} 분이 깜짝 합주를 함께해요.`, s.id)}${body}${w ? `<button type="button" class="chat" data-sj="chat" data-k="${esc(s.id)}" style="min-height:50px;font-size:17px">팀 대화방에서 대화하기</button>` : ""}<button type="button" class="ghost" data-sj="talk" data-k="${esc(s.id)}">지난 익명 대화 보기</button>${over(s) ? `<div class="sjg"><p class="sjq">공연 잘 마치셨나요?</p><button type="button" class="pri" data-sj="part" data-k="${esc(s.id)}">${armed === s.id ? "정말 해체할까요?" : "공연했어요. 해체하기"}</button>${w && nextM(s) ? `<button type="button" class="ghost" data-sj="next" data-k="${esc(s.id)}">못 했어요. ${openOn(nextM(s))}로 옮기기</button>` : ""}<p class="hint">한 분만 답하면 돼요. 해체하면 2부의 곡은 그대로 남고, 익명 대화는 지워져요. 쉿! 깜짝 합주에서 새로 모일 수 있어요.</p></div>` : `<p class="hint"><b>${openOn(s.m)} 오픈마이크</b>에서 함께해요.</p>`}</section>`;
    return `<section class="sj">${head(done(s) ? "깜짝 합주가 이루어졌어요!" : "깜짝 합주가 모이고 있어요", `${n} 분의 익명 대화방이에요. 이름 대신 파트로 불러요.`, s.id)}${body}<p class="hint">${empty(s)}${empty(s) ? "<br>" : ""}${(s.m && !past(s) ? `<b>${openOn(s.m)} 오픈마이크</b>에서 함께해요. 그날 저녁 ${SHOW - 12}시에 누구인지 밝혀져요.` : "언제 발표할지 대화방에서 의논해서 정해 주세요. 2주 동안 대화가 없으면 저절로 해체돼요.")}</p><button type="button" class="chat${c ? " unread" : ""}" data-sj="talk" data-k="${esc(s.id)}" style="min-height:50px;font-size:17px">익명 대화방에서 대화하기${c ? ` · 새 글 ${c}` : ""}</button></section>`;
  }
  // 함께하지 않는 분에게는 언제 발표하는지 미리 보여 주지 않아요. 그날 저녁에 밝혀지면 2부 목록에 곡이 나와요
  const need = s => { const l = gap(s); return s.o && l.length && on(s).length > 1 ? `<p class="one">지금 ${cnt(on(s).length)} 분이 이야기 중이에요. ${l.map(esc).join(", ")} 자리가 비었어요.</p>` : !l.length ? "<p>파트가 다 모였어요. 악기를 더해서 함께할 수 있어요.</p>" : l.length === s.need.length ? "<p>아직 아무도 채우지 않았어요. 첫 파트를 채워 주세요!</p>" : l.length === 1 ? `<p class="one">${esc(l[0])}만 있으면 돼요!</p>` : `<p>${l.map(esc).join(", ")} 자리가 비었어요.</p>`; };
  // 새 곡: 지난번에 본 뒤에 들어왔고 내가 넣지 않은 곡
  const isNew = s => !my(s) && since > 0 && ms(s.at) > since;
  // 상자에는 빈자리가 있는 곡, 그다음에 악기를 더할 수 있는 곡. 내 대화방이 열린 곡은 맨 위에 있어요
  const room4 = s => !s.s && !mine[s.id] && !past(s) && s.need.length < MAX && !gap(s).length; // 파트는 다 모였지만 악기를 더할 수 있는 곡
  // 밝혀진 곡은 두 주 동안 맨 앞에 두어서, 누르면 본인 캐릭터를 볼 수 있어요
  const shown = s => !!s.s && !mine[s.id] && past(s) && Date.now() < showAt(s.m) + 14 * DAY && !!faces(s);
  const inBox = () => songs.filter(s => shown(s) || room4(s) || (!s.s && !due(s) && gap(s).length && !(s.o && mine[s.id]))).sort((a, b) => !!b.s - !!a.s || !!a.seed - !!b.seed || !gap(a).length - !gap(b).length || isNew(b) - isNew(a) || gap(a).length - gap(b).length || ms(b.at) - ms(a.at));
  const err = () => form.msg ? `<p class="sjerr" role="alert">${form.msg}</p>` : "";
  const RULE = '<p class="hint">두 분만 모여도 익명 대화방이 바로 열려요. 누가 넣었는지는 다른 회원에게 보이지 않아요.</p>';
  // 자리를 고르면: 무슨 악기로 할지. 그대로가 맨 앞이에요
  function tool() {
    const k = form.p[0]; if (!k) return ""; const l = k === NEW ? MORE1.filter(x => !songs.find(s => s.id === form.id).need.includes(x)) : [k, ...(ALT[k] || [])];
    return `<p class="sjq">무슨 악기로 하세요?</p>${pick([...l, "직접 적기"], form.own ? ["직접 적기"] : [form.v], "v", true)}${form.own ? `<label class="fl">악기 이름<input data-sjf="ov" maxlength="10" autocomplete="off" value="${esc(form.ov || "")}" placeholder="예: 플루트"></label>` : ""}`;
  }
  function one(s) {
    const k1 = my(s), h = `<h4>${!s.s && isNew(s) ? '<span class="sjnew">새 곡</span>' : ""}${look.on() ? `<button type="button" class="sjo" data-sj="big" data-k="${esc(s.id)}"><span>${esc(s.t)} <small>${esc(s.a)}</small></span><em>무대 보기</em></button>` : `${esc(s.t)} <small>${esc(s.a)}</small>`}</h4>`;
    if (s.s) { const w = faces(s); return `<section class="sjb">${h}<p class="one">누구인지 밝혀졌어요!</p><div class="sjp">${on(s).map((k, i) => `<i style="--pc:${pc(k)}">${esc(nm(w[i]))} · ${esc(lab(s, k))}</i>`).join("")}</div></section>`; }
    if (form?.id === s.id) return `<section class="sjb">${h}<p class="sjq">어느 자리를 맡을까요?</p>${pick([...gap(s), ...(s.need.length < MAX ? [NEW] : [])], form.p, "p", true)}${tool()}${err()}<button type="button" class="pri" data-sj="save">이 파트로 넣기</button>${RULE}<button type="button" class="ghost" data-sj="cancel">닫기</button></section>`;
    return `<section class="sjb">${h}<div class="sjp">${s.need.map(k => `<i class="${s.f[k] ? "" : "no"}" style="--pc:${pc(k)}">${k1 === k ? "나 · " : ""}${esc(full(s, k))}</i>`).join("")}</div>${need(s)}${k1 ? `<button type="button" class="ghost" data-sj="out" data-k="${esc(s.id)}">내 파트 빼기</button>` : `<button type="button" class="${gap(s).length ? "pri" : "ghost"}" data-sj="join" data-k="${esc(s.id)}">${gap(s).length ? "나도 할 수 있어요" : "악기 더해서 함께하기"}</button>`}</section>`;
  }
  // 곡을 적는 동안: 상자에 같은 곡이 있으면 거기에 파트를 더하게 해요
  function hint() {
    if (!key(form.t)) return "";
    const l = alike(form.t, songs, form.a); if (!l.length || form.ok === key(form.t)) return ""; const same = l.find(s => s.id === songId(form.t, form.a)) || l.find(s => swap(form.t, form.a, s));
    return `<p><b>${same ? "이미 들어와 있는 곡이에요." : "혹시 이 곡인가요?"}</b> 누르면 그 곡에 내 파트를 넣을 수 있어요.</p>${(same ? [same] : l.slice(0, 3)).map(s => `<button type="button" class="ghost" data-sj="join" data-k="${esc(s.id)}">${esc(s.t)} - ${esc(s.a)}</button>`).join("")}${same ? "" : '<button type="button" class="ghost" data-sj="other">아니요, 다른 곡이에요</button>'}`;
  }
  function boxHtml() {
    if (form?.put) return `<section class="sj">${head("추천곡 넣기", "내가 연주할 수 있는 곡을 넣어 주세요.")}<label class="fl">곡 제목<input data-sjf="t" maxlength="60" autocomplete="off" value="${esc(form.t)}"></label><label class="fl">가수<input data-sjf="a" maxlength="40" autocomplete="off" value="${esc(form.a)}"></label><div class="sjhit">${hint()}</div><p class="sjq">내가 맡을 파트</p>${pick(parts, form.p, "p", true)}<p class="sjq">이 곡에 필요한 파트 (셋 이상)</p>${pick(parts, form.need, "need")}${err()}<button type="button" class="pri" data-sj="save">곡 넣기</button>${RULE}<button type="button" class="ghost" data-sj="cancel">닫기</button></section>`;
    const l = inBox(), fresh = l.filter(s => !s.s && isNew(s)).length;
    if (!opened && !form) return line(`<b>쉿! 깜짝 합주</b> ${fresh ? `새 곡이 ${fresh}곡 들어왔어요` : l.length ? `${l.filter(s => !s.s && gap(s).length).length}곡이 파트를 기다려요` : "새 곡을 넣어 주세요"}`, "bopen");
    const show = more ? l : l.filter((s, i) => i < FEW || s.id === form?.id);
    return `<section class="sj">${head("쉿! 깜짝 합주", "빈 파트를 채워 주세요. 두 분만 모여도 익명 대화방이 열려요.", "box")}${l.length ? "" : shades(["보컬", "기타", "건반"])}${show.map(one).join("")}${l.length > show.length ? `<button type="button" class="ghost" data-sj="more">${l.length}곡 모두 보기</button>` : ""}<button type="button" class="${l.length ? "ghost" : "pri"}" data-sj="put">새 추천곡 넣기</button></section>`;
  }
  function html(m) { if (!me || !ready()) return ["", ""]; watchShow(); const now = m === month(); return [now ? rooms().map(roomHtml).join("") : "", now ? boxHtml() : ""]; }
  function draw(m) {
    const a = document.activeElement;
    // 곡을 적는 중에는 다른 분이 상자를 바꿔도 화면을 다시 그리지 않아요
    html(m).forEach((h, i) => { const el = i ? low : box;
      if (el._h !== h && (must || !h || !(form && el.contains(a) && a.matches("input")))) { const d = el.contains(a) && a.dataset, k = d && (d.sj ? `[data-sj="${d.sj}"]` : d.sjf ? `[data-sjf="${d.sjf}"]` : d.sjp ? `[data-sjp="${d.sjp}"][value="${window.CSS.escape(a.value)}"]` : ""); el._h = h; el.innerHTML = h; if (d) ((k && el.querySelector(k)) || el.querySelector("button"))?.focus({ preventScroll: true }); }
    });
    must = false; paintBig(); drawAdm();
  }
  const msg = x => { form.msg = x; redo(); }, scroll = q => setTimeout(() => (q && low.querySelector(q) || low).scrollIntoView({ block: "center" }), 80);
  const join = id => {
    const s = songs.find(x => x.id === id); if (!s) return redo(); const g = gap(s);
    if (mine[id] && s.o) { form = null; redo(); return openTalk(id); } if (mine[id]) { form = null; say("이미 내 파트를 넣은 곡이에요. 다른 분을 기다리고 있어요", true); return redo(); }
    if (due(s) || (!g.length && !room4(s))) { form = null; say("지금은 들어갈 수 없는 곡이에요. 다른 곡을 골라 주세요."); return redo(); }
    const p = !g.length ? [NEW] : g.length === 1 ? g : (form?.p || []).filter(k => g.includes(k)); form = { id, p, v: g.length && p[0] || "" }; redo(); scroll('[data-sj="save"]');
  };
  function saveForm() {
    const f = form, k = f.p[0];
    if (f.id) {
      const x = songs.find(s => s.id === f.id), v = (f.own ? f.ov || "" : f.v).replace(/[^\p{L}\p{N} ]/gu, "").replace(/\s+/g, " ").trim(); if (!k) return msg("맡을 자리를 골라 주세요."); if (!v || v === NEW) return msg(f.own ? "악기 이름을 적어 주세요." : "악기를 골라 주세요.");
      if (k === NEW && x?.need.includes(v)) return msg(`${v} 자리는 이미 있어요. 위에서 그 자리를 골라 주세요.`);
      return keep(f.id, k === NEW ? v : k, x?.seed ? { t: x.t, a: x.a, need: x.need } : null, k === NEW ? "" : v);
    }
    const t = f.t.replace(/\s+/g, " ").trim(), a = f.a.replace(/\s+/g, " ").trim(), nd = parts.filter(p => f.need.includes(p) || p === k), id = songId(t, a);
    if (!key(t) || !key(a)) return msg("곡 제목과 가수를 적어 주세요.");
    const same = songs.find(s => s.id === id || swap(t, a, s)); if (same) { join(same.id); if (form) form.msg = "이미 들어와 있는 곡이에요. 여기에 내 파트를 넣어 주세요."; return; }
    if (alike(t, songs, a).length && f.ok !== key(t)) { msg("비슷한 곡이 이미 있어요. 같은 곡인지 골라 주세요."); return scroll(".sjhit"); }
    if (!k) return msg("내가 맡을 파트를 골라 주세요.");
    if (nd.length < 3) return msg(`필요한 파트를 셋 이상 골라 주세요. 지금은 ${nd.length}개예요.`);
    keep(id, k, { t, a, need: nd });
  }
  function keep(id, k, x, v) {
    busy = true; const go1 = track(claim);
    // 두 분이 같은 순간에 누르면 늦은 쪽은 규칙이 막아요. 새로 읽어서 한 번 더 해 봐요
    return go1(id, k, x, v).catch(e => { if (e.code !== "permission-denied") throw e; return go1(id, k, x, v); }).then(r => {
      if (r === "many") { form = null; return say("이 곡에는 여덟 분까지 함께할 수 있어요."); } if (r === "taken") { say(`그사이 다른 분이 ${k} 파트를 채웠어요.`); return join(id); } form = null;
      if (r === "gone") return say("그사이 빠진 곡이에요. 새 추천곡으로 넣어 주세요.");
      if (r === "in") { say("✓ 익명 대화방에 들어왔어요", true); enter = id; hello = true; go(); }
      else if (r === "open") { say("🎉 두 분이 모여서 익명 대화방이 열렸어요!", true); ring?.("jam", id); if (mine[id] && rooms().some(s => s.id === id)) openTalk(id); else enter = id; } // 누가 마지막에 들어왔는지는 다른 분에게 보이지 않아요
      else say("✓ 내 파트를 넣었어요. 한 분만 더 오면 익명 대화방이 열려요", true);
    }).catch(fail).finally(() => { busy = false; if (me) redo(); });
  }
  low.addEventListener("input", e => { const k = e.target.dataset.sjf; if (!k || !form) return; form[k] = e.target.value; form.msg = ""; if (k !== "ov") low.querySelector(".sjhit").innerHTML = hint(); low._h = null; });
  low.addEventListener("change", e => { const k = e.target.dataset.sjp, v = e.target.value; if (k === "v" && form) { form.own = v === "직접 적기"; if (!form.own) form.v = v; form.msg = ""; return redo(); } if (k === "p" && form?.id) { form.p = [v]; form.v = v === NEW ? "" : v; form.own = false; form.msg = ""; return redo(); }
    if (k && form) { form[k] = k === "p" ? [v] : e.target.checked ? [...form[k], v] : form[k].filter(x => x !== v); low._h = null; } });
  [box, low].forEach(el => el.addEventListener("click", e => {
    const c = !e.target.closest("button") && e.target.closest(".cast, .sjp"), b = e.target.closest("[data-sj]") || c && c.closest("section")?.querySelector("[data-sj=big]"), k = b?.dataset.sj, id = b?.dataset.k; if (!k || busy) return; const s = songs.find(x => x.id === id);
    if (k === "fold") { if (id === "box") { opened = false; since = seenBox(Date.now()); form = null; more = false; } else note(FOLD, id, s?.s ? "open" : "room"); return redo(); }
    if (k === "open") { note(FOLD, id); return redo(); }
    if (k === "bopen") { unfold(); return redo(); }
    if (k === "more") { more = true; return redo(); }
    if (k === "put") return needName(() => { form = { put: true, t: "", a: "", p: [], need: BAND.filter(x => parts.includes(x)) }; redo(); scroll('[data-sjf="t"]'); });
    if (k === "other") { form.ok = key(form.t); form.msg = ""; return redo(); }
    if (k === "join") return needName(() => join(id));
    if (k === "cancel") { form = null; return redo(); }
    if (k === "save") return saveForm();
    if (k === "out") { busy = true; return track(outCrew)(F, db, me, id).then(() => say("✓ 내 파트를 뺐어요", true)).catch(fail).finally(() => { busy = false; if (me) redo(); }); }
    if (k === "part") {
      if (armed !== id) { armed = id; armedAt = Date.now(); return redo(); } if (Date.now() - armedAt < 500) return; armed = ""; busy = true;
      return track(part)(s).then(() => say("✓ 해체했어요. 함께해서 즐거웠어요!", true)).catch(fail).finally(() => { busy = false; if (me) redo(); });
    }
    if (k === "next") { busy = true; armed = ""; return track(later)(s).then(m => say(`✓ ${openOn(m)} 오픈마이크로 옮겼어요`, true)).catch(fail).finally(() => { busy = false; if (me) redo(); }); }
    if (k === "talk") return openTalk(id);
    if (k === "big") return openBig(id, `[data-sj=big][data-k="${window.CSS.escape(id)}"]`);
    if (k === "chat") { const x = s && song(s.s); return x && chat(x); }
  }));
  // 종과 새 소식: 다른 분이 넣은 지 7일이 안 된 곡 가운데 빈 파트가 있는 것, 새것부터
  const fresh = () => ready() ? real.filter(s => !s.s && !my(s) && gap(s).length && Date.now() - ms(s.at) < 7 * DAY).sort((a, b) => ms(b.at) - ms(a.at)).map(s => ({ id: s.id, t: s.t, a: s.a, at: s.at, gap: gap(s) })) : [];
  // 종: 대화방이 열림, 밝혀짐, 익명 대화방의 새 글. 누구인지는 나오지 않아요
  const news = () => !ready() ? [] : rooms().flatMap(s => { const l = unread(s).sort((a, b) => ms(b.ts) - ms(a.ts)), w = faces(s);
    return [...(l.length && talk !== s.id ? [{ id: s.id, k: "say", key: l[0].id, at: ms(l[0].ts), x: l[0].x.startsWith(hi(l[0].k)) ? `${s.t}, 누군가 ${l[0].k} 파트를 채웠어요! 대화방에서 인사해 보세요` : `${w ? nm(w[labs(s).indexOf(l[0].k)]) : l[0].k} 님이 ${s.t} 익명 대화방에 글을 썼어요${l.length > 1 ? ` (새 글 ${l.length})` : ""}` }] : []),
      ...(s.s ? !past(s) ? [] : [{ id: s.id, k: "open", key: "o" + s.m, at: showAt(s.m), x: `${s.t}, 깜짝 합주를 함께할 분이 밝혀졌어요!` }] : !((read(SEEN)[s.id] || 0) >= ms(s.o)) ? [{ id: s.id, k: "jam", key: "k" + ms(s.o), at: ms(s.o), x: `${s.t}, 익명 대화방이 열렸어요! 인사해 보세요` }] : [])]; }).sort((a, b) => b.at - a.at);
  const visit = (k, id) => { if (k !== "open") openTalk(id); else { note(FOLD, id); redo(); } };
  // 오른쪽 새 소식과 종에 나오는 모집 중인 곡: 누가 한 자리라도 채웠고 빈자리가 있는 곡. 누구인지와 발표할 달은 주지 않아요. seats: 자리마다 [악기, 0 빈자리 · 1 누군가 · 2 나]
  const seek = () => ready() ? real.filter(s => !s.s && !s.g && !due(s) && on(s).length && gap(s).length).sort((a, b) => gap(a).length - gap(b).length || ms(b.at) - ms(a.at)).map(s => ({ id: s.id, t: s.t, a: s.a, n: cnt(on(s).length), my: !!my(s), gap: gap(s), seats: s.need.map(k => [lab(s, k), !s.f[k] ? 0 : my(s) === k ? 2 : 1]) })) : [];
  // id 가 없으면 상자만 펼쳐요. 내가 혼자 기다리는 곡은 그 카드로 가요
  const open = id => { unfold(); if (id && !(mine[id] && !songs.find(s => s.id === id)?.o)) return needName(() => join(id)); form = null; more = true; redo(); scroll(id && `[data-k="${window.CSS.escape(id)}"]`); };

  // ----- 관리자 화면 -----
  // 곡 하나를 자리까지 지워요 (운영자만). 익명 대화방의 글은 아무도 못 읽게 남아요
  async function scrap(id) {
    const w = F.writeBatch(db); (await F.getDocs(collection(db, "crew", id, "seat"))).docs.forEach(d => { w.delete(d.ref); w.delete(doc(db, "crewMe", d.data().u, "in", id)); }); w.delete(doc(db, "crew", id)); await w.commit();
  }
  // 강제탈퇴한 회원의 자리를 비워요
  const drop = async u => { for (const s of real || []) for (const k of Object.keys(s.f)) {
    const seat = doc(db, "crew", s.id, "seat", k); if ((await F.getDoc(seat)).data()?.u !== u) continue;
    await outCrew(F, db, u, s.id, k);
  } };
  function drawAdm() {
    if (!me || !isAdmin() || !ready()) { adm.box.hidden = true; return; }
    const l = [...real].sort((a, b) => ms(b.at) - ms(a.at)), full = l.filter(done).length; adm.box.hidden = false; adm.sum.textContent = `추천곡 ${songs.length}곡${full ? `, 이루어진 곡 ${full}` : ""}`; if (!adm.box.open) return;
    const h = `<p class="hint">두 분이 모이면 익명 대화방이 <b>저절로 열려요.</b> 운영자가 따로 하실 일은 없어요. 잘못 들어온 곡만 지워 주세요.</p>
      ${l.length ? `<ul class="my">${l.map(s => `<li style="align-items:center"><span><b>${esc(s.t)}</b> - ${esc(s.a)}<small style="display:block;color:var(--mute)">${who?.[s.id] ? Object.entries(who[s.id]).map(([k, u]) => `${esc(nm(u))}(${esc(lab(s, k))})`).join(", ") + " · " : ""}${s.s ? "밝혀졌어요" : !done(s) ? `빈 파트 ${esc(gap(s).join(", "))}` : s.m ? `${openOn(s.m)}에 밝혀져요` : "몇 월에 할지 정하는 중"}</small></span><button type="button" class="ghost" data-sjz="${esc(s.id)}" style="min-height:44px;flex:none;color:var(--acc)">${armed === s.id ? "지울까요?" : "지우기"}</button></li>`).join("")}</ul><button type="button" class="ghost" data-sjx="who" aria-expanded="${!!who}">${who ? "누가 넣었는지 가리기" : "누가 넣었는지 보기"}</button>` : '<p class="hint">아직 파트를 채운 곡이 없어요.</p>'}`;
    if (adm.body._h !== h) { adm.body._h = h; adm.body.innerHTML = h; }
  }
  adm.body.addEventListener("click", e => {
    const d = e.target.closest("button")?.dataset; if (!d || busy) return;
    if (d.sjx === "who") { if (who) { who = null; return drawAdm(); } busy = true; return Promise.all(real.map(async s => [s.id, Object.fromEntries((await F.getDocs(collection(db, "crew", s.id, "seat"))).docs.map(x => [x.id, x.data().u]))])).then(l => { who = Object.fromEntries(l); }).catch(fail).finally(() => { busy = false; drawAdm(); }); }
    if (d.sjz) { if (armed !== d.sjz) { armed = d.sjz; armedAt = Date.now(); return drawAdm(); } if (Date.now() - armedAt < 500) return; armed = ""; return scrap(d.sjz).then(() => say("✓ 지웠어요", true)).catch(fail).finally(drawAdm); }
  });
  return { start, stop, ready, draw, fresh, seek, news, visit, open, drop };
}
