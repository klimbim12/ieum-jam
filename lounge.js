// 무대 뒤 수다 (코드에서는 lounge, 라운지): 달과 상관없이 아무 때나 쓰는 자유게시판 (index.html 이 불러요)
// lounge/{id} = { x: 글, u: 쓴 사람, h: 하트 누른 회원들, at: 쓴 때, ed: 고쳤는지, p: 사진이 있으면 { w 너비, h 높이 }, f: 악보가 있으면 { name, size, n 조각 수 }, c: 신문기사가 있으면 { u 주소, t 제목, s 신문사, i 사진 주소 } }
// loungePics/{글 id} = { d: 사진, at }, loungeThumbs/{글 id} = { d: 갤러리용 작은 사진, b: 큰 사진 크기, u, at }
// loungeFiles/{글 id}-{번호} = { r: 어느 글, u, d: 악보 PDF 조각 }, loungeComments/{id} = { r: 어느 글, u: 쓴 사람, x: 글, at, p: 사진 { w, h }, h: 좋아요 누른 회원들, o: 답글이면 어느 댓글 }
// loungeComPics/{댓글 id} = { d: 사진, b: 크기, r: 어느 글, u, at }. 이 자리를 읽을 수 있으면(more) 새 규칙이 게시된 것이라 댓글 사진, 좋아요, 답글, 기사 카드를 보여요
// 글은 계속 쌓이니 조금씩만 읽어요. 댓글은 화면에 나온 글 것만, 사진은 가까이 내려갔을 때만 읽어요
// 보안 규칙을 게시하기 전에는 읽히지 않아서(ready 가 false) 입구도 안 보여요
import { ask } from "./ask.js?v=2"; // 글 쓰는 칸에 날씨와 시간에 맞춰 나오는 질문
const STEP = 20, FIND = 500;            // 한 번에 보여 주는 글, 검색할 때 살펴보는 글
const PIC = 1280, PIC_MAX = 150000, THUMB = 320, THUMB_MAX = 25000; // 사진 긴 쪽(픽셀)과 저장 크기(바이트). 보안 규칙에는 200000, 30000 까지로 적혀 있어요
const OLD = 365 * 864e5;                // 사진은 1년이 지나면 저절로 지워요 (글과 댓글, 악보는 남아요). 보안 규칙의 365일과 같아야 해요
const FILE_MAX = 5 * 1048576, PIECE = 900000, GAL = 30; // 악보 PDF 크기와 나누어 저장하는 조각 크기, 갤러리에서 한 번에 보여 주는 사진
const PHONE = /Android|iPhone|iPad/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const CALL = 30 * 864e5;                // 나를 부른 댓글은 최근 30일 것에서 찾아요
// 신문기사로 보이는 주소만 카드로 만들어요. 제목과 사진을 가져오려면 주소를 Microlink 에 보내야 해서, 개인 문서나 대화방 주소는 보내지 않아요
const PAPER = /(^|\.)(chosun|joongang|donga|khan|hani|yna|busan|kookje|knn|mk|hankyung|mt|seoul|munhwa|hankooki|segye|kmib|pressian|edaily|asiae|heraldcorp|zdnet|v\.daum|bbc|cnn|reuters|theguardian)\.(com|co\.kr|co\.uk|net)$|news|ilbo|times/i;
const NOT_PAPER = /(^|\.)((docs|drive|sites|mail|calendar|photos|forms)\.google\.com|youtube\.com|youtu\.be|kakao\.com|band\.us|cafe\.(naver|daum)\.(com|net)|notion\.(so|site)|dropbox\.com|sharepoint\.com|1drv\.ms|onedrive\.live\.com|icloud\.com|instagram\.com|facebook\.com)$/i;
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

// 글 속 첫 신문기사 주소
export function paper(x) {
  for (const m of x.matchAll(/https?:\/\/[^\s<>"']+/g)) {
    const u = m[0].replace(/[).,!?\]}…]+$/, ""); let l; try { l = new URL(u); } catch (e) { continue; }
    if (!l.username && !NOT_PAPER.test(l.hostname) && l.pathname.length > 1 && (PAPER.test(l.hostname) || /\/(news|articles?)\/|articleView/i.test(l.pathname))) return u;
  }
  return "";
}

