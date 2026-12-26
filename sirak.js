// 시락실: 시를 나누는 방과, 1부 중간의 시 낭송 순서 "시락(詩樂)" 신청 (index.html 이 불러요)
// poems/{id} = { t: 제목, a: 시인(빈칸이면 자작시), x: 자작시는 시, 다른 시인의 시는 느낌, u: 올린 사람, h: 하트 누른 회원들, at: 올린 때, ed: 고쳤는지 }
// poemComments/{id} = { r: 어느 시, u: 쓴 사람, x: 글, at, ed: 고쳤는지 }
// readings/{id} = { m: 어느 달, n: 낭송하는 사람 이름, t: 시 제목, u: 신청한 회원, at }
// dayReacts/{시~회원} = { r: 오늘의 시의 key, u: 회원, k: [고른 반응들], at }, dayComments/{id} = { r, u, x, at, ed }: 오늘의 시에 단 반응과 댓글. 시에 붙어서 그 시가 다시 나오는 날에도 보여요
// 1부에서 시락이 몇 번째인지와 낭송 순서는 다른 팀처럼 stageOrder 에 저장해요 (index.html 의 p1Order)
// 오늘의 시는 poems.js 에 들어 있어요. 저작권 보호 기간이 끝난 시만 넣고, 한국 날짜로 하루에 한 편씩, 그 철에 어울리는 시를 차례로 보여 줘요
// 지난 시는 처음 나온 날(FIRST)부터 어제까지 넘겨 봐요. 내일 시는 미리 보여 주지 않아요
// 시 책갈피(내 메뉴)는 내가 ♥ 공감을 누른 시예요. 오늘의 시는 dayReacts 의 k 에 "♥", 회원의 시는 poems 의 h. 따로 저장하는 것은 없어요
// 보안 규칙을 게시하기 전에는 읽히지 않아서(ready 가 false) 메뉴에도 1부에도 안 보여요
const STEP = 20, LONG = 24; // 한 번에 보여 주는 시, 이보다 줄이 많은 시는 접어 둬요
const FIRST = Date.UTC(2026, 11, 23) / 864e5; // 오늘의 시가 처음 나온 날 (1970년부터 센 날수, 한국 날짜)
export const SIRAK = "시락";

