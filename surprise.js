// 깜짝 합주: 켜 둔 회원 가운데 이음에서 함께한 곡이 없는 셋~다섯 분을 추천곡과 함께 묶어요. 모두 "좋아요"를 누르면 2부에 곡이 올라가고 팀 대화방이 열려요
// surprise/{회원} { p 할 수 있는 파트들, at } 켜 둔 분만 있어요. 본인과 운영자만 읽어요
// jams/{id} { m 달, t 제목, a 가수, w 묶인 회원들, p 맡은 파트들(w 와 같은 순서), c 이때까지 답해요, n 도착 쪽지를 보낸 회원들, by 뽑은 운영자, at, s? 이루어진 2부 곡 } 묶인 분들과 운영자만 읽어요
// jams/{id}/a/{회원} { y 좋아요인지, at } 본인만 읽어요. 운영자도 못 읽어요
// 누가 거절했는지 아무도 모르게: 앱은 남의 답을 읽지 않고, 좋아요를 누른 분이 곡 올리기(finish)를 해 봐요. 모두 좋아요일 때만 보안 규칙이 받아 줘요

const KST = 9 * 36e5, DAY = 864e5, SING = ["보컬", "오카리나"], CHORD = ["기타", "건반"];
// 추천곡 [제목, 가수, band]. band 가 1 이면 드럼과 베이스가 모두 있을 때만, 2 이면 언제나 골라요. 곡을 더하려면 한 줄 더 적어요
export const SONGS = [
  ["걱정말아요 그대", "전인권"], ["너의 의미", "아이유"], ["스물다섯, 스물하나", "자우림", 2], ["제주도의 푸른 밤", "최성원"], ["Stand by Me", "Ben E. King"],
  ["나는 나비", "YB", 1], ["붉은 노을", "이문세", 1], ["여행을 떠나요", "조용필", 1]
];
export const fits = p => { const band = p.includes("드럼") && p.includes("베이스"); return SONGS.filter(s => s[2] === 2 || !!s[2] === band); };
const shuffle = (l, rnd) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
// 모두 다른 파트를 맡게 나눠요. full 이면 노래(보컬, 오카리나)와 반주(기타, 건반)가 꼭 있어야 해요. 못 나누면 null
function assign(g, full, rnd) {
  const go = (i, used) => {
    if (i === g.length) return !full || (used.some(k => SING.includes(k)) && used.some(k => CHORD.includes(k))) ? used : null;
    for (const k of shuffle(g[i].p, rnd)) if (!used.includes(k)) { const r = go(i + 1, [...used, k]); if (r) return r; }
    return null;
  };
  return go(0, []);
}
// people: [{ u, p 파트들 }], met(u, v): 이미 함께한 사이인지. 여러 번 섞어 보고 가장 많은 분이 들어가는 것을 골라요
export function draw(people, met, rnd = Math.random, tries = 300) {
  let best = [], most = 0;
  for (let n = 0; n < tries; n++) {
    const size = 3 + n % 3, gs = [];
    for (const x of shuffle(people, rnd)) {
      const g = gs.find(g => g.length < size && !g.some(y => met(x.u, y.u)) && assign([...g, x], g.length > 1, rnd));
      if (g) g.push(x); else gs.push([x]);
    }
    const ok = gs.filter(g => g.length > 2), sum = ok.reduce((a, g) => a + g.length, 0);
    if (sum > most) { best = ok; most = sum; if (sum === people.length) break; }
  }
  let left = [];
  return best.map(g => {
    const p = assign(g, true, rnd), pool = fits(p), fresh = pool.filter(s => !left.includes(s)), s = shuffle(fresh.length ? fresh : pool, rnd)[0]; left.push(s);
    return { w: g.map(x => x.u), p, t: s[0], a: s[1] };
  });
}

