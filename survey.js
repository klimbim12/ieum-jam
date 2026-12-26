// 뒤풀이 조사: 운영자가 공지를 쓸 때 붙이면(#ntSv), 회원이 그 공지에서 공연과 뒤풀이에 따로 "갈게요 / 못 가요 / 아직 몰라요"를 누르고 팀별 인원과 전체 인원이 저절로 모여요
// surveys/{공지와 같은 id} { x 공지 제목, d 날짜(2027-01-22), s? 시각, w? 장소, m? "주소\n지도 링크"(한쪽만 있을 수도 있어요), c 이때까지 답해요, off? 마감했으면 true, v? 운영자 말고 결과를 볼 수 있는 회원들, h? "공연장\n지도 링크", by, at }
// surveys/{공지}/z/sent { u 뒤풀이 확정 쪽지를 받은 회원들, g? 공연 안내만 받은 회원들, t? 공연 시각, f? 회비, b? 계좌번호, r? 마감 알림을 받은 운영자들("회원@마감 때", 직접 마감했으면 "회원@off") } 운영자만 읽어요. 계좌번호는 모두가 읽는 surveys 에 적지 않아요
// surveys/{공지}/a/{회원} { y? 뒤풀이, g? 공연 ("y" 가요 | "n" 못 가요 | "m" 아직 몰라요), t 팀들(없으면 빈 목록), p 뒤풀이에 함께 오는 분 수, x? 한마디, at, b? 운영자가 대신 적었으면 true }
// 두 팀 이상인 분은 팀마다 이름이 나오지만 전체 인원에서는 한 번만 세요. 팀별 숫자를 더하지 말고 total() 을 써요

const DAY = 864e5, KST = 9 * 36e5, TRY = "try", NONE = "팀 없음", LONG = "링크가 너무 길어요. 지도 앱의 공유에서 짧은 링크를 복사해 주세요.", SAY = { y: "갈게요", n: "못 가요", m: "아직 몰라요" }, EV = { g: "공연", y: "뒤풀이" };
const CSS = `
.svd .svw,.svi .svw{font-size:15px;color:var(--mute);overflow-wrap:anywhere}.svi{display:grid;gap:10px;margin:12px 0;padding:14px;border:1.5px solid var(--acc);border-radius:16px;background:var(--card)}.svi p{margin:0}.svi p.hint{font-size:14px;line-height:1.5}.svi .ghost{width:100%}.svd .svm{width:100%;font-size:16px;font-weight:400;line-height:1.5;resize:vertical}.svc{display:flex;align-items:center;gap:8px;min-height:44px;font-size:15px}.svc[hidden]{display:none}.svc input{width:22px;height:22px;flex:none}#ntSvT small{font-size:14px;font-weight:400}#ntSvT label:has(:disabled){opacity:.55}:is(#ntSvT,#ntSvV,.svd .pick) label:has(:checked),.svb:not(.svx) button[aria-pressed=true]{background:var(--acc);border-color:var(--acc);color:light-dark(#fff,#10131c);font-weight:700}:is(#ntSvT,#ntSvV,.svd .pick) label:has(:checked)::before,.svb:not(.svx) button[aria-pressed=true]::before{content:"✓";margin-right:5px}#ntSvV{max-height:200px;overflow:auto;overscroll-behavior:contain}.svg{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;font-size:15px}.svg span{overflow-wrap:anywhere}.svg a{display:inline-flex;align-items:center;min-height:44px;padding:0 14px;border:1.5px solid var(--line);border-radius:12px;color:var(--ink);font-weight:700;text-decoration:none}
.svb{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.svb button{min-height:50px;padding:4px;border:1.5px solid var(--line);background:var(--bg);font-size:16px;font-weight:700;line-height:1.25}.svb button[aria-pressed=true]{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.sve{display:grid;gap:6px}.sve>b{font-size:15px}.svd label[hidden]{display:none}.svb.svx{grid-template-columns:1fr 1fr}.svd .dl{gap:14px}.svd h2:focus{outline:none}.svd h3{margin:0;font-size:16px}.svd p{margin:0}
.svn{display:grid;grid-template-columns:1.1fr 1fr 1fr;gap:8px;text-align:center}.svn div{background:var(--bg);border-radius:14px;padding:10px 4px}.svn b{display:block;font-size:22px;line-height:1.25}.svn div:first-child{background:var(--accbg)}.svn div:first-child b{font-size:30px;line-height:1.1;color:light-dark(#b8320f,#ff9b80)}.svn span{font-size:14px;letter-spacing:-.3px;white-space:nowrap}
.svt{list-style:none;margin:0;padding:0}.svt li{display:grid;grid-template-columns:6em minmax(0,1fr);gap:4px 10px;padding:9px 0;border-top:1px solid var(--line)}.svt li>b small{display:block;font-size:14px;font-weight:500;color:var(--mute)}.svp{display:flex;flex-wrap:wrap;gap:5px;align-items:center}.svp>span,.svp>button{display:inline-flex;align-items:center;gap:4px;min-height:32px;padding:0 10px;border:1px solid var(--line);border-radius:99px;background:var(--bg);font-size:15px}.svp>button{min-height:40px}.svp em{font-style:normal;font-weight:700;color:light-dark(#b8320f,#ff9b80)}.svp i{font-style:normal;color:var(--mute);font-size:14px}
.svd details{border-top:1px solid var(--line)}.svd summary{min-height:48px;padding:12px 0;font-weight:700;font-size:16px;cursor:pointer}.svd details>*+*{margin-bottom:12px}
.svd label.svl{display:grid;gap:5px;font-size:15px;font-weight:700}.svl small{font-weight:400;color:var(--mute)}.svd fieldset{border:0;margin:0;padding:0}.svd legend{padding:0;margin-bottom:6px;font-size:15px;font-weight:700}.svd legend small{font-weight:400;color:var(--mute)}.svd .pick label{--pc:var(--acc);min-height:44px}
.svd .pick label{position:relative}.svd .pick input{position:absolute;left:14px;bottom:4px;width:1px;height:1px;min-height:0;margin:0;opacity:0}.svd .pick label:has(:focus-visible){outline:3px solid var(--acc);outline-offset:2px}.svq{display:flex;align-items:center;gap:6px}.svq button{width:48px;min-height:48px;border:1.5px solid var(--line);font-size:22px;line-height:1}.svq output{min-width:3.4em;text-align:center;font-size:18px;font-weight:700}.sv2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.svo{display:flex;flex-wrap:wrap;gap:8px}.svo button{flex:1 1 auto;min-height:44px}#ntSvF{display:grid;gap:10px}`;

