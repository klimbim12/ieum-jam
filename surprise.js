// 깜짝 합주와 추천곡 상자: 연주할 수 있는 곡과 파트를 상자에 넣으면, 파트가 다 모인 곡으로 운영자가 이어 드려요. 모두 "좋아요"를 누르면 2부에 곡이 올라가고 팀 대화방이 열려요
// box/{곡} { t 제목, a 가수, need 필요한 파트들, n { 파트: 모인 수 }, pt { 파트: 비었다가 채워진 때 }, at } 회원 모두가 읽어요. 누가 넣었는지는 여기에 적지 않아요. 곡 이름은 songId 로 만들어서 띄어쓰기만 다른 곡이 또 생기지 않아요
// boxWho/{곡_회원} { u 회원, b 곡, p 할 수 있는 파트들, at } 본인과 운영자만 읽어요. box 의 수와 늘 함께 바뀌어야 규칙이 받아 줘요
// 오픈마이크 날 저녁 7시까지 누구인지 서로 몰라요. 회원이 읽는 자리에는 누구인지 적지 않아서, 화면이 아니라 보안 규칙이 가려 줘요
// jams/{id} { m 달, b 상자의 곡, t 제목, a 가수, p 파트들, c 이때까지 답해요, r 밝혀지는 때, ok 모두 좋아요인지, by 뽑은 운영자, at, s? 밝혀진 뒤의 2부 곡 } 이루어지면 회원 모두가 읽어요
// jamSeat/{id_회원} { u, j 합주, k 맡은 파트 } 본인과 운영자만, jamWho/{id} { w 묶인 회원들(p 와 같은 순서), n 도착 쪽지를 보낸 회원들 } 밝혀지는 때까지 운영자만 읽어요
// jams/{id}/a/{회원} { y 좋아요인지, at } 본인만 읽어요. 운영자도 못 읽어요. jams/{id}/say/{글} { k 쓴 분의 파트, x, ts, ed? } 익명 대화방, 묶인 분들만 읽어요
// 누가 거절했는지 아무도 모르게: 앱은 남의 답을 읽지 않고, 좋아요를 누른 분이 이루어짐(finish)을 적어 봐요. 모두 좋아요일 때만 보안 규칙이 받아 줘요

const KST = 9 * 36e5, DAY = 864e5, FEW = 3, SHOW = 19; // SHOW: 오픈마이크 날 몇 시에 누구인지 밝혀지는지
// 상자에 미리 넣어 둔 추천곡 [제목, 가수, 필요한 파트들(셋~다섯)]. 저장소에는 없고, 누가 첫 파트를 채우면 그때 box 에 생겨요. 곡을 더하려면 한 줄 더 적어요
const BAND = ["보컬", "기타", "베이스", "드럼"], KEYS = [...BAND, "건반"];
export const SONGS = [
  ["Drowning", "WOODZ", BAND], ["어쩌다 마주친 그대", "송골매", KEYS], ["예뻤어", "DAY6", KEYS], ["Don't Look Back In Anger", "Oasis", KEYS],
  ["나는 나비", "YB", BAND], ["Yellow", "Coldplay", BAND],
  ["고백", "델리스파이스", BAND], ["사랑의 병원으로 놀러 오세요", "자우림", BAND], ["난 유쾌한 당신의 공주를 꿈꾼다", "아일랜드시티", BAND], ["거짓말", "뷰렛", BAND], ["박하사탕", "YB", BAND], ["팬이야", "자우림", BAND], ["나에게로 떠나는 여행", "버즈", BAND], ["시작", "박기영", BAND],
  ["스물다섯, 스물하나", "자우림", BAND], ["너의 의미", "아이유", ["보컬", "기타", "건반"]]
];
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
const shuffle = (l, rnd) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
// 한 곡의 파트마다 한 분씩, 서로 함께한 적 없는 분들로. 못 채우면 null
function fill(s, used, met, rnd) {
  const can = s.need.map(k => [k, shuffle(s.who.filter(x => x.p.includes(k) && !used.has(x.u)), rnd)]).sort((a, b) => a[1].length - b[1].length); let left = 5000;
  const go = (i, g) => { if (i === can.length) return g; for (const x of can[i][1]) { if (left-- < 0) return null; if (g.some(y => y.u === x.u || met(x.u, y.u))) continue; const z = go(i + 1, [...g, { u: x.u, k: can[i][0] }]); if (z) return z; } return null; };
  const g = go(0, []); return g && s.need.map(k => g.find(x => x.k === k));
}
// songs: [{ id, t, a, need, who: [{ u, p }] }], met(u, v): 이미 함께한 사이인지. 여러 번 섞어 보고 가장 많은 분이 들어가는 것을 골라요. 한 분은 한 곡에만
export function draw(songs, met, rnd = Math.random, tries = 60) {
  let best = [], most = 0;
  for (let n = 0; n < tries; n++) {
    const used = new Set(), out = [];
    for (const s of shuffle(songs, rnd)) { const g = fill(s, used, met, rnd); if (g) { g.forEach(x => used.add(x.u)); out.push({ b: s.id, t: s.t, a: s.a, w: g.map(x => x.u), p: g.map(x => x.k) }); } }
    if (used.size > most) { best = out; most = used.size; }
  }
  return best;
}

const CSS = `
#sj{margin:0 0 14px}#sjLow{margin:28px 0 14px}#sj:empty,#sjLow:empty{display:none}.sj{background:var(--card);border:1.5px solid var(--acc);border-radius:18px;padding:16px;display:grid;gap:12px;margin:0}.sj>*{margin:0}.sj .cast{margin:0;border-radius:14px}
.sjh{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}.sjh h3{margin:0;font:400 23px/1.25 "Black Han Sans","Noto Sans KR",sans-serif}.sjh p{margin:2px 0 0;font-size:15px;color:var(--mute)}.sjf{flex:none;padding:0 10px;font-size:14px;color:var(--mute);text-decoration:underline}
.sjs{text-align:center;font-size:21px;font-weight:700;line-height:1.35}.sjs small{display:block;font-size:15px;font-weight:400;color:var(--mute)}.sjw{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}.sjw span{display:inline-flex;align-items:center;gap:6px;border:1.5px solid var(--pc);border-radius:99px;padding:4px 12px;font-size:15px}.sjw b{color:var(--pc)}
.sj .hint{text-align:center;font-size:15px}.sj>.pri,.sj>.ghost{width:100%;min-height:50px;font-size:17px}.sj .pick label{position:relative;min-height:44px;font-size:16px}.sj .pick input{position:absolute;inset:0;width:100%;height:100%;min-height:0;margin:0;opacity:0;cursor:pointer}.sj .pick label:has(:checked)::before{content:"✓"}.sj .pick label:has(:focus-visible){outline:3px solid var(--acc);outline-offset:2px}
.sj1{display:flex;align-items:center;justify-content:space-between;gap:10px;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:4px 6px 4px 14px;font-size:15px}.sj1 .ghost{flex:none;min-height:44px}.sj1 span{color:var(--mute)}.sj1 b{color:var(--ink)}
.sj .fl{display:grid;gap:4px;font-weight:700}.sj .fl input{font-weight:400;width:100%}.sjq{font-weight:700}.sjhit{background:var(--bg);border-radius:12px;padding:12px;display:grid;gap:8px}.sjhit:empty{display:none}.sjhit p{margin:0}.sjhit .ghost{min-height:44px;width:100%}.sjerr{font-weight:700;color:var(--acc)}
.sjb{border:1px solid var(--line);border-radius:14px;padding:14px;display:grid;gap:10px}.sjb>*{margin:0}.sjb h4{font-size:19px;line-height:1.35}.sjb h4 small{font-weight:400;font-size:15px;color:var(--mute)}.sjb .ghost,.sjb .pri{min-height:46px;width:100%}.sjb p{font-size:16px}.sjb p.one{font-weight:700;font-size:17px}.sjnew{display:inline-block;background:var(--acc);color:var(--card);font-size:13px;font-weight:700;border-radius:99px;padding:1px 9px;margin-right:6px;vertical-align:2px}
.sjp{display:flex;flex-wrap:wrap;gap:6px}.sjp i{font-style:normal;font-size:15px;font-weight:700;border:1.5px solid var(--pc);background:var(--pc);color:#fff;border-radius:99px;padding:2px 12px}.sjp i.no{background:none;border-style:dashed;color:var(--pc)}
.sjwho{text-align:center;font-weight:700}#sjTalk .msgs p{margin:0}.sjg{display:grid;gap:8px;border:1px solid var(--line);border-radius:14px;padding:12px}.sjg p{margin:0}`;

