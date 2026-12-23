// 무대 뒤 수다 (코드에서는 lounge, 라운지): 달과 상관없이 아무 때나 쓰는 자유게시판 (index.html 이 불러요)
// lounge/{id} = { x: 글, u: 쓴 사람, h: 하트 누른 회원들, at: 쓴 때, ed: 고쳤는지, p: 사진이 있으면 { w 너비, h 높이 }, f: 악보가 있으면 { name, size, n 조각 수 } }
// loungePics/{글 id} = { d: 사진, at }, loungeThumbs/{글 id} = { d: 갤러리용 작은 사진, b: 큰 사진 크기, u, at }
// loungeFiles/{글 id}-{번호} = { r: 어느 글, u, d: 악보 PDF 조각 }, loungeComments/{id} = { r: 어느 글, u: 쓴 사람, x: 글, at }
// 글은 계속 쌓이니 조금씩만 읽어요. 댓글은 화면에 나온 글 것만, 사진은 가까이 내려갔을 때만 읽어요
// 보안 규칙을 게시하기 전에는 읽히지 않아서(ready 가 false) 입구도 안 보여요
import { ask } from "./ask.js?v=2"; // 글 쓰는 칸에 날씨와 시간에 맞춰 나오는 질문
const STEP = 20, FIND = 500;            // 한 번에 보여 주는 글, 검색할 때 살펴보는 글
const PIC = 1280, PIC_MAX = 150000, THUMB = 320, THUMB_MAX = 25000; // 사진 긴 쪽(픽셀)과 저장 크기(바이트). 보안 규칙에는 200000, 30000 까지로 적혀 있어요
const OLD = 365 * 864e5;                // 사진은 1년이 지나면 저절로 지워요 (글과 댓글, 악보는 남아요). 보안 규칙의 365일과 같아야 해요
const FILE_MAX = 5 * 1048576, PIECE = 900000, GAL = 30; // 악보 PDF 크기와 나누어 저장하는 조각 크기, 갤러리에서 한 번에 보여 주는 사진
const PHONE = /Android|iPhone|iPad/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const KST = 9 * 36e5, dayNo = t => Math.floor((t + KST) / 864e5);

// 사진 줄이기: 긴 쪽 side, max 바이트 아래로. 공지 사진(index.html)에서도 써요
export async function squeeze(img, side, max, square) {
  const W = img.naturalWidth, H = img.naturalHeight, m = Math.min(W, H);
  for (; side >= 100; side *= .8) {
    const k = Math.min(1, side / (square ? m : Math.max(W, H))), c = document.createElement("canvas"), g = c.getContext("2d");
    c.width = Math.max(1, Math.round((square ? m : W) * k)); c.height = Math.max(1, Math.round((square ? m : H) * k));
    g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
    if (square) g.drawImage(img, (W - m) / 2, (H - m) / 2, m, m, 0, 0, c.width, c.height); else g.drawImage(img, 0, 0, c.width, c.height);
    for (const q of [.8, .68, .55]) {
      const b = await new Promise(r => c.toBlob(r, "image/jpeg", q));
      if (b && b.size <= max) return { w: c.width, h: c.height, b, d: new Uint8Array(await b.arrayBuffer()) };
    }
  }
  throw new Error("too big");
}