// root: 라운지 화면, bar: 입구 단추, track: 저장이 늦으면 알려 주는 포장, room(): 사진과 악보를 더 받아도 되는지, stored(): 저장 공간을 쓰거나 비웠을 때, called(k, id, to): 새 글(post)이나 댓글(com)에서 @로 부른 회원들, changed(): 바깥도 다시 그려야 할 때
export function createLounge({ mn, F, db, swipe, root, bar, esc, track, say, nm, names, face, needName, isAdmin, room, stored, called, changed, mile }) {
  const { doc, collection, query, where, orderBy, limit, onSnapshot, serverTimestamp } = F;
  const POSTS = collection(db, "lounge"), COMS = collection(db, "loungeComments"), PICS = collection(db, "loungePics"), THUMBS = collection(db, "loungeThumbs"), FILES = collection(db, "loungeFiles"), COMPICS = collection(db, "loungeComPics");
  const commit = track(b => b.commit()), upd = track(F.updateDoc), add = track(F.addDoc), put = track(F.setDoc), del = track(F.deleteDoc);
  let me = null, posts = null, unPosts = null, lim = STEP, show = STEP, full = false, on = false, tab = "new", find = "", want = null, seen = 0, mine = null, pic = null, pdf = null, armed = null, gal = null, galEnd = null, galN = 0, view = null, unCalls = null, newComs = [], more = false;
  const coms = new Map(), subs = new Map(), els = new Map(), pics = new Map(), urls = new Map(), all = new Set(); // 글 id 마다: 댓글, 댓글 듣기, 화면 조각, 사진, 댓글을 다 펼친 글

  const $ = s => root.querySelector(s), set = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h; } };
  const ms = t => t?.toMillis?.() ?? Date.now(), row = d => ({ id: d.id, wait: !d.data().at, ...d.data({ serverTimestamps: "estimate" }) }); // wait: 아직 서버에 저장되는 중
  const when = t => { const d = new Date(ms(t)), n = new Date(); return (d.getFullYear() === n.getFullYear() ? "" : d.getFullYear() + "/") + `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`; };
  // 하루가 안 지난 글은 "13분 전", 그 뒤에는 날짜로. 1분마다 다시 그려요
  const ago = t => { const m = Math.floor((Date.now() - ms(t)) / 6e4), s = m < 1 ? "방금" : m < 60 ? `${m}분 전` : m < 1440 ? `${Math.floor(m / 60)}시간 전` : when(t); return `<time title="${when(t)}">${s}</time>`; };
  const who = (u, n, plain) => face(u, n, plain) || `<i class="lgi" style="width:${n}px;height:${n}px;font-size:${Math.round(n * .45)}px" aria-hidden="true">${esc([...nm(u)][0])}</i>`;
  // 글을 조각으로: 주소, @회원 이름, #해시태그, 나머지. 이름에는 띄어쓰기가 있을 수 있어서 회원 이름과 견주어 가장 긴 것을 골라요
  function bits(x) {
    const l = Object.entries(names()).filter(e => e[1]).sort((a, b) => b[1].length - a[1].length), out = [];
    x.split(/(https?:\/\/[^\s<>"']+)/).forEach((s, i) => {
      if (i % 2) return out.push({ k: "url", s });
      let at = 0;
      for (const m of s.matchAll(/(?<![\p{L}\p{N}_.@#&])[@#]/gu)) {
        if (m.index < at) continue;
        const rest = s.slice(m.index + 1), n = m[0] === "@" && l.find(e => rest.startsWith(e[1]))?.[1], t = m[0] === "#" && rest.match(/^[\p{L}\p{N}_]{1,30}/u)?.[0];
        if (!n && (!t || /^\d+$/.test(t))) continue;
        out.push({ k: "", s: s.slice(at, m.index) }, n ? { k: "at", s: "@" + n, us: l.filter(e => e[1] === n).map(e => e[0]) } : { k: "tag", s: "#" + t });
        at = m.index + 1 + (n || t).length;
      }
      out.push({ k: "", s: s.slice(at) });
    });
    return out;
  }
  const calls = x => !!me && x.u !== me && x.x.includes("@") && bits(x.x).some(b => b.us?.includes(me)); // 나를 부른 글인지
  const tell = (k, id, x) => { const to = [...new Set(bits(x).flatMap(b => b.us || []))].filter(u => u !== me); if (to.length) called?.(k, id, to); };
  const tagged = (x, t) => x.includes("#") && bits(x).some(b => b.k === "tag" && b.s.toLowerCase() === t);
  const link = x => bits(x).map(({ k, s, us }) => k === "url" ? `<a href="${esc(s)}" target="_blank" rel="noopener nofollow">${esc(s)}</a>` : k === "at" ? `<b class="lgat${us.includes(me) ? " meat" : ""}">${esc(s)}</b>` : k === "tag" ? `<button type="button" class="lgtag" data-l="tag" data-t="${esc(s)}">${esc(s)}</button>` : esc(s)).join("");
  // 신문기사 카드: 제목과 사진이 있으면 함께, 없으면 신문사 주소만
  const card = (u, c) => { const ok = c && c.u === u && c.t, h = new URL(u).hostname.replace(/^(www|m|mobile|n)\./, ""); return `<a class="lgnc" href="${esc(u)}" target="_blank" rel="noopener nofollow">${ok && /^https:\/\//.test(c.i) ? `<img src="${esc(c.i)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ""}<span><b>${ok ? esc(c.t) : "📰 신문기사 보기"}</b><small>${esc(ok && c.s || h)} ↗</small></span></a>`; };
  // 글 속 첫 유튜브 주소의 영상
  const tube = x => x.match(/https?:\/\/(?:www\.|m\.|music\.)?(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^\s#]*&)?v=|shorts\/|live\/|embed\/))([\w-]{11})(?![\w-])/)?.[1];
  const size = b => b < 1048576 ? Math.max(1, Math.round(b / 1024)) + "KB" : (b / 1048576).toFixed(1) + "MB";
  const gone = p => p.at && Date.now() - ms(p.at) >= OLD; // 1년이 지난 사진
  const fail = e => { console.error(e); say("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."); };
  const seenKey = () => "om-lounge-" + me;

  root.innerHTML = `<h2 class="lgt" id="lgT" tabindex="-1" data-nm="l">무대 뒤 수다</h2>
    <div class="lgh"><div role="group" aria-label="글 순서"><button type="button" class="tab2" data-l="new">최신순</button><button type="button" class="tab2" data-l="hot">오늘 인기</button><button type="button" class="tab2" data-l="gal">🖼️ 갤러리</button></div></div>
    <input type="search" class="lgs" placeholder="🔍 수다 검색" aria-label="무대 뒤 수다 검색" data-nl="{l} 검색" maxlength="40" enterkeyhint="search">
    <form class="rvf lgf"><div class="lgw"><span class="lgme"></span><textarea maxlength="1000" aria-label="무대 뒤 수다에 쓸 글" data-nl="{l}에 쓸 글" rows="3"></textarea></div>
      <div class="lgnw" aria-live="polite"></div>
      <div class="lgv" hidden><img alt="올릴 사진 미리보기"><button type="button" class="ghost" data-l="nopic">사진 빼기</button></div>
      <div class="lgd" hidden><span></span><button type="button" class="ghost" data-l="nopdf">악보 빼기</button></div>
      <div class="row"><button type="button" class="lgic" data-l="pic" aria-label="사진 넣기" title="사진 넣기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.500 4.500h13a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2ZM3.800 17l4.700-5 4 4 2.500-2.500 5.200 4.500M15.500 7.800a1.200 1.200 0 1 0 0 2.400 1.200 1.200 0 0 0 0-2.400Z"/></svg></button><button type="button" class="lgic" data-l="pdf" aria-label="악보 넣기" title="악보 넣기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.500 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.500ZM13.500 3v5.500H19M11.500 16.200V11l3.500-.8M11.500 16.200a1.500 1.500 0 1 1-3 0 1.500 1.500 0 0 1 3 0Z"/></svg></button><input type="file" accept="image/*" hidden><input type="file" accept="application/pdf,.pdf" hidden><button class="pri" aria-label="도란도란, 무대 뒤 수다에 글 올리기" data-nl="도란도란, {l}에 글 올리기">도란도란</button></div></form>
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
      if (full && lim < 60 && ms(posts[posts.length - 1].at) > seen) grow(60); // 못 본 사이에 글이 많이 올라왔으면 나를 부른 글을 놓치지 않게 더 읽어요
      if (!swept) { swept = true; sweep(); sweepComs(); }
      draw(); changed();
    }, e => { console.warn(e); if (me !== u) return; unPosts = null; posts = null; bar.hidden = true; changed(); });
    old?.();
  }
  // 나를 부른 댓글을 찾으려고 최근 댓글을 함께 들어요. 글은 위에서 이미 읽어요
  function watchCalls() {
    const u = me;
    unCalls = onSnapshot(query(COMS, where("at", ">", F.Timestamp.fromMillis(Date.now() - CALL)), orderBy("at", "desc"), limit(100)), s => { if (me === u) { newComs = s.docs.map(row); changed(); } }, e => console.warn(e));
  }
  // 1년이 지난 사진을 지워요. 아무 회원이나 이음을 열 때 하고, 정말 지났는지는 보안 규칙이 서버 시계로 확인해요
  let swept = false;
  async function sweep() {
    try {
      const l = (await F.getDocs(query(THUMBS, where("at", "<", F.Timestamp.fromMillis(Date.now() - OLD)), limit(100)))).docs; if (!l.length) return;
      const b = F.writeBatch(db); l.forEach(d => { b.delete(d.ref); b.delete(doc(PICS, d.id)); }); await b.commit(); stored();
    } catch (e) { console.warn(e); }
  }
  async function sweepComs() {
    const u = me;
    try {
      const l = (await F.getDocs(query(COMPICS, where("at", "<", F.Timestamp.fromMillis(Date.now() - OLD)), limit(20)))).docs; if (me !== u) return; more = true; seePaper(); draw();
      if (l.length) { const b = F.writeBatch(db); l.forEach(d => b.delete(d.ref)); await b.commit(); stored(); }
    } catch (e) { console.warn(e); }
  }
  function grow(n) { if (n > lim) { lim = n; watch(); } }
  function hear(id) {
    if (subs.has(id)) return;
    subs.set(id, onSnapshot(query(COMS, where("r", "==", id)), s => { coms.set(id, s.docs.map(row).sort((a, b) => ms(a.at) - ms(b.at))); draw(); }, e => { console.warn(e); subs.delete(id); }));
  }
  const drop = id => { subs.get(id)?.(); subs.delete(id); coms.delete(id); };
  const jpeg = d => new Blob([d.data().d.toUint8Array()], { type: "image/jpeg" });
  function getPic(id, img, from = PICS) {
    if (!pics.has(id)) pics.set(id, F.getDoc(doc(from, id)).then(d => { if (!d.exists()) throw new Error("no picture"); const s = URL.createObjectURL(jpeg(d)); urls.set(id, s); return s; }));
    pics.get(id).then(s => { img.src = s; }, e => { console.warn(e); pics.delete(id); img.alt = "사진을 불러오지 못했어요"; });
  }
  const near = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { near.unobserve(e.target); e.target.dataset.c ? getPic(e.target.dataset.c, e.target, COMPICS) : getPic(e.target.dataset.id, e.target); } }), { rootMargin: "400px" });

  // ----- 그리기 -----
  const today = p => dayNo(ms(p.at)) === dayNo(Date.now()), score = p => (p.h || []).length + (coms.get(p.id) || []).length;
  function pickList() {
    if (find) {
      const k = find.toLowerCase();
      if (/^#[\p{L}\p{N}_]+$/u.test(k)) return posts.filter(p => tagged(p.x, k) || (coms.get(p.id) || []).some(c => tagged(c.x, k))); // 해시태그
      return posts.filter(p => (p.x + " " + nm(p.u)).toLowerCase().includes(k));
    }
    if (tab === "hot") return posts.filter(today).sort((a, b) => score(b) - score(a) || ms(b.at) - ms(a.at));
    return posts;
  }
  function draw() {
    if (!me || !posts) return;
    const p = posts[0], fresh = on ? 0 : posts.filter(x => x.u !== me && ms(x.at) > seen).length;
    bar.hidden = false; bar.setAttribute("aria-pressed", on);
    set(bar, `<b>${esc(mn("l"))}</b><span>${p ? `<i>${esc(nm(p.u))}</i> ${esc(p.x || (p.p ? "🖼️ 사진을 올렸어요" : "📄 악보를 올렸어요"))}` : "무엇이든 편하게 이야기해요"}</span><em>${fresh ? `새 글 ${fresh}${fresh === posts.length && full ? "+" : ""}개` : "›"}</em>`);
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
    e.innerHTML = `<div class="who"></div><p class="lgx"></p><div class="lgy"></div><div class="lgu"></div><div class="lgnw"></div>${x.p && gone(x) ? `<p class="hint">🖼️ 1년이 지난 사진은 저절로 지워졌어요.</p>` : x.p ? `<img class="lgp" data-l="zoom" tabindex="0" role="button" data-id="${esc(x.id)}" width="${Number(x.p.w)}" height="${Number(x.p.h)}" alt="${esc(nm(x.u))} 님이 올린 사진, 크게 보기">` : ""}${x.f ? `<div class="lgd"><span>📄 ${esc(x.f.name)} <small>${size(x.f.size)}</small></span><button type="button" class="ghost" data-l="read">열기</button></div>` : ""}<form class="lge" hidden><textarea maxlength="1000" rows="4" aria-label="글 고치기"></textarea><div class="row"><button type="button" class="ghost" data-l="noedit">취소</button><button class="pri">저장</button></div></form>
      <div class="act"></div><div class="lgc"></div><form class="lga" hidden><div class="lgto" hidden><span></span><button type="button" class="ghost" data-l="noto">답글 취소</button></div><div class="lgv" hidden><img alt="댓글에 올릴 사진 미리보기"><button type="button" class="ghost" data-l="nocpic">사진 빼기</button></div><button type="button" class="ghost" data-l="cpic" aria-label="댓글에 사진 붙이기" title="사진 붙이기">🖼️</button><input type="file" accept="image/*" hidden><input type="text" maxlength="300" placeholder="댓글 쓰기 (@로 부르기)" aria-label="댓글" autocomplete="off"><button class="pri">남기기</button></form>`;
    if (e.querySelector(".lgp")) near.observe(e.querySelector(".lgp"));
    e.querySelector(".lga [type=file]").onchange = async v => {
      const i = v.target, f = i.files[0], b = e.querySelector(".lga .pri"); if (!f) return; b.disabled = true;
      try { comPic(e, await shrink(f)); } catch (er) { console.warn(er); say("이 사진은 열 수 없어요. JPG나 PNG 사진으로 골라 주세요."); }
      i.value = ""; b.disabled = false;
    };
    return e;
  }
  // 댓글 칸에 붙인 사진(e._pic)과 답글을 달 댓글(e._to)
  function comPic(e, p) { if (e._pic) URL.revokeObjectURL(e._pic.url); e._pic = p; const v = e.querySelector(".lga .lgv"); v.hidden = !p; if (p) v.firstElementChild.src = p.url; }
  function comTo(e, c) { e._to = c ? c.o || c.id : null; const v = e.querySelector(".lgto"); v.hidden = !c; if (c) v.firstElementChild.textContent = `↳ ${nm(c.u)} 님에게 답글`; }
  // 답글은 어느 댓글에 달았는지 모아서, 5개가 넘으면 끝쪽 3개쯤만 먼저 보여요
  function threads(l, open) {
    const m = new Map(); l.forEach(c => { const k = c.o || c.id; if (!m.has(k)) m.set(k, { reps: [] }); if (c.o) m.get(k).reps.push(c); else m.get(k).top = c; });
    const t = [...m.values()], size = v => v.reps.length + (v.top ? 1 : 0); let i = t.length, n = 0;
    if (l.length <= 5 || open) return [t, 0];
    while (i && n < 3) n += size(t[--i]);
    return [t.slice(i), l.length - n];
  }
  function comHtml(c, rep) {
    const h = c.h || [], hit = h.includes(me), d = `data-c="${esc(c.id)}"`;
    return `<li${rep ? ' class="rep"' : ""}><div class="who">${who(c.u, rep ? 26 : 30)}<span><b>${esc(nm(c.u))}</b><small>${ago(c.at)}</small></span>${c.u === me || isAdmin() ? `<button type="button" data-l="cdel" ${d}>${armed === c.id ? "정말 지울까요?" : "지우기"}</button>` : ""}</div>${c.x ? `<p>${link(c.x)}</p>` : ""}${!c.p ? "" : gone(c) ? '<p class="hint">🖼️ 1년이 지난 사진은 저절로 지워졌어요.</p>' : `<img class="lgcp" data-l="czoom" ${d} tabindex="0" role="button" width="${Number(c.p.w)}" height="${Number(c.p.h)}"${urls.has(c.id) ? ` src="${urls.get(c.id)}"` : ""} alt="${esc(nm(c.u))} 님이 댓글에 올린 사진, 크게 보기">`}${more ? `<div class="lgr"><button type="button" data-l="cheart" ${d} aria-pressed="${hit}" aria-label="좋아요 ${h.length}개" title="${esc(h.map(nm).join(", ") || "좋아요")}">${hit ? "♥" : "♡"} ${h.length || "좋아요"}</button><button type="button" data-l="reply" ${d}>답글 달기</button></div>` : ""}</li>`;
  }
  function fill(e, x) {
    const q = s => e.querySelector(s), my = x.u === me, h = x.h || [], hit = h.includes(me), l = coms.get(x.id) || [], [th, cut] = threads(l, all.has(x.id));
    set(q(".who"), `${who(x.u, 40)}<span><b>${esc(nm(x.u))}</b><small>${ago(x.at)}${x.ed ? " · 수정됨" : ""}</small></span>`);
    set(q(".lgx"), link(x.x)); q(".lgx").hidden = !x.x || !q(".lge").hidden;
    const v = tube(x.x); set(q(".lgy"), v ? `<button type="button" data-l="play" data-v="${v}" aria-label="유튜브 영상 보기"><img src="https://i.ytimg.com/vi/${v}/hqdefault.jpg" alt="" loading="lazy"><i aria-hidden="true">▶</i></button>` : "");
    // 휴대폰에서는 이 주소가 유튜브 앱으로 열리고, 앱이 없거나 컴퓨터면 유튜브 누리집이 새 창으로 열려요
    set(q(".lgu"), v ? `<a class="ghost" data-l="app" href="https://www.youtube.com/watch?v=${v}" target="_blank" rel="noopener">${PHONE ? "유튜브 앱에서 보기" : "유튜브에서 보기"} ↗</a>` : "");
    const nw = paper(x.x); set(q(".lgnw"), nw ? card(nw, x.c) : "");
    set(q(".act"), `<button type="button" class="hb" data-l="heart" aria-pressed="${hit}" aria-label="공감 ${h.length}개" title="${esc(h.map(nm).join(", ") || "공감")}">${hit ? "♥" : "♡"} ${h.length || "공감"}</button><button type="button" class="hb" data-l="com" aria-expanded="${!q(".lga").hidden}">💬 댓글 ${l.length || "달기"}</button><span class="gap">${my ? `<button type="button" data-l="edit">수정</button>` : ""}${my || isAdmin() ? `<button type="button" data-l="del" style="color:var(--acc)">${armed === x.id ? "정말 지울까요?" : "지우기"}</button>` : ""}</span>`);
    set(q(".lgc"), l.length ? `<ul class="rcs" aria-label="댓글">${cut ? `<li><button type="button" data-l="all">앞 댓글 ${cut}개 더 보기</button></li>` : ""}${th.map(t => (t.top ? comHtml(t.top) : '<li class="hint">지워진 댓글이에요</li>') + t.reps.map(c => comHtml(c, true)).join("")).join("")}</ul>` : "");
    e.querySelectorAll(".lgcp:not([src])").forEach(i => near.observe(i)); q("[data-l=cpic]").hidden = !more;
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
    set($(".lgg"), !gal ? '<p class="empty">불러오는 중…</p>' : gal.length ? gal.map(g => `<button type="button" data-l="gal1" data-id="${esc(g.id)}" aria-label="${esc(nm(g.u))} 님의 사진, ${when(g.at)}"><img src="${g.s}" alt=""></button>`).join("") : `<p class="empty">아직 올라온 사진이 없어요. ${esc(mn("l"))}에 사진을 올리면 여기에 모여요.</p>`);
    $("[data-l=gmore]").hidden = !gal || !galEnd;
  }
  // 크게 보기. ids 가 여럿이면 앞뒤로 넘겨요
  async function open1(ids, i) {
    const id = ids[i], n = view = { ids, i, id }, img = zoom.querySelector("img"), q = zoom.querySelector(".lgq");
    img.removeAttribute("src"); img.alt = "불러오는 중…"; q.textContent = ""; if (!zoom.open) zoom.showModal();
    zoom.querySelector("[data-l=post]").hidden = false; zoom.querySelector("[data-l=prev]").hidden = zoom.querySelector("[data-l=next]").hidden = ids.length < 2;
    zoom.querySelector("[data-l=prev]").disabled = !i; zoom.querySelector("[data-l=next]").disabled = i === ids.length - 1;
    let x = posts.find(p => p.id === id);
    if (!x) try { const d = await F.getDoc(doc(POSTS, id)); x = d.exists() ? row(d) : null; } catch (e) { console.warn(e); }
    if (view !== n) return;
    if (!x) { img.alt = "그 사이에 지워진 사진이에요."; return; }
    q.textContent = `${nm(x.u)} · ${when(x.at)}${x.x ? "\n" + x.x : ""}`; const t = new Image(); t.alt = `${nm(x.u)} 님이 올린 사진`;
    getPic(id, t); t.onload = () => { if (view === n) { img.src = t.src; img.alt = t.alt; } };
  }
  function openCom(c) {
    const n = view = { ids: [], i: 0, id: c.r }, img = zoom.querySelector("img"); img.removeAttribute("src"); img.alt = "불러오는 중…";
    for (const k of ["prev", "next", "post"]) zoom.querySelector(`[data-l=${k}]`).hidden = true;
    zoom.querySelector(".lgq").textContent = `${nm(c.u)} · ${when(c.at)}${c.x ? "\n" + c.x : ""}`; zoom.showModal();
    const t = new Image(); getPic(c.id, t, COMPICS); t.onload = () => { if (view === n) { img.src = t.src; img.alt = `${nm(c.u)} 님이 댓글에 올린 사진`; } };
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

  // ----- @로 회원 고르기 -----
  const picker = document.createElement("div"); picker.className = "lgk"; picker.setAttribute("role", "listbox"); picker.setAttribute("aria-label", "부를 회원"); let pickAt = null;
  const noPick = () => { pickAt = null; picker.remove(); };
  function openPick(f) {
    const end = f.selectionStart, m = end === f.selectionEnd && f.value.slice(0, end).match(/(?<![\p{L}\p{N}_.@#&])@([^@#\n]{0,12})$/u); if (!m) return noPick();
    const k = m[1].toLowerCase(), l = Object.entries(names()).filter(([u, n]) => n && u !== me && n.toLowerCase().includes(k)).sort((a, b) => b[1].toLowerCase().startsWith(k) - a[1].toLowerCase().startsWith(k) || a[1].localeCompare(b[1], "ko"));
    if (!l.length) return noPick();
    pickAt = { f, from: end - m[1].length, end };
    picker.innerHTML = l.map(([u, n], i) => `<button type="button" role="option" tabindex="-1" aria-selected="${!i}" data-n="${esc(n)}">${who(u, 30, true)}<span>${esc(n)}</span></button>`).join("");
    if (f.closest(".lga")) f.closest(".lga").append(picker); else (f.closest(".lgw") || f).after(picker);
    picker.scrollTop = 0;
  }
  function choose(b) {
    const { f, from, end } = pickAt, n = b.dataset.n + " "; noPick(); f.focus();
    if (f.value.length - (end - from) + n.length > f.maxLength) return say("글이 길어서 이름을 넣을 자리가 없어요.");
    f.setRangeText(n, from, end, "end");
  }
  const field = t => t.matches(".lgw textarea, .lge textarea, .lga [type=text]");
  root.addEventListener("input", e => { if (field(e.target)) openPick(e.target); });
  root.addEventListener("focusout", e => { if (pickAt?.f === e.target) noPick(); });
  picker.addEventListener("pointerdown", e => e.preventDefault()); picker.addEventListener("mousedown", e => e.preventDefault()); // 글 쓰던 칸을 떠나지 않게
  picker.addEventListener("click", e => { const b = e.target.closest("button"); if (b && pickAt) choose(b); });
  root.addEventListener("keydown", e => {
    if (!pickAt || e.target !== pickAt.f || e.isComposing) return;
    const now = picker.querySelector("[aria-selected=true]"), to = e.key === "ArrowDown" ? now.nextElementSibling : e.key === "ArrowUp" ? now.previousElementSibling : null;
    if (/^Arrow(Down|Up)$/.test(e.key)) { e.preventDefault(); if (to) { now.setAttribute("aria-selected", false); to.setAttribute("aria-selected", true); to.scrollIntoView({ block: "nearest" }); } }
    else if (e.key === "Enter" || e.key === "Tab") { e.preventDefault(); choose(now); }
    else if (e.key === "Escape") { e.preventDefault(); noPick(); }
    else if (/^(ArrowLeft|ArrowRight|Home|End)$/.test(e.key)) noPick();
  });

  // ----- 신문기사: 글을 쓰는 분의 화면에서 한 번만 제목과 사진 주소를 가져와 글과 함께 저장해요 (무료는 하루 5번까지라 읽는 분마다 부르지 않아요) -----
  const papers = new Map();
  function getCard(u) {
    if (!u || !more) return Promise.resolve(null); // 보안 규칙을 게시하기 전에는 저장할 자리가 없어요
    if (!papers.has(u)) papers.set(u, fetch("https://api.microlink.io/?url=" + encodeURIComponent(u), { credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout?.(8000) }).then(r => r.ok ? r.json() : null).then(j => {
      const d = j?.status === "success" && j.data, t = (d?.title || "").replace(/\s+/g, " ").trim(), i = d?.image?.url || "";
      if (!t || (j.statusCode || 200) >= 400 || /access denied|forbidden|just a moment|attention required|not found|captcha/i.test(t)) return null;
      return { u, t: t.slice(0, 150), s: (d.publisher || "").trim().slice(0, 40), i: /^https:\/\//.test(i) && i.length <= 1000 ? i : "" };
    }).catch(e => { console.warn(e); return null; }));
    return papers.get(u);
  }
  let paperT; const paperSee = $("form .lgnw");
  function seePaper() { const u = paper(text.value); set(paperSee, u ? card(u) : ""); if (u) getCard(u).then(c => { if (c && paper(text.value) === u) set(paperSee, card(u, c)); }); }
  text.addEventListener("input", () => { clearTimeout(paperT); paperT = setTimeout(seePaper, 700); });
  root.addEventListener("error", e => { if (e.target.matches?.(".lgnc img")) e.target.remove(); }, true); // 신문사가 사진을 안 보여 주면 제목만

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
        const c = await getCard(paper(x)); if (c) v.c = c; // 신문기사 카드
        const b = F.writeBatch(db);
        if (p) { v.p = { w: p.w, h: p.h }; b.set(doc(PICS, id), { d: F.Bytes.fromUint8Array(p.d), at: v.at }); b.set(doc(THUMBS, id), { d: F.Bytes.fromUint8Array(p.t), b: p.d.length, u: v.u, at: v.at }); }
        b.set(doc(POSTS, id), v); await commit(b); if (me === v.u) tell("post", id, x);
        // 저장이 끝난 뒤에만 칸을 비워요 (실패해도 쓴 글이 남게)
        if (text.value.trim() === x) { text.value = ""; seePaper(); } if (pic === p) setPic(null); if (pdf === f) setPdf(null);
        if (p || f) stored(); if (me !== v.u) return;
        tab = "new"; clearFind(); if (!text.value) ask(text); say(`✓ ${mn("l")}에 올렸어요 · 모두에게 바로 보여요`, true); draw();
      } catch (er) { fail(er); for (let i = 0; i <= n && f; i++) F.deleteDoc(doc(FILES, id + "-" + i)).catch(() => {}); }
      finally { send.disabled = false; send.textContent = "도란도란"; }
    });
  };
  // 한 번에 지우기. 이 글이나 댓글로 받은 이음마일리지가 있으면 함께 빼야 보안 규칙이 받아 줘요. 뺀 만큼을 돌려줘요
  const erase = (refs, c, id, r) => { const m = mile?.(); if (m?.paid(c, id, r)) return m.drop(c, id, tx => refs.forEach(d => tx.delete(d)), r); const b = F.writeBatch(db); refs.forEach(d => b.delete(d)); return commit(b).then(() => 0); };
  const lost = n => n ? `. 이음마일리지 ${n}도 사라졌어요` : "";
  async function wipe(x) { // 글, 사진, 악보, 댓글을 함께 지워요
    const more = (await F.getDocs(query(COMS, where("r", "==", x.id)))).docs.flatMap(d => d.data().p ? [d.ref, doc(COMPICS, d.id)] : [d.ref]); for (let i = 0; i < (x.f?.n || 0); i++) more.unshift(doc(FILES, x.id + "-" + i));
    const n = await erase([doc(POSTS, x.id), doc(PICS, x.id), doc(THUMBS, x.id), ...more.slice(0, 400)], "lounge", x.id);
    for (let i = 400; i < more.length; i += 400) { const b = F.writeBatch(db); more.slice(i, i + 400).forEach(r => b.delete(r)); await commit(b); }
    if (x.p || x.f) stored();
    return n;
  }
  list.addEventListener("submit", e => {
    e.preventDefault(); const a = e.target.closest("article"), id = a.dataset.id, btn = e.target.querySelector(".pri");
    if (e.target.matches(".lge")) {
      const x = a.querySelector(".lge textarea").value.trim(), p = posts.find(v => v.id === id); if (!p || (!x && !p.p && !p.f)) return;
      btn.disabled = true;
      const u = paper(x);
      return void (u && u !== p.c?.u ? getCard(u) : Promise.resolve(null)).then(c => upd(doc(POSTS, id), { x, ed: true, ...(c && { c }) })).then(() => { a.querySelector(".lge").hidden = true; draw(); say("✓ 글을 고쳤어요", true); }).catch(fail).finally(() => { btn.disabled = false; });
    }
    const i = a.querySelector(".lga [type=text]"); if (btn.disabled || (!i.value.trim() && !a._pic)) return;
    needName(async () => {
      const x = i.value.trim(), p = a._pic, o = a._to, ref = doc(COMS), v = { r: id, u: me, x, at: serverTimestamp() }, b = F.writeBatch(db); btn.disabled = true;
      if (o && (coms.get(id) || []).some(c => c.id === o)) v.o = o; // 그 사이에 지워진 댓글이면 보통 댓글로
      if (p) { v.p = { w: p.w, h: p.h }; b.set(doc(COMPICS, ref.id), { d: F.Bytes.fromUint8Array(p.d), b: p.d.length, r: id, u: me, at: v.at }); }
      b.set(ref, v);
      try { await commit(b); if (me === v.u) tell("com", ref.id, x); if (i.value.trim() === x) i.value = ""; if (a._pic === p) comPic(a, null); if (a._to === o) comTo(a, null); all.add(id); if (p) stored(); draw(); } catch (er) { fail(er); } finally { btn.disabled = false; }
    });
  });
  list.addEventListener("click", e => {
    const b = e.target.closest("[data-l]"), a = b?.closest("article"), x = a && posts?.find(p => p.id === a.dataset.id); if (!x) return;
    const com = b.dataset.c && (coms.get(x.id) || []).find(c => c.id === b.dataset.c);
    const k = b.dataset.l, q = s => a.querySelector(s), key = k === "del" ? x.id : k === "cdel" ? b.dataset.c : null;
    if (key && armed !== key) { armed = key; return draw(); } // 지우기는 한 번 더 눌러야 지워요
    if (k === "read") return void readPdf(x, b);
    if (k === "zoom") return void open1([x.id], 0);
    if (k === "czoom") return com && openCom(com);
    if (k === "play") { b.outerHTML = `<iframe src="https://www.youtube.com/embed/${b.dataset.v}?autoplay=1&playsinline=1&rel=0" title="유튜브 영상" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`; return; }
    if (k === "app") { const y = q(".lgy"); if (y.querySelector("iframe")) { y._h = null; draw(); } return; } // 여기서 틀던 영상은 멈춰요
    armed = null;
    if (k === "del") wipe(x).then(n => say("✓ 글을 지웠어요" + lost(n), true)).catch(fail);
    if (k === "cdel") erase([doc(COMS, key), ...(com?.p ? [doc(COMPICS, key)] : [])], "loungeComments", key, x.id).then(n => { if (com?.p) stored(); say("✓ 댓글을 지웠어요" + lost(n), true); }).catch(fail);
    if (k === "heart") upd(doc(POSTS, x.id), { h: (x.h || []).includes(me) ? F.arrayRemove(me) : F.arrayUnion(me) }).catch(fail);
    if (k === "cheart" && com) upd(doc(COMS, com.id), { h: (com.h || []).includes(me) ? F.arrayRemove(me) : F.arrayUnion(me) }).catch(fail);
    if (k === "reply" && com) {
      const i = q(".lga [type=text]"), n = `@${nm(com.u)} `; q(".lga").hidden = false; comTo(a, com);
      if (com.u !== me && names()[com.u] && !i.value.includes(n.trim())) i.value = (n + i.value).slice(0, i.maxLength); // 답글을 받는 분에게도 알림이 가게
      i.focus(); i.setSelectionRange(i.value.length, i.value.length);
    }
    if (k === "noto") comTo(a, null);
    if (k === "nocpic") comPic(a, null);
    if (k === "cpic") room() ? q(".lga [type=file]").click() : say("저장 공간이 얼마 남지 않아서 사진과 악보는 잠시 쉬어요. 글은 그대로 쓸 수 있어요.");
    if (k === "all") all.add(x.id);
    if (k === "com") { const f = q(".lga"); f.hidden = !f.hidden; if (!f.hidden) f.querySelector("[type=text]").focus(); }
    if (k === "edit") { q(".lge").hidden = false; q(".lge textarea").value = x.x; q(".lge textarea").focus(); }
    if (k === "noedit") q(".lge").hidden = true;
    draw();
  });

  list.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.matches(".lgp, .lgcp")) { e.preventDefault(); e.target.click(); } });

  // ----- 순서, 검색, 더 보기 -----
  let timer; const clearFind = () => { clearTimeout(timer); box.value = find = ""; };
  const search = () => { clearTimeout(timer); const v = box.value.trim(); if (v === find) return; find = v; show = STEP; if (v) grow(FIND); draw(); };
  box.oninput = () => { clearTimeout(timer); timer = setTimeout(search, 400); };
  box.onkeydown = e => { if (e.key === "Enter" && !e.isComposing) { search(); box.blur(); } };
  root.addEventListener("click", e => {
    const b = e.target.closest("[data-l]"), k = b?.dataset.l;
    if (k === "gal") { tab = k; clearFind(); draw(); loadGal(); }
    if (k === "gmore") loadGal(true);
    if (k === "gal1") open1(gal.map(g => g.id), gal.findIndex(g => g.id === b.dataset.id));
    if (k === "prev" || k === "next") open1(view.ids, view.i + (k === "next" ? 1 : -1));
    if (k === "shut") zoom.close();
    if (k === "post") { const id = view.id; zoom.close(); api.go(id); }
    if (k === "new" || k === "hot") { tab = k; show = STEP; clearFind(); draw(); }
    if (k === "more") { show += STEP; if (full && posts.length < show) grow(find ? lim + FIND : show); draw(); }
    if (k === "tag") { tab = "new"; box.value = b.dataset.t; if (find !== box.value) search(); note.scrollIntoView({ block: "start", behavior: "smooth" }); }
    if (k === "nopic") setPic(null);
    if (k === "nopdf") setPdf(null);
    if (k === "pic" || k === "pdf") room() ? (k === "pic" ? file : pdfIn).click() : say("저장 공간이 얼마 남지 않아서 사진과 악보는 잠시 쉬어요. 글은 그대로 쓸 수 있어요.");
  });

  setInterval(() => { if (on && !document.hidden) draw(); }, 6e4);
  document.addEventListener("visibilitychange", () => { if (on && !document.hidden) draw(); });

  const api = {
    ready: () => !!posts, draw, all: () => posts || [], 
    // 나를 부른 글과 댓글, 새것부터 (종과 새 소식에서 써요). id 는 그 글이나 댓글이 달린 글
    alerts: () => posts ? [...posts.filter(p => Date.now() - ms(p.at) < CALL), ...newComs.map(c => ({ ...c, id: c.r }))].filter(calls).map(({ id, u, x, at }) => ({ id, u, x, at })).sort((a, b) => ms(b.at) - ms(a.at)) : [],
    hot: () => posts.filter(p => today(p) && p.h?.length).sort((a, b) => b.h.length - a.h.length || ms(b.at) - ms(a.at)),
    deep() { if (posts && full && lim < 300) grow(300); }, // 맨 위 돋보기로 찾을 때는 옛 글까지 읽어 둬요
    start(u) { me = u; seen = 0; try { seen = Number(localStorage.getItem(seenKey())) || 0; } catch (e) {} watch(); watchCalls(); },
    stop() {
      unPosts?.(); unCalls?.(); unCalls = null; newComs = []; more = false; noPick(); set(paperSee, ""); [...subs.keys()].forEach(drop); pics.forEach(p => p.then(URL.revokeObjectURL, () => {})); near.disconnect(); gal?.forEach(g => URL.revokeObjectURL(g.s)); if (zoom.open) zoom.close();
      me = posts = unPosts = want = armed = mine = gal = galEnd = null; galN++; on = full = swept = false; lim = show = STEP; tab = "new"; pics.clear(); urls.clear(); els.clear(); all.clear(); list.textContent = ""; clearFind(); setPic(null); setPdf(null); text.value = ""; bar.hidden = root.hidden = true;
    },
    // 라운지 화면을 열고 닫을 때 (바깥 render 가 불러요)
    open(v) {
      if (on && !v) root.querySelectorAll(".lgy iframe").forEach(f => { const y = f.parentNode; y._h = null; y.textContent = ""; }); // 화면을 떠나면 틀어 둔 영상도 멈춰요
      if (v && !on && !text.value) ask(text); // 열 때마다 새 질문
      on = v; root.hidden = !v; draw();
    },
    go(id) { want = id || null; if (id) all.add(id); tab = "new"; clearFind(); draw(); if (id && posts && !posts.some(p => p.id === id) && full) grow(lim + 200); },
    // 이음마일리지를 받을 내 글과, 다른 회원의 글에 단 내 댓글. 지금 읽어 둔 것만이면 돼요 (쓰면 바로 받아서요)
    earns: () => ({ talkOn: !!posts, talks: (posts || []).filter(p => p.u === me && !p.wait).map(p => ({ id: p.id, at: ms(p.at), x: p.x })),
      replies: newComs.filter(c => c.u === me && !c.wait && posts?.some(p => p.id === c.r && p.u !== me)).map(c => ({ id: c.id, r: c.r, at: ms(c.at), x: c.x })) }),
    // 내가 쓴 글 창에 넣을 것. 창을 열 때 한 번 읽어요
    loadMine() {
      if (!posts) return; const u = me, my = c => F.getDocs(query(c, where("u", "==", u))).then(s => s.docs.map(row).sort((a, b) => ms(b.at) - ms(a.at)));
      Promise.all([my(POSTS), my(COMS)]).then(([p, c]) => { if (me === u) { mine = { posts: p, coms: c }; changed(); } }, e => console.warn(e));
    },
    mineHtml() {
      if (!mine) return "";
      const sec = (t, l, id) => l.length ? `<h3>${t} <small>${l.length}개</small></h3>` + l.map(x => `<button type="button" class="wr" data-go-p="l" data-id="${esc(id(x))}"><span>${esc(x.x || (x.p ? "🖼️ 사진" : "📄 악보"))}</span><small>${when(x.at)}</small></button>`).join("") : "";
      return sec("🎭 " + esc(mn("l")), mine.posts, x => x.id) + sec(`🗨️ ${esc(mn("l"))}에 단 댓글`, mine.coms, x => x.r);
    },
    // 사진과 악보가 쓰는 저장 공간(바이트)
    bytes: async () => {
      if (!posts) return 0;
      const [f, t, l3] = await Promise.all([F.getAggregateFromServer(POSTS, { b: F.sum("f.size") }), F.getAggregateFromServer(THUMBS, { b: F.sum("b"), n: F.count() }), more ? F.getAggregateFromServer(COMPICS, { b: F.sum("b") }) : null]), c = l3 ? l3.data().b : 0;
      return c + f.data().b + t.data().b + t.data().n * 15000;
    }
  };
  return api;
}
