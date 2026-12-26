// 뒤풀이 조사: 운영자가 한 번 열면 회원마다 "갈게요 / 못 가요 / 아직 몰라요"를 누르고, 팀별 인원과 전체 인원이 저절로 모여요
// surveys/{자동} { x 제목, d 날짜(2027-01-22), s? 시각, w? 장소, m? 알릴 말, c 이때까지 답해요, off? 마감했으면 true, by, at }
// surveys/{조사}/a/{회원} { y "y" 가요 | "n" 못 가요 | "m" 아직 몰라요, t 팀들(없으면 빈 목록), p 함께 오는 분 수, x? 한마디, at, b? 운영자가 대신 적었으면 true }
// 두 팀 이상인 분은 팀마다 이름이 나오지만 전체 인원에서는 한 번만 세요. 팀별 숫자를 더하지 말고 total() 을 써요

const DAY = 864e5, KST = 9 * 36e5, NONE = "팀 없음", SAY = { y: "갈게요", n: "못 가요", m: "아직 몰라요" };
const CSS = `
#svC{border:1.5px solid var(--acc);background:var(--card);border-radius:18px;padding:14px 16px;margin:0 0 16px;display:grid;gap:10px}.ph #svC{margin-top:12px}#svC h2{margin:0;font-size:18px;line-height:1.35}#svC p{margin:0}
#svC .svw,.svd .svw{font-size:15px;color:var(--mute);overflow-wrap:anywhere}#svC.done{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 12px;padding:8px 8px 8px 16px;border:1px solid var(--line);border-radius:14px}#svC.done p{flex:1 1 200px;font-size:15px}
.svb{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.svb button{min-height:50px;padding:4px;border:1.5px solid var(--line);background:var(--bg);font-size:16px;font-weight:700;line-height:1.25}.svb button[aria-pressed=true]{background:var(--ink);color:var(--bg);border-color:var(--ink)}#svC .svb button:first-child{background:var(--acc);border-color:var(--acc);color:#fff}
.svd .dl{gap:14px}.svd h2:focus{outline:none}.svd h3{margin:0;font-size:16px}.svd p{margin:0}.svm{white-space:pre-wrap;overflow-wrap:anywhere;font-size:15px}
.svn{display:grid;grid-template-columns:1.1fr 1fr 1fr;gap:8px;text-align:center}.svn div{background:var(--bg);border-radius:14px;padding:10px 4px}.svn b{display:block;font-size:22px;line-height:1.25}.svn div:first-child{background:var(--accbg)}.svn div:first-child b{font-size:30px;line-height:1.1;color:light-dark(#b8320f,#ff9b80)}.svn span{font-size:14px;letter-spacing:-.3px;white-space:nowrap}
.svt{list-style:none;margin:0;padding:0}.svt li{display:grid;grid-template-columns:6em minmax(0,1fr);gap:4px 10px;padding:9px 0;border-top:1px solid var(--line)}.svt li>b small{display:block;font-size:14px;font-weight:500;color:var(--mute)}.svp{display:flex;flex-wrap:wrap;gap:5px;align-items:center}.svp>span,.svp>button{display:inline-flex;align-items:center;gap:4px;min-height:32px;padding:0 10px;border:1px solid var(--line);border-radius:99px;background:var(--bg);font-size:15px}.svp>button{min-height:40px}.svp em{font-style:normal;font-weight:700;color:light-dark(#b8320f,#ff9b80)}.svp i{font-style:normal;color:var(--mute);font-size:14px}
.svd details{border-top:1px solid var(--line)}.svd summary{min-height:48px;padding:12px 0;font-weight:700;font-size:16px;cursor:pointer}.svd details>*+*{margin-bottom:12px}
.svd label.svl{display:grid;gap:5px;font-size:15px;font-weight:700}.svl small{font-weight:400;color:var(--mute)}.svd fieldset{border:0;margin:0;padding:0}.svd legend{padding:0;margin-bottom:6px;font-size:15px;font-weight:700}.svd legend small{font-weight:400;color:var(--mute)}.svd .pick label{--pc:var(--acc);min-height:44px}
.svq{display:flex;align-items:center;gap:6px}.svq button{width:48px;min-height:48px;border:1.5px solid var(--line);font-size:22px;line-height:1}.svq output{min-width:3.4em;text-align:center;font-size:18px;font-weight:700}.sv2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.svd textarea{resize:vertical;min-height:72px;line-height:1.5}.svo{display:flex;flex-wrap:wrap;gap:8px}.svo button{flex:1 1 auto;min-height:44px}`;