// root: 라운지 화면, bar: 입구 단추, track: 저장이 늦으면 알려 주는 포장, room(): 사진과 악보를 더 받아도 되는지, stored(): 저장 공간을 쓰거나 비웠을 때, close(): 제목을 눌러 닫을 때, changed(): 바깥도 다시 그려야 할 때
export function createLounge({ F, db, swipe, root, bar, esc, track, say, nm, face, needName, isAdmin, room, stored, close, changed }) {
  const { doc, collection, query, where, orderBy, limit, onSnapshot, serverTimestamp } = F;
  const POSTS = collection(db, "lounge"), COMS = collection(db, "loungeComments"), PICS = collection(db, "loungePics"), THUMBS = collection(db, "loungeThumbs"), FILES = collection(db, "loungeFiles");
  const commit = track(b => b.commit()), upd = track(F.updateDoc), add = track(F.addDoc), put = track(F.setDoc), del = track(F.deleteDoc);
  let me = null, posts = null, unPosts = null, lim = STEP, show = STEP, full = false, on = false, tab = "new", find = "", want = null, seen = 0, mine = null, pic = null, pdf = null, armed = null, gal = null, galEnd = null, galN = 0, view = null;
  const coms = new Map(), subs = new Map(), els = new Map(), pics = new Map(), all = new Set(); // 글 id 마다: 댓글, 댓글 듣기, 화면 조각, 사진, 댓글을 다 펼친 글

  const $ = s => root.querySelector(s), set = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h; } };
  const ms = t => t?.toMillis?.() ?? Date.now(), row = d => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) });
  const when = t => { const d = new Date(ms(t)), n = new Date(); return (d.getFullYear() === n.getFullYear() ? "" : d.getFullYear() + "/") + `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`; };
  // 하루가 안 지난 글은 "13분 전", 그 뒤에는 날짜로. 1분마다 다시 그려요
  const ago = t => { const m = Math.floor((Date.now() - ms(t)) / 6e4), s = m < 1 ? "방금" : m < 60 ? `${m}분 전` : m < 1440 ? `${Math.floor(m / 60)}시간 전` : when(t); return `<time title="${when(t)}">${s}</time>`; };
  const who = (u, n) => face(u, n) || `<i class="lgi" style="width:${n}px;height:${n}px;font-size:${Math.round(n * .45)}px" aria-hidden="true">${esc([...nm(u)][0])}</i>`;
  // 글 속 주소는 누를 수 있게
  const link = x => x.split(/(https?:\/\/[^\s<>"']+)/).map((s, i) => i % 2 ? `<a href="${esc(s)}" target="_blank" rel="noopener nofollow">${esc(s)}</a>` : esc(s)).join("");
  // 글 속 첫 유튜브 주소의 영상
  const tube = x => x.match(/https?:\/\/(?:www\.|m\.|music\.)?(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^\s#]*&)?v=|shorts\/|live\/|embed\/))([\w-]{11})(?![\w-])/)?.[1];
  const size = b => b < 1048576 ? Math.max(1, Math.round(b / 1024)) + "KB" : (b / 1048576).toFixed(1) + "MB";
  const gone = p => p.at && Date.now() - ms(p.at) >= OLD; // 1년이 지난 사진
  const fail = e => { console.error(e); say("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."); };
  const seenKey = () => "om-lounge-" + me;

  root.innerHTML = `<h2 class="lgt" id="lgT" tabindex="-1"><button type="button" data-l="close" aria-label="무대 뒤 수다 닫기">무대 뒤 수다 <span>닫기 ✕</span></button></h2>
    <div class="lgh"><div role="group" aria-label="글 순서"><button type="button" class="tab2" data-l="new">최신순</button><button type="button" class="tab2" data-l="hot">오늘 인기</button><button type="button" class="tab2" data-l="gal">🖼️ 갤러리</button></div></div>
    <input type="search" class="lgs" placeholder="🔍 수다 검색" aria-label="무대 뒤 수다 검색" maxlength="40" enterkeyhint="search">
    <form class="rvf lgf"><div class="lgw"><span class="lgme"></span><textarea maxlength="1000" aria-label="무대 뒤 수다에 쓸 글" rows="3"></textarea></div>
      <div class="lgv" hidden><img alt="올릴 사진 미리보기"><button type="button" class="ghost" data-l="nopic">사진 빼기</button></div>
      <div class="lgd" hidden><span></span><button type="button" class="ghost" data-l="nopdf">악보 빼기</button></div>
      <div class="row"><button type="button" class="ghost" data-l="pic">🖼️ 사진</button><button type="button" class="ghost" data-l="pdf">📄 악보</button><input type="file" accept="image/*" hidden><input type="file" accept="application/pdf,.pdf" hidden><button class="pri" aria-label="도란도란, 무대 뒤 수다에 글 올리기">도란도란</button></div>
      <p class="hint">유튜브 주소를 적으면 글에서 바로 볼 수 있어요. 사진 1장, 악보 PDF 1개(5MB까지)를 붙일 수 있고, 사진은 1년이 지나면 저절로 지워져요. 질문은 날씨에 따라 바뀌어요(<a href="https://open-meteo.com/" target="_blank" rel="noopener" style="color:inherit">날씨 정보 Open-Meteo</a>).</p></form>
    <p class="hint lgn" role="status"></p><div class="lgl"></div><button type="button" class="ghost lgm" data-l="more" hidden>글 더 보기</button>
    <div class="lgg"></div><button type="button" class="ghost lgm" data-l="gmore" hidden>사진 더 보기</button>
    <dialog class="lgz" aria-label="사진 크게 보기"><div class="dl"><img alt=""><p class="lgq"></p><div class="row"><button type="button" class="ghost" data-l="prev" aria-label="앞 사진">‹</button><button type="button" class="ghost" data-l="next" aria-label="다음 사진">›</button><button type="button" class="ghost" data-l="post">글로 가기</button><button type="button" class="pri" data-l="shut">닫기</button></div></div></dialog>`;
  const form = $("form"), text = $("form textarea"), [file, pdfIn] = root.querySelectorAll("[type=file]"), send = $("form .pri"), list = $(".lgl"), note = $(".lgn"), box = $(".lgs"), zoom = $(".lgz");
  swipe?.(zoom, zoom.querySelector("[data-l=prev]"), zoom.querySelector("[data-l=next]"), zoom.querySelector("img"));

  // ----- 읽기 -----
  function watch() {
    const n = lim, old = unPosts, u = me;
    unPosts = onSnapshot(query(POSTS, orderBy("at", "desc"), limit(n)), s => {
      if (me !== u || n !== lim) return;
      full = s.size === n; posts = s.docs.map(row);
      if (want && !posts.some(p => p.id === want) && full) return grow(n + 200); // 내가 쓴 글에서 찾아온 옛 글까지 읽어요
      if (!swept) { swept = true; sweep(); }
      draw(); changed();
    }, e => { console.warn(e); if (me !== u) return; unPosts = null; posts = null; bar.hidden = true; changed(); });
    old?.();
  }
  // 1년이 지난 사진을 지워요. 아무 회원이나 이음을 열 때 하고, 정말 지났는지는 보안 규칙이 서버 시계로 확인해요
  let swept = false;
  async function sweep() {
    try {
      const l = (await F.getDocs(query(THUMBS, where("at", "<", F.Timestamp.fromMillis(Date.now() - OLD)), limit(100)))).docs; if (!l.length) return;
      const b = F.writeBatch(db); l.forEach(d => { b.delete(d.ref); b.delete(doc(PICS, d.id)); }); await b.commit(); stored();
    } catch (e) { console.warn(e); }
  }
  function grow(n) { if (n > lim) { lim = n; watch(); } }
  function hear(id) {
    if (subs.has(id)) return;
    subs.set(id, onSnapshot(query(COMS, where("r", "==", id)), s => { coms.set(id, s.docs.map(row).sort((a, b) => ms(a.at) - ms(b.at))); draw(); }, e => { console.warn(e); subs.delete(id); }));
  }
  const drop = id => { subs.get(id)?.(); subs.delete(id); coms.delete(id); };
  const jpeg = d => new Blob([d.data().d.toUint8Array()], { type: "image/jpeg" });
  function getPic(id, img) {
    if (!pics.has(id)) pics.set(id, F.getDoc(doc(PICS, id)).then(d => { if (!d.exists()) throw new Error("no picture"); return URL.createObjectURL(jpeg(d)); }));
    pics.get(id).then(s => { img.src = s; }, e => { console.warn(e); pics.delete(id); img.alt = "사진을 불러오지 못했어요"; });
  }
  const near = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { near.unobserve(e.target); getPic(e.target.dataset.id, e.target); } }), { rootMargin: "400px" });

  // ----- 그리기 -----
  const today = p => dayNo(ms(p.at)) === dayNo(Date.now()), score = p => (p.h || []).length + (coms.get(p.id) || []).length;
  function pickList() {
    if (find) { const k = find.toLowerCase(); return posts.filter(p => (p.x + " " + nm(p.u)).toLowerCase().includes(k)); }
    if (tab === "hot") return posts.filter(today).sort((a, b) => score(b) - score(a) || ms(b.at) - ms(a.at));
    return posts;
  }
  function draw() {
    if (!me || !posts) return;
    const p = posts[0], fresh = on ? 0 : posts.filter(x => x.u !== me && ms(x.at) > seen).length;
    bar.hidden = false; bar.setAttribute("aria-pressed", on);
    set(bar, `<b>무대 뒤 수다</b><span>${p ? `<i>${esc(nm(p.u))}</i> ${esc(p.x || (p.p ? "🖼️ 사진을 올렸어요" : "📄 악보를 올렸어요"))}` : "무엇이든 편하게 이야기해요"}</span><em>${fresh ? `새 글 ${fresh}${fresh === posts.length && full ? "+" : ""}개` : on ? "닫기 ✕" : "›"}</em>`);
    bar.classList.toggle("new", fresh > 0);
    if (!on) return;
    if (posts.length) look(ms(posts[0].at));
    root.querySelectorAll(".lgh [data-l]").forEach(b => b.setAttribute("aria-pressed", !find && b.dataset.l === tab));
    set($(".lgme"), who(me, 40));
    const g = tab === "gal"; for (const e of [form, box, note, list]) e.hidden = g; $(".lgg").hidden = !g;
    if (g) { $("[data-l=more]").hidden = true; return drawGal(); }
    $("[data-l=gmore]").hidden = true;
    if (tab === "hot" && !find) { posts.filter(today).forEach(x => hear(x.id)); if (full && posts.length && today(posts[posts.length - 1])) grow(lim + 40); }
    const l = pickList(), cut = l.slice(0, show);
    if (want) { const i = l.findIndex(x => x.id === want); if (i >= show) { show = i + 1; return draw(); } }
    note.textContent = find ? (l.length ? `"${find}" 글 ${l.length}개${full ? ` · 최근 글 ${posts.length}개에서 찾았어요` : ""}` : `"${find}" 글을 찾지 못했어요.${full ? ` 최근 글 ${posts.length}개에서 찾았어요.` : ""}`)
      : l.length ? "" : tab === "hot" ? "오늘 올라온 글이 아직 없어요. 첫 글을 남겨 보세요!" : "아직 글이 없어요. 첫 이야기를 들려주세요!";
    $("[data-l=more]").hidden = !(l.length > show || (full && (find || tab === "new")));
    $("[data-l=more]").textContent = find && l.length <= show ? "더 옛날 글에서 찾기" : "글 더 보기";
    // 글마다 화면 조각을 그대로 두고 바뀐 곳만 고쳐요 (댓글을 쓰는 중에 새 글이 와도 쓰던 것이 남게)
    const keep = new Set(cut.map(x => x.id)), live = new Set(posts.map(x => x.id));
    for (const [id, e] of els) if (!keep.has(id)) { e.remove(); els.delete(id); }
    for (const id of [...subs.keys()]) if (!live.has(id)) drop(id);
    let at = list.firstElementChild;
    for (const x of cut) {
      hear(x.id); let e = els.get(x.id); if (!e) els.set(x.id, e = make(x));
      fill(e, x);
      if (e === at) at = at.nextElementSibling; else list.insertBefore(e, at);
    }
    if (want && els.has(want)) { const e = els.get(want); want = null; setTimeout(() => e.scrollIntoView({ block: "start", behavior: "smooth" }), 60); }
  }
  function make(x) {
    const e = document.createElement("article"); e.className = "rvc"; e.dataset.id = x.id;
    e.innerHTML = `<div class="who"></div><p class="lgx"></p><div class="lgy"></div><div class="lgu"></div>${x.p && gone(x) ? `<p class="hint">🖼️ 1년이 지난 사진은 저절로 지워졌어요.</p>` : x.p ? `<img class="lgp" data-l="zoom" tabindex="0" role="button" data-id="${esc(x.id)}" width="${Number(x.p.w)}" height="${Number(x.p.h)}" alt="${esc(nm(x.u))} 님이 올린 사진, 크게 보기">` : ""}${x.f ? `<div class="lgd"><span>📄 ${esc(x.f.name)} <small>${size(x.f.size)}</small></span><button type="button" class="ghost" data-l="read">열기</button></div>` : ""}<form class="lge" hidden><textarea maxlength="1000" rows="4" aria-label="글 고치기"></textarea><div class="row"><button type="button" class="ghost" data-l="noedit">취소</button><button class="pri">저장</button></div></form>
      <div class="act"></div><div class="lgc"></div><form class="lga" hidden><input maxlength="300" placeholder="댓글을 적어 주세요" aria-label="댓글" autocomplete="off"><button class="pri">남기기</button></form>`;
    if (e.querySelector(".lgp")) near.observe(e.querySelector(".lgp"));
    return e;
  }
  function fill(e, x) {
    const q = s => e.querySelector(s), my = x.u === me, h = x.h || [], hit = h.includes(me), l = coms.get(x.id) || [], cut = l.length > 5 && !all.has(x.id) ? l.length - 3 : 0;
    set(q(".who"), `${who(x.u, 40)}<span><b>${esc(nm(x.u))}</b><small>${ago(x.at)}${x.ed ? " · 수정됨" : ""}</small></span>`);
    set(q(".lgx"), link(x.x)); q(".lgx").hidden = !x.x || !q(".lge").hidden;
    const v = tube(x.x); set(q(".lgy"), v ? `<button type="button" data-l="play" data-v="${v}" aria-label="유튜브 영상 보기"><img src="https://i.ytimg.com/vi/${v}/hqdefault.jpg" alt="" loading="lazy"><i aria-hidden="true">▶</i></button>` : "");
    // 휴대폰에서는 이 주소가 유튜브 앱으로 열리고, 앱이 없거나 컴퓨터면 유튜브 누리집이 새 창으로 열려요
    set(q(".lgu"), v ? `<a class="ghost" data-l="app" href="https://www.youtube.com/watch?v=${v}" target="_blank" rel="noopener">${PHONE ? "유튜브 앱에서 보기" : "유튜브에서 보기"} ↗</a>` : "");
    set(q(".act"), `<button type="button" class="hb" data-l="heart" aria-pressed="${hit}" aria-label="공감 ${h.length}개" title="${esc(h.map(nm).join(", ") || "공감")}">${hit ? "♥" : "♡"} ${h.length || "공감"}</button><button type="button" class="hb" data-l="com" aria-expanded="${!q(".lga").hidden}">💬 댓글 ${l.length || "달기"}</button><span class="gap">${my ? `<button type="button" data-l="edit">수정</button>` : ""}${my || isAdmin() ? `<button type="button" data-l="del" style="color:var(--acc)">${armed === x.id ? "정말 지울까요?" : "지우기"}</button>` : ""}</span>`);
    set(q(".lgc"), l.length ? `<ul class="rcs" aria-label="댓글">${cut ? `<li><button type="button" data-l="all">앞 댓글 ${cut}개 더 보기</button></li>` : ""}${l.slice(cut).map(c => `<li><div class="who">${who(c.u, 30)}<span><b>${esc(nm(c.u))}</b><small>${ago(c.at)}</small></span>${c.u === me || isAdmin() ? `<button type="button" data-l="cdel" data-c="${esc(c.id)}">${armed === c.id ? "정말 지울까요?" : "지우기"}</button>` : ""}</div><p>${link(c.x)}</p></li>`).join("")}</ul>` : "");
  }
  // 여기까지 봤다고 이 기기에 적어 둬요 (입구의 "새 글" 개수)
  function look(t) { if (t > seen) { seen = t; try { localStorage.setItem(seenKey(), t); } catch (e) {} } }

  // ----- 갤러리: 작은 사진만 읽어 바둑판으로 보여 주고, 누른 사진만 크게 읽어요 -----
  async function loadGal(more) {
    const n = more ? galN : ++galN, u = me;
    try {
      const s = await F.getDocs(query(THUMBS, orderBy("at", "desc"), ...(more && galEnd ? [F.startAfter(galEnd)] : []), limit(GAL)));
      if (n !== galN || me !== u) return;
      if (!more) gal?.forEach(g => URL.revokeObjectURL(g.s));
      const l = s.docs.filter(d => !gone(d.data())).map(d => ({ id: d.id, u: d.data().u, at: d.data().at, s: URL.createObjectURL(jpeg(d)) }));
      gal = more ? [...gal, ...l] : l; galEnd = s.size === GAL ? s.docs[s.size - 1] : null;
    } catch (e) { console.warn(e); if (n !== galN) return; gal = gal || []; say("사진을 불러오지 못했어요. 잠시 뒤 다시 해 주세요."); }
    drawGal();
  }
  function drawGal() {
    if (tab !== "gal") return;
    set($(".lgg"), !gal ? '<p class="empty">불러오는 중…</p>' : gal.length ? gal.map(g => `<button type="button" data-l="gal1" data-id="${esc(g.id)}" aria-label="${esc(nm(g.u))} 님의 사진, ${when(g.at)}"><img src="${g.s}" alt=""></button>`).join("") : '<p class="empty">아직 올라온 사진이 없어요. 무대 뒤 수다에 사진을 올리면 여기에 모여요.</p>');
    $("[data-l=gmore]").hidden = !gal || !galEnd;
  }
  // 크게 보기. ids 가 여럿이면 앞뒤로 넘겨요
  async function open1(ids, i) {
    const id = ids[i], n = view = { ids, i, id }, img = zoom.querySelector("img"), q = zoom.querySelector(".lgq");
    img.removeAttribute("src"); img.alt = "불러오는 중…"; q.textContent = ""; if (!zoom.open) zoom.showModal();
    zoom.querySelector("[data-l=prev]").hidden = zoom.querySelector("[data-l=next]").hidden = ids.length < 2;
    zoom.querySelector("[data-l=prev]").disabled = !i; zoom.querySelector("[data-l=next]").disabled = i === ids.length - 1;
    let x = posts.find(p => p.id === id);
    if (!x) try { const d = await F.getDoc(doc(POSTS, id)); x = d.exists() ? row(d) : null; } catch (e) { console.warn(e); }
    if (view !== n) return;
    if (!x) { img.alt = "그 사이에 지워진 사진이에요."; return; }
    q.textContent = `${nm(x.u)} · ${when(x.at)}${x.x ? "\n" + x.x : ""}`; const t = new Image(); t.alt = `${nm(x.u)} 님이 올린 사진`;
    getPic(id, t); t.onload = () => { if (view === n) { img.src = t.src; img.alt = t.alt; } };
  }
  zoom.addEventListener("close", () => { view = null; });

  // ----- 사진: 긴 쪽 1280, 150KB 아래로 줄여서 올려요. 다시 그리면서 찍은 곳 같은 정보도 사라져요 -----
  async function shrink(f) {
    const url = URL.createObjectURL(f), img = new Image();
    try { img.src = url; await img.decode(); const p = await squeeze(img, PIC, PIC_MAX), t = await squeeze(img, THUMB, THUMB_MAX, true); return { ...p, t: t.d, url: URL.createObjectURL(p.b) }; }
    finally { URL.revokeObjectURL(url); }
  }
  function setPic(p) { if (pic) URL.revokeObjectURL(pic.url); pic = p; $(".lgv").hidden = !p; if (p) $(".lgv img").src = p.url; file.value = ""; }
  function setPdf(f) { pdf = f; const e = form.querySelector(".lgd"); e.hidden = !f; if (f) e.firstElementChild.textContent = `📄 ${f.name} (${size(f.size)})`; pdfIn.value = ""; }
  file.onchange = async () => {
    const f = file.files[0]; if (!f) return;
    send.disabled = true;
    try { setPic(await shrink(f)); } catch (e) { console.warn(e); file.value = ""; say("이 사진은 열 수 없어요. JPG나 PNG 사진으로 골라 주세요."); }
    send.disabled = false;
  };
  pdfIn.onchange = () => {
    const f = pdfIn.files[0]; if (!f) return;
    if (!/pdf$/i.test(f.type) && !/\.pdf$/i.test(f.name)) { pdfIn.value = ""; return say("악보는 PDF 파일만 올릴 수 있어요."); }
    if (f.size > FILE_MAX) { pdfIn.value = ""; return say(`파일이 ${size(f.size)}예요. 5MB 이하로 줄여서 올려 주세요.`); }
    setPdf(f);
  };
  async function readPdf(x, b) {
    b.textContent = "불러오는 중…"; b.disabled = true;
    try {
      const l = await Promise.all(Array.from({ length: x.f.n }, (_, i) => F.getDoc(doc(FILES, x.id + "-" + i)))), a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob(l.map(d => d.data().d.toUint8Array()), { type: "application/pdf" }));
      a.target = "_blank"; a.rel = "noopener"; a.className = "pri lgo"; a.textContent = "PDF 보기"; a.download = x.f.name; b.replaceWith(a); a.focus();
    } catch (e) { console.error(e); b.textContent = "다시 시도"; b.disabled = false; }
  }

  // 한참 뒤에 다시 돌아오면 그때의 날씨와 시간에 맞는 질문으로
  let away = 0; document.addEventListener("visibilitychange", () => { if (document.hidden) away = Date.now(); else if (on && away && Date.now() - away > 20 * 6e4 && !text.value && document.activeElement !== text) ask(text); });

  // ----- 쓰기 -----
  form.onsubmit = e => {
    e.preventDefault(); if (send.disabled) return; if (!text.value.trim() && !pic && !pdf) return text.focus();
    needName(async () => {
      const x = text.value.trim(), p = pic, f = pdf, id = doc(POSTS).id, v = { x, u: me, h: [], at: serverTimestamp() }; let n = 0;
      send.disabled = true; send.textContent = "올리는 중…";
      try {
        // 악보는 커서 조각으로 나눠 먼저 올리고, 글은 맨 나중에 올려요
        if (f) {
          const d = new Uint8Array(await f.arrayBuffer());
          for (; n * PIECE < d.length; n++) await put(doc(FILES, id + "-" + n), { r: id, u: v.u, d: F.Bytes.fromUint8Array(d.slice(n * PIECE, (n + 1) * PIECE)) });
          v.f = { name: f.name.slice(-100), size: d.length, n };
        }
        const b = F.writeBatch(db);
        if (p) { v.p = { w: p.w, h: p.h }; b.set(doc(PICS, id), { d: F.Bytes.fromUint8Array(p.d), at: v.at }); b.set(doc(THUMBS, id), { d: F.Bytes.fromUint8Array(p.t), b: p.d.length, u: v.u, at: v.at }); }
        b.set(doc(POSTS, id), v); await commit(b);
        // 저장이 끝난 뒤에만 칸을 비워요 (실패해도 쓴 글이 남게)
        if (text.value.trim() === x) text.value = ""; if (pic === p) setPic(null); if (pdf === f) setPdf(null);
        if (p || f) stored(); if (me !== v.u) return;
        tab = "new"; clearFind(); if (!text.value) ask(text); say("✓ 무대 뒤 수다에 올렸어요 · 모두에게 바로 보여요", true); draw();
      } catch (er) { fail(er); for (let i = 0; i <= n && f; i++) F.deleteDoc(doc(FILES, id + "-" + i)).catch(() => {}); }
      finally { send.disabled = false; send.textContent = "도란도란"; }
    });
  };
  async function wipe(x) { // 글, 사진, 악보, 댓글을 함께 지워요
    const more = (await F.getDocs(query(COMS, where("r", "==", x.id)))).docs.map(d => d.ref); for (let i = 0; i < (x.f?.n || 0); i++) more.unshift(doc(FILES, x.id + "-" + i));
    let b = F.writeBatch(db); b.delete(doc(POSTS, x.id)); b.delete(doc(PICS, x.id)); b.delete(doc(THUMBS, x.id)); more.slice(0, 400).forEach(r => b.delete(r)); await commit(b);
    for (let i = 400; i < more.length; i += 400) { b = F.writeBatch(db); more.slice(i, i + 400).forEach(r => b.delete(r)); await commit(b); }
    if (x.p || x.f) stored();
  }
  list.addEventListener("submit", e => {
    e.preventDefault(); const a = e.target.closest("article"), id = a.dataset.id, btn = e.target.querySelector(".pri");
    if (e.target.matches(".lge")) {
      const x = a.querySelector(".lge textarea").value.trim(), p = posts.find(v => v.id === id); if (!p || (!x && !p.p && !p.f)) return;
      btn.disabled = true;
      return void upd(doc(POSTS, id), { x, ed: true }).then(() => { a.querySelector(".lge").hidden = true; draw(); say("✓ 글을 고쳤어요", true); }).catch(fail).finally(() => { btn.disabled = false; });
    }
    const i = a.querySelector(".lga input"); if (!i.value.trim()) return;
    needName(() => {
      const x = i.value.trim(); btn.disabled = true;
      add(COMS, { r: id, u: me, x, at: serverTimestamp() }).then(() => { if (i.value.trim() === x) i.value = ""; }).catch(fail).finally(() => { btn.disabled = false; });
    });
  });
  list.addEventListener("click", e => {
    const b = e.target.closest("[data-l]"), a = b?.closest("article"), x = a && posts?.find(p => p.id === a.dataset.id); if (!x) return;
    const k = b.dataset.l, q = s => a.querySelector(s), key = k === "del" ? x.id : k === "cdel" ? b.dataset.c : null;
    if (key && armed !== key) { armed = key; return draw(); } // 지우기는 한 번 더 눌러야 지워요
    if (k === "read") return void readPdf(x, b);
    if (k === "zoom") return void open1([x.id], 0);
    if (k === "play") { b.outerHTML = `<iframe src="https://www.youtube.com/embed/${b.dataset.v}?autoplay=1&playsinline=1&rel=0" title="유튜브 영상" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`; return; }
    if (k === "app") { const y = q(".lgy"); if (y.querySelector("iframe")) { y._h = null; draw(); } return; } // 여기서 틀던 영상은 멈춰요
    armed = null;
    if (k === "del") wipe(x).then(() => say("✓ 글을 지웠어요", true)).catch(fail);
    if (k === "cdel") del(doc(COMS, key)).then(() => say("✓ 댓글을 지웠어요", true)).catch(fail);
    if (k === "heart") upd(doc(POSTS, x.id), { h: (x.h || []).includes(me) ? F.arrayRemove(me) : F.arrayUnion(me) }).catch(fail);
    if (k === "all") all.add(x.id);
    if (k === "com") { const f = q(".lga"); f.hidden = !f.hidden; if (!f.hidden) f.querySelector("input").focus(); }
    if (k === "edit") { q(".lge").hidden = false; q(".lge textarea").value = x.x; q(".lge textarea").focus(); }
    if (k === "noedit") q(".lge").hidden = true;
    draw();
  });

  list.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.matches(".lgp")) { e.preventDefault(); e.target.click(); } });

  // ----- 순서, 검색, 더 보기 -----
  let timer; const clearFind = () => { clearTimeout(timer); box.value = find = ""; };
  const search = () => { clearTimeout(timer); const v = box.value.trim(); if (v === find) return; find = v; show = STEP; if (v) grow(FIND); draw(); };
  box.oninput = () => { clearTimeout(timer); timer = setTimeout(search, 400); };
  box.onkeydown = e => { if (e.key === "Enter" && !e.isComposing) { search(); box.blur(); } };
  root.addEventListener("click", e => {
    const b = e.target.closest("[data-l]"), k = b?.dataset.l;
    if (k === "gal") { tab = k; clearFind(); draw(); loadGal(); }
    if (k === "close") return close();
    if (k === "gmore") loadGal(true);
    if (k === "gal1") open1(gal.map(g => g.id), gal.findIndex(g => g.id === b.dataset.id));
    if (k === "prev" || k === "next") open1(view.ids, view.i + (k === "next" ? 1 : -1));
    if (k === "shut") zoom.close();
    if (k === "post") { const id = view.id; zoom.close(); api.go(id); }
    if (k === "new" || k === "hot") { tab = k; show = STEP; clearFind(); draw(); }
    if (k === "more") { show += STEP; if (full && posts.length < show) grow(find ? lim + FIND : show); draw(); }
    if (k === "nopic") setPic(null);
    if (k === "nopdf") setPdf(null);
    if (k === "pic" || k === "pdf") room() ? (k === "pic" ? file : pdfIn).click() : say("저장 공간이 얼마 남지 않아서 사진과 악보는 잠시 쉬어요. 글은 그대로 쓸 수 있어요.");
  });

  setInterval(() => { if (on && !document.hidden) draw(); }, 6e4);
  document.addEventListener("visibilitychange", () => { if (on && !document.hidden) draw(); });

  const api = {
    ready: () => !!posts, draw, all: () => posts || [], hot: () => posts.filter(p => today(p) && p.h?.length).sort((a, b) => b.h.length - a.h.length || ms(b.at) - ms(a.at)),
    deep() { if (posts && full && lim < 300) grow(300); }, // 맨 위 돋보기로 찾을 때는 옛 글까지 읽어 둬요
    start(u) { me = u; seen = 0; try { seen = Number(localStorage.getItem(seenKey())) || 0; } catch (e) {} watch(); },
    stop() {
      unPosts?.(); [...subs.keys()].forEach(drop); pics.forEach(p => p.then(URL.revokeObjectURL, () => {})); near.disconnect(); gal?.forEach(g => URL.revokeObjectURL(g.s)); if (zoom.open) zoom.close();
      me = posts = unPosts = want = armed = mine = gal = galEnd = null; galN++; on = full = swept = false; lim = show = STEP; tab = "new"; pics.clear(); els.clear(); all.clear(); list.textContent = ""; clearFind(); setPic(null); setPdf(null); text.value = ""; bar.hidden = root.hidden = true;
    },
    // 라운지 화면을 열고 닫을 때 (바깥 render 가 불러요)
    open(v) {
      if (on && !v) root.querySelectorAll(".lgy iframe").forEach(f => { const y = f.parentNode; y._h = null; y.textContent = ""; }); // 화면을 떠나면 틀어 둔 영상도 멈춰요
      if (v && !on && !text.value) ask(text); // 열 때마다 새 질문
      on = v; root.hidden = !v; draw();
    },
    go(id) { want = id || null; tab = "new"; clearFind(); draw(); if (id && posts && !posts.some(p => p.id === id) && full) grow(lim + 200); },
    // 내가 쓴 글 창에 넣을 것. 창을 열 때 한 번 읽어요
    loadMine() {
      if (!posts) return; const u = me, my = c => F.getDocs(query(c, where("u", "==", u))).then(s => s.docs.map(row).sort((a, b) => ms(b.at) - ms(a.at)));
      Promise.all([my(POSTS), my(COMS)]).then(([p, c]) => { if (me === u) { mine = { posts: p, coms: c }; changed(); } }, e => console.warn(e));
    },
    mineHtml() {
      if (!mine) return "";
      const sec = (t, l, id) => l.length ? `<h3>${t} <small>${l.length}개</small></h3>` + l.map(x => `<button type="button" class="wr" data-go-p="l" data-id="${esc(id(x))}"><span>${esc(x.x || (x.p ? "🖼️ 사진" : "📄 악보"))}</span><small>${when(x.at)}</small></button>`).join("") : "";
      return sec("🎭 무대 뒤 수다", mine.posts, x => x.id) + sec("🗨️ 무대 뒤 수다에 단 댓글", mine.coms, x => x.r);
    },
    // 사진과 악보가 쓰는 저장 공간(바이트)
    bytes: async () => {
      if (!posts) return 0;
      const [f, t] = await Promise.all([F.getAggregateFromServer(POSTS, { b: F.sum("f.size") }), F.getAggregateFromServer(THUMBS, { b: F.sum("b"), n: F.count() })]);
      return f.data().b + t.data().b + t.data().n * 15000;
    }
  };
  return api;
}