export const kday = (t = Date.now()) => new Date(t + KST).toISOString().slice(0, 10);
const plus = (d, n) => new Date(Date.parse(d) + n * DAY).toISOString().slice(0, 10);
const dayT = d => `${Number(d.slice(5, 7))}월 ${Number(d.slice(8))}일 ${"일월화수목금토"[new Date(d).getUTCDay()]}요일`;
const heads = (l, k = "y") => l.reduce((n, a) => n + 1 + (k === "y" && a.p || 0), 0); // 함께 오는 분은 뒤풀이에서만 세요
// 답들을 모아요. l: [{ u 회원, y, g, t, p }], base: 답이 없어도 보여 줄 팀, k: "y" 뒤풀이 | "g" 공연. 전체는 사람마다 한 번만 세요
export function count(l, base, k = "y") {
  const go = l.filter(a => a[k] === "y"), teams = [...new Set([...base, ...go.flatMap(a => a.t)])];
  const rows = teams.map(t => { const who = go.filter(a => a.t.includes(t)); return { t, who, n: heads(who, k) }; }), solo = go.filter(a => !a.t.length);
  if (solo.length) rows.push({ t: NONE, who: solo, n: heads(solo, k) });
  return { all: heads(go, k), extra: heads(go, k) - go.length, rows, twice: go.filter(a => a.t.length > 1).length, no: l.filter(a => a[k] === "n"), may: l.filter(a => a[k] === "m") };
}