export const kday = (t = Date.now()) => new Date(t + KST).toISOString().slice(0, 10);
const plus = (d, n) => new Date(Date.parse(d) + n * DAY).toISOString().slice(0, 10);
const dayT = d => `${Number(d.slice(5, 7))}월 ${Number(d.slice(8))}일 ${"일월화수목금토"[new Date(d).getUTCDay()]}요일`;
const heads = l => l.reduce((n, a) => n + 1 + (a.p || 0), 0);
// 답들을 모아요. l: [{ u 회원, y, t, p }], base: 답이 없어도 보여 줄 팀. 전체는 사람마다 한 번만 세요
export function count(l, base) {
  const go = l.filter(a => a.y === "y"), teams = [...new Set([...base, ...go.flatMap(a => a.t)])];
  const rows = teams.map(t => { const who = go.filter(a => a.t.includes(t)); return { t, who, n: heads(who) }; }), solo = go.filter(a => !a.t.length);
  if (solo.length) rows.push({ t: NONE, who: solo, n: heads(solo) });
  return { all: heads(go), extra: heads(go) - go.length, rows, twice: go.filter(a => a.t.length > 1).length, no: l.filter(a => a.y === "n"), may: l.filter(a => a.y === "m") };
}

// names(): 회원 이름들, myTeams(): 내 팀들, teamsOf(u): 회원의 팀들(운영자만 알 수 있어요), teams(): 고를 수 있는 팀, base: 늘 있는 팀, omDay(): 다가오는 오픈마이크 날, shows(): 카드를 보여 줄 화면인지, changed(): 새로 읽었을 때
export function createSurvey({ mn, F, db, card, esc, track, say, nm, names, needName, isAdmin, myTeams, teamsOf, teams, base, omDay, shows, changed }) {
  const { doc, collection, query, orderBy, limit, onSnapshot, serverTimestamp, Timestamp } = F, ALL = collection(db, "surveys");
  const put = track(F.setDoc), commit = track(b => b.commit()), upd = track(F.updateDoc);
  let me = null, un = null, list = null, cur = null, who = null, form = null, editing = null, armed = false, busy = false, timer = 0; // list: 조사들(null 이면 못 읽음), cur: 창에서 보는 조사, who: 답을 적는 회원(나 또는 운영자가 대신 적어 줄 분), form: 적고 있는 답
  const ans = new Map(), subs = new Map();
  document.head.append(Object.assign(document.createElement("style"), { textContent: CSS }));
  const box = document.createElement("div"); document.body.append(box);
  box.innerHTML = `<dialog class="svd" aria-labelledby="svT"><div class="dl"></div></dialog>
    <dialog class="svd" aria-labelledby="svAT"><form class="dl"></form></dialog>
    <dialog class="svd" aria-labelledby="svFT"><form class="dl"><h2 id="svFT"></h2>
      <label class="svl">제목<input name="x" required maxlength="40" autocomplete="off"></label>
      <div class="sv2"><label class="svl">날짜<input name="d" type="date" required></label><label class="svl"><span>시각 <small>몰라도 돼요</small></span><input name="s" type="time"></label></div>
      <label class="svl"><span>장소 <small>나중에 적어도 돼요</small></span><input name="w" maxlength="60" autocomplete="off" placeholder="예: 이음 근처 식당"></label>
      <label class="svl"><span>알릴 말 <small>회비, 메뉴 등</small></span><textarea name="m" maxlength="300" rows="2"></textarea></label>
      <label class="svl"><span>언제까지 답할까요? <small>그날 밤 12시에 마감돼요</small></span><input name="c" type="date" required></label>
      <div class="row"><button type="button" class="ghost" data-x>취소</button><button class="pri"></button></div></form></dialog>`;
  const [vDlg, aDlg, fDlg] = box.querySelectorAll("dialog"), view = vDlg.querySelector(".dl"), af = aDlg.querySelector("form"), ff = fDlg.querySelector("form");
  const ms = t => t?.toMillis?.() ?? Date.now(), fail = e => { console.error(e); say("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."); };
  const open = s => !!s && !s.off && Date.now() < ms(s.c), byId = id => list?.find(s => s.id === id);
  // 내보낸 분이나 탈퇴한 분의 답은 이름이 없으니 세지 않아요
  const got = id => (ans.get(id) || []).filter(a => names()[a.u]), mineOf = id => ans.get(id)?.find(a => a.u === me);
  const place = s => [dayT(s.d) + (s.s ? " " + s.s : ""), s.w].filter(Boolean).join(" · "), until = s => `${dayT(kday(ms(s.c) - 1))}까지`;
  const sort = l => [...l].sort((a, b) => nm(a.u ?? a).localeCompare(nm(b.u ?? b), "ko"));
  // 화면 위 카드로 보여 줄 조사: 아직 지나지 않은 것 가운데 가장 가까운 것. 답을 받는 것이 먼저예요
  const now = () => (list || []).filter(s => s.d >= kday()).sort((a, b) => open(b) - open(a) || a.d.localeCompare(b.d) || ms(a.at) - ms(b.at))[0];
  // 내가 아직 답하지 않은 조사 (종과 새 소식)
  const wait = () => { const s = now(); return s && open(s) && ans.has(s.id) && !mineOf(s.id) ? s : null; };

  function hear() {
    const want = new Set([now()?.id, vDlg.open && cur].filter(Boolean));
    for (const [id, off] of subs) if (!want.has(id)) { off(); subs.delete(id); ans.delete(id); }
    for (const id of want) if (!subs.has(id)) subs.set(id, onSnapshot(collection(db, "surveys", id, "a"), s => { ans.set(id, s.docs.map(d => ({ ...d.data({ serverTimestamps: "estimate" }), u: d.id }))); draw(); changed(); }, e => { console.warn(e); subs.delete(id); ans.delete(id); }));
  }
  function start(uid) {
    stop(); me = uid;
    un = onSnapshot(query(ALL, orderBy("at", "desc"), limit(24)), s => { list = s.docs.map(d => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) })); if (vDlg.open && cur && !byId(cur)) cur = null; hear(); draw(); changed(); }, e => { if (e.code !== "permission-denied") console.warn(e); un = null; list = null; draw(); changed(); });
  }
  function stop() { un?.(); subs.forEach(f => f()); subs.clear(); ans.clear(); clearTimeout(timer); un = me = list = cur = null; [vDlg, aDlg, fDlg].forEach(d => d.open && d.close()); draw(); }

  // ----- 답 저장 -----
  function save(id, u, v) {
    const d = { y: v.y, t: v.t, p: v.y === "n" ? 0 : v.p || 0, at: serverTimestamp(), ...(v.x && { x: v.x }), ...(u !== me && { b: true }) };
    return put(doc(db, "surveys", id, "a", u), d).then(() => say(u === me ? `✓ "${SAY[v.y]}"로 답했어요` : `✓ ${nm(u)} 님의 답을 적었어요`, true));
  }
  // 한 번 눌러 답하기. 팀은 가입할 때 고른 팀을 그대로 써요. 이미 답했으면 팀, 함께 오는 분, 한마디는 그대로 둬요
  function quick(id, y) { needName(() => { const a = mineOf(id); if (!open(byId(id))) return say("이 조사는 마감됐어요."); save(id, me, a ? { ...a, y } : { y, t: myTeams(), p: 0 }).catch(fail); }); }

  // ----- 화면 위 카드 -----
  function draw() {
    const s = now(), on = !!me && !!s && ans.has(s.id) && shows(); card.hidden = !on;
    clearTimeout(timer); if (s && open(s)) timer = setTimeout(() => { draw(); changed(); }, Math.min(ms(s.c) - Date.now() + 500, 6 * 36e5));
    if (on) {
      const a = mineOf(s.id), c = count(got(s.id), []), done = !!a || !open(s); card.classList.toggle("done", done);
      const h = done ? `<p>🍻 <b>${esc(s.x)}</b> ${a ? `· ${SAY[a.y]}${a.y === "y" && a.p ? ` (함께 ${a.p}명 더)` : ""} ` : ""}· ${open(s) ? "지금" : "마감,"} ${c.all}명</p><button type="button" class="ghost" data-v="see">${open(s) ? "바꾸기 · 누가 오나요" : "누가 오나요"}</button>`
        : `<div><h2>🍻 ${esc(s.x)}, 오시나요?</h2><p class="svw">${esc(place(s))}</p></div><div class="svb" role="group" aria-label="답하기">${Object.keys(SAY).map(k => `<button type="button" data-y="${k}">${SAY[k]}</button>`).join("")}</div>
          <p class="hint">${until(s)} 답해 주세요. 내 답과 팀 이름은 회원 모두에게 보여요. <button type="button" data-v="see" style="min-height:0;padding:4px 0;text-decoration:underline">지금 ${c.all}명</button></p>`;
      if (card._h !== h) { card._h = h; card.innerHTML = h; }
    }
    if (vDlg.open) drawView();
  }
  card.addEventListener("click", e => { const b = e.target.closest("button"), s = now(); if (!b || !s) return; b.dataset.y ? quick(s.id, b.dataset.y) : openView(s.id); });

  // ----- 조사 창 -----
  const chip = a => `<span>${esc(nm(a.u))}${a.p ? ` <em>+${a.p}</em>` : ""}${a.t.length > 1 ? ' <i title="두 팀 이상인 분">두 팀</i>' : ""}</span>`;
  // 아직 답하지 않은 분을 팀별로. 운영자에게만 이름이 보이고, 누르면 대신 적어요
  function left(s) {
    const did = new Set(got(s.id).map(a => a.u)), l = sort(Object.keys(names()).filter(u => !did.has(u))), by = {};
    l.forEach(u => { const t = teamsOf(u); (t.length ? t : [NONE]).forEach(k => (by[k] = by[k] || []).push(u)); });
    const order = [...base, ...Object.keys(by).filter(k => k !== NONE && !base.includes(k)), NONE].filter(k => by[k]);
    return { n: l.length, by: order.map(k => [k, by[k]]) };
  }
  function drawView() {
    const s = byId(cur), adm = isAdmin(), title = `<h2 id="svT" tabindex="-1">🍻 ${esc(s ? s.x : mn("v"))}</h2>`;
    let h;
    if (!s) h = title + `<p>${adm ? "조사를 열면 회원 모두의 첫 화면에 묻는 칸이 나오고, 답이 팀별로 저절로 모여요." : "지금 묻고 있는 조사가 없어요."}</p>`;
    else if (!ans.has(s.id)) h = title + `<p class="svw">불러오는 중…</p>`;
    else {
      const l = got(s.id), c = count(l, base), a = mineOf(s.id), op = open(s), lf = left(s), talk = sort(l.filter(x => x.x));
      const some = (t, x) => x.length ? `<li><b>${t}<small>${heads(x)}명</small></b><div class="svp">${sort(x).map(chip).join("")}</div></li>` : "";
      h = title + `<p class="svw">${esc(place(s))}<br>${op ? until(s) + " 답해 주세요" : "마감됐어요"}</p>${s.m ? `<p class="svm">${esc(s.m)}</p>` : ""}
        ${op ? `<section style="display:grid;gap:8px"><h3>내 답</h3><div class="svb" role="group" aria-label="내 답">${Object.keys(SAY).map(k => `<button type="button" data-y="${k}" aria-pressed="${a?.y === k}">${SAY[k]}</button>`).join("")}</div>
          <button type="button" class="ghost" data-v="mine">${a ? `${esc(a.t.join(", ") || NONE)}${a.p ? ` · 함께 ${a.p}명 더` : ""} · 고치기` : "팀, 함께 오는 분도 적기"}</button><p class="hint">내 답과 팀 이름은 회원 모두에게 보여요.</p></section>` : a ? `<p>내 답: <b>${SAY[a.y]}</b></p>` : ""}
        <div class="svn"><div><b>${c.all}명</b><span>와요</span></div><div><b>${heads(c.may)}명</b><span>아직 몰라요</span></div><div><b>${c.no.length}명</b><span>못 와요</span></div></div>
        <section><h3 style="margin-bottom:8px">팀별로 오는 분</h3><ul class="svt">${c.rows.map(r => `<li><b>${esc(r.t)}<small>${r.n}명</small></b><div class="svp">${r.who.length ? sort(r.who).map(chip).join("") : "<i>아직 없어요</i>"}</div></li>`).join("")}</ul>
          ${c.twice || c.extra ? `<p class="hint">${[c.twice && `두 팀 이상인 ${c.twice}명은 팀마다 나오지만, 전체 ${c.all}명에서는 한 번만 셌어요.`, c.extra && `+숫자는 함께 오는 분이에요.`].filter(Boolean).join(" ")}</p>` : ""}</section>
        ${c.may.length || c.no.length ? `<ul class="svt">${some("아직 몰라요", c.may)}${some("못 와요", c.no)}</ul>` : ""}
        ${talk.length ? `<section><h3 style="margin-bottom:8px">한마디</h3><ul class="svt">${talk.map(x => `<li><b>${esc(nm(x.u))}</b><span style="overflow-wrap:anywhere">${esc(x.x)}</span></li>`).join("")}</ul></section>` : ""}
        ${!lf.n ? "" : adm ? `<details data-k="left"><summary>아직 답하지 않은 분 ${lf.n}명</summary><p class="hint">운영자에게만 이름이 보여요. 말로 들은 답은 이름을 눌러 대신 적을 수 있어요.</p><ul class="svt">${lf.by.map(([k, us]) => `<li><b>${esc(k)}<small>${us.length}명</small></b><div class="svp">${us.map(u => `<button type="button" data-u="${esc(u)}">${esc(nm(u))}</button>`).join("")}</div></li>`).join("")}</ul></details>` : `<p class="hint">아직 답하지 않은 분이 ${lf.n}명 있어요.</p>`}
        ${adm ? `<section style="display:grid;gap:8px"><h3>운영자</h3><div class="svo"><button type="button" class="ghost" data-v="ask">물어보는 글 복사</button><button type="button" class="ghost" data-v="sum">결과 복사</button><button type="button" class="ghost" data-v="edit">고치기</button>${!op && ms(s.c) <= Date.now() ? "" : `<button type="button" class="ghost" data-v="off">${op ? "지금 마감하기" : "다시 열기"}</button>`}<button type="button" class="ghost" data-v="del">${armed ? "답까지 모두 지워요. 한 번 더 눌러요" : "지우기"}</button></div></section>` : ""}`;
    }
    const more = (list || []).filter(x => x.id !== cur);
    h += (more.length ? `<details data-k="more"><summary>${s ? "다른" : "지난"} 조사 ${more.length}개</summary><div class="svo">${more.map(x => `<button type="button" class="ghost" data-s="${esc(x.id)}">${esc(x.x)} <small>${esc(dayT(x.d))}</small></button>`).join("")}</div></details>` : "")
      + `<div class="row">${adm ? '<button type="button" class="ghost" data-v="new" style="margin-right:auto">+ 새 조사 열기</button>' : ""}<button type="button" class="pri" data-v="shut">닫기</button></div>`;
    if (view._h === h) return; view._h = h;
    const was = [...view.querySelectorAll("details[open]")].map(d => d.dataset.k), y = vDlg.scrollTop; view.innerHTML = h;
    view.querySelectorAll("details").forEach(d => { d.open = was.includes(d.dataset.k); }); vDlg.scrollTop = y;
  }
  function openView(id = now()?.id || null) { if (!list) return; cur = id; armed = false; view._h = ""; view.innerHTML = ""; if (!vDlg.open) vDlg.showModal(); hear(); drawView(); vDlg.scrollTop = 0; view.querySelector("h2").focus({ preventScroll: true }); }
  vDlg.addEventListener("close", () => { armed = false; if (me) hear(); });
  const copy = t => navigator.clipboard.writeText(t).then(() => say("✓ 복사했어요. 단톡방에 붙여 넣어 주세요", true)).catch(() => say("복사하지 못했어요. 다시 한 번 눌러 주세요."));
  const link = () => location.origin + location.pathname + "?go=survey";
  const askText = s => [`🍻 ${s.x}, 오시나요?`, place(s), s.m, "", `${until(s)} 이음에서 답해 주세요.`, link()].filter((x, i) => x || i === 3).join("\n");
  function sumText(s) {
    const c = count(got(s.id), []), say1 = l => sort(l).map(a => nm(a.u) + (a.p ? `(+${a.p})` : "")).join(", ");
    return [`🍻 ${s.x}`, place(s), "", `오는 분 모두 ${c.all}명`, ...c.rows.map(r => `- ${r.t} ${r.n}명: ${say1(r.who)}`), c.twice ? `(두 팀 이상인 ${c.twice}명은 전체에서 한 번만 셌어요)` : null, c.may.length ? `아직 모르는 분 ${heads(c.may)}명: ${say1(c.may)}` : null].filter(x => x !== null).join("\n");
  }
  view.addEventListener("click", e => {
    const b = e.target.closest("button"), s = byId(cur); if (!b) return; const v = b.dataset.v;
    if (armed && v !== "del") { armed = false; drawView(); }
    if (b.dataset.y) return quick(cur, b.dataset.y); if (b.dataset.s) return openView(b.dataset.s); if (b.dataset.u) return write(b.dataset.u);
    if (v === "shut") vDlg.close(); if (v === "new") edit(null); if (!s) return;
    if (v === "mine") needName(() => write(me)); if (v === "ask") copy(askText(s)); if (v === "sum") copy(sumText(s)); if (v === "edit") edit(s);
    if (v === "off") upd(doc(db, "surveys", s.id), { off: open(s) }).then(() => say(open(byId(s.id)) ? "✓ 다시 답을 받아요" : "✓ 마감했어요", true)).catch(fail);
    if (v === "del") { if (!armed) { armed = true; return drawView(); } armed = false; drop(s.id).then(() => say("✓ 조사를 지웠어요", true)).catch(fail); }
  });
  async function drop(id) {
    const l = (await F.getDocs(collection(db, "surveys", id, "a"))).docs, b = F.writeBatch(db); l.forEach(d => b.delete(d.ref)); b.delete(doc(db, "surveys", id)); await commit(b);
  }

  // ----- 자세히 답하기 (내 답, 또는 운영자가 대신) -----
  function write(u) {
    const a = ans.get(cur)?.find(x => x.u === u), t = a ? a.t : u === me ? myTeams() : teamsOf(u); who = u; form = { p: a?.p || 0 };
    af.innerHTML = `<h2 id="svAT">${u === me ? "내 답" : esc(nm(u)) + " 님 대신 적기"}</h2>
      <fieldset><legend>오시나요?</legend><div class="pick">${Object.keys(SAY).map(k => `<label><input type="radio" name="y" value="${k}" required${(a?.y || "y") === k ? " checked" : ""}>${SAY[k]}</label>`).join("")}</div></fieldset>
      <fieldset><legend>팀 <small>두 팀이면 모두 고르고, 없으면 비워 두세요</small></legend><div class="pick">${[...new Set([...teams(), ...t])].map(k => `<label><input type="checkbox" name="t" value="${esc(k)}"${t.includes(k) ? " checked" : ""}>${esc(k)}</label>`).join("")}</div></fieldset>
      <fieldset class="svpl"><legend>함께 오는 분 <small>이음에서 따로 답하지 않는 분만</small></legend><div class="svq"><button type="button" data-p="-1" aria-label="한 명 빼기">−</button><output aria-live="polite">${form.p}명</output><button type="button" data-p="1" aria-label="한 명 더하기">+</button></div></fieldset>
      <label class="svl"><span>한마디 <small>안 적어도 돼요</small></span><input name="x" maxlength="60" autocomplete="off" placeholder="예: 30분쯤 늦어요" value="${esc(a?.x || "")}"></label>
      <div class="row"><button type="button" class="ghost" data-x>취소</button><button class="pri">저장</button></div>`;
    shape(); aDlg.showModal();
  }
  const pickY = () => af.querySelector("[name=y]:checked")?.value, shape = () => { af.querySelector(".svpl").hidden = pickY() === "n"; };
  af.addEventListener("change", shape);
  af.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; if ("x" in b.dataset) return aDlg.close(); if (b.dataset.p) { form.p = Math.max(0, Math.min(30, form.p + Number(b.dataset.p))); af.querySelector("output").textContent = form.p + "명"; } });
  af.onsubmit = e => {
    e.preventDefault(); if (busy) return; busy = true;
    save(cur, who, { y: pickY(), t: [...af.querySelectorAll("[name=t]:checked")].map(i => i.value), p: form.p, x: af.querySelector("[name=x]").value.trim() }).then(() => aDlg.close()).catch(fail).finally(() => { busy = false; });
  };

  // ----- 조사 열기와 고치기 (운영자) -----
  const at = n => ff.querySelector(`[name="${n}"]`);
  function edit(s) {
    editing = s?.id || null; const t = kday(), d = s?.d || omDay(); at("x").value = s ? s.x : `${Number(d.slice(5, 7))}월 오픈마이크 뒤풀이`; at("d").value = d; at("s").value = s?.s || ""; at("m").value = s?.m || "";
    at("w").value = s ? s.w || "" : ""; at("c").value = s ? kday(ms(s.c) - 1) : [plus(d, -2), t].sort()[1]; at("d").min = s ? "" : t; // 처음에는 이틀 전에 마감해요. 식당에 인원을 알릴 시간이 필요해요
    ff.querySelector("h2").textContent = s ? "조사 고치기" : "새 조사 열기"; ff.querySelector(".pri").textContent = s ? "저장" : "조사 열기"; check(); fDlg.showModal();
  }
  const check = () => { at("c").setCustomValidity(at("c").value > at("d").value ? "뒤풀이 날보다 늦게 마감할 수는 없어요" : ""); };
  ff.addEventListener("input", check); ff.querySelector("[data-x]").onclick = () => fDlg.close();
  ff.onsubmit = e => {
    e.preventDefault(); const x = at("x").value.trim(); if (busy || !x) return; busy = true;
    const old = editing && byId(editing), ref = editing ? doc(db, "surveys", editing) : doc(ALL), v = k => at(k).value.trim();
    put(ref, { x, d: v("d"), ...(v("s") && { s: v("s") }), ...(v("w") && { w: v("w") }), ...(v("m") && { m: v("m") }), c: Timestamp.fromMillis(Date.parse(v("c")) + DAY - KST), ...(old?.off && { off: true }), by: me, at: old ? old.at : serverTimestamp() })
      .then(() => { fDlg.close(); say(editing ? "✓ 조사를 고쳤어요" : "✓ 조사를 열었어요. 회원 모두에게 보여요", true); openView(ref.id); }).catch(fail).finally(() => { busy = false; });
  };
  return { start, stop, draw, open: openView, wait, ready: () => !!list && (list.length > 0 || isAdmin()) };
}