const CSS = `
#sj{margin:0 0 14px}#sj:empty{display:none}.sj{background:var(--card);border:1.5px solid var(--acc);border-radius:18px;padding:16px;display:grid;gap:12px;max-width:640px;margin:0 auto}.sj>*{margin:0}.sj .cast{margin:0;border-radius:14px}
.sjh{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}.sjh h3{margin:0;font:400 23px/1.25 "Black Han Sans","Noto Sans KR",sans-serif}.sjh p{margin:2px 0 0;font-size:15px;color:var(--mute)}.sjf{flex:none;padding:0 10px;font-size:14px;color:var(--mute);text-decoration:underline}
.sjs{text-align:center;font-size:21px;font-weight:700;line-height:1.35}.sjs small{display:block;font-size:15px;font-weight:400;color:var(--mute)}.sjw{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}.sjw span{display:inline-flex;align-items:center;gap:6px;border:1.5px solid var(--pc);border-radius:99px;padding:4px 12px;font-size:15px}.sjw b{color:var(--pc)}
.sj .hint{text-align:center;font-size:15px}.sj>.pri,.sj>.ghost{width:100%;min-height:50px;font-size:17px}.sj .pick label{position:relative;min-height:44px;font-size:16px}.sj .pick input{position:absolute;inset:0;width:100%;height:100%;min-height:0;margin:0;opacity:0;cursor:pointer}.sj .pick label:has(:checked)::before{content:"✓"}.sj .pick label:has(:focus-visible){outline:3px solid var(--acc);outline-offset:2px}
.sj1{display:flex;align-items:center;justify-content:space-between;gap:10px;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:4px 6px 4px 14px;font-size:15px;max-width:640px;margin:0 auto}.sj1 .ghost{flex:none;min-height:44px}.sj1 span{color:var(--mute)}.sj1 b{color:var(--ink)}
.sjg{display:grid;gap:8px;border:1px solid var(--line);border-radius:14px;padding:12px}.sjg p{margin:0}.sjg div{display:grid;grid-template-columns:1fr 1fr;gap:8px}`;