// cast(회원들, 파트들): 캐릭터 무대, shades(파트들): 그림자 무대, met(u, v), note(u, 글): 쪽지, song(id): 2부에 있는 곡, chat(곡), month(): 지금 모집하는 달, last(): 그달 오픈마이크 날. 답은 그 전날까지 받아요, members(): 이름이 있는 회원들, box: 2부 자리, adm: { box, sum, body } 관리자 화면 자리
export function createSurprise({ F, db, esc, track, say, nm, parts, pc, cast, shades, veil, tell: ring, seats: told, met, note, song, chat, month, last, names, needName, isAdmin, outBox, box, low, adm, changed }) {
  const { doc, collection, query, where, onSnapshot, setDoc, serverTimestamp, Timestamp } = F, save = track(setDoc), upd = track(F.updateDoc), put = track(F.runTransaction);
  let me = null, un = [], mine, real, songs, jams = null, seats = null, open1 = null, unJam = {}, unSay = {}, says = {}, talk = null, whos = null, all = null, on = null, unAdm = null, ansId = null, unAns = null, ans, tried = new Set(), form = null, must = false, more = false, names2 = false, plan = null, sending = "", armed = "", armedAt = 0, busy = false, until = "";
  document.head.append(Object.assign(document.createElement("style"), { textContent: CSS }));
  const ms = t => t?.toMillis?.() ?? Date.now(), fail = e => { console.error(e); say("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."); };
  const day = t => { const d = new Date(t + KST); return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`; }, iso = t => new Date(t + KST).toISOString().slice(0, 10), mon = m => `${Number(m.slice(5))}월`;
  // 밝혀지는 때: "1월 22일 저녁 7시"
  const clock = j => { const h = new Date(ms(j.r) + KST).getUTCHours(); return `${day(ms(j.r))} ${h < 12 ? "아침" : h < 18 ? "낮" : "저녁"} ${h % 12 || 12}시`; };
  const cnt = n => ({ 3: "세", 4: "네", 5: "다섯" })[n], live = j => !j.ok && Date.now() < ms(j.c);
  const rows = s => s.docs.map(d => ({ ...d.data({ serverTimestamps: "estimate" }), id: d.id }));
  const current = () => (jams || []).filter(j => j.m === month()).sort((a, b) => !!b.ok - !!a.ok || ms(b.at) - ms(a.at))[0];
  const folded = () => { try { return localStorage.getItem("om-sj-" + me); } catch (e) { return null; } }, fold = k => { try { localStorage.setItem("om-sj-" + me, k); } catch (e) {} };

  // 추천곡 상자는 깜짝 이벤트라서 늘 접힌 채로 시작해요. since: 지난번에 펼쳐 본 때. 그 뒤에 들어온 곡이 새 곡이에요
  let opened = false, since = 0;
  const seenBox = v => { const k = "om-sjb-" + me; try { if (v) localStorage.setItem(k, v); return Number(localStorage.getItem(k)) || 0; } catch (e) { return 0; } }, unfold = () => { if (!opened) { opened = true; seenBox(Date.now()); } };
  function start(u) {
    stop(); me = u; since = seenBox() || seenBox(Date.now()); const off = e => { if (e.code !== "permission-denied") console.error(e); };
    un = [onSnapshot(collection(db, "box"), s => { real = rows(s); fillBox(); go(); }, off), // 규칙을 게시하기 전에는 songs 가 undefined 로 남아서 아무것도 안 보여요
      onSnapshot(query(collection(db, "boxWho"), where("u", "==", u)), s => { mine = Object.fromEntries(rows(s).map(x => [x.b, x])); go(); }, off),
      onSnapshot(query(collection(db, "jamSeat"), where("u", "==", u)), s => { seats = Object.fromEntries(rows(s).map(x => [x.j, x.k])); told?.(Object.keys(seats).sort()); watchJams(); go(); }, off),
      onSnapshot(query(collection(db, "jams"), where("ok", "==", true)), s => { open1 = rows(s); go(); }, off)];
  }
  function stop() { un.forEach(f => f()); un = []; [unJam, unSay].forEach(o => { for (const k in o) { o[k](); delete o[k]; } }); if (talk) dlg.close(); says = {}; seats = open1 = whos = null; unAns?.(); unAdm?.forEach(f => f()); unAdm = unAns = ansId = null; me = null; mine = songs = ans = undefined; jams = all = on = form = plan = null; more = names2 = false; sending = ""; tried = new Set(); opened = false; [box, low].forEach(b => { b.innerHTML = ""; b._h = null; }); adm.box.hidden = true; adm.body.innerHTML = ""; }
  // 저장된 곡에, 아직 아무도 안 채운 미리 넣어 둔 추천곡을 더해요
  const fillBox = () => { songs = [...real, ...SONGS.map(([t, a, need]) => ({ id: songId(t, a), t, a, need, n: {}, seed: true, at: { toMillis: () => 0 } })).filter(x => !real.some(s => s.id === x.id))]; };
  const ready = () => !!mine && !!songs && !!jams && !!seats && !!open1, redo = () => { must = true; changed(); };
  // 내가 묶인 합주만 하나씩 들어요. 이루어진 것은 익명 대화방도
  function watchJams() {
    for (const k in unJam) if (!seats[k]) { unJam[k](); delete unJam[k]; unSay[k]?.(); delete unSay[k]; delete says[k]; if (talk === k) dlg.close(); }
    const got = Object.fromEntries((jams || []).map(j => [j.id, j])); jams = Object.values(got).filter(j => seats[j.id]);
    for (const k in seats) if (!unJam[k]) unJam[k] = onSnapshot(doc(db, "jams", k), d => {
      const x = d.exists() ? { ...d.data({ serverTimestamps: "estimate" }), id: k } : null, l = (jams || []).filter(j => j.id !== k); jams = x ? [...l, x] : l;
      if (x?.ok && !unSay[k]) unSay[k] = onSnapshot(query(collection(db, "jams", k, "say"), F.orderBy("ts"), F.limit(300)), s => { says[k] = rows(s); if (talk === k) { seen(k); drawTalk(); } go(); }, e => { console.error(e); delete unSay[k]; });
      go();
    }, e => { console.error(e); });
  }
  const seenKey = () => "om-sjr-" + me, seenAt = () => { try { return JSON.parse(localStorage.getItem(seenKey())) || {}; } catch (e) { return {}; } };
  const seen = k => { const x = seenAt(); x[k] = Date.now(); try { localStorage.setItem(seenKey(), JSON.stringify(x)); } catch (e) {} };
  const unread = j => { const t = seenAt()[j.id] || 0; return (says[j.id] || []).filter(x => x.k !== seats[j.id] && ms(x.ts) > t); };
  function go() { watchAns(); changed(); }
  // 내 답만 읽어요
  function watchAns() {
    const j = current(), id = j && !j.ok ? j.id : null; if (id === ansId) return retry(j);
    unAns?.(); unAns = null; ansId = id; ans = undefined;
    if (id) unAns = onSnapshot(doc(db, "jams", id, "a", me), d => { ans = d.exists() ? d.data().y : null; retry(current()); changed(); }, e => { console.error(e); });
  }
  // 마지막 좋아요 뒤에 인터넷이 끊겼을 수도 있어서, 좋아요를 누른 분이 이음을 열 때 한 번씩 더 해 봐요
  function retry(j) { if (j && ans === true && live(j) && !busy && !tried.has(j.id)) { tried.add(j.id); finish(j); } }
  async function finish(j) {
    // 아직 모두 좋아요가 아니면 규칙이 막아요. 이루어졌다고 잠깐 나타났다 사라지지 않게 runTransaction 으로 저장해요
    try { await F.runTransaction(db, async tx => { tx.update(doc(db, "jams", j.id), { ok: true }); }); }
    catch (e) { if (e.code !== "permission-denied") { console.warn(e); tried.delete(j.id); } return; }
    say("🎉 깜짝 합주가 이루어졌어요!", true); ring?.("jam", j.id); // 쪽지는 보낸 분이 보여서, 마지막에 누른 분이 드러나지 않게 종과 휴대폰으로만 알려요
  }
  // 밝혀지는 때(r)가 되면 맨 먼저 이음을 연 분의 앱이 2부에 진짜 이름으로 곡을 올려요
  const due = j => j.ok && !j.s && Date.now() >= ms(j.r) && Date.now() - ms(j.r) < 14 * DAY;
  async function reveal(j) {
    const ref = doc(collection(db, "songs")), at = doc(db, "jams", j.id);
    try {
      const w = (await F.getDocFromServer(doc(db, "jamWho", j.id))).data()?.w; if (!w || !w.every(u => names()[u])) return;
      const done = await F.runTransaction(db, async tx => { const x = (await tx.get(at)).data(); if (!x || x.s) return false; tx.set(ref, { m: j.m, a: j.a, t: j.t, by: me, parts: Object.fromEntries(j.p.map((k, i) => [k, [w[i]]])), order: j.p, link: "", ref: "", at: serverTimestamp() }); tx.update(at, { s: ref.id }); return true; });
      if (done) ring?.("open", j.id);
    } catch (e) { console.warn(e); } // 그사이 다른 분이 먼저 올렸을 수도 있어요. 다음에 열 때 다시 봐요
  }
  let showT; const showed = new Set();
  function watchShow() {
    clearTimeout(showT); if (!me || !ready() || !open1) return; const wait = open1.filter(j => j.ok && !j.s && !showed.has(j.id));
    wait.filter(due).forEach(j => { showed.add(j.id); reveal(j); });
    const next = Math.min(...wait.filter(j => Date.now() < ms(j.r)).map(j => ms(j.r) - Date.now())); if (next < DAY) showT = setTimeout(() => changed(), next + 1500); // 이음을 켜 둔 채 그때가 되면
  }
  // 밝혀진 뒤의 회원들 (파트 순서대로). 아직이면 null
  const faces = j => { const s = j.s && song(j.s); return s ? j.p.map(k => s.parts[k]?.[0]) : null; };

  // ----- 익명 대화방 -----
  const dlg = Object.assign(document.createElement("dialog"), { id: "sjTalk" }); dlg.setAttribute("aria-labelledby", "sjTT");
  dlg.innerHTML = `<div class="dl"><h2 id="sjTT"></h2><p class="hint" id="sjTH"></p><div class="msgs" id="sjTM"></div><form style="display:flex;gap:8px"><input maxlength="300" autocomplete="off" placeholder="메시지 보내기" aria-label="메시지"><button class="pri" style="flex:none;white-space:nowrap">보내기</button></form><div class="row"><button type="button" class="ghost" data-shut>닫기</button></div></div>`;
  document.body.append(dlg); const inp = dlg.querySelector("input"), box2 = dlg.querySelector("#sjTM"); let talkN = -1, cut = "", fix = "";
  const hm = t => { const d = new Date(ms(t) + KST); return `${d.getUTCMonth() + 1}/${d.getUTCDate()} ${d.getUTCHours()}:${String(d.getUTCMinutes()).padStart(2, "0")}`; };
  function drawTalk() {
    const j = (jams || []).find(x => x.id === talk); if (!j) return; const my = seats[j.id], l = says[j.id] || [], w = faces(j);
    dlg.querySelector("#sjTT").textContent = `${j.t} 익명 대화방`; dlg.querySelector("#sjTH").textContent = w ? "누구인지 밝혀졌어요!" : `나는 ${my} 님이에요. 서로 누구인지는 ${clock(j)}에 밝혀져요.`;
    box2.innerHTML = l.length ? l.map(m => { const mine = m.k === my, u = w?.[j.p.indexOf(m.k)]; return `<div class="m${mine ? " mine" : ""}"><small>${esc(mine ? "나" : u ? `${nm(u)} (${m.k})` : `${m.k} 님`)} · ${hm(m.ts)}${mine ? ` <button type="button" class="mdel" data-fix="${esc(m.id)}">수정</button> <button type="button" class="mdel" data-cut="${esc(m.id)}">${cut === m.id ? "정말 지울까요?" : "지우기"}</button>` : ""}</small>${esc(m.x)}</div>`; }).join("") : '<p class="hint">첫인사를 남겨 보세요. 키나 분위기를 정해도 좋아요.</p>';
    if (talkN !== l.length) box2.scrollTop = 1e6; talkN = l.length;
  }
  function openTalk(id) { const j = (jams || []).find(x => x.id === id); if (!j?.ok || dlg.open) return; talk = id; talkN = -1; cut = fix = ""; inp.value = ""; seen(id); drawTalk(); dlg.showModal(); box2.scrollTop = 1e6; }
  dlg.addEventListener("close", () => { if (talk && me) seen(talk); talk = null; if (me) redo(); });
  dlg.addEventListener("click", e => {
    if (e.target.closest("[data-shut]")) return dlg.close(); const b = e.target.closest(".mdel"), d = b?.dataset; if (!d || !talk) return;
    if (d.fix) { fix = d.fix; inp.value = (says[talk] || []).find(m => m.id === fix)?.x || ""; dlg.querySelector(".pri").textContent = "고치기"; return inp.focus(); }
    if (cut !== d.cut) { cut = d.cut; return drawTalk(); } cut = ""; F.deleteDoc(doc(db, "jams", talk, "say", d.cut)).catch(fail);
  });
  dlg.querySelector("form").addEventListener("submit", e => {
    e.preventDefault(); const x = inp.value.trim(), id = talk; if (!x || !id) return; const at = collection(db, "jams", id, "say");
    if (fix) track(F.updateDoc)(doc(at, fix), { x, ed: true }).catch(fail); else track(F.addDoc)(at, { k: seats[id], x, ts: serverTimestamp() }).then(r => ring?.("say", r.id, id)).catch(fail);
    fix = inp.value = ""; dlg.querySelector(".pri").textContent = "보내기";
  });

  // ----- 2부 카드: 나에게 온 합주(box)는 맨 위, 추천곡 상자와 예고(low)는 곡 목록 아래 -----
  // w 가 없으면 아직 비밀이라 파트만 보여요
  const chips = (j, w) => `<div class="sjw">${j.p.map((k, i) => { const mine = seats[j.id] === k, n = mine ? "나" : w ? esc(nm(w[i])) : "?"; return `<span style="--pc:${pc(k)}">${n} <b>${esc(k)}</b></span>`; }).join("")}</div>`;
  const when = j => `<b>${clock(j)}</b>에 누구인지 밝혀져요.`;
  const pick = (l, on, k) => `<div class="pick" role="group" aria-label="${k === "need" ? "이 곡에 필요한 파트" : "내가 할 수 있는 파트"}">${l.map(x => `<label style="--pc:${pc(x)}"><input type="checkbox" data-sjp="${k}" value="${esc(x)}"${on.includes(x) ? " checked" : ""}>${esc(x)}</label>`).join("")}</div>`;
  const gap = s => s.need.filter(k => !s.n[k]), own = s => mine[s.id]?.p || [];
  const head = (h, p, key) => `<div class="sjh"><div><h3>${h}</h3><p>${p}</p></div>${key ? `<button type="button" class="sjf" data-sj="fold" data-k="${esc(key)}">접기</button>` : ""}</div>`;
  const line = (t, b = "펼치기", k = "open") => `<div class="sj1"><span>${t}</span><button type="button" class="ghost" data-sj="${k}">${b}</button></div>`;
  const dday = m => { const z = last(m), n = Math.round((Date.parse(z) - Date.parse(iso(Date.now()))) / DAY); return n > 0 ? `<p class="hint"><b>${day(Date.parse(z))} 오픈마이크</b>까지 ${n}일 남았어요.</p>` : ""; };
  function jamHtml(j) {
    const f = folded(), my = seats[j.id], w = faces(j), st = w ? "open" : j.s ? "" : j.ok ? "done" : ans === undefined && live(j) ? "wait" : !live(j) ? "over" : ans === true ? "yes" : ans === false ? "no" : "ask", id = j.id + st, open = f !== id, n = cnt(j.p.length);
    const body = `<p class="sjs">${esc(j.t)}<small>${esc(j.a)}</small></p>${chips(j, w)}`, stage = w ? cast(w, j.p) : veil(j.p, my), c = unread(j).length;
    const room = `<button type="button" class="chat${c ? " unread" : ""}" data-sj="talk" data-k="${esc(j.id)}" style="min-height:50px;font-size:17px">익명 대화방에서 대화하기${c ? ` · 새 글 ${c}` : ""}</button>`;
    if (st === "open") return open ? `<section class="sj">${head("누구인지 밝혀졌어요!", `${n} 분이 오늘의 깜짝 합주를 함께해요.`, id)}${stage}${body}<button type="button" class="chat" data-sj="chat" style="min-height:50px;font-size:17px">팀 대화방에서 대화하기</button><button type="button" class="ghost" data-sj="talk" data-k="${esc(j.id)}">지난 익명 대화 보기</button></section>` : line(`<b>깜짝 합주</b> ${esc(j.t)}`);
    if (st === "done") return open ? `<section class="sj">${head("깜짝 합주가 이루어졌어요!", `${n} 분이 함께해요.`, id)}${stage}${body}<p class="hint">${when(j)}</p>${dday(j.m)}${room}<p class="hint">대화방에서는 이름 대신 파트로 불러요.</p></section>` : line(`<b>깜짝 합주</b> ${esc(j.t)}${c ? ` · 새 글 ${c}` : ""}`);
    if (st === "ask") return `<section class="sj">${head("깜짝 합주가 도착했어요", `${n} 분이 모두 연주할 수 있다고 한 곡이에요.`)}${stage}${body}<p class="hint">함께할 분은 비밀이에요. ${when(j)}</p>${dday(j.m)}<button type="button" class="pri" data-sj="yes">좋아요</button><button type="button" class="ghost" data-sj="no">다음에 할게요</button><p class="hint">${day(ms(j.c))}까지 답해 주세요. 고른 답은 다른 분에게 보이지 않아요.</p></section>`;
    if (st === "yes") return open ? `<section class="sj">${head("두근두근 기다리는 중", "모두 좋아요를 누르면 익명 대화방이 열려요.", id)}${stage}${body}<p class="hint">${day(ms(j.c))}까지 기다려요.</p><button type="button" class="ghost" data-sj="ask">답 바꾸기</button></section>` : line("<b>깜짝 합주</b> 기다리는 중");
    if (st === "no" || st === "over") return open ? `<section class="sj">${head("이번에는 쉬어 가요", "상자에 넣은 곡으로 다음에 또 찾아 드릴게요.", id)}${st === "no" ? '<button type="button" class="ghost" data-sj="ask">답 바꾸기</button>' : ""}</section>` : line("<b>깜짝 합주</b> 이번에는 쉬어 가요");
    return "";
  }
  // 함께하지 않는 분에게: 이루어진 깜짝 합주가 있다고만 알려요. 밝혀지면 2부 목록에 곡이 나와요
  const teaser = m => open1.filter(j => j.m === m && !j.s && !seats[j.id]).map(j => `<section class="sj">${head("깜짝 합주, 누구일까요?", when(j))}${veil(j.p)}<p class="sjs">${esc(j.t)}<small>${esc(j.a)}</small></p></section>`).join("");
  const need = s => { const l = gap(s); return l.length === s.need.length ? "<p>아직 아무도 채우지 않았어요. 첫 파트를 채워 주세요!</p>" : !l.length ? "<p>파트가 다 모였어요. 함께할 분이 정해지면 쪽지로 알려 드려요.</p>" : l.length === 1 ? `<p class="one">${esc(l[0])}만 있으면 돼요!</p>` : `<p>${l.map(esc).join(", ")} 자리가 비었어요.</p>`; };
  // 새 곡: 접어 둔 뒤에 들어왔고 내가 넣지 않은 곡
  const isNew = s => !own(s).length && since > 0 && ms(s.at) > since;
  const sorted = () => [...songs].sort((a, b) => !!a.seed - !!b.seed || !gap(a).length - !gap(b).length || isNew(b) - isNew(a) || gap(a).length - gap(b).length || ms(b.at) - ms(a.at));
  const err = () => form.msg ? `<p class="sjerr" role="alert">${form.msg}</p>` : "";
  function one(s) {
    const my = own(s), h = `<h4>${isNew(s) ? '<span class="sjnew">새 곡</span>' : ""}${esc(s.t)} <small>${esc(s.a)}</small></h4>`;
    if (form?.id === s.id) return `<section class="sjb">${h}<p class="sjq">내가 할 수 있는 파트를 모두 골라 주세요.</p>${pick(s.need, form.p, "p")}${err()}<button type="button" class="pri" data-sj="save">${my.length ? "저장하기" : "이 파트로 넣기"}</button>${my.length ? '<button type="button" class="ghost" data-sj="out">내 파트 빼기</button>' : ""}<button type="button" class="ghost" data-sj="cancel">닫기</button></section>`;
    return `<section class="sjb">${h}<div class="sjp">${s.need.map(k => `<i class="${s.n[k] ? "" : "no"}" style="--pc:${pc(k)}">${my.includes(k) ? "나 · " : ""}${esc(k)}</i>`).join("")}</div>${need(s)}<button type="button" class="${!my.length && gap(s).length ? "pri" : "ghost"}" data-sj="join" data-k="${esc(s.id)}">${my.length ? "내 파트 바꾸기" : "나도 할 수 있어요"}</button></section>`;
  }
  // 곡을 적는 동안: 상자에 같은 곡이 있으면 거기에 파트를 더하게 해요
  function hint() {
    if (!key(form.t)) return "";
    const l = alike(form.t, songs, form.a); if (!l.length || form.ok === key(form.t)) return ""; const same = l.find(s => s.id === songId(form.t, form.a)) || l.find(s => swap(form.t, form.a, s));
    return `<p><b>${same ? "이미 상자에 있는 곡이에요." : "혹시 이 곡인가요?"}</b> 누르면 그 곡에 내 파트를 넣을 수 있어요.</p>${(same ? [same] : l.slice(0, 3)).map(s => `<button type="button" class="ghost" data-sj="join" data-k="${esc(s.id)}">${esc(s.t)} - ${esc(s.a)}</button>`).join("")}${same ? "" : '<button type="button" class="ghost" data-sj="other">아니요, 다른 곡이에요</button>'}`;
  }
  function boxHtml() {
    if (form?.put) return `<section class="sj">${head("추천곡 넣기", "내가 연주할 수 있는 곡을 넣어 주세요.")}<label class="fl">곡 제목<input data-sjf="t" maxlength="60" autocomplete="off" value="${esc(form.t)}"></label><label class="fl">가수<input data-sjf="a" maxlength="40" autocomplete="off" value="${esc(form.a)}"></label><div class="sjhit">${hint()}</div><p class="sjq">내가 할 수 있는 파트</p>${pick(parts, form.p, "p")}<p class="sjq">이 곡에 필요한 파트 (셋에서 다섯)</p>${pick(parts, form.need, "need")}${err()}<button type="button" class="pri" data-sj="save">상자에 넣기</button><p class="hint">누가 넣었는지는 다른 회원에게 보이지 않아요.</p><button type="button" class="ghost" data-sj="cancel">닫기</button></section>`;
    const l = sorted(), fresh = l.filter(isNew).length, empty = l.filter(s => gap(s).length).length;
    if (!opened && !form) return line(`<b>추천곡 상자</b> ${fresh ? `새 곡이 ${fresh}곡 들어왔어요` : !l.length ? "첫 곡을 넣어 주세요" : empty ? `${empty}곡이 파트를 기다려요` : `${l.length}곡`}`, "펼치기", "bopen");
    if (!l.length) return `<section class="sj">${head("추천곡 상자", "연주할 수 있는 곡을 넣으면 함께할 분을 이어 드려요.", "box")}${shades(["보컬", "기타", "건반"])}<p class="hint">누가 넣었는지는 다른 회원에게 보이지 않아요.</p><button type="button" class="pri" data-sj="put">첫 추천곡 넣기</button></section>`;
    const show = more ? l : l.filter((s, i) => i < FEW || s.id === form?.id);
    return `<section class="sj">${head("추천곡 상자", "빈 파트를 채워 주세요. 누가 넣었는지는 다른 회원에게 보이지 않아요.", "box")}${show.map(one).join("")}${l.length > show.length ? `<button type="button" class="ghost" data-sj="more">${l.length}곡 모두 보기</button>` : ""}<button type="button" class="${l.some(s => gap(s).length && !own(s).length) ? "ghost" : "pri"}" data-sj="put">새 추천곡 넣기</button></section>`;
  }
  function html(m) { if (!me || !ready() || m !== month()) return ["", ""]; const j = current(); watchShow(); return [j ? jamHtml(j) : "", teaser(m) + boxHtml()]; }
  function draw2(m) {
    const a = document.activeElement;
    // 곡을 적는 중에는 다른 분이 상자를 바꿔도 화면을 다시 그리지 않아요
    html(m).forEach((h, i) => { const el = i ? low : box;
      if (el._h !== h && (must || !h || !(form && el.contains(a) && a.matches("input")))) { const d = el.contains(a) && a.dataset, k = d && (d.sj ? `[data-sj="${d.sj}"]` : d.sjf ? `[data-sjf="${d.sjf}"]` : ""); el._h = h; el.innerHTML = h; if (d) ((k && el.querySelector(k)) || el.querySelector("button"))?.focus({ preventScroll: true }); }
    });
    must = false; drawAdm();
  }
  // 상자의 수(n)와 내 기록을 함께 바꿔요. p 가 비면 빼기, 아무 파트도 안 남으면 곡도 없어져요. 그사이 다른 분이 같은 곡을 넣었으면 그 곡에 더해요
  const store = (id, p, song) => put(db, async tx => {
    const b = doc(db, "box", id), w = doc(db, "boxWho", `${id}_${me}`), o = (await tx.get(b)).data(), was = (await tx.get(w)).data()?.p || [];
    if (!o && !song) return "gone"; const need = o ? o.need : song.need, now = p.filter(k => need.includes(k)), n = {}, pt = { ...o?.pt }; if (p.length && !now.length) return "none";
    for (const k of need) { const v = (o?.n[k] || 0) - was.includes(k) + now.includes(k); if (v > 0) n[k] = v; if (v > 0 && !o?.n[k]) pt[k] = serverTimestamp(); }
    if (!Object.keys(n).length) tx.delete(b); else if (o) tx.update(b, { n, pt }); else tx.set(b, { ...song, n, pt, at: serverTimestamp() });
    if (now.length) tx.set(w, { u: me, b: id, p: now, at: serverTimestamp() }); else tx.delete(w);
  });
  const msg = x => { form.msg = x; redo(); }, scroll = q => setTimeout(() => (q && low.querySelector(q) || low).scrollIntoView({ block: "center" }), 80);
  const join = id => { const s = songs.find(x => x.id === id); if (!s) return redo(); const g = gap(s), my = own(s); form = { id, p: my.length ? [...my] : g.length === 1 ? g : (form?.p || []).filter(k => s.need.includes(k)) }; redo(); scroll('[data-sj="save"]'); };
  function saveForm() {
    const f = form, p = parts.filter(k => f.p.includes(k));
    if (f.id) { const x = songs.find(s => s.id === f.id); return p.length ? keep(f.id, p, x?.seed ? { t: x.t, a: x.a, need: x.need } : null) : msg("할 수 있는 파트를 하나 이상 골라 주세요."); }
    const t = f.t.replace(/\s+/g, " ").trim(), a = f.a.replace(/\s+/g, " ").trim(), need = parts.filter(k => f.need.includes(k) || p.includes(k)), id = songId(t, a);
    if (!key(t) || !key(a)) return msg("곡 제목과 가수를 적어 주세요.");
    const same = songs.find(s => s.id === id || swap(t, a, s)); if (same) { join(same.id); form.msg = "이미 상자에 있는 곡이에요. 여기에 내 파트를 넣어 주세요."; return; }
    if (alike(t, songs, a).length && f.ok !== key(t)) { msg("비슷한 곡이 상자에 있어요. 같은 곡인지 골라 주세요."); return scroll(".sjhit"); }
    if (!p.length) return msg("내가 할 수 있는 파트를 하나 이상 골라 주세요.");
    if (need.length < 3 || need.length > 5) return msg(`필요한 파트는 셋에서 다섯까지 골라 주세요. 지금은 ${need.length}개예요.`);
    keep(id, p, { t, a, need });
  }
  function keep(id, p, song) {
    busy = true;
    // 두 분이 같은 순간에 누르면 늦은 쪽은 규칙이 막아요. 새로 읽어서 한 번 더 해 봐요
    return store(id, p, song).catch(e => { if (e.code !== "permission-denied") throw e; return store(id, p, song); }).then(x => {
      if (x === "gone") { form = null; return say("그사이 상자에서 빠진 곡이에요. 새 추천곡으로 넣어 주세요."); }
      if (x === "none") return join(id);
      form = null; say(p.length ? "✓ 상자에 넣었어요. 함께할 분이 정해지면 쪽지로 알려 드려요" : "✓ 내 파트를 뺐어요", true);
    }).catch(fail).finally(() => { busy = false; if (me) redo(); });
  }
  low.addEventListener("input", e => { const k = e.target.dataset.sjf; if (!k || !form) return; form[k] = e.target.value; form.msg = ""; low.querySelector(".sjhit").innerHTML = hint(); low._h = null; });
  low.addEventListener("change", e => { const k = e.target.dataset.sjp, v = e.target.value; if (k && form) { form[k] = e.target.checked ? [...form[k], v] : form[k].filter(x => x !== v); low._h = null; } });
  [box, low].forEach(el => el.addEventListener("click", e => {
    const b = e.target.closest("[data-sj]"), k = b?.dataset.sj, id = b?.dataset.k, j = current(); if (!k || busy) return;
    if (k === "fold") { if (id === "box") { opened = false; since = seenBox(Date.now()); form = null; more = false; } else fold(id); return redo(); }
    if (k === "open") { fold(""); return redo(); }
    if (k === "bopen") { unfold(); return redo(); }
    if (k === "more") { more = true; return redo(); }
    if (k === "put") return needName(() => { form = { put: true, t: "", a: "", p: [], need: ["보컬", "기타", "베이스", "드럼"].filter(x => parts.includes(x)) }; redo(); scroll('[data-sjf="t"]'); });
if (k === "other") { form.ok = key(form.t); form.msg = ""; return redo(); }
    if (k === "join") return needName(() => join(id));
    if (k === "cancel") { form = null; return redo(); }
    if (k === "save") return saveForm();
    if (k === "out") return keep(form.id, []);
    if (k === "talk") return openTalk(id);
    if (k === "chat") { const s = song(j?.s); return s && chat(s); }
    if (!j) return redo();
    if (k === "ask") { ans = null; return redo(); }
    if (k === "yes" || k === "no") {
      if (!live(j)) return redo();
      busy = true; tried.add(j.id);
      return save(doc(db, "jams", j.id, "a", me), { y: k === "yes", at: serverTimestamp() }).then(() => { ans = k === "yes"; return ans && finish(j); }).catch(fail).finally(() => { busy = false; redo(); });
    }
  }));
  // 종과 새 소식: 다른 분이 넣은 지 7일이 안 된 곡 가운데 빈 파트가 있는 것, 새것부터
  const fresh = () => ready() ? songs.filter(s => !s.seed && !own(s).length && gap(s).length && Date.now() - ms(s.at) < 7 * DAY).sort((a, b) => ms(b.at) - ms(a.at)).map(s => ({ id: s.id, t: s.t, a: s.a, at: s.at, gap: gap(s) })) : [];
  // 내가 파트를 넣은 곡에서, 그 뒤에 다른 분이 빈 파트를 채운 것. 누구인지는 앱도 몰라요
  const filled = () => ready() ? songs.filter(s => own(s).length).flatMap(s => { const g = gap(s), rest = !g.length ? "파트가 다 모였어요!" : g.length === 1 ? `이제 ${g[0]}만 있으면 돼요!` : `빈 파트: ${g.join(", ")}`;
    return Object.keys(s.pt || {}).filter(k => s.n[k] && !own(s).includes(k) && ms(s.pt[k]) > ms(mine[s.id].at)).map(k => ({ id: s.id, k, at: ms(s.pt[k]), x: `${s.t}, 누군가 ${k} 파트를 채웠어요. ${rest}` })); }).sort((a, b) => b.at - a.at) : [];
  // 종: 이루어짐, 밝혀짐, 익명 대화방의 새 글. 누구인지는 나오지 않아요
  const news = () => !ready() ? [] : jams.filter(j => j.ok).flatMap(j => { const l = unread(j).sort((a, b) => ms(b.ts) - ms(a.ts)), z = says[j.id] || [];
    return [...(l.length && talk !== j.id ? [{ id: j.id, k: "say", key: l[0].id, at: ms(l[0].ts), x: `${faces(j) ? nm(faces(j)[j.p.indexOf(l[0].k)]) : l[0].k} 님이 ${j.t} 익명 대화방에 글을 썼어요${l.length > 1 ? ` (새 글 ${l.length})` : ""}` }] : []),
      ...(j.s ? [{ id: j.id, k: "open", key: "o", at: ms(j.r), x: `${j.t}, 깜짝 합주를 함께할 분이 밝혀졌어요!` }] : !seenAt()[j.id] ? [{ id: j.id, k: "jam", key: "k", at: ms(z[0]?.ts || j.at), x: `${j.t}, 깜짝 합주가 이루어졌어요! 익명 대화방에서 인사해 보세요` }] : [])]; }).sort((a, b) => b.at - a.at);
  const visit = (k, id) => { if (k !== "open") openTalk(id); else { fold(""); redo(); } };
  const open = id => { unfold(); needName(() => join(id)); };
  // 강제탈퇴한 회원의 파트를 상자에서 빼요
  const drop = async u => { for (const d of (await F.getDocs(query(collection(db, "boxWho"), where("u", "==", u)))).docs) await outBox(F, db, { ...d.data(), id: d.id });
    // 아직 밝혀지지 않은 합주는 통째로 없애요
    for (const d of (await F.getDocs(query(collection(db, "jamSeat"), where("u", "==", u)))).docs) { const x = d.data(), j = (await F.getDoc(doc(db, "jams", x.j))).data(); if (j && !j.s) await scrap(x.j); else await F.deleteDoc(d.ref); } };
  // 합주 하나를 자리와 답까지 지워요 (운영자만)
  async function scrap(id) {
    const w = F.writeBatch(db), l = (await F.getDoc(doc(db, "jamWho", id))).data()?.w || [];
    l.forEach(u => { w.delete(doc(db, "jams", id, "a", u)); w.delete(doc(db, "jamSeat", `${id}_${u}`)); }); w.delete(doc(db, "jamWho", id)); w.delete(doc(db, "jams", id)); await w.commit();
  }

  // ----- 관리자 화면: 뽑기 -----
  function watchAll() {
    if (unAdm) return; const off = e => { if (e.code !== "permission-denied") console.error(e); unAdm = null; };
    unAdm = [onSnapshot(collection(db, "boxWho"), s => { on = rows(s); drawAdm(); }, off), onSnapshot(collection(db, "jamWho"), s => { whos = Object.fromEntries(rows(s).map(x => [x.id, x])); drawAdm(); }, off), onSnapshot(collection(db, "jams"), s => { all = rows(s); drawAdm(); }, off)];
  }
  const here = j => j.w.length && j.w.every(u => names()[u]);
  const nowJams = () => (all || []).filter(j => j.m === month()).map(j => ({ ...j, w: whos?.[j.id]?.w || [], n: whos?.[j.id]?.n || [] })).sort((a, b) => ms(b.at) - ms(a.at));
  // 이번 달에 이미 묶여서 기다리거나 이루어진 분은 빼요. 이번 달에 한 번 묶였던 두 분은 다시 묶지 않아요
  const taken = u => nowJams().some(j => (j.ok || live(j)) && here(j) && j.w.includes(u));
  const ripe = () => songs.filter(s => !nowJams().some(j => j.b === s.id && (j.ok || live(j)))).map(s => ({ ...s, who: on.filter(x => x.b === s.id && names()[x.u] && !taken(x.u)) })).filter(s => s.need.every(k => s.who.some(x => x.p.includes(k))));
  const apart = (u, v) => met(u, v) || nowJams().some(j => j.w.includes(u) && j.w.includes(v));
  const days = () => { const t = Date.now(), a = iso(t), z = iso(Date.parse(last()) - DAY); return { a, z, d: until && until >= a && until <= z ? until : [iso(t + 7 * DAY), z].sort()[0] }; };
  adm.box.addEventListener("toggle", () => { if (!adm.box.open) { names2 = false; plan = sending ? plan : null; adm.body._h = null; } drawAdm(); });
  const showAt = () => Date.parse(last() + `T${SHOW}:00:00+09:00`);
  function drawAdm() {
    if (!me || !isAdmin() || !ready()) { adm.box.hidden = true; if (unAdm && !isAdmin()) { unAdm.forEach(f => f()); unAdm = null; } return; }
    const full = songs.filter(s => !gap(s).length).length; adm.box.hidden = false; adm.sum.textContent = songs.length ? `추천곡 ${songs.length}곡${full ? `, 다 모인 곡 ${full}` : ""}` : "";
    if (!adm.box.open && !sending) return; watchAll(); if (!on || !all || !whos) return; nowJams().forEach(j => { if (j.ok && !j.s && Date.now() < ms(j.r) && ms(j.r) !== showAt()) upd(doc(db, "jams", j.id), { r: Timestamp.fromMillis(showAt()) }).catch(e => console.warn(e)); }); // 오픈마이크 날이 바뀌면 따라가요 // 누가 넣었는지는 이 칸을 열 때만 읽어요
    const l = nowJams(), ok = ripe(), d = days(), dis = sending ? " disabled" : "";
    const h = `<p class="hint">파트가 다 모인 곡에서, 함께한 곡이 없고 팀도 다른 분들을 묶어요. 묶인 분들께 내 이름으로 쪽지가 가요. 서로 누구인지는 오픈마이크 날 저녁 7시까지 운영자만 알아요. 누가 어떤 답을 골랐는지는 운영자에게도 보이지 않아요.</p>
      ${plan ? plan.map((g, i) => `<div class="sjg"><p><b>${esc(g.t)}</b> - ${esc(g.a)}</p><p>${g.w.map((u, n) => `<b>${esc(nm(u))}</b> ${esc(g.p[n])}`).join(" · ")}</p>${plan.length > 1 ? `<button type="button" class="ghost" data-sjn="${i}"${dis}>이 곡은 빼기</button>` : ""}</div>`).join("") + `<label>이날까지 답 받기<input type="date" data-sjd min="${d.a}" max="${d.z}" value="${d.d}"${dis}></label><div class="row"><button type="button" class="ghost" data-sjx="draw"${dis}>다시 뽑기</button><button type="button" class="pri" data-sjx="send"${dis}>${sending || "이대로 쪽지 보내기"}</button></div>`
        : `<button type="button" class="pri" data-sjx="draw"${!ok.length || d.a > d.z || sending ? " disabled" : ""}>${sending || "깜짝 합주 뽑기"}</button>${sending || ok.length ? "" : '<p class="hint">파트가 다 모인 곡이 있으면 뽑을 수 있어요.</p>'}`}
      ${l.length ? `<ul class="my">${l.map(j => { const rest = live(j) && here(j) ? j.w.filter(u => !(j.n || []).includes(u)) : []; return `<li style="align-items:center"><span><b>${esc(j.t)}</b> - ${esc(j.a)}<small style="display:block;color:var(--mute)">${j.w.map(u => esc(nm(u))).join(", ")} · ${j.s ? "밝혀졌어요" : j.ok ? "이루어졌어요 (아직 비밀)" : live(j) ? day(ms(j.c)) + "까지 기다려요" : "쉬어 갔어요"}</small></span>${j.s ? "" : `<span style="display:flex;gap:6px;flex:none">${rest.length && !sending ? `<button type="button" class="ghost" data-sjr="${esc(j.id)}" style="min-height:44px">쪽지 마저 보내기</button>` : ""}<button type="button" class="ghost" data-sjc="${esc(j.id)}" style="min-height:44px;color:var(--acc)"${dis}>${armed === j.id ? "지울까요?" : "지우기"}</button></span>`}</li>`; }).join("")}</ul>` : ""}
      ${songs.length ? `<button type="button" class="ghost" data-sjx="who" aria-expanded="${names2}">${names2 ? "누가 넣었는지 가리기" : "누가 넣었는지 보기"}</button>${names2 ? `<ul class="my">${sorted().filter(s => !s.seed).map(s => `<li style="align-items:center"><span><b>${esc(s.t)}</b> - ${esc(s.a)}<small style="display:block;color:var(--mute)">${on.filter(x => x.b === s.id).map(x => `${esc(nm(x.u))}(${esc(x.p.join(", "))})`).join(", ")}${gap(s).length ? ` · 빈 파트 ${esc(gap(s).join(", "))}` : ""}</small></span><button type="button" class="ghost" data-sjz="${esc(s.id)}" style="min-height:44px;flex:none;color:var(--acc)"${dis}>${armed === s.id ? "지울까요?" : "지우기"}</button></li>`).join("")}</ul>` : ""}` : ""}`;
    if (adm.body._h !== h && !(plan && !sending && adm.body.contains(document.activeElement) && document.activeElement.matches("input"))) { adm.body._h = h; adm.body.innerHTML = h; } // 날짜를 고르는 중에는 다시 그리지 않아요
  }
  const redraw = () => { document.activeElement?.blur?.(); adm.body._h = null; drawAdm(); };
  // 쪽지는 3초에 하나씩만 보낼 수 있어서 차례대로 보내요. 보낸 분은 n 에 적어서 중간에 닫혀도 마저 보낼 수 있어요
  async function tell(j) {
    const u = me; let n = [...(j.n || [])], miss = 0;
    for (const v of j.w) {
      if (n.includes(v)) continue; if (me !== u) return miss;
      try { await note(v, `🎲 깜짝 합주가 도착했어요!\n${cnt(j.w.length)} 분이 모두 연주할 수 있다고 한 곡이에요. ${mon(j.m)} 오픈마이크에서 함께하면 어떨까요?\n${j.t} - ${j.a}\n내 파트: ${j.p[j.w.indexOf(v)]}\n\n함께할 분은 비밀이에요. ${clock(j)}에 밝혀져요.\n2부 맨 위에서 ${day(ms(j.c))}까지 답해 주세요.`.slice(0, 500)); }
      catch (e) { if (e.code !== "permission-denied") throw e; miss++; } // 차단해서 못 보내도 2부 카드는 보여요
      n = [...n, v]; await upd(doc(db, "jamWho", j.id), { n });
    }
    return miss;
  }
  async function send(list) {
    let miss = 0; const total = list.reduce((a, j) => a + j.w.length - (j.n || []).length, 0);
    sending = `쪽지 ${total}개 보내는 중, 닫지 마세요`; redraw();
    try { for (const j of list) miss += await tell(j); say(`✓ 깜짝 합주 쪽지를 보냈어요${miss ? `. ${miss}명은 쪽지를 받을 수 없어서 2부 카드로만 보여요` : ""}`, true); }
    catch (e) { if (e.day) say("쪽지는 하루에 50개까지 보낼 수 있어요. 내일 '쪽지 마저 보내기'를 눌러 주세요."); else fail(e); }
    finally { sending = ""; if (me) redraw(); }
  }
  adm.body.addEventListener("input", e => { const t = e.target, d = t.dataset; if ("sjd" in d) until = t.value; });
  adm.body.addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b || sending) return; const d = b.dataset;
    if (d.sjx === "draw") { plan = draw(ripe(), apart); if (!plan.length) { plan = null; say("지금은 묶을 수 있는 분들이 없어요. 같은 팀이거나 함께한 곡이 있으면 묶지 않아요. 파트를 더 채우면 다시 뽑아 보세요."); } return redraw(); }
    if (d.sjx === "who") { names2 = !names2; return redraw(); }
    if (d.sjn) { plan.splice(d.sjn, 1); return redraw(); }
    if (d.sjz) {
      if (armed !== d.sjz) { armed = d.sjz; armedAt = Date.now(); return redraw(); } if (Date.now() - armedAt < 500) return; armed = "";
      const w = F.writeBatch(db); on.filter(x => x.b === d.sjz).forEach(x => w.delete(doc(db, "boxWho", x.id))); w.delete(doc(db, "box", d.sjz));
      return w.commit().then(() => say("✓ 상자에서 지웠어요", true)).catch(fail).finally(redraw);
    }
    if (d.sjr) { const j = nowJams().find(x => x.id === d.sjr); return j && send([j]); }
    if (d.sjc) {
      if (armed !== d.sjc) { armed = d.sjc; armedAt = Date.now(); return redraw(); } if (Date.now() - armedAt < 500) return; armed = "";
      return scrap(d.sjc).then(() => say("✓ 지웠어요. 이미 보낸 쪽지는 그대로 남아요", true)).catch(fail).finally(redraw);
    }
    if (d.sjx === "send") {
      const ok = ripe(); if (plan.some(g => g.w.some((u, i) => !ok.find(s => s.id === g.b)?.who.some(x => x.u === u && x.p.includes(g.p[i]))))) { plan = null; say("그사이 파트를 빼거나 묶인 분이 있어요. 다시 뽑아 주세요."); return redraw(); }
      const c = Timestamp.fromMillis(Date.parse(days().d + "T23:59:00+09:00")), m = month(), r = Timestamp.fromMillis(showAt()), w = plan.map(g => [doc(collection(db, "jams")), { m, b: g.b, t: g.t, a: g.a, p: g.p, c, r, ok: false, by: me, at: serverTimestamp() }, g.w]);
      sending = "보내는 중"; redraw();
      try { for (const [ref, x, l] of w) { const b = F.writeBatch(db); b.set(ref, x); b.set(doc(db, "jamWho", ref.id), { w: l, n: [] }); l.forEach((u, i) => b.set(doc(db, "jamSeat", `${ref.id}_${u}`), { u, j: ref.id, k: x.p[i] })); await track(() => b.commit())(); } } catch (er) { sending = ""; redraw(); return fail(er); } // 하나씩 저장해야 규칙이 확인할 수 있는 문서 수를 넘지 않아요
      plan = null; send(w.map(([ref, x, l]) => ({ ...x, id: ref.id, w: l, n: [] })));
    }
  });
  return { start, stop, ready, draw: draw2, fresh, filled, news, visit, open, drop };
}