// note(u, 글): 쪽지 보내기, attach(id, 글): 공지 내용 끝에 붙이기, look(id, 글): 붙인 뒤의 공지 모습, linked(글): 링크를 누를 수 있게. names(): 회원 이름들, myTeams(): 내 팀들, teamsOf(u): 회원의 팀들(운영자만 알 수 있어요), teams(): 고를 수 있는 팀, base: 늘 있는 팀, omDay(): 다가오는 오픈마이크 날, seen(id): 회원에게 보이는 공지인지, edit(id): 공지 고치기 열기, changed(): 새로 읽었을 때
export function createSurvey({ F, db, esc, track, say, nm, note, attach, look, linked, names, needName, isAdmin, myTeams, teamsOf, teams, base, omDay, seen, edit, changed }) {
  const { doc, collection, query, orderBy, limit, onSnapshot, serverTimestamp, Timestamp } = F, ALL = collection(db, "surveys");
  const save1 = track(F.setDoc), commit = track(b => b.commit()), upd = track(F.updateDoc);
  let tab = "g", me = null, un = null, list = null, cur = null, who = null, form = null, armed = false, busy = false, timer = 0; // tab: 창에서 보는 결과(g 공연, y 뒤풀이), list: 조사들(null 이면 못 읽음), cur: 창에서 보는 조사, who: 답을 적는 회원(나 또는 운영자가 대신 적어 줄 분), form: 적고 있는 답
  const ans = new Map(), subs = new Map();
  document.head.append(Object.assign(document.createElement("style"), { textContent: CSS }));
  const box = document.createElement("div"); document.body.append(box);
  box.innerHTML = `<dialog class="svd" aria-labelledby="svT"><div class="dl"></div></dialog>
    <dialog class="svd" aria-labelledby="svAT"><form class="dl"></form></dialog>
    <dialog class="svd" aria-labelledby="svMT"><form class="dl"></form></dialog>
    <dialog class="svd" aria-labelledby="svPT"><div class="dl"></div></dialog>`;
  const [vDlg, aDlg, mDlg, pDlg] = box.querySelectorAll("dialog"), pv = pDlg.querySelector(".dl"), view = vDlg.querySelector(".dl"), af = aDlg.querySelector("form"), mf = mDlg.querySelector("form"), $ = i => document.getElementById(i);
  const ms = t => t?.toMillis?.() ?? Date.now(), fail = e => { console.error(e); say("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."); };
  const open = s => !!s && !s.off && Date.now() < ms(s.c), byId = id => id === TRY ? tried?.s : list?.find(s => s.id === id);
  // 내보낸 분이나 탈퇴한 분의 답은 이름이 없으니 세지 않아요
  // 결과는 운영자와 v 에 적힌 분만 읽어요. 다른 회원은 자기 답만 읽어요 (보안 규칙도 같아요)
  // TRY: 공지 미리 보기의 조사. 저장하지 않고 이 화면에만 있어요. tried: { s 조사, see 결과를 볼 사람의 화면인지, draw 다시 그리기 }
  let tried = null;
  const canSee = s => !!s && (s.id === TRY ? tried.see : isAdmin() || (s.v || []).includes(me));
  const got = id => (ans.get(id) || []).filter(a => names()[a.u]), mineOf = id => ans.get(id)?.find(a => a.u === me), both = a => !!a?.y && !!a.g; // both: 공연과 뒤풀이에 모두 답했는지
  const place = s => [dayT(s.d) + (s.s ? " " + s.s : ""), s.w].filter(Boolean).join(" · "), hhmm = t => new Date(t + KST).toISOString().slice(11, 16), until = s => `${dayT(kday(ms(s.c) - 1))}${hhmm(ms(s.c)) === "00:00" ? "" : " " + hhmm(ms(s.c))}까지`;
  // 주소와 지도 단추. 링크가 없으면 주소로 카카오맵에서 찾아요
  const spot = (s, k = "m") => { const l = (s[k] || "").split("\n"), url = l.find(x => /^https:\/\/[^\s"<>]+$/.test(x)) || "", ad = l.find(x => x && !/^https?:/.test(x)) || ""; return { ad, url, go: url || (ad ? "https://map.kakao.com/link/search/" + encodeURIComponent(ad) : "") }; };
  const mapHtml = s => { const { ad, go } = spot(s); return go ? `<div class="svg">${ad ? `<span>📍 ${esc(ad)}</span>` : ""}<a href="${esc(go)}" target="_blank" rel="noopener">🗺️ 지도 보기</a></div>` : ""; };
  const mapText = s => { const { ad, url } = spot(s); return [ad && "주소: " + ad, url && "지도: " + url].filter(Boolean); };
  const sort = l => [...l].sort((a, b) => nm(a.u ?? a).localeCompare(nm(b.u ?? b), "ko"));
  // 내가 아직 다 답하지 않은 가장 가까운 조사 (배너, 종과 새 소식)
  const wait = () => { remind(); (list || []).filter(open).forEach(s => hear(s.id)); return (list || []).filter(s => open(s) && seen(s.id) && ans.has(s.id) && !both(mineOf(s.id))).sort((a, b) => a.d.localeCompare(b.d))[0] || null; };

  // 마감되면 운영자에게 "확정 쪽지를 보내 주세요"라고 쪽지를 보내요. 마감 뒤에 이음을 열었거나 열어 둔 운영자가 자기에게 보내는 것이라, 아무도 안 열면 안 가요
  // 확정 쪽지를 이미 보냈거나 뒤풀이 날이 지났으면 안 보내요. 마감 때를 바꾸면 그때 다시 알려요
  const told1 = new Set();
  function remind() {
    if (!me || !isAdmin()) return;
    for (const s of list || []) {
      const key = `${me}@${s.off ? "off" : ms(s.c)}`, ref = doc(db, "surveys", s.id, "z", "sent"), u = me; if (open(s) || s.d < kday() || !seen(s.id) || told1.has(s.id + key)) continue; told1.add(s.id + key);
      (async () => {
        const l = (await F.getDocs(collection(db, "surveys", s.id, "a"))).docs.map(d => ({ ...d.data(), u: d.id })).filter(a => names()[a.u]), n = k => count(l, [], k).all; if (me !== u || !n("g") && !n("y")) return;
        const mine = await F.runTransaction(db, async t => { const d = (await t.get(ref)).data() || {}; if (d.u?.length || d.g?.length || d.r?.includes(key)) return false; t.set(ref, { ...d, u: d.u || [], r: [...(d.r || []), key].slice(-50) }); return true; }); // 두 기기에서 열어도 한 번만
        if (!mine || me !== u) return;
        await note(u, `⏰ 조사가 마감됐어요: ${s.x}\n공연 ${n("g")}명, 뒤풀이 ${n("y")}명이 온다고 했어요.\n\n이제 확정 쪽지를 보내 주세요. 아래를 열고 "팀별로 보기"에서 "확정 쪽지 보내기"를 누르면 돼요.\n${location.origin + location.pathname}?go=survey&id=${s.id}`).catch(e => { console.warn(e); return F.updateDoc(ref, { r: F.arrayRemove(key) }); });
      })().catch(e => console.warn(e));
    }
  }
  function hear(id) {
    if (id === TRY) return;
    const all = canSee(byId(id)), was = subs.get(id); if (was?.all === all) return; if (was) { was.off(); ans.delete(id); } // 볼 수 있는 분이 바뀌면 다시 읽어요
    const sub = { all }, put = l => { if (subs.get(id) !== sub) return; ans.set(id, l.map(d => ({ ...d.data({ serverTimestamps: "estimate" }), u: d.id }))); draw(); changed(); }, bad = e => { console.warn(e); if (subs.get(id) === sub) ans.delete(id); }; subs.set(id, sub);
    sub.off = all ? onSnapshot(collection(db, "surveys", id, "a"), s => put(s.docs), bad) : onSnapshot(doc(db, "surveys", id, "a", me), d => put(d.exists() ? [d] : []), bad);
  }
  function start(uid) {
    stop(); me = uid;
    un = onSnapshot(query(ALL, orderBy("at", "desc"), limit(24)), s => { list = s.docs.map(d => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) })); if (vDlg.open && !canSee(byId(cur))) vDlg.close(); list.filter(open).forEach(s => hear(s.id)); draw(); changed(); }, e => { if (e.code !== "permission-denied") console.warn(e); un = null; list = null; draw(); changed(); });
  }
  function stop() { un?.(); subs.forEach(f => f.off()); subs.clear(); ans.clear(); clearTimeout(timer); un = me = list = cur = tried = null; sending = null; kept.clear(); [vDlg, aDlg, mDlg, pDlg].forEach(d => d.open && d.close()); }

  // ----- 답 저장 -----
  const told = a => Object.keys(EV).filter(k => a[k]).map(k => `${EV[k]} "${SAY[a[k]]}"`).join(", ");
  function save(id, u, v) {
    const d = { ...(v.y && { y: v.y }), ...(v.g && { g: v.g }), t: v.t, p: !v.y || v.y === "n" ? 0 : v.p || 0, at: serverTimestamp(), ...(v.x && { x: v.x }), ...(u !== me && { b: true }) };
    if (id === TRY) { ans.set(TRY, [{ ...d, u }]); draw(); tried?.draw(); say(`✓ ${told(v)}로 답해 봤어요. 미리 보기라 저장하지 않았어요`, true); return Promise.resolve(); }
    return save1(doc(db, "surveys", id, "a", u), d).then(() => say(u === me ? `✓ ${told(v)}로 답했어요` : `✓ ${nm(u)} 님의 답을 적었어요`, true));
  }
  // 한 번 눌러 답하기. 팀은 가입할 때 고른 팀을 그대로 써요. 이미 답했으면 팀, 함께 오는 분, 한마디는 그대로 둬요
  function quick(id, k, v) { needName(() => { const a = mineOf(id); if (!open(byId(id))) return say("이 조사는 마감됐어요."); save(id, me, a ? { ...a, [k]: v } : { [k]: v, t: myTeams(), p: 0 }).catch(fail); }); }

  // 마감 시각이 되면 저절로 바뀌어요
  function draw() {
    const next = Math.min(...(list || []).filter(open).map(s => ms(s.c))); clearTimeout(timer);
    if (next < Infinity) timer = setTimeout(() => { draw(); changed(); }, Math.min(next - Date.now() + 500, 6 * 36e5));
    if (vDlg.open) drawView();
  }
  const who3 = s => { const v = (s.v || []).filter(u => names()[u]), l = v.length > 3 ? [`운영자가 고른 ${v.length}명`] : v.map(u => esc(nm(u)) + " 님"); return `<p class="hint">내 답과 팀 이름은 운영자${l.length ? `와 ${l.join(", ")}` : ""}만 볼 수 있어요. 마감 전에는 언제든 다시 눌러 바꿀 수 있어요.</p>`; };
  const mineT = a => a ? `${esc(a.t.join(", ") || NONE)}${a.p ? ` · 함께 ${a.p}명 더` : ""} · 고치기` : "팀, 함께 오는 분도 적기";
  const pick3 = a => Object.keys(EV).map(e => `<div class="sve"><b>${EV[e]}</b><div class="svb" role="group" aria-label="${EV[e]}에 오시나요?">${Object.keys(SAY).map(k => `<button type="button" data-e="${e}" data-y="${k}" aria-pressed="${a?.[e] === k}">${SAY[k]}</button>`).join("")}</div></div>`).join("");
  // ----- 공지 안의 조사 칸 (index.html 의 drawBoard 가 불러요) -----
  function html(id) {
    const s = byId(id); if (!s) return ""; hear(id); if (!ans.has(id)) return '<div class="svi"><p class="svw">불러오는 중…</p></div>';
    const a = mineOf(id), n = k => count(got(id), [], k).all, op = open(s);
    return `<div class="svi" data-svi="${esc(id)}"><p>🍻 <b>뒤풀이 ${esc(place(s))}</b><br><span class="svw">${op ? until(s) + " 답해 주세요" : "마감됐어요"}</span></p>${mapHtml(s)}${op ? pick3(a) + who3(s) : (a ? `<p>내 답: <b>${told(a)}</b></p>` : "") + (s.d >= kday() && names()[s.by] ? `<p class="hint">마음이 바뀌면 운영자 ${esc(nm(s.by))} 님에게 쪽지로 알려 주세요.</p>` : "")}${op ? `<button type="button" class="ghost" data-v="mine">${mineT(a)}</button>` : ""}${canSee(s) ? `<button type="button" class="ghost" data-v="see">공연 <b>${n("g")}명</b> · 뒤풀이 <b>${n("y")}명</b> · 팀별로 보기</button>` : ""}</div>`;
  }
  function click(e) { const b = e.target.closest(".svi button"), id = b?.closest(".svi").dataset.svi; if (!id) return false; if (b.dataset.y) quick(id, b.dataset.e, b.dataset.y); else if (b.dataset.v === "mine") { cur = id; needName(() => write(me)); } else openView(id); return true; }

  // ----- 조사 창 -----
  const chip = a => `<span>${esc(nm(a.u))}${a.p && tab === "y" ? ` <em>+${a.p}</em>` : ""}${a.t.length > 1 ? ' <i title="두 팀 이상인 분">두 팀</i>' : ""}</span>`;
  // 아직 답하지 않은 분을 팀별로. 운영자에게만 이름이 보이고, 누르면 대신 적어요
  function left(s) {
    const did = new Set(got(s.id).filter(a => a[tab]).map(a => a.u)), l = sort(Object.keys(names()).filter(u => !did.has(u))), by = {};
    l.forEach(u => { const t = teamsOf(u); (t.length ? t : [NONE]).forEach(k => (by[k] = by[k] || []).push(u)); });
    const order = [...base, ...Object.keys(by).filter(k => k !== NONE && !base.includes(k)), NONE].filter(k => by[k]);
    return { n: l.length, by: order.map(k => [k, by[k]]) };
  }
  function drawView() {
    const s = byId(cur), adm = isAdmin() && cur !== TRY; if (!s) return; const title = `<h2 id="svT" tabindex="-1">🍻 ${esc(s.x)}</h2>`;
    let h;
    if (!ans.has(s.id)) h = title + `<p class="svw">불러오는 중…</p>`;
    else {
      const l = got(s.id), c = count(l, base, tab), a = mineOf(s.id), op = open(s), lf = left(s), talk = sort(l.filter(x => x.x));
      const some = (t, x) => x.length ? `<li><b>${t}<small>${heads(x, tab)}명</small></b><div class="svp">${sort(x).map(chip).join("")}</div></li>` : "";
      h = title + `<p class="svw">뒤풀이 ${esc(place(s))}<br>${op ? until(s) + " 답해 주세요" : "마감됐어요"}</p>${mapHtml(s)}
        ${op ? `<section style="display:grid;gap:8px"><h3>내 답</h3>${pick3(a)}
          <button type="button" class="ghost" data-v="mine">${mineT(a)}</button>${who3(s)}</section>` : a ? `<p>내 답: <b>${told(a)}</b></p>` : ""}
        <section style="display:grid;gap:8px"><h3>결과</h3><div class="svb svx" role="group" aria-label="볼 결과">${Object.keys(EV).map(k => `<button type="button" data-tab="${k}" aria-pressed="${tab === k}">${EV[k]} ${count(l, [], k).all}명</button>`).join("")}</div></section>
        <div class="svn"><div><b>${c.all}명</b><span>와요</span></div><div><b>${heads(c.may, tab)}명</b><span>아직 몰라요</span></div><div><b>${c.no.length}명</b><span>못 와요</span></div></div>
        <section><h3 style="margin-bottom:8px">${EV[tab]}, 팀별로 오는 분</h3><ul class="svt">${c.rows.map(r => `<li><b>${esc(r.t)}<small>${r.n}명</small></b><div class="svp">${r.who.length ? sort(r.who).map(chip).join("") : "<i>아직 없어요</i>"}</div></li>`).join("")}</ul>
          ${c.twice || c.extra ? `<p class="hint">${[c.twice && `두 팀 이상인 ${c.twice}명은 팀마다 나오지만, 전체 ${c.all}명에서는 한 번만 셌어요.`, c.extra && `+숫자는 함께 오는 분이에요.`].filter(Boolean).join(" ")}</p>` : ""}</section>
        ${c.may.length || c.no.length ? `<ul class="svt">${some("아직 몰라요", c.may)}${some("못 와요", c.no)}</ul>` : ""}
        ${talk.length ? `<section><h3 style="margin-bottom:8px">한마디</h3><ul class="svt">${talk.map(x => `<li><b>${esc(nm(x.u))}</b><span style="overflow-wrap:anywhere">${esc(x.x)}</span></li>`).join("")}</ul></section>` : ""}
        ${!lf.n ? "" : adm ? `<details data-k="left"><summary>${EV[tab]}에 아직 답하지 않은 분 ${lf.n}명</summary><p class="hint">운영자에게만 이름이 보여요. 말로 들은 답은 이름을 눌러 대신 적을 수 있어요.</p><ul class="svt">${lf.by.map(([k, us]) => `<li><b>${esc(k)}<small>${us.length}명</small></b><div class="svp">${us.map(u => `<button type="button" data-u="${esc(u)}">${esc(nm(u))}</button>`).join("")}</div></li>`).join("")}</ul></details>` : `<p class="hint">${EV[tab]}에 아직 답하지 않은 분이 ${lf.n}명 있어요.</p>`}
        ${adm ? `<section style="display:grid;gap:8px"><h3>운영자</h3><button type="button" class="pri" data-v="note">✉️ 확정 쪽지 보내기</button><div class="svo"><button type="button" class="ghost" data-v="ask">물어보는 글 복사</button><button type="button" class="ghost" data-v="sum">결과 복사</button><button type="button" class="ghost" data-v="edit">고치기</button>${!op && ms(s.c) <= Date.now() ? "" : `<button type="button" class="ghost" data-v="off">${op ? "지금 마감하기" : "다시 열기"}</button>`}<button type="button" class="ghost" data-v="del">${armed ? "공지는 남기고 조사와 답을 지워요. 한 번 더 눌러요" : "조사 지우기"}</button></div></section>` : ""}`;
    }
    h += '<div class="row"><button type="button" class="pri" data-v="shut">닫기</button></div>';
    if (view._h === h) return; view._h = h;
    const was = [...view.querySelectorAll("details[open]")].map(d => d.dataset.k), y = vDlg.scrollTop; view.innerHTML = h;
    view.querySelectorAll("details").forEach(d => { d.open = was.includes(d.dataset.k); }); vDlg.scrollTop = y;
  }
  function openView(id) { if (!canSee(byId(id))) return; cur = id; armed = false; view._h = ""; view.innerHTML = ""; if (!vDlg.open) vDlg.showModal(); hear(id); drawView(); vDlg.scrollTop = 0; view.querySelector("h2").focus({ preventScroll: true }); }
  vDlg.addEventListener("close", () => { armed = false; });
  const copy = t => navigator.clipboard.writeText(t).then(() => say("✓ 복사했어요. 단톡방에 붙여 넣어 주세요", true)).catch(() => say("복사하지 못했어요. 다시 한 번 눌러 주세요."));
  const link = () => location.origin + location.pathname + "?go=survey&id=" + cur;
  const askText = s => [`🍻 ${s.x}`, "뒤풀이: " + place(s), ...mapText(s), "", `공연과 뒤풀이에 오시는지 ${until(s)} 이음에서 답해 주세요.`, link()].join("\n");
  function sumText(s) {
    const part = k => { const c = count(got(s.id), [], k), who = l => sort(l).map(a => nm(a.u) + (a.p && k === "y" ? `(+${a.p})` : "")).join(", "); return ["", `[${EV[k]}] 오는 분 모두 ${c.all}명`, ...c.rows.map(r => `- ${r.t} ${r.n}명: ${who(r.who)}`), c.twice && `(두 팀 이상인 ${c.twice}명은 전체에서 한 번만 셌어요)`, c.may.length && `아직 모르는 분 ${heads(c.may, k)}명: ${who(c.may)}`].filter(x => x || x === ""); };
    return [`🍻 ${s.x}`, "뒤풀이: " + place(s), ...mapText(s), ...part("g"), ...part("y")].join("\n");
  }
  view.addEventListener("click", e => {
    const b = e.target.closest("button"), s = byId(cur); if (!b) return; const v = b.dataset.v;
    if (armed && v !== "del") { armed = false; drawView(); }
    if (b.dataset.tab) { tab = b.dataset.tab; drawView(); return view.querySelector(`[data-tab=${tab}]`).focus(); } if (b.dataset.y) return quick(cur, b.dataset.e, b.dataset.y); if (b.dataset.u) return write(b.dataset.u);
    if (v === "shut") vDlg.close(); if (!s) return;
    if (v === "mine") needName(() => write(me)); if (v === "note") sure(s).catch(fail); if (v === "ask") copy(askText(s)); if (v === "sum") copy(sumText(s)); if (v === "edit") { vDlg.close(); edit(s.id); }
    if (v === "off") upd(doc(db, "surveys", s.id), { off: open(s) }).then(() => say(open(byId(s.id)) ? "✓ 다시 답을 받아요" : "✓ 마감했어요", true)).catch(fail);
    if (v === "del") { if (!armed) { armed = true; return drawView(); } armed = false; drop(s.id).then(() => say("✓ 조사를 지웠어요", true)).catch(fail); }
  });
  // 조사와 답을 함께 지워요. 공지를 지울 때도 불러요
  async function drop(id) {
    if (!byId(id)) return;
    const l = (await F.getDocs(collection(db, "surveys", id, "a"))).docs, b = F.writeBatch(db); l.forEach(d => b.delete(d.ref)); b.delete(doc(db, "surveys", id, "z", "sent")); b.delete(doc(db, "surveys", id)); await commit(b);
  }

  // ----- 자세히 답하기 (내 답, 또는 운영자가 대신) -----
  function write(u) {
    const a = ans.get(cur)?.find(x => x.u === u), t = a ? a.t : u === me ? myTeams() : teamsOf(u); who = u; form = { p: a?.p || 0 };
    af.innerHTML = `<h2 id="svAT">${u === me ? "내 답" : esc(nm(u)) + " 님 대신 적기"}</h2>
      ${Object.keys(EV).map(e => `<fieldset><legend>${EV[e]}에 오시나요?</legend><div class="pick">${Object.keys(SAY).map(k => `<label><input type="radio" name="${e}" value="${k}" required${a?.[e] === k ? " checked" : ""}>${SAY[k]}</label>`).join("")}</div></fieldset>`).join("")}
      <fieldset><legend>팀 <small>두 팀이면 모두 고르고, 없으면 비워 두세요</small></legend><div class="pick">${[...new Set([...teams(), ...t])].map(k => `<label><input type="checkbox" name="t" value="${esc(k)}"${t.includes(k) ? " checked" : ""}>${esc(k)}</label>`).join("")}</div></fieldset>
      <fieldset class="svpl"><legend>뒤풀이에 함께 오는 분 <small>이음에서 따로 답하지 않는 분만</small></legend><div class="svq"><button type="button" data-p="-1" aria-label="한 명 빼기">−</button><output aria-live="polite">${form.p}명</output><button type="button" data-p="1" aria-label="한 명 더하기">+</button></div></fieldset>
      <label class="svl"><span>한마디 <small>안 적어도 돼요</small></span><input name="x" maxlength="60" autocomplete="off" placeholder="예: 30분쯤 늦어요" value="${esc(a?.x || "")}"></label>
      <div class="row"><button type="button" class="ghost" data-x>취소</button><button class="pri">저장</button></div>`;
    shape(); aDlg.showModal();
  }
  const picked = k => af.querySelector(`[name=${k}]:checked`)?.value, shape = () => { af.querySelector(".svpl").hidden = picked("y") === "n"; };
  af.addEventListener("change", shape);
  af.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; if ("x" in b.dataset) return aDlg.close(); if (b.dataset.p) { form.p = Math.max(0, Math.min(30, form.p + Number(b.dataset.p))); af.querySelector("output").textContent = form.p + "명"; } });
  af.onsubmit = e => {
    e.preventDefault(); if (busy) return; busy = true;
    save(cur, who, { y: picked("y"), g: picked("g"), t: [...af.querySelectorAll("[name=t]:checked")].map(i => i.value), p: form.p, x: af.querySelector("[name=x]").value.trim() }).then(() => aDlg.close()).catch(fail).finally(() => { busy = false; });
  };

  // ----- 확정 쪽지: 운영자가 누르면 "갈게요"라고 한 분들에게 보내요. 뒤풀이에 오는 분에게는 공연, 뒤풀이, 회비 안내를, 공연만 오는 분에게는 공연 안내만 -----
  // 쪽지는 3초에 하나, 하루 50개까지라(보안 규칙) 한 분씩 보내고, 받은 분은 z/sent 에 적어서 이어 보내거나 새로 답한 분에게만 보낼 수 있어요
  let sending = null, sent = {}, sid = null, to = "y", own = {}, ask = false; const kept = new Map(); // ask: 마감 전이라 한 번 물어봤는지, to: "y" 뒤풀이에 오는 분 | "g" 공연만 오는 분 | "n" 공지에 붙이기, sent: { y, g } 받은 분들, own: { y?, g?, n? } 직접 고친 글, kept: 창을 닫아도 남겨 두는 적던 것 { v: { h, l, t, f, b }, own }
  const val = n => mf.elements[n].value.trim(), hall = () => [val("h"), val("l").replace(/^http:/, "https:")].filter(Boolean).join("\n");
  const sureText = s => {
    const { ad, url } = spot({ h: hall() }, "h"), when = [val("t"), ad].filter(Boolean).join(" · "), show = when || url ? ["🎤 공연" + (when && ": " + when), url && "지도: " + url] : [], pay = [val("f") && "💰 회비: " + val("f"), val("b") && "계좌: " + val("b")].filter(Boolean);
    return (to === "g" ? ["🎤 공연 안내예요", dayT(s.d), "", ...show] : ["🍻 뒤풀이가 정해졌어요", dayT(s.d), "", ...show, "", `🍻 뒤풀이: ${[s.s, s.w].filter(Boolean).join(" · ")}`, ...mapText(s), "", ...pay]).filter((x, i, l) => x || (i && l[i - 1])).join("\n").trim();
  };
  // 공지는 회원 모두가 봐요. 그래서 뒤풀이 쪽지에서 계좌번호가 있는 줄은 빼고 시작하고, 넣을지는 운영자가 골라요
  const forAll = s => { const x = own.y ?? sureText(s), b = val("b"); return mf.elements.acct.checked ? x : x.split("\n").filter(l => !(b && l.includes(b)) && !/^\s*계좌/.test(l) && !/\d[\d -]{8,}\d/.test(l.replace(/https?:\S+/g, ""))).join("\n").trim(); };
  const all = k => got(sid).filter(a => a.u !== me && (k === "n" ? false : k === "y" ? a.y === "y" : a.g === "y" && a.y !== "y")).map(a => a.u), goers = () => sort(all(to).filter(u => mf.elements.all.checked || !sent[to]?.includes(u)));
  async function sure(s) {
    const id = s.id, read = i => F.getDoc(doc(db, "surveys", i, "z", "sent")).then(d => d.data()), was = [...list].sort((a, b) => ms(b.at) - ms(a.at)).find(x => x.h && x.id !== id); // 공연장, 회비, 계좌번호는 지난번에 적은 것으로 시작해요
    const d = await read(id), o = d && "f" in d ? d : was && await read(was.id) || {}; if (cur !== id || !vDlg.open || mDlg.open) return; sid = id; sent = { y: d?.u || [], g: d?.g || [] }; own = { ...kept.get(id)?.own };
    to = !all("y").some(u => !sent.y.includes(u)) && all("g").some(u => !sent.g.includes(u)) ? "g" : "y";
    const p = spot("h" in s ? s : was || {}, "h");
    mf.innerHTML = `<h2 id="svMT" tabindex="-1">✉️ 확정 쪽지 보내기</h2>
      <section style="display:grid;gap:6px"><b style="font-size:15px">누구에게 보낼까요?</b><div class="svb svx" role="group" aria-label="받는 분"><button type="button" data-to="y"></button><button type="button" data-to="g"></button><button type="button" data-to="n" style="grid-column:1/-1">공지에 붙이기 (회원 모두)</button></div></section>
      <label class="svl"><span>공연 시각</span><input name="t" type="time" value="${esc(o.t || "")}"></label>
      <label class="svl"><span>공연장</span><input name="h" maxlength="60" autocomplete="off" placeholder="예: 이음 연습실" value="${esc(p.ad)}"></label>
      <label class="svl"><span>공연장 지도 링크 <small>안 적어도 돼요</small></span><input name="l" type="url" maxlength="200" pattern="https?://.+" title="https:// 로 시작하는 주소를 넣어 주세요" autocomplete="off" placeholder="지도 앱의 공유에서 복사해 붙여 넣기" value="${esc(p.url)}"></label>
      <label class="svl" data-y><span>회비 <small>안 적어도 돼요</small></span><input name="f" maxlength="30" autocomplete="off" placeholder="예: 1만 원" value="${esc(o.f || "")}"></label>
      <label class="svl" data-y><span>계좌번호 <small>쪽지를 받는 분과 운영자만 봐요</small></span><input name="b" maxlength="60" autocomplete="off" placeholder="은행, 계좌번호, 받는 사람" value="${esc(o.b || "")}"></label>
      <label class="svl"><span>보낼 글 <small></small></span><textarea name="x" class="svm" maxlength="500" rows="11" required></textarea></label>
      <button type="button" class="ghost" data-r hidden>예시 글로 되돌리기</button>
      <label class="svc"><input type="checkbox" name="all"> <span></span></label>
      <label class="svc" data-n><input type="checkbox" name="acct"> <span>계좌번호도 넣기 (회원 모두가 보게 돼요)</span></label>
      <p class="svw" role="status"></p>
      <button type="button" class="ghost" data-p>👀 미리 보기</button>
      <button type="button" class="ghost" data-t>테스트 보내기 (나에게만)</button>
      <div class="row"><button type="button" class="ghost" data-x>취소</button><button class="pri"></button></div>`;
    for (const [k, v] of Object.entries(kept.get(id)?.v || {})) mf.elements[k].value = v;
    paintSure(); mDlg.showModal(); mDlg.scrollTop = 0; mf.querySelector("h2").focus({ preventScroll: true });
  }
  function paintSure() {
    ask = false; const s = byId(sid); if (!s) return; const mine = own[to] != null; const pin = to === "n", tx = mine ? own[to] : pin ? forAll(s) : sureText(s); if (mf.elements.x.value !== tx) mf.elements.x.value = tx; const t = val("x"), l = goers(), had = all(to).filter(u => sent[to]?.includes(u)).length, no = (to === "g" ? [!val("t") && "시각", !val("h") && "장소"] : [!s.s && "시각", !s.w && "장소"]).filter(Boolean), what = to === "g" ? "공연" : "뒤풀이", whom = to === "g" ? "공연만 오는 분" : "뒤풀이에 오는 분";
    mf.querySelectorAll("[data-to]").forEach(b => { if (b.dataset.to !== "n") b.textContent = `${b.dataset.to === "g" ? "공연만 오는 분" : "뒤풀이에 오는 분"} ${all(b.dataset.to).length}명`; b.setAttribute("aria-pressed", b.dataset.to === to); b.disabled = !!sending; }); mf.querySelectorAll("label[data-y]").forEach(x => { x.hidden = to === "g"; });
    mf.querySelector(".svm").previousElementSibling.lastElementChild.textContent = mine ? "직접 고친 글이에요. 위 칸을 바꿔도 이 글은 그대로예요" : "예시예요. 마음대로 고쳐도 돼요"; mf.querySelector("[data-r]").hidden = !mine || !!sending; mf.querySelector(".svc").hidden = !had; mf.querySelector("[data-n]").hidden = !pin || mine || !val("b"); mf.querySelector("[data-t]").hidden = pin; mf.querySelector(".svc span").textContent = `이미 받은 ${had}명에게도 다시 보내기`;
    const why = no.length && !mine ? `${what} ${no.join("과 ")}${no[1] || no[0] === "장소" ? "가" : "이"} 비어 있어요. ${to === "g" ? "위 칸에 적어 주세요." : `"고치기"에서 적거나 위의 글에 직접 적어 주세요.`}` : !t ? "보낼 글을 적어 주세요." : t.length > 500 ? "글이 500자를 넘어요. 조금 줄여 주세요." : pin ? "" : !l.length ? (had ? `${whom}은 모두 받았어요.` : `${whom}이 아직 없어요.`) : "";
    if (!sending) mf.querySelector("[role=status]").textContent = why || (pin ? "이 공지의 내용 끝에 붙어요. 회원 모두가 볼 수 있어요. 다시 붙이면 앞서 붙인 안내와 바뀌어요." : `받는 분 ${l.length}명: ${l.map(nm).join(", ")}${l.length > 1 ? `. 한 분씩 보내서 ${l.length * 4 < 60 ? l.length * 4 + "초" : Math.ceil(l.length / 15) + "분"}쯤 걸려요.` : ""}`);
    const b = mf.querySelector(".pri"); b.textContent = sending ? (pin ? "붙이는 중…" : "보내는 중…") : pin ? "공지에 붙이기" : `${l.length}명에게 보내기`; b.disabled = !!sending || !!why; mf.querySelector("[data-t]").disabled = mf.querySelector("[data-p]").disabled = !!sending || !t; mf.querySelector("[data-x]").textContent = sending ? "멈추기" : "취소"; for (const i of ["t", "h", "l", "f", "b", "x", "all", "acct"]) mf.elements[i].disabled = !!sending;
  }
  const keep = () => kept.set(sid, { v: Object.fromEntries(["t", "h", "l", "f", "b"].map(k => [k, mf.elements[k].value])), own: { ...own } });
  mf.addEventListener("input", e => { if (e.target.name === "x") own[to] = e.target.value; keep(); paintSure(); }); mf.addEventListener("change", paintSure);
  mf.addEventListener("click", e => { const k = e.target.closest("[data-to]")?.dataset.to; if (k) { to = k; mf.elements.all.checked = false; return paintSure(); } if (e.target.closest("[data-r]")) { delete own[to]; keep(); return paintSure(); } if (e.target.closest("[data-p]")) return peek(true); if (e.target.closest("[data-t]")) return tryOut(); if (!e.target.closest("[data-x]")) return; if (sending) sending.stop = true; else mDlg.close(); });
  mDlg.addEventListener("cancel", e => { if (sending) { e.preventDefault(); sending.stop = true; } });
  mf.addEventListener("paste", e => {
    const n = e.target.name; if (n !== "h" && n !== "l") return; const p = split(e.clipboardData?.getData("text") || ""); if (!p) return; e.preventDefault();
    if (p.url.length > 200) return say(LONG); mf.elements.l.value = p.url; if (p.w || p.ad) mf.elements.h.value = (p.w || p.ad).slice(0, 60); keep(); paintSure();
  });
  // 미리 보기: 보내거나 붙이기 전에 받는 분의 쪽지함이나 공지에서 보일 모습. 저장하지 않아요
  function peek(first) {
    const s = byId(sid), pin = to === "n", x = val("x"), b = mf.querySelector(".pri"), why = b.disabled && mf.querySelector("[role=status]").textContent; if (!s) return;
    const tabs = pin ? "" : `<div class="svb svx" role="group" aria-label="누가 받는 쪽지일까요?">${["y", "g"].map(k => `<button type="button" data-to="${k}" aria-pressed="${k === to}">${mf.querySelector(`[data-to=${k}]`).textContent}</button>`).join("")}</div>`;
    pv.innerHTML = `<h2 id="svPT" tabindex="-1">👀 ${pin ? "공지에 붙인 모습" : "확정 쪽지 미리 보기"}</h2><p class="svw">${pin ? "아직 붙이지 않았어요. 붙이면 회원 모두에게 이렇게 보여요." : "아직 보내지 않았어요. 받는 분의 쪽지함에 이렇게 보여요."}</p>${tabs}
      <div data-look>${!x ? `<p class="hint">보낼 글이 비어 있어요.</p>` : pin ? look(sid, x) : `<article class="nt new"><div class="who"><b>${esc(nm(me))}</b> · 방금 · <b style="color:var(--acc);font-size:14px">새 쪽지</b></div><p>${linked(x)}</p></article>`}</div>
      ${pin ? `<p class="hint">이 아래에는 조사 칸이 그대로 이어져요.</p>` : ""}${why ? `<p class="svw" role="status">${esc(why)}</p>` : ""}
      <div class="row"><button type="button" class="ghost" data-x>더 고치기</button><button type="button" class="pri" data-go${b.disabled ? " disabled" : ""}>${pin ? "이대로 붙이기" : `이대로 ${goers().length}명에게 보내기`}</button></div>`;
    if (first) { pDlg.showModal(); pDlg.scrollTop = 0; pv.querySelector("h2").focus({ preventScroll: true }); }
  }
  pv.addEventListener("click", e => {
    const k = e.target.closest("[data-to]")?.dataset.to; if (k) { mf.querySelector(`[data-to=${k}]`).click(); peek(); return pv.querySelector(`[data-to=${k}]`).focus(); }
    if (e.target.closest("[data-x]")) pDlg.close(); else if (e.target.closest("[data-go]")) { pDlg.close(); mf.requestSubmit(); mf.querySelector(".pri").scrollIntoView({ block: "nearest" }); }
  });
  const store = id => upd(doc(db, "surveys", id), { h: hall() }).then(() => F.setDoc(doc(db, "surveys", id, "z", "sent"), { u: sent.y, g: sent.g, t: val("t"), f: val("f"), b: val("b") }, { merge: true })); // 다음에 다시 채워 줄 것
  async function pinUp() {
    const run = sending = {}, id = sid, x = val("x"), st = mf.querySelector("[role=status]"); let r; paintSure(); st.textContent = "공지에 붙이는 중…";
    try { await store(id); await attach(id, x); } catch (er) { console.error(er); r = er.long ? "공지 내용이 3000자를 넘어서 붙이지 못했어요. 공지를 조금 줄여 주세요." : "공지에 붙이지 못했어요. 끝난 공지이면 끝나는 날을 먼저 늘려 주세요."; }
    if (sending !== run) return; sending = null; paintSure(); if (r) st.textContent = r; else { mDlg.close(); vDlg.close(); say("✓ 공지에 확정 안내를 붙였어요", true); }
  }
  // 나에게만 보내 봐요. 받은 분으로 적지 않아요
  async function tryOut() {
    if (sending || !mf.reportValidity()) return; const run = sending = {}, st = mf.querySelector("[role=status]"); let r; paintSure(); st.textContent = "나에게 보내는 중…";
    try { await note(me, val("x")); r = "✓ 나에게만 보냈어요. 위쪽 종이비행기의 받은 쪽지에서 확인해 보세요. 고친 글은 이 창을 닫아도 남아 있어요."; }
    catch (er) { console.error(er); r = er.day ? "쪽지는 하루에 50개까지라 오늘은 더 보낼 수 없어요." : "테스트를 보내지 못했어요. 보안 규칙을 새로 게시했는지 확인해 주세요."; }
    if (sending !== run) return; sending = null; paintSure(); st.textContent = r;
  }
  mf.onsubmit = async e => {
    e.preventDefault(); if (sending) return; if (to === "n") return val("x") && pinUp(); const s = byId(sid), l = goers(), t = s && val("x"), id = sid, k = to, key = k === "g" ? "g" : "u", run = sending = {}, st = mf.querySelector("[role=status]"), bad = []; let n = 0, end = "", lock;
    if (!s || !l.length) { sending = null; return; }
    if (open(s) && !ask) { sending = null; ask = true; st.textContent = `아직 답을 받는 중이에요(${until(s)}). 지금 ${l.length}명에게 보낼까요?`; mf.querySelector(".pri").textContent = "네, 지금 보내기"; return; } // 마감 전에는 한 번 물어봐요
    try {
      paintSure(); st.textContent = `0 / ${l.length}명 보냈어요. 이 창을 열어 두세요.`; navigator.wakeLock?.request("screen").then(k => { if (sending === run) lock = k; else k.release(); }, () => {});
      await store(id);
      for (const u of l) {
        if (sending !== run || run.stop) break;
        try { await note(u, t); } catch (er) { if (er.day) { end = "쪽지는 하루에 50개까지라 여기서 멈췄어요. 내일 다시 누르면 남은 분에게 보내요."; break; } if (er.code !== "permission-denied") throw er; bad.push(nm(u)); continue; }
        n++; if (sending !== run) break; if (!sent[k].includes(u)) sent[k].push(u); await F.setDoc(doc(db, "surveys", id, "z", "sent"), { [key]: F.arrayUnion(u) }, { merge: true }); st.textContent = `${n} / ${l.length}명 보냈어요. 이 창을 열어 두세요.`;
      }
    } catch (er) { console.error(er); end = "보내다가 멈췄어요. 잠시 뒤 다시 누르면 남은 분에게 이어서 보내요."; }
    lock?.release(); if (sending !== run) return; sending = null; mf.elements.all.checked = false; paintSure();
    const done = [n && `✓ ${n}명에게 보냈어요.`, bad.length && `${bad.join(", ")} 님에게는 보낼 수 없었어요. 따로 알려 주세요.`, end].filter(Boolean).join(" ") || "보내지 않았어요."; st.textContent = done; const other = k === "g" ? "y" : "g", rest = all(other).filter(u => !sent[other].includes(u)).length;
    if (rest && n) st.textContent += ` ${other === "g" ? "공연만 오는 분" : "뒤풀이에 오는 분"} ${rest}명은 아직 안 보냈어요. 위에서 골라 보내 주세요.`; else if (n && !bad.length && !end && n === l.length) { mDlg.close(); say(`✓ ${n}명에게 확정 쪽지를 보냈어요`, true); }
  };

  // ----- 공지 쓰기의 "뒤풀이 인원 조사 붙이기" 칸 (운영자) -----
  const seers = () => [...$("ntSvV").querySelectorAll(":checked")].map(i => i.value);
  // 팀 단추: 누르면 그 팀 분들을 한꺼번에 고르거나 빼요. 저장은 회원으로 해요. 팀은 회원이 스스로 고칠 수 있어서, 운영자가 고른 때의 분들만 보게 해요
  const inTeam = t => [...$("ntSvV").querySelectorAll("input")].filter(i => teamsOf(i.value).includes(t));
  function paintTeams() {
    const l = [...new Set([...base, ...[...$("ntSvV").querySelectorAll("input")].flatMap(i => teamsOf(i.value))])], k = l.join("\n");
    if ($("ntSvT")._k !== k) { $("ntSvT")._k = k; $("ntSvT").innerHTML = l.map(t => `<label><input type="checkbox" value="${esc(t)}"><span>${esc(t)} <small></small></span></label>`).join(""); }
    $("ntSvT").querySelectorAll("input").forEach(i => { const m = inTeam(i.value), n = m.filter(x => x.checked).length; i.checked = !!n && n === m.length; i.indeterminate = !!n && n < m.length; i.disabled = !m.length; i.nextElementSibling.lastElementChild.textContent = n && n < m.length ? `${n}/${m.length}명` : `${m.length}명`; });
  }
  $("ntSvT").addEventListener("input", e => { const on = e.target.checked; inTeam(e.target.value).forEach(i => { i.checked = on; }); });
  const closeAt = () => { const h = $("ntSvH").value; return Date.parse($("ntSvC").value) - KST + (h && h !== "00:00" ? Date.parse("1970-01-01T" + h + "Z") : DAY); }; // 시각을 비우면 그날 밤 12시
  const check = () => { paintTeams(); $("ntSvD").setCustomValidity($("ntSvOn").checked && seers().length > 40 ? "결과를 볼 사람은 40명까지 고를 수 있어요" : ""); $("ntSvN").textContent = seers().length ? `(${seers().length}명)` : ""; const on = $("ntSvOn").checked; $("ntSvF").hidden = !on; $("ntSvD").required = $("ntSvC").required = on; $("ntSvC").setCustomValidity(on && $("ntSvC").value > $("ntSvD").value ? "뒤풀이 날보다 늦게 마감할 수는 없어요" : on && !$("ntSvOn").disabled && $("ntSvC").value && closeAt() <= Date.now() ? "이미 지난 때예요. 마감을 뒤로 옮겨 주세요" : ""); };
  // id: 고치는 공지(새 공지면 null). 이미 붙인 조사는 답이 지워지지 않게 여기서 떼지 않고, 조사 창의 "조사 지우기"로 지워요
  function fill(id) {
    const s = id && byId(id), t = kday(), d = s ? s.d : omDay(); $("ntSv").hidden = !list; $("ntSvOn").checked = !!s; $("ntSvOn").disabled = !!s; $("ntSvK").hidden = !s;
    $("ntSvD").value = d; $("ntSvS").value = s?.s || ""; $("ntSvW").value = s?.w || ""; const p = spot(s || {}); $("ntSvL").value = p.url; $("ntSvA").value = p.ad; $("ntSvC").value = s ? kday(ms(s.c) - 1) : [plus(d, -2), t].sort()[1]; $("ntSvH").value = s ? hhmm(ms(s.c)).replace("00:00", "") : "21:00"; if (!s && closeAt() <= Date.now()) $("ntSvH").value = "";
    const v = (s || [...(list || [])].sort((a, b) => ms(b.at) - ms(a.at))[0])?.v || []; // 새 조사는 지난 조사에서 고른 분들로 시작해요
    $("ntSvV").innerHTML = sort(Object.keys(names()).filter(u => u !== me)).map(u => `<label><input type="checkbox" value="${esc(u)}"${v.includes(u) ? " checked" : ""}>${esc(nm(u))}</label>`).join(""); check(); // 처음에는 이틀 전에 마감해요. 식당에 인원을 알릴 시간이 필요해요
  }
  $("ntSv").addEventListener("input", check); $("ntSv").addEventListener("change", check);
  // 지도 앱에서 복사한 글을 붙이면 장소, 주소, 링크로 나눠 넣어요 ("[네이버 지도]", 이름, 주소, 링크가 줄마다 있어요). 링크만 붙여도 링크 칸으로 가요
  function split(t) {
    const url = t.match(/https?:\/\/[^\s"<>]+/)?.[0]; if (!url) return null;
    const l = t.replace(url, "\n").split("\n").map(x => x.replace(/^\s*\[[^\]]*(지도|맵|map)[^\]]*\]\s*/i, "").trim()).filter(Boolean), ad = l.find(x => /(로|길|동|리|가)\s*(지하\s*)?\d/.test(x) && /\s/.test(x)) || "";
    return { url: url.replace(/^http:/, "https:"), ad, w: l.find(x => x !== ad && !/^[\d\s()+-]+$/.test(x)) || "" };
  }
  for (const i of ["ntSvW", "ntSvL", "ntSvA"]) $(i).addEventListener("paste", e => {
    const p = split(e.clipboardData?.getData("text") || ""); if (!p) return; e.preventDefault();
    if (p.url.length > 200) return say(LONG);
    $("ntSvL").value = p.url; if (p.ad) $("ntSvA").value = p.ad.slice(0, 90); if (p.w) $("ntSvW").value = p.w.slice(0, 60);
  });
  $("ntSvOn").onchange = () => { check(); if ($("ntSvOn").checked && !$("ntIn").value.trim()) { $("ntIn").value = "공연과 뒤풀이, 오시나요?"; $("ntIn").dispatchEvent(new Event("input", { bubbles: true })); } };
  const on = () => !!list && $("ntSvOn").checked;
  function made(old, x) {
    const v = seers(), s = $("ntSvS").value, w = $("ntSvW").value.trim(), m = [$("ntSvA").value.trim(), $("ntSvL").value.trim().replace(/^http:/, "https:")].filter(Boolean).join("\n");
    return { x: x.slice(0, 40), d: $("ntSvD").value, ...(s && { s }), ...(w && { w }), ...(m && { m }), ...(v.length && { v }), ...(old?.h && { h: old.h }), c: Timestamp.fromMillis(closeAt()), ...(old?.off && { off: true }), by: me, at: old ? old.at : serverTimestamp() };
  }
  // 공지와 한 묶음(b)으로 저장해요
  function put(b, id, x) { if (on()) b.set(doc(db, "surveys", id), made(byId(id), x)); }
  // 공지 미리 보기: 적은 대로 보여 주고 눌러 볼 수 있어요. ask: 배너에 "답하기"라고 나오는지
  function trial(x, see, redraw) {
    if (!on()) return null; if (!ans.has(TRY)) ans.set(TRY, []);
    tried = { s: { ...made(null, x), id: TRY }, see, draw: redraw }; return { html: html(TRY), ask: open(tried.s) && !both(mineOf(TRY)) };
  }
  function trialEnd() { if (cur === TRY) { [aDlg, vDlg].forEach(d => d.open && d.close()); cur = null; } tried = null; ans.delete(TRY); }
  return { start, stop, html, click, wait, fill, put, trial, trialEnd, drop, ready: () => !!list };
}