// mile(): 이음마일리지(없을 수 있어요), root: 시락실 화면, month(): 보고 있는 달, over(): 끝난 달인지, head(): "1월 22일 금요일 오픈마이크", ask(go): 이름과 달을 확인하고 이어서 하기, late(): 그 사이 달이 끝났을 때, land(): 시락실 화면으로 가기, changed(): 바깥도 다시 그려야 할 때, reacts: 고를 수 있는 반응 { 그림: 뜻 }, canFix(): 댓글을 고칠 수 있는 규칙인지, fixCom(ref, x): 댓글 고치는 창 열기
export function createSirak({ mile, mn, F, db, root, esc, track, say, nm, face, needName, isAdmin, month, over, head, ask, late, land, changed, reacts = {}, canFix, fixCom }) {
  const { doc, collection, query, where, orderBy, limit, onSnapshot, serverTimestamp } = F;
  const POEMS = collection(db, "poems"), COMS = collection(db, "poemComments"), READS = collection(db, "readings"), DREA = collection(db, "dayReacts"), DCOM = collection(db, "dayComments");
  const upd = track(F.updateDoc), add = track(F.addDoc), del = track(F.deleteDoc), put = track(F.setDoc), commit = track(b => b.commit());
  let me = null, poems = null, reads = null, unPoems = null, unReads = null, lim = STEP, full = false, on = false, tab = "all", armed = null, want = null, mine = null, poemId = null, readId = null, readM = "", font = false, daily = null, loading = null, past = null, wantDay = null, marks = null, sort = "t", pastSort = "d", reading = null, day = null; // past: 넘겨 보는 지난 날(null 이면 오늘), wantDay: 찾아갈 오늘의 시, marks: 책갈피에 담긴 시, reading: 그 가운데 펼친 시 // day: 오늘의 시에 달린 것 { key, un: 듣기 끄기, re: 반응, co: 댓글, pick: 반응 고르는 칸 }
  const coms = new Map(), subs = new Map(), els = new Map(), all = new Set(), wide = new Set(); // 시 id 마다: 댓글, 댓글 듣기, 화면 조각, 댓글을 다 펼친 시, 접지 않고 펼친 시

  const $ = s => root.querySelector(s), set = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h; } };
  const ms = t => t?.toMillis?.() ?? Date.now(), row = d => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) });
  const when = t => { const d = new Date(ms(t)), y = d.getFullYear(); return (y === new Date().getFullYear() ? "" : y + "/") + `${d.getMonth() + 1}/${d.getDate()}`; };
  const fail = e => { console.error(e); say("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."); };
  const line = r => `<b>${esc(r.n)}</b> <span>「${esc(r.t)}」</span>`;
  const can = r => r.u === me || isAdmin();

  const FORM = `<form class="lga" hidden><input maxlength="300" placeholder="댓글을 적어 주세요" aria-label="댓글" autocomplete="off"><button class="pri">남기기</button></form>`;
  root.innerHTML = `<div class="srt"><div><h2 id="srT"><span data-nm="s">시락실</span> <small lang="zh-Hant">詩樂室</small></h2><p>시를 쓰고 읽고 나누는 방</p></div><button type="button" class="pri" data-s="new">시 올리기</button></div>
    <article class="rvc srday" aria-label="오늘의 시" hidden><div class="srp"></div><div class="act"></div><div class="rvk" role="group" aria-label="반응 고르기" hidden></div><div class="src"></div>${FORM}</article>
    <button type="button" class="ghost srpast" data-s="dlist">지난 시 모두 보기</button>
    <div class="srm"><h3></h3><p class="hint"></p><ol></ol><button type="button" class="join" data-s="read" style="--pc:var(--acc)">+ 시 낭송 신청</button></div>
    <div class="srk" role="group" aria-label="시 고르기"><button type="button" class="tab2" data-s="all">모두</button><button type="button" class="tab2" data-s="own">자작시</button><button type="button" class="tab2" data-s="love">좋아하는 시</button></div>
    <p class="empty" role="status" hidden></p><div class="srl"></div><button type="button" class="ghost lgm" data-s="more" hidden>시 더 보기</button>`;
  const list = $(".srl"), note = $(".empty");

  const box = document.createElement("div"); document.body.append(box);
  box.innerHTML = `<dialog aria-labelledby="srPH" class="srd"><form class="dl"><h2 id="srPH"></h2><div class="pick" style="--pc:var(--acc)"><label><input type="radio" name="srk1" value="own" checked>내가 쓴 시</label><label><input type="radio" name="srk1" value="love">다른 시인의 시</label></div>
      <input name="t" placeholder="시 제목" aria-label="시 제목" required maxlength="60" autocomplete="off"><input name="a" placeholder="시인 이름" aria-label="시인 이름" maxlength="40" autocomplete="off">
      <textarea name="x" rows="10"></textarea><p class="hint"></p><div class="row"><button type="button" class="ghost" data-x>취소</button><button class="pri">올리기</button></div></form></dialog>
    <dialog aria-labelledby="srRH"><form class="dl"><p class="monl"></p><h2 id="srRH"></h2><input name="n" placeholder="낭송하는 분 이름" aria-label="낭송하는 분 이름" required maxlength="20" autocomplete="off">
      <input name="t" placeholder="시 제목" aria-label="시 제목" required maxlength="60" autocomplete="off">
      <p class="hint">1부 공연 순서의 "시락" 자리에 바로 보여요.</p><div class="row"><button type="button" class="ghost" data-x>취소</button><button class="pri">신청</button></div></form></dialog>
    <dialog aria-labelledby="srLH" class="srb"><div class="dl"><h2 id="srLH">지난 오늘의 시</h2><div class="pick" role="group" aria-label="정렬"><button type="button" class="tab2" data-b="d">날짜순</button><button type="button" class="tab2" data-b="t">가나다순</button><button type="button" class="tab2" data-b="a">작가별</button></div>
      <div class="srbl"></div><div class="row"><button type="button" class="ghost" data-x>닫기</button></div></div></dialog>
    <dialog aria-labelledby="srBH" class="srb"><div class="dl"><h2 id="srBH">시 책갈피</h2><div class="pick" role="group" aria-label="정렬"><button type="button" class="tab2" data-b="t">가나다순</button><button type="button" class="tab2" data-b="a">작가별</button></div>
      <div class="srbl"></div><div class="row"></div></div></dialog>`;
  const [pDlg, rDlg, lDlg, bDlg] = box.querySelectorAll("dialog"), pf = pDlg.querySelector("form"), rf = rDlg.querySelector("form");
  const at = (f, n) => f.querySelector(`[name="${n}"]`), isOwn = () => pf.querySelector("[type=radio]:checked").value === "own";
  function shape() { // 내가 쓴 시인지 다른 시인의 시인지에 맞춰 칸을 바꿔요
    const own = isOwn(), a = at(pf, "a"), x = at(pf, "x"); a.hidden = own; a.required = !own;
    x.maxLength = own ? 3000 : 500; x.required = own; x.placeholder = own ? "시를 적어 주세요. 줄을 바꾼 그대로 보여요." : "이 시를 좋아하는 까닭이나 느낌을 적어 주세요."; x.setAttribute("aria-label", own ? "시" : "느낌");
    pf.querySelector(".hint").textContent = own ? "로그인한 회원에게만 보여요." : "다른 시인의 시는 저작권이 있을 수 있어요. 시 전체를 옮겨 적지 말고 제목과 시인, 느낌만 적어 주세요.";
  }
  pDlg.addEventListener("change", shape); for (const d of [pDlg, rDlg, lDlg]) d.querySelector("[data-x]").onclick = () => d.close();

  // ----- 읽기 -----
  function watch() {
    const n = lim, old = unPoems, u = me;
    unPoems = onSnapshot(query(POEMS, orderBy("at", "desc"), limit(n)), s => {
      if (me !== u || n !== lim) return;
      full = s.size === n; poems = s.docs.map(d => ({ ...row(d), wait: d.metadata.hasPendingWrites }));
      if (want && full && !poems.some(p => p.id === want)) return grow(n + 200); // 내가 쓴 글이나 찾기에서 온 옛 시까지 읽어요
      draw(); changed();
    }, e => { console.warn(e); if (me !== u) return; unPoems = null; poems = null; changed(); });
    old?.();
  }
  function grow(n) { if (n > lim) { lim = n; watch(); } }
  function hear(id) {
    if (subs.has(id)) return;
    subs.set(id, onSnapshot(query(COMS, where("r", "==", id)), s => { coms.set(id, s.docs.map(row).sort((a, b) => ms(a.at) - ms(b.at))); draw(); }, e => { console.warn(e); subs.delete(id); }));
  }
  const drop = id => { subs.get(id)?.(); subs.delete(id); coms.delete(id); };
  const readsOf = m => (reads || []).filter(r => r.m === m).sort((a, b) => ms(a.at) - ms(b.at));

  // ----- 오늘의 시: 모두가 같은 날 같은 시를 봐요 -----
  const today = () => Math.floor((Date.now() + 9 * 36e5) / 864e5), shown = () => past !== null && past < today() ? past : today(); // 한국 날짜. 자정을 넘기면 저절로 새 시
  const poemOf = n => { // 한국 날짜가 같으면 누구에게나 같은 시
    const w = ["겨울", "봄", "여름", "가을"][Math.floor((new Date(n * 864e5).getUTCMonth() + 1) % 12 / 3)], l = daily.filter(p => !p.w || p.w === w);
    return l[n % l.length];
  };
  const dayPoem = () => poemOf(shown());
  const dayName = n => { const d = new Date(n * 864e5), y = d.getUTCFullYear(); return (y === new Date(today() * 864e5).getUTCFullYear() ? "" : y + "년 ") + `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`; };
  const lastDay = key => { for (let n = today(); n >= FIRST; n--) if (dayKey(poemOf(n)) === key) return n; return null; }; // 그 시가 가장 나중에 나온 날
  const loadDaily = () => loading ||= import("./poems.js?v=1").then(m => { daily = m.POEMS; }, e => { loading = null; throw e; });
  function turn(n) { past = n < today() ? Math.max(n, FIRST) : null; armed = null; draw(); }
  const dayKey = p => p.s.split("/wiki/").pop().replaceAll("/", "~"); // 반응과 댓글이 붙는 이름. 위키문헌 주소에서 와요
  function hearDay(key) { // 오늘의 시에 달린 반응과 댓글만 읽어요. 보안 규칙을 게시하기 전에는 읽히지 않아서 단추도 안 보여요
    if (day?.key === key) return; day?.un(); const box = $(".srday"), f = box.querySelector(".lga"); f.reset(); f.hidden = true;
    const d = day = { key }, on = k => onSnapshot(query(k === "re" ? DREA : DCOM, where("r", "==", key)), s => { if (day !== d) return; d[k] = s.docs.map(row).sort((a, b) => ms(a.at) - ms(b.at)); drawDay(); }, e => { console.warn(e); d[k] = null; if (day === d) drawDay(); });
    const a = on("re"), b = on("co"); d.un = () => { a(); b(); };
  }
  function drawDay() {
    const e = $(".srday"), q = x => e.querySelector(x); e.hidden = $(".srpast").hidden = !daily?.length || !me; if (e.hidden) return;
    if (wantDay) { past = lastDay(wantDay); if (past === today()) past = null; wantDay = null; }
    const n = shown(), old = n < today(), p = dayPoem(), l = p.x.split("\n"), long = !wide.has(p.s) && l.length > LONG;
    hearDay(dayKey(p));
    set(q(".srp"), `<div class="srdh"><span><b>${old ? "지난 시" : "오늘의 시"}</b> ${dayName(n)}</span><span class="srnv">${n > FIRST ? `<button type="button" data-s="dprev">‹ ${old ? "전날" : "어제"}</button>` : ""}${old ? `<button type="button" data-s="dnext">${n + 1 === today() ? "오늘" : "다음 날"} ›</button>` : ""}</span></div><h3>${esc(p.t)} <small>${esc(p.a)}${p.tr ? `, ${esc(p.tr)} 옮김` : ""}</small></h3><p class="srx">${esc(long ? l.slice(0, LONG - 6).join("\n") : p.x)}</p>${long ? `<button type="button" class="sro" data-s="dopen">시 끝까지 보기</button>` : ""}
      <a class="srsrc" href="${esc(p.s)}" target="_blank" rel="noopener">출처: ${p.b ? `『${esc(p.b)}』, ` : ""}위키문헌 ↗</a>`);
    $(".srpast").hidden = today() <= FIRST;
    const ok = day.re && day.co, who = k => (day.re || []).filter(x => x.k.includes(k)).map(x => x.u), my = day.re?.find(x => x.u === me)?.k || [];
    const pills = ["♥", ...Object.keys(reacts).filter(k => who(k).length).sort((a, b) => who(b).length - who(a).length)];
    set(q(".act"), ok ? pills.map(k => { const us = who(k), hit = my.includes(k), t = k === "♥" ? "공감" : reacts[k];
      return `<button type="button" class="hb" data-s="dre" data-k="${k}" aria-pressed="${hit}" aria-label="${t} ${us.length}개" title="${esc(us.map(nm).join(", ") || t)}">${k === "♥" && !hit ? "♡" : k} ${us.length || t}</button>`; }).join("")
      + `<button type="button" class="hb" data-s="dpick" aria-expanded="${!!day.pick}" aria-label="다른 반응 고르기">🙂＋</button><button type="button" class="hb" data-s="com" aria-expanded="${!q(".lga").hidden}">💬 댓글 ${day.co.length || "달기"}</button>` : "");
    q(".rvk").hidden = !ok || !day.pick;
    set(q(".rvk"), Object.keys(reacts).map(k => `<button type="button" data-s="dre" data-k="${k}" aria-pressed="${my.includes(k)}" aria-label="${reacts[k]}" title="${reacts[k]}">${k}</button>`).join(""));
    set(q(".src"), ok ? comHtml(day.co, day.key) : "");
  }
  function reactDay(k) {
    const now = day.re.find(x => x.u === me)?.k || [], next = now.includes(k) ? now.filter(x => x !== k) : [...now, k], ref = doc(DREA, day.key + "~" + me);
    (next.length ? put(ref, { r: day.key, u: me, k: next, at: serverTimestamp() }) : del(ref)).then(() => { if (k === "♥" && !now.includes(k)) kept(); }).catch(fail);
  }
  const kept = () => say("♥ 시 책갈피에 담았어요 · 오른쪽 위 내 메뉴에서 모아 볼 수 있어요", true);
  document.addEventListener("visibilitychange", () => { if (on && !document.hidden) drawDay(); }); // 자정을 넘겨 다시 열었을 때

  const ko = (a, b) => a.localeCompare(b, "ko", { numeric: true });
  const sorted = (l, k) => l.sort((a, b) => k === "a" ? ko(a.a, b.a) || ko(a.t, b.t) : ko(a.t, b.t) || ko(a.a, b.a)); // t: 가나다순, a: 작가별
  const rowsHtml = (l, k, attr, info) => l.map((x, i) => (k === "a" && x.a !== l[i - 1]?.a ? `<h3>${esc(x.a)} <small>${l.filter(y => y.a === x.a).length}편</small></h3>` : "") + `<button type="button" class="wr" ${attr(x)}><span>${esc(x.t)}</span><small>${info(x)}</small></button>`).join("");
  function drawPast() { // 지난 시 목록. 날짜순은 어제부터 거꾸로 달마다 묶고, 가나다순과 작가별은 같은 시가 여러 번 나왔으면 마지막 날 하나만
    let l = [], h = "", m = "";
    for (let n = today() - 1; n >= FIRST; n--) { const p = poemOf(n); l.push({ n, t: p.t, a: p.a, s: p.s }); }
    if (pastSort === "d") for (const x of l) {
      const d = new Date(x.n * 864e5), k = `${d.getUTCFullYear()}년 ${d.getUTCMonth() + 1}월`; if (k !== m) h += `<h3>${m = k}</h3>`;
      h += rowsHtml([x], "d", x => `data-n="${x.n}"`, x => `${d.getUTCDate()}일 · ${esc(x.a)}`);
    } else {
      const seen = new Set(); l = l.filter(x => !seen.has(x.s) && seen.add(x.s));
      h = rowsHtml(sorted(l, pastSort), pastSort, x => `data-n="${x.n}"`, x => `${esc(x.a)} · ${dayName(x.n)}`);
    }
    set(lDlg.querySelector(".srbl"), h); lDlg.querySelectorAll("[data-b]").forEach(b => b.setAttribute("aria-pressed", b.dataset.b === pastSort));
  }
  function openPast() { pastSort = "d"; drawPast(); lDlg.showModal(); lDlg.querySelector(".srbl").scrollTop = 0; }
  lDlg.addEventListener("click", e => {
    const b = e.target.closest("[data-n],[data-b]"); if (!b) return;
    if (b.dataset.b) { pastSort = b.dataset.b; drawPast(); lDlg.querySelector(".srbl").scrollTop = 0; return; }
    lDlg.close(); turn(Number(b.dataset.n)); $(".srday").scrollIntoView({ block: "start" });
  });

  // ----- 시 책갈피: 내가 ♥ 공감을 누른 시. 창을 열 때 읽고, 나만 봐요 -----
  async function openMarks() {
    const u = me; marks = reading = null; drawMarks(); bDlg.showModal();
    try {
      const [d, p] = await Promise.all([F.getDocs(query(DREA, where("u", "==", u))).catch(e => { if (e.code === "permission-denied") return { docs: [] }; throw e; }), F.getDocs(query(POEMS, where("h", "array-contains", u))), loadDaily()]);
      if (me !== u) return;
      const by = new Map(daily.map(x => [dayKey(x), x]));
      marks = [...d.docs.map(row).filter(x => x.k.includes("♥") && by.has(x.r)).map(x => { const v = by.get(x.r); return { id: x.r, day: true, k: x.k, t: v.t, a: v.a, x: v.x, s: v.s, b: v.b }; }),
        ...p.docs.map(row).map(x => ({ id: x.id, t: x.t, a: x.a || nm(x.u), x: x.x, own: !x.a, u: x.u }))];
    } catch (e) { console.warn(e); if (me !== u) return; marks = false; }
    drawMarks();
  }
  function drawMarks() {
    const q = x => bDlg.querySelector(x), r = reading, box = q(".srbl"), rows = r ? [r] : sorted((marks || []).filter(x => !x.off), sort);
    q("h2").textContent = r ? r.t : "시 책갈피"; q(".pick").hidden = !!r || rows.length < 2; q(".pick").querySelectorAll("[data-b]").forEach(b => b.setAttribute("aria-pressed", b.dataset.b === sort));
    const from = x => x.day ? "" : x.own ? " · 회원 자작시" : ` · ${esc(nm(x.u))} 님이 소개`;
    set(box, r ? `<p class="hint">${esc(r.a)}${from(r)}</p><p class="srx${r.day || r.own ? "" : " feel"}">${esc(r.x)}</p>${r.day ? `<p class="hint">출처: ${r.b ? `『${esc(r.b)}』, ` : ""}위키문헌</p>` : ""}`
      : marks === null ? `<p class="hint">불러오는 중…</p>` : marks === false ? `<p class="hint">불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</p>`
      : !rows.length ? `<p class="hint">아직 담은 시가 없어요. ${esc(mn("s"))}에서 시 아래의 ♡ 공감을 누르면 여기에 모여요.</p>`
      : `<p class="hint">♡ 공감을 누른 시 ${rows.length}편이에요. 이 목록은 나만 볼 수 있어요.</p>` + rowsHtml(rows, sort, x => `data-i="${marks.indexOf(x)}"`, x => esc(x.a) + from(x)));
    set(q(".row"), r ? `<button type="button" class="ghost" data-b="back">‹ 목록</button><button type="button" class="ghost" data-b="off">${r.off ? "♡ 다시 담기" : "♥ 빼기"}</button><button type="button" class="pri" data-b="go">${esc(mn("s"))}에서 보기</button>` : `<button type="button" class="ghost" data-b="x">닫기</button>`);
  }
  function mark(x) { // 빼기와 다시 담기 = 공감을 거두고 다시 누르기
    x.off = !x.off; const undo = e => { x.off = !x.off; drawMarks(); fail(e); };
    if (!x.day) return upd(doc(POEMS, x.id), { h: x.off ? F.arrayRemove(me) : F.arrayUnion(me) }).catch(undo);
    const k = x.off ? x.k.filter(y => y !== "♥") : [...x.k.filter(y => y !== "♥"), "♥"], ref = doc(DREA, x.id + "~" + me);
    (k.length ? put(ref, { r: x.id, u: me, k, at: serverTimestamp() }) : del(ref)).catch(undo);
  }
  let keepTop = 0; // 시를 읽고 돌아왔을 때 목록에서 보던 자리
  bDlg.addEventListener("click", e => {
    const b = e.target.closest("[data-b],[data-i]"); if (!b) return; const k = b.dataset.b, box = bDlg.querySelector(".srbl");
    if (b.dataset.i) { keepTop = box.scrollTop; reading = marks[b.dataset.i]; drawMarks(); box.scrollTop = 0; return; }
    if (k === "x") return bDlg.close();
    if (k === "go") { const r = reading; bDlg.close(); land(); return api.go(r.id, r.day); }
    if (k === "off") mark(reading);
    if (k === "back") reading = null;
    if (k === "t" || k === "a") sort = k;
    drawMarks(); if (k !== "off") box.scrollTop = k === "back" ? keepTop : 0;
  });

  // ----- 그리기 -----
  function draw() {
    if (!me || !on || !api.ready()) return;
    drawDay(); const m = month(), end = over(), l = api.reads(m);
    set($(".srm h3"), `${Number(m.slice(5))}월의 시락 <small lang="zh-Hant">詩樂</small>`);
    set($(".srm .hint"), `${esc(head())} 1부에서 시를 낭송하는 시간이에요. ${end ? "이 달은 끝났어요." : "내가 쓴 시도, 좋아하는 시도 좋아요. 누구나 할 수 있어요."}`);
    set($(".srm ol"), l.map(r => `<li>${line(r)}${can(r) && !end ? `<span class="mv"><button type="button" data-s="redit" data-r="${esc(r.id)}" aria-label="낭송 신청 고치기">✎</button><button type="button" data-s="rdel" data-r="${esc(r.id)}" style="color:var(--acc)">${armed === r.id ? "정말 지울까요?" : "지우기"}</button></span>` : ""}</li>`).join("") || `<li class="none">${end ? "낭송 신청이 없었어요." : "아직 신청한 분이 없어요. 첫 낭송을 맡아 보세요!"}</li>`);
    $(".srm .join").hidden = end;
    root.querySelectorAll(".srk [data-s]").forEach(b => b.setAttribute("aria-pressed", b.dataset.s === tab));
    const cut = poems.filter(p => tab === "all" || (tab === "own") === !p.a);
    note.hidden = !!cut.length; note.textContent = tab === "love" ? "아직 좋아하는 시가 없어요. 아끼는 시를 소개해 주세요." : "아직 올라온 시가 없어요. 첫 시를 들려주세요.";
    $("[data-s=more]").hidden = !full;
    // 시마다 화면 조각을 그대로 두고 바뀐 곳만 고쳐요 (댓글을 쓰는 중에 새 시가 와도 쓰던 것이 남게)
    const keep = new Set(cut.map(p => p.id)), live = new Set(poems.map(p => p.id));
    for (const [id, e] of els) if (!keep.has(id)) { e.remove(); els.delete(id); }
    for (const id of [...subs.keys()]) if (!live.has(id)) drop(id);
    let next = list.firstElementChild;
    for (const p of cut) {
      hear(p.id); let e = els.get(p.id); if (!e) els.set(p.id, e = make(p));
      fill(e, p);
      if (e === next) next = next.nextElementSibling; else list.insertBefore(e, next);
    }
    if (want && els.has(want)) { const e = els.get(want); want = null; setTimeout(() => e.scrollIntoView({ block: "start", behavior: "smooth" }), 60); }
  }
  function comHtml(l, id) { // 댓글이 다섯 개를 넘으면 마지막 세 개만
    const cut = l.length > 5 && !all.has(id) ? l.length - 3 : 0;
    return l.length ? `<ul class="rcs" aria-label="댓글">${cut ? `<li><button type="button" data-s="allc">앞 댓글 ${cut}개 더 보기</button></li>` : ""}${l.slice(cut).map(c => `<li><div class="who">${face(c.u, 28)}<b>${esc(nm(c.u))}</b> <small>${when(c.at)}${c.ed ? " · 수정됨" : ""}</small><div class="ced">${canFix() && c.u === me ? `<button type="button" data-s="cedit" data-c="${esc(c.id)}">수정</button>` : ""}${can(c) ? `<button type="button" data-s="cdel" data-c="${esc(c.id)}">${armed === c.id ? "정말 지울까요?" : "지우기"}</button>` : ""}</div></div><p>${esc(c.x)}</p></li>`).join("")}</ul>` : "";
  }
  function make(p) {
    const e = document.createElement("article"); e.className = "rvc"; e.dataset.id = p.id;
    e.innerHTML = `<h3></h3><p class="srx"></p><button type="button" class="sro" data-s="open" hidden>시 끝까지 보기</button><div class="who"></div><div class="act"></div><div class="src"></div>${FORM}`;
    return e;
  }
  function fill(e, p) {
    const q = s => e.querySelector(s), h = p.h || [], hit = h.includes(me), l = coms.get(p.id) || [];
    const long = !wide.has(p.id) && p.x.split("\n").length > LONG;
    e.classList.toggle("love", !!p.a);
    set(q("h3"), esc(p.t) + (p.a ? ` <small>${esc(p.a)}</small>` : ""));
    set(q(".srx"), esc(long ? p.x.split("\n").slice(0, LONG - 6).join("\n") : p.x)); q(".srx").hidden = !p.x; q(".sro").hidden = !long;
    set(q(".who"), `${face(p.u, 32)}<span><b>${esc(nm(p.u))}</b> ${p.a ? "님이 좋아하는 시" : "지음"} · ${when(p.at)}${p.ed ? " · 수정됨" : ""}</span>`);
    set(q(".act"), `<button type="button" class="hb" data-s="heart" aria-pressed="${hit}" aria-label="공감 ${h.length}개" title="${esc(h.map(nm).join(", ") || "공감")}">${hit ? "♥" : "♡"} ${h.length || "공감"}</button><button type="button" class="hb" data-s="com" aria-expanded="${!q(".lga").hidden}">💬 댓글 ${l.length || "달기"}</button>${over() || p.a ? "" : `<button type="button" class="hb" data-s="recite">🎙️ 낭송 신청</button>`}<span class="gap">${p.u === me ? `<button type="button" data-s="edit">수정</button>` : ""}${can(p) ? `<button type="button" data-s="del" style="color:var(--acc)">${armed === p.id ? "정말 지울까요?" : "지우기"}</button>` : ""}</span>`);
    set(q(".src"), comHtml(l, p.id));
  }

  // ----- 시 올리기와 고치기 -----
  function openPoem(p) {
    if (p || poemId) { pf.reset(); if (p) { pf.querySelector(`[value=${p.a ? "love" : "own"}]`).checked = true; for (const k of ["t", "a", "x"]) at(pf, k).value = p[k]; } } // 새로 쓰다 닫은 시는 그대로 남아 있어요
    poemId = p?.id || null; pDlg.querySelector("h2").textContent = p ? "시 고치기" : "시 올리기"; pf.querySelector(".row .pri").textContent = p ? "저장" : "올리기";
    shape(); pDlg.showModal(); if (!p) at(pf, "t").focus();
  }
  pf.onsubmit = e => {
    e.preventDefault(); const own = isOwn(), t = at(pf, "t").value.trim(), a = own ? "" : at(pf, "a").value.trim(), x = at(pf, "x").value.replace(/^\s*\n|\s+$/g, ""), b = pf.querySelector(".row .pri"); // 첫 줄 들여쓰기는 남겨요
    if (!t || (!own && !a) || (own && !x)) return at(pf, !t ? "t" : own ? "x" : "a").focus();
    if (!own && x.length > 500) return say("느낌은 500자까지 적을 수 있어요.");
    b.disabled = true; const id = poemId;
    (id ? upd(doc(POEMS, id), { t, a, x, ed: true }) : add(POEMS, { t, a, x, u: me, h: [], at: serverTimestamp() }))
      .then(() => { if (poemId === id) { pDlg.close(); pf.reset(); poemId = null; } if (!id && tab !== "all") { tab = "all"; draw(); } say(id ? "✓ 시를 고쳤어요" : `✓ ${mn("s")}에 시를 올렸어요 · 모두에게 바로 보여요`, true); })
      .catch(fail).finally(() => { b.disabled = false; });
  };
  async function wipe(p) { // 시와 댓글을 함께 지워요
    const refs = [doc(POEMS, p.id), ...(await F.getDocs(query(COMS, where("r", "==", p.id)))).docs.map(d => d.ref)];
    let left = 0; const M = mile?.();
    for (let i = 0; i < refs.length; i += 400) {
      const cut = b => { refs.slice(i, i + 400).forEach(r => b.delete(r)); return b; };
      if (!i && p.u === me && M?.paid("poems", p.id)) left = await M.drop("poems", p.id, cut); // 시로 받은 마일리지는 함께 빼야 지워져요
      else await commit(cut(F.writeBatch(db)));
    }
    return left;
  }

  // ----- 낭송 신청과 고치기 -----
  function openRead(r) {
    readId = r?.id || null; readM = r?.m || month(); at(rf, "n").value = r?.n || nm(me); at(rf, "t").value = r?.t || "";
    rDlg.querySelector("h2").textContent = readId ? "시 낭송 신청 고치기" : "시 낭송 신청"; rDlg.querySelector(".monl").textContent = head() + " 1부"; rf.querySelector(".row .pri").textContent = readId ? "저장" : "신청";
    rDlg.showModal(); if (!r) at(rf, "t").focus();
  }
  rf.onsubmit = e => {
    e.preventDefault(); const n = at(rf, "n").value.trim(), t = at(rf, "t").value.trim(), b = rf.querySelector(".row .pri");
    if (!n || !t) return at(rf, !n ? "n" : "t").focus();
    if (over()) { rDlg.close(); return late(); }
    b.disabled = true; const id = readId;
    (id ? upd(doc(READS, id), { n, t }) : add(READS, { m: readM, n, t, u: me, at: serverTimestamp() }))
      .then(() => { rDlg.close(); say(id ? "✓ 낭송 신청을 고쳤어요" : "✓ 시 낭송을 신청했어요 · 1부 시락 자리에 보여요", true); }).catch(fail).finally(() => { b.disabled = false; });
  };
  const dropRead = id => del(doc(READS, id)).then(() => say("✓ 낭송 신청을 지웠어요", true)).catch(fail);

  // ----- 누르기 -----
  root.addEventListener("click", e => {
    const b = e.target.closest("[data-s]"), k = b?.dataset.s; if (!k || !api.ready()) return;
    if (k === "dopen") { wide.add(dayPoem().s); return drawDay(); }
    if (k === "dprev" || k === "dnext") { turn(shown() + (k === "dprev" ? -1 : 1)); return $(`[data-s=${k}]`)?.focus(); }
    if (k === "dlist") return openPast();
    if (k === "dre") { armed = null; day.pick = false; reactDay(b.dataset.k); return draw(); }
    if (k === "dpick") { armed = null; day.pick = !day.pick; return draw(); }
    const card = b.closest("article"), isDay = card === $(".srday"), p = card && poems.find(x => x.id === card.dataset.id), r = b.dataset.r && reads.find(x => x.id === b.dataset.r); if (card && !p && !isDay) return;
    const key = k === "del" ? p.id : k === "cdel" ? b.dataset.c : k === "rdel" ? b.dataset.r : null;
    if (key && armed !== key) { armed = key; return draw(); } // 지우기는 한 번 더 눌러야 지워요
    armed = null;
    if (k === "new") return needName(() => openPoem());
    if (k === "read") return ask(() => openRead());
    if (k === "recite") return ask(() => openRead({ t: p.t }));
    if (k === "redit" && r) return openRead(r);
    if (k === "rdel") dropRead(key);
    if (k === "edit") return openPoem(p);
    if (k === "del") wipe(p).then(n => say("✓ 시를 지웠어요" + (n ? `. 이음마일리지 ${n}도 사라졌어요` : ""), true)).catch(fail);
    if (k === "cdel") del(doc(isDay ? DCOM : COMS, key)).then(() => say("✓ 댓글을 지웠어요", true)).catch(fail);
    if (k === "cedit") { const c = (isDay ? day.co : coms.get(p.id))?.find(x => x.id === b.dataset.c); if (c) fixCom(doc(isDay ? DCOM : COMS, c.id), c.x); }
    if (k === "heart") { const had = (p.h || []).includes(me); upd(doc(POEMS, p.id), { h: had ? F.arrayRemove(me) : F.arrayUnion(me) }).then(() => { if (!had) kept(); }).catch(fail); }
    if (k === "allc") all.add(isDay ? day.key : p.id);
    if (k === "open") wide.add(p.id);
    if (k === "com") { const f = card.querySelector(".lga"); f.hidden = !f.hidden; if (!f.hidden) f.querySelector("input").focus(); }
    if (k === "all" || k === "own" || k === "love") tab = k;
    if (k === "more") grow(lim + STEP);
    draw();
  });
  root.addEventListener("submit", e => {
    e.preventDefault(); const card = e.target.closest("article"), isDay = card === $(".srday"), id = isDay ? day.key : card.dataset.id, i = e.target.querySelector("input"), b = e.target.querySelector(".pri"); if (!i.value.trim()) return;
    needName(() => {
      const x = i.value.trim(); b.disabled = true;
      add(isDay ? DCOM : COMS, { r: id, u: me, x, at: serverTimestamp() }).then(() => { if (i.value.trim() === x) i.value = ""; }).catch(fail).finally(() => { b.disabled = false; });
    });
  });

  const api = {
    ready: () => !!(poems && reads), all: () => poems || [], reads: readsOf, line, can, openRead, dropRead, byId: id => (reads || []).find(r => r.id === id),
    deep() { if (poems && full && lim < 300) grow(300); }, // 맨 위 돋보기로 찾을 때는 옛 시까지 읽어 둬요
    start(u) {
      me = u; watch();
      unReads = onSnapshot(READS, s => { if (me !== u) return; reads = s.docs.map(row); draw(); changed(); }, e => { console.warn(e); if (me !== u) return; reads = null; changed(); });
    },
    stop() {
      unPoems?.(); unReads?.(); day?.un(); day = null; [...subs.keys()].forEach(drop); [pDlg, rDlg, lDlg, bDlg].forEach(d => d.close()); pf.reset(); rf.reset();
      me = past = wantDay = marks = reading = poems = reads = unPoems = unReads = armed = want = mine = poemId = readId = null; on = full = false; lim = STEP; tab = "all"; els.clear(); all.clear(); wide.clear(); list.textContent = ""; $(".srday").hidden = $(".srpast").hidden = true; root.hidden = true;
    },
    // 시락실을 열고 닫을 때 (바깥 render 가 불러요). 시에 쓰는 글씨체는 처음 열 때 받아요
    open(v) {
      if (v && !font) { font = true; const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=Gowun+Batang:wght@400;700&display=swap"; document.head.append(l); }
      if (v && !daily) loadDaily().then(draw, e => console.warn(e));
      if (on && !v) { armed = null; past = null; } // 다시 들어오면 오늘의 시부터
      if (!v && day) { day.un(); day = null; }
      on = v; root.hidden = !v; draw();
    },
    // 마일리지에 알려 줄 내 자작시. 서버에 저장된 것만
    earns: () => ({ poemOn: !!poems, poems: (poems || []).filter(p => p.u === me && !p.a && !p.wait).map(p => ({ id: p.id, at: ms(p.at), x: p.x })) }),
    openMarks, // 내 메뉴의 시 책갈피
    go(id, isDay) { // isDay: id 는 오늘의 시 이름. 그 시가 나온 날로 가요
      if (isDay) { wantDay = id; loadDaily().then(() => { draw(); $(".srday").scrollIntoView({ block: "start" }); }, e => console.warn(e)); return; }
      if (!id) return $(".srday").scrollIntoView({ block: "start" }); want = id; tab = "all"; draw(); if (poems && full && !poems.some(p => p.id === id)) grow(lim + 200);
    },
    // 내가 쓴 글 창에 넣을 것. 창을 열 때 한 번 읽어요
    loadMine() {
      if (!poems) return; const u = me, my = c => F.getDocs(query(c, where("u", "==", u))).then(s => s.docs.map(row).sort((a, b) => ms(b.at) - ms(a.at)));
      Promise.all([my(POEMS), my(COMS), my(DCOM).catch(() => [])]).then(([p, c, d]) => { if (me === u) { mine = { p, c, d }; changed(); } }, e => console.warn(e));
    },
    mineHtml() {
      if (!mine) return "";
      const sec = (t, unit, l, id, text, d = "") => l.length ? `<h3>${t} <small>${l.length}${unit}</small></h3>` + l.map(x => `<button type="button" class="wr" data-go-p="s"${d} data-id="${esc(id(x))}"><span>${esc(text(x))}</span><small>${when(x.at)}</small></button>`).join("") : "";
      return sec(`📜 ${esc(mn("s"))}에 올린 시`, "편", mine.p, x => x.id, x => x.a ? `${x.t} - ${x.a}` : x.t) + sec("🗨️ 시에 단 댓글", "개", mine.c, x => x.r, x => x.x) + sec("🗨️ 오늘의 시에 단 댓글", "개", mine.d, x => x.r, x => `${x.r.split("~").pop().replaceAll("_", " ")}: ${x.x}`, " data-day");
    }
  };
  return api;
}