// cast(회원들, 파트들): 캐릭터 무대, shades(파트들): 그림자 무대, met(u, v), note(u, 글): 쪽지, song(id): 2부에 있는 곡, chat(곡), month(): 지금 모집하는 달, last(): 답 받는 마지막 날의 한계(그달 오픈마이크 날), members(): 이름이 있는 회원들, box: 2부 자리, adm: { box, sum, body } 관리자 화면 자리
export function createSurprise({ F, db, esc, track, say, nm, parts, pc, cast, shades, met, note, song, chat, month, last, names, needName, isAdmin, box, adm, changed }) {
  const { doc, collection, query, where, onSnapshot, setDoc, serverTimestamp, Timestamp } = F, save = track(setDoc), upd = track(F.updateDoc), del = track(F.deleteDoc);
  let me = null, un = [], mine, jams = null, all = null, on = null, unAdm = null, ansId = null, unAns = null, ans, tried = new Set(), edit = null, plan = null, sending = "", armed = "", armedAt = 0, busy = false, until = "";
  document.head.append(Object.assign(document.createElement("style"), { textContent: CSS }));
  const ms = t => t?.toMillis?.() ?? Date.now(), fail = e => { console.error(e); say("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."); };
  const day = t => { const d = new Date(t + KST); return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`; }, iso = t => new Date(t + KST).toISOString().slice(0, 10), mon = m => `${Number(m.slice(5))}월`;
  const cnt = n => ({ 3: "세", 4: "네", 5: "다섯" })[n], here = j => j.w.every(u => names()[u]), live = j => !j.s && Date.now() < ms(j.c);
  const rows = s => s.docs.map(d => ({ ...d.data({ serverTimestamps: "estimate" }), id: d.id }));
  const current = () => (jams || []).filter(j => j.m === month() && here(j)).sort((a, b) => ms(b.at) - ms(a.at))[0];
  const folded = () => { try { return localStorage.getItem("om-sj-" + me); } catch (e) { return null; } }, fold = k => { try { localStorage.setItem("om-sj-" + me, k); } catch (e) {} };

  function start(u) {
    stop(); me = u; const off = e => { if (e.code !== "permission-denied") console.error(e); };
    un = [onSnapshot(doc(db, "surprise", u), d => { mine = d.exists() ? d.data() : null; go(); }, off), // 규칙을 게시하기 전에는 mine 이 undefined 로 남아서 아무것도 안 보여요
      onSnapshot(query(collection(db, "jams"), where("w", "array-contains", u)), s => { jams = rows(s); go(); }, off)];
  }
  function stop() { un.forEach(f => f()); un = []; unAns?.(); unAdm?.forEach(f => f()); unAdm = unAns = ansId = null; me = null; mine = ans = undefined; jams = all = on = edit = plan = null; sending = ""; tried = new Set(); box.innerHTML = ""; box._h = null; adm.box.hidden = true; adm.body.innerHTML = ""; }
  const ready = () => mine !== undefined && !!jams;
  function go() { watchAns(); changed(); }
  // 내 답만 읽어요
  function watchAns() {
    const j = current(), id = j && !j.s ? j.id : null; if (id === ansId) return retry(j);
    unAns?.(); unAns = null; ansId = id; ans = undefined;
    if (id) unAns = onSnapshot(doc(db, "jams", id, "a", me), d => { ans = d.exists() ? d.data().y : null; retry(current()); changed(); }, e => { console.error(e); });
  }
  // 마지막 좋아요 뒤에 인터넷이 끊겼을 수도 있어서, 좋아요를 누른 분이 이음을 열 때 한 번씩 더 해 봐요
  function retry(j) { if (j && ans === true && live(j) && !busy && !tried.has(j.id)) { tried.add(j.id); finish(j); } }
  async function finish(j) {
    const u = me, ref = doc(collection(db, "songs"));
    // 아직 모두 좋아요가 아니면 규칙이 막아요. 화면에 곡이 잠깐 나타났다 사라지지 않게 runTransaction 으로 저장해요
    try { await F.runTransaction(db, async tx => { tx.set(ref, { m: j.m, a: j.a, t: j.t, by: u, parts: Object.fromEntries(j.p.map((k, i) => [k, [j.w[i]]])), order: j.p, link: "", ref: "", at: serverTimestamp() }); tx.update(doc(db, "jams", j.id), { s: ref.id }); }); }
    catch (e) { if (e.code !== "permission-denied") { console.warn(e); tried.delete(j.id); } return; }
    say("🎉 깜짝 합주가 이루어졌어요!", true);
    for (const v of j.w) if (v !== u && me === u) await note(v, `🎉 깜짝 합주가 이루어졌어요!\n${j.t} - ${j.a}\n${cnt(j.w.length)} 분이 모두 좋아요를 눌렀어요. 2부의 팀 대화방에서 인사를 나눠 보세요.`).catch(e => console.warn(e)); // 서로 차단했으면 쪽지는 안 가요
  }

  // ----- 2부 맨 위 카드 -----
  const chips = j => `<div class="sjw">${j.w.map((u, i) => `<span style="--pc:${pc(j.p[i])}">${esc(u === me ? "나" : nm(u))} <b>${esc(j.p[i])}</b></span>`).join("")}</div>`;
  const pick = l => `<div class="pick" role="group" aria-label="할 수 있는 파트">${parts.map(k => `<label style="--pc:${pc(k)}"><input type="checkbox" data-sjp value="${esc(k)}"${l.includes(k) ? " checked" : ""}>${esc(k)}</label>`).join("")}</div>`;
  const head = (h, p, key) => `<div class="sjh"><div><h3>${h}</h3><p>${p}</p></div>${key ? `<button type="button" class="sjf" data-sj="fold" data-k="${esc(key)}">접기</button>` : ""}</div>`;
  const line = (t, b = "펼치기", k = "open") => `<div class="sj1"><span>${t}</span><button type="button" class="ghost" data-sj="${k}">${b}</button></div>`;
  function html(m) {
    if (!me || !ready() || m !== month()) return "";
    const j = current(), f = folded();
    if (edit) return `<section class="sj">${head("깜짝 합주", "할 수 있는 파트를 모두 골라 주세요.")}${pick(edit)}<button type="button" class="pri" data-sj="save">${mine ? "이대로 저장하기" : "깜짝 합주 켜기"}</button><p class="hint">켜 둔 분들끼리만 묶어요. 언제든 끌 수 있어요.</p>${mine ? '<button type="button" class="ghost" data-sj="off">깜짝 합주 끄기</button>' : ""}<button type="button" class="ghost" data-sj="cancel">닫기</button></section>`;
    if (j) {
      const s = j.s && song(j.s), st = s ? "done" : j.s ? "" : ans === undefined && live(j) ? "wait" : !live(j) ? "over" : ans === true ? "yes" : ans === false ? "no" : "ask", key = j.id + st, open = f !== key;
      const body = `<p class="sjs">${esc(j.t)}<small>${esc(j.a)}</small></p>${chips(j)}`, stage = cast(j.w, j.p);
      if (st === "wait") return "";
      if (st === "done") return open ? `<section class="sj">${head("깜짝 합주가 이루어졌어요!", `${cnt(j.w.length)} 분이 함께해요.`, key)}${stage}<p class="sjs">${esc(s.t)}<small>${esc(s.a)}</small></p>${chips(j)}<button type="button" class="chat" data-sj="chat" style="min-height:50px;font-size:17px">팀 대화방</button><p class="hint">곡은 대화방에서 이야기해 바꿔도 돼요.</p></section>` : line(`<b>깜짝 합주</b> ${esc(s.t)}`);
      if (st === "ask") return `<section class="sj">${head("깜짝 합주가 도착했어요", `${mon(j.m)} 오픈마이크, 이 곡 어때요?`)}${stage}${body}<p class="hint">${cnt(j.w.length)} 분은 이음에서 아직 함께한 곡이 없어요.</p><button type="button" class="pri" data-sj="yes">좋아요</button><button type="button" class="ghost" data-sj="no">다음에 할게요</button><p class="hint">${day(ms(j.c))}까지 답해 주세요. 고른 답은 다른 분에게 보이지 않아요.</p></section>`;
      if (st === "yes") return open ? `<section class="sj">${head("두근두근 기다리는 중", "모두 좋아요를 누르면 바로 알려 드려요.", key)}${stage}${body}<p class="hint">${day(ms(j.c))}까지 기다려요.</p><button type="button" class="ghost" data-sj="ask">답 바꾸기</button></section>` : line("<b>깜짝 합주</b> 기다리는 중");
      if (st === "no" || st === "over") return open ? `<section class="sj">${head("이번에는 쉬어 가요", "다음에 새로운 만남을 찾아 드릴게요.", key)}${st === "no" ? '<button type="button" class="ghost" data-sj="ask">답 바꾸기</button>' : ""}<button type="button" class="ghost" data-sj="edit">${mine ? "악기 바꾸거나 끄기" : "깜짝 합주 켜기"}</button></section>` : line("<b>깜짝 합주</b> 이번에는 쉬어 가요", mine ? "바꾸기" : "켜기", "edit");
    }
    if (mine) return line(`<b>깜짝 합주 켜짐</b> ${esc(mine.p.join(", "))}`, "바꾸기", "edit");
    return f === "off" ? line("<b>깜짝 합주</b> 누구와 무슨 곡을 할까요?", "펼치기") : `<section class="sj">${head("깜짝 합주", "누구와 무슨 곡을 하게 될까요?", "off")}${shades(["보컬", "기타", "건반"])}<p class="hint">아직 함께한 곡이 없는 분들을 추천곡과 함께 이어 드려요.</p><button type="button" class="pri" data-sj="edit">해 볼래요</button></section>`;
  }
  function draw2(m) { const h = html(m); if (box._h !== h) { const k = box.contains(document.activeElement) && document.activeElement.dataset.sj; box._h = h; box.innerHTML = h; if (k) (box.querySelector(`[data-sj="${k}"]`) || box.querySelector("button"))?.focus({ preventScroll: true }); } drawAdm(); }
  box.addEventListener("change", e => { if (e.target.matches("[data-sjp]") && edit) { const v = e.target.value; edit = e.target.checked ? [...edit, v] : edit.filter(k => k !== v); box._h = null; } });
  box.addEventListener("click", e => {
    const b = e.target.closest("[data-sj]"), k = b?.dataset.sj, j = current(); if (!k || busy) return;
    if (k === "fold") { fold(b.dataset.k); return changed(); }
    if (k === "open") { fold(""); return changed(); }
    if (k === "edit") return needName(() => { edit = [...(mine?.p || [])]; changed(); });
    if (k === "cancel") { edit = null; return changed(); }
    if (k === "save") {
      if (!edit.length) return say("할 수 있는 파트를 하나 이상 골라 주세요.");
      const p = parts.filter(x => edit.includes(x)), was = mine; return save(doc(db, "surprise", me), { p, at: serverTimestamp() }).then(() => { edit = null; changed(); say(was ? "✓ 저장했어요" : "✓ 깜짝 합주를 켰어요. 짝을 찾으면 쪽지로 알려 드려요", true); }).catch(fail);
    }
    if (k === "off") return del(doc(db, "surprise", me)).then(() => { edit = null; changed(); say("✓ 깜짝 합주를 껐어요", true); }).catch(fail);
    if (k === "chat") { const s = song(j?.s); return s && chat(s); }
    if (!j) return changed();
    if (k === "ask") { ans = null; return changed(); }
    if (k === "yes" || k === "no") {
      if (!live(j)) return changed();
      busy = true; tried.add(j.id);
      return save(doc(db, "jams", j.id, "a", me), { y: k === "yes", at: serverTimestamp() }).then(() => { ans = k === "yes"; return ans && finish(j); }).catch(fail).finally(() => { busy = false; changed(); });
    }
  });

  // ----- 관리자 화면: 뽑기 -----
  function watchAll() {
    if (unAdm) return; const off = e => { if (e.code !== "permission-denied") console.error(e); unAdm = null; };
    unAdm = [onSnapshot(collection(db, "surprise"), s => { on = rows(s).map(x => ({ u: x.id, p: x.p })); drawAdm(); }, off), onSnapshot(collection(db, "jams"), s => { all = rows(s); drawAdm(); }, off)];
  }
  const nowJams = () => (all || []).filter(j => j.m === month()).sort((a, b) => ms(b.at) - ms(a.at));
  // 이번 달에 이미 묶여서 기다리거나 이루어진 분은 빼요. 이번 달에 한 번 묶였던 두 분은 다시 묶지 않아요
  const free = () => on.filter(x => names()[x.u] && !nowJams().some(j => (j.s || live(j)) && here(j) && j.w.includes(x.u)));
  const apart = (u, v) => met(u, v) || nowJams().some(j => j.w.includes(u) && j.w.includes(v));
  const days = () => { const t = Date.now(), a = iso(t), z = last(); return { a, z, d: until && until >= a && until <= z ? until : [iso(t + 7 * DAY), z].sort()[0] }; };
  function drawAdm() {
    if (!me || !isAdmin() || !ready()) { adm.box.hidden = true; if (unAdm && !isAdmin()) { unAdm.forEach(f => f()); unAdm = null; } return; }
    watchAll(); if (!on || !all) return; adm.box.hidden = false;
    const who = on.filter(x => names()[x.u]), l = nowJams(), fr = free(), d = days(), dis = sending ? " disabled" : ""; adm.sum.textContent = who.length ? `${who.length}명 켬` : "";
    const h = `<p class="hint">켜 둔 분 가운데 함께한 곡이 없고 팀도 다른 셋~다섯 분을 묶어요. 묶인 분들께 내 이름으로 쪽지가 가요. 누가 어떤 답을 골랐는지는 운영자에게도 보이지 않아요.</p>
      <p><b>켜 둔 분</b> ${who.map(x => `${esc(nm(x.u))}(${esc(x.p.join(", "))})`).join(", ") || "아직 없어요. 2부 맨 위에서 켤 수 있다고 알려 주세요."}</p>
      ${plan ? plan.map((g, i) => `<div class="sjg"><p>${g.w.map((u, n) => `<b>${esc(nm(u))}</b> ${esc(g.p[n])}`).join(" · ")}</p><div><input data-sjt="${i}" maxlength="60" value="${esc(g.t)}" aria-label="곡 제목"${dis}><input data-sja="${i}" maxlength="40" value="${esc(g.a)}" aria-label="가수"${dis}></div><button type="button" class="ghost" data-sjn="${i}"${dis}>다른 추천곡</button></div>`).join("") + `<label>이날까지 답 받기<input type="date" data-sjd min="${d.a}" max="${d.z}" value="${d.d}"${dis}></label><div class="row"><button type="button" class="ghost" data-sjx="draw"${dis}>다시 뽑기</button><button type="button" class="pri" data-sjx="send"${dis}>${sending || "이대로 쪽지 보내기"}</button></div>`
        : `<button type="button" class="pri" data-sjx="draw"${fr.length < 3 || d.a > d.z || sending ? " disabled" : ""}>${sending || "깜짝 합주 뽑기"}</button>${sending ? "" : fr.length < 3 ? '<p class="hint">아직 안 묶인 분이 셋 이상이면 뽑을 수 있어요.</p>' : ""}`}
      ${l.length ? `<ul class="my">${l.map(j => { const rest = live(j) && here(j) ? j.w.filter(u => !(j.n || []).includes(u)) : []; return `<li style="align-items:center"><span><b>${esc(j.t)}</b> - ${esc(j.a)}<small style="display:block;color:var(--mute)">${j.w.map(u => esc(nm(u))).join(", ")} · ${j.s ? "이루어졌어요" : live(j) ? day(ms(j.c)) + "까지 기다려요" : "쉬어 갔어요"}</small></span>${j.s ? "" : `<span style="display:flex;gap:6px;flex:none">${rest.length && !sending ? `<button type="button" class="ghost" data-sjr="${esc(j.id)}" style="min-height:44px">쪽지 마저 보내기</button>` : ""}<button type="button" class="ghost" data-sjc="${esc(j.id)}" style="min-height:44px;color:var(--acc)"${dis}>${armed === j.id ? "지울까요?" : "지우기"}</button></span>`}</li>`; }).join("")}</ul>` : ""}`;
    if (adm.body._h !== h && !(plan && !sending && adm.body.contains(document.activeElement) && document.activeElement.matches("input"))) { adm.body._h = h; adm.body.innerHTML = h; } // 곡을 고쳐 쓰는 중에는 다시 그리지 않아요
  }
  const redraw = () => { document.activeElement?.blur?.(); adm.body._h = null; drawAdm(); };
  // 쪽지는 3초에 하나씩만 보낼 수 있어서 차례대로 보내요. 보낸 분은 n 에 적어서 중간에 닫혀도 마저 보낼 수 있어요
  async function tell(j) {
    const u = me; let n = [...(j.n || [])], miss = 0;
    for (const v of j.w) {
      if (n.includes(v)) continue; if (me !== u) return miss;
      try { await note(v, `🎲 깜짝 합주가 도착했어요!\n${mon(j.m)} 오픈마이크에서 ${cnt(j.w.length)} 분이 함께하면 어떨까요?\n${j.t} - ${j.a}\n${j.w.map((x, i) => `${nm(x)}(${j.p[i]})`).join(", ")}\n\n2부 맨 위에서 ${day(ms(j.c))}까지 답해 주세요.`.slice(0, 500)); }
      catch (e) { if (e.code !== "permission-denied") throw e; miss++; } // 차단해서 못 보내도 2부 카드는 보여요
      n = [...n, v]; await upd(doc(db, "jams", j.id), { n });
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
  adm.body.addEventListener("input", e => { const t = e.target, d = t.dataset; if (d.sjt) plan[d.sjt].t = t.value; if (d.sja) plan[d.sja].a = t.value; if ("sjd" in d) until = t.value; });
  adm.body.addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b || sending) return; const d = b.dataset;
    if (d.sjx === "draw") { plan = draw(free(), apart); if (!plan.length) { plan = null; say("지금은 묶을 수 있는 분들이 없어요. 노래와 기타나 건반이 있어야 하고, 같은 팀이거나 함께한 곡이 있으면 묶지 않아요."); } return redraw(); }
    if (d.sjn) { const g = plan[d.sjn], l = fits(g.p), i = l.findIndex(s => s[0] === g.t); [g.t, g.a] = l[(i + 1) % l.length]; return redraw(); }
    if (d.sjr) { const j = all.find(x => x.id === d.sjr); return j && send([j]); }
    if (d.sjc) {
      if (armed !== d.sjc) { armed = d.sjc; armedAt = Date.now(); return redraw(); } if (Date.now() - armedAt < 500) return; armed = "";
      const j = all.find(x => x.id === d.sjc), w = F.writeBatch(db); if (!j) return; j.w.forEach(u => w.delete(doc(db, "jams", j.id, "a", u))); w.delete(doc(db, "jams", j.id));
      return w.commit().then(() => say("✓ 지웠어요. 이미 보낸 쪽지는 그대로 남아요", true)).catch(fail).finally(redraw);
    }
    if (d.sjx === "send") {
      if (plan.some(g => !g.t.trim() || !g.a.trim())) return say("곡 제목과 가수를 적어 주세요.");
      const ok = free().map(x => x.u); if (plan.some(g => g.w.some(u => !ok.includes(u)))) { plan = null; say("그사이 끄거나 묶인 분이 있어요. 다시 뽑아 주세요."); return redraw(); }
      const c = Timestamp.fromMillis(Date.parse(days().d + "T23:59:00+09:00")), m = month(), w = plan.map(g => [doc(collection(db, "jams")), { m, t: g.t.trim(), a: g.a.trim(), w: g.w, p: g.p, c, n: [], by: me, at: serverTimestamp() }]);
      sending = "보내는 중"; redraw();
      try { for (const [r, x] of w) await save(r, x); } catch (er) { sending = ""; redraw(); return fail(er); } // 하나씩 저장해야 규칙이 확인할 수 있는 문서 수를 넘지 않아요
      plan = null; send(w.map(([r, x]) => ({ ...x, id: r.id })));
    }
  });
  return { start, stop, ready, draw: draw2, on: ready };
}
