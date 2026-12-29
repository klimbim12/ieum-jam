// 이음갤러리. 처음 이름은 사진갤러리 (index.html 이 불러요): 올리면 찍은 날짜에 맞춰 년도와 달로 저절로 나뉘는 곳. 이미지만 올릴 수 있고, 저절로 지워지지 않아요
// photos/{id} = { k: "2026-12|찍은 때(밀리초, 모르면 올린 때)", u: 올린 사람, at, w 너비, h 높이, t: 목록용 작은 사진, b: 큰 사진 크기 }, photoPics/{같은 id} = { d: 큰 사진 }
// k 하나로 달을 고르고 차례도 정해요 (칸이 하나라 Firestore 색인을 따로 만들지 않아도 돼요)
// 보안 규칙을 게시하기 전에는 읽히지 않아서(ready 가 false) 메뉴 줄도 안 보여요
const PIC = 1280, PIC_MAX = 150000, THUMB = 320, THUMB_MAX = 25000; // 긴 쪽(픽셀)과 저장 크기(바이트). 보안 규칙에는 200000, 30000 까지로 적혀 있어요
const FIRST = "2016-08", PAGE = 30, HANDS = 3; // 이음이 시작한 달, 한 번에 보여 주는 사진, 동시에 올리는 사진
// 폴더째 고르면 텔레그램이 내보낸 폴더의 미리보기 사진과 그림 단추, 스티커는 빼요
const JUNK = f => /_thumb\.\w+$/i.test(f.name) || /\/(css|js|images|stickers|video_files|round_video_messages|voice_messages)\//.test("/" + f.webkitRelativePath);
const KST = 9 * 36e5, thisMonth = () => new Date(Date.now() + KST).toISOString().slice(0, 7);
const name = m => `${m.slice(0, 4)}년 ${Number(m.slice(5))}월`, monthOf = p => p.k.slice(0, 7);

// 찍은 때(밀리초). 사진 속 정보(EXIF)를 먼저 보고, 없으면 파일 이름의 날짜(photo_2024-05-12_18-30-11, IMG_20240512_183011, 텔레그램에서 내보낸 photo_12@12-05-2024_18-30-11)를 봐요. 둘 다 없거나 이음이 시작하기 전, 앞날이면 0
const kst = (y, mo, d, h = 12, mi = 0, s = 0) => { const t = Date.UTC(y, mo - 1, d, h, mi, s), v = new Date(t); if (v.getUTCMonth() !== mo - 1 || v.getUTCDate() !== +d) return 0; const m = v.toISOString().slice(0, 7); return m >= FIRST && m <= thisMonth() ? t - KST : 0; };
function exif(b) { // JPEG 의 앞부분에서 찍은 날짜 글자만 찾아요
  const v = new DataView(b); if (v.getUint16(0) !== 0xFFD8) return "";
  for (let p = 2; p + 4 < v.byteLength && v.getUint8(p) === 0xFF; p += 2 + v.getUint16(p + 2)) {
    if (v.getUint8(p + 1) === 0xDA) break;
    if (v.getUint8(p + 1) !== 0xE1 || v.getUint32(p + 4) !== 0x45786966) continue; // "Exif"
    const o = p + 10, le = v.getUint16(o) === 0x4949, u2 = i => v.getUint16(o + i, le), u4 = i => v.getUint32(o + i, le);
    const find = (dir, tag) => { for (let i = 0, n = u2(dir); i < n; i++) if (u2(dir + 2 + i * 12) === tag) return dir + 2 + i * 12; return 0; };
    const text = e => { let t = ""; if (e) for (let i = 0, a = u4(e + 8); i < 19; i++) t += String.fromCharCode(v.getUint8(o + a + i)); return t; };
    const top = u4(4), sub = find(top, 0x8769), dir = sub && u4(sub + 8);
    return dir && (text(find(dir, 0x9003)) || text(find(dir, 0x9004))) || ""; // 찍은 때, 없으면 디지털로 만든 때. 고친 때는 찍은 날이 아니라서 안 써요
  }
  return "";
}
async function takenAt(f) {
  let t = ""; try { t = exif(await f.slice(0, 262144).arrayBuffer()); } catch (e) {} // 앞부분이 깨진 사진은 날짜가 없는 것으로
  const tg = f.name.match(/@(\d\d)-(\d\d)-(20\d\d)_(\d\d)-(\d\d)-(\d\d)/); // 텔레그램은 일-월-연 차례로 적어요
  const a = t.match(/^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)$/), n = f.name.match(/(?<!\d)(20\d\d)([-_.]?)(0[1-9]|1[0-2])\2(0[1-9]|[12]\d|3[01])(?:[-_. T]+([01]\d|2[0-3])[-_.:]?([0-5]\d)[-_.:]?([0-5]\d))?(?!\d)/);
  return (a && kst(...a.slice(1))) || (tg && kst(tg[3], tg[2], tg[1], tg[4], tg[5], tg[6])) || (n && kst(n[1], n[3], n[4], n[5], n[6], n[7])) || 0;
}

// 사진 내용으로 만드는 문서 이름(스무 글자). 같은 파일을 또 올리면 이름이 같아서 건너뛸 수 있어요. 드라이브에 저장하는 프로그램도 스무 글자 이름을 찾아요
async function idOf(f) {
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", await f.arrayBuffer())), C = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  return Array.from(h.subarray(0, 20), b => C[b % 62]).join("");
}

// canAsk(): 쪽지를 보낼 수 있는지, asked(id): 이미 지워 달라고 했는지, ask(id, 올린 사람, 어느 달): 쪽지 보내기
// favs(): 내가 담은 사진 이름들(못 읽었으면 null), fav(id, 담을지): 즐겨찾기에 담거나 빼기. 나만 볼 수 있어요
// root: 갤러리 화면, squeeze: 사진 줄이기(lounge.js), track: 저장이 늦으면 알려 주는 포장, room(b): 사진을 b 바이트 더 받아도 되는지, stored(): 저장 공간을 쓰거나 비웠을 때, changed(): 바깥도 다시 그려야 할 때
export function createAlbum({ F, db, squeeze, swipe, root, esc, track, say, nm, needName, isAdmin, room, stored, changed, canAsk, asked, ask, favs, fav }) {
  const { doc, collection, query, where, orderBy, limit } = F, PHOTOS = collection(db, "photos"), PICS = collection(db, "photoPics"), commit = track(b => b.commit());
  let me = null, ready = false, on = false, month = "", year = 0, list = null, end = null, turn = 0, more = null, first = null, view = null, armed = false, busy = "", picks = null, told = "", openY = 0, want = ""; // want: 갤러리를 열 때 먼저 보여 줄 칸, openY: 월별 카드를 펼친 연도
  // month: "" 모든 연도(열 때는 늘 여기서 시작해요), "2026" 그 해, "2026-12" 그 달, "fav" 내가 담은 사진
  const counts = new Map(), big = new Map(); // 달마다 사진 수, 크게 읽은 사진. picks: 옮기려고 고른 사진들(고르는 중이 아니면 null), told: 올린 결과
  const $ = s => root.querySelector(s), set = (el, h) => { if (el._h === h) return; if (el._h && h.startsWith(el._h)) el.insertAdjacentHTML("beforeend", h.slice(el._h.length)); else el.innerHTML = h; el._h = h; }; // 이어 읽은 사진은 뒤에 붙이기만 해요
  const inMonth = m => !m ? [] : m.length === 4 ? [where("k", ">=", m + "-"), where("k", "<", m + ".")] : [where("k", ">=", m + "|"), where("k", "<", m + "}")]; // "." 는 "-", "}" 는 "|" 바로 다음 글자
  const title = m => !m ? "전체" : m === "fav" ? "즐겨찾는 사진" : m.length === 4 ? m + "년" : name(m), whole = () => month[4] !== "-"; // whole: 달 하나가 아니라 전체나 한 해를 보는 중
  const can = p => p.u === me || isAdmin(); // 지우고 옮기는 것은 올린 분과 운영자
  const open = m => m >= FIRST && m <= thisMonth(), key = (y, i) => `${y}-${String(i).padStart(2, "0")}`;

  root.innerHTML = `<div class="alt"><h2 id="alT" tabindex="-1" data-nm="a">갤러리</h2><button type="button" class="pri" data-a="add"></button><input type="file" accept="image/*" multiple hidden><input type="file" webkitdirectory multiple hidden></div>
    <div class="ala" role="group" aria-label="모아 보기"></div>
    <div class="aly"><button type="button" data-a="py" aria-label="앞 년도">‹</button><button type="button" class="alY" data-a="y" aria-controls="alM"></button><button type="button" data-a="ny" aria-label="다음 년도">›</button></div>
    <div class="alm" id="alM" role="group" aria-label="달 고르기"></div>
    <p class="alr" role="status"></p><button type="button" class="ghost ald" data-a="dir">📁 폴더째 올리기</button><div class="alh"><h3 class="aln" aria-live="polite"></h3><button type="button" class="ghost" data-a="pick"></button></div>
    <div class="alv" hidden><span aria-live="polite"></span><button type="button" class="ghost" data-a="all">모두 고르기</button><button type="button" class="pri" data-a="kill">지우기</button><select aria-label="옮길 년도"></select><select aria-label="옮길 달"></select><button type="button" class="ghost" data-a="move">옮기기</button></div><div class="lgg"></div><button type="button" class="ghost lgm" data-a="more" hidden>사진 더 보기</button><div class="alg" hidden><span></span><a target="_blank" rel="noopener">📂 구글 드라이브 폴더 열기</a></div>
    <dialog class="lgz" aria-label="사진 크게 보기"><div class="dl"><img alt=""><div class="alf"><p class="lgq"></p><button type="button" class="ghost fav" data-a="fav" aria-label="즐겨찾기"></button></div><div class="row"><button type="button" class="ghost" data-a="prev" aria-label="앞 사진">‹</button><button type="button" class="ghost" data-a="next" aria-label="다음 사진">›</button><button type="button" class="ghost" data-a="del" style="color:var(--acc)"></button><button type="button" class="ghost" data-a="req"></button><button type="button" class="pri" data-a="shut">닫기</button></div></div></dialog>
    <dialog class="alk" aria-labelledby="alkT"><div class="dl"><h2 id="alkT"></h2><p></p><div class="row"><button type="button" class="ghost" data-a="keep">그만두기</button><button type="button" class="pri" data-a="yes"></button></div></div></dialog>`;
  const [file, dir] = root.querySelectorAll("[type=file]"), zoom = $(".lgz"), sure = $(".alk"), z = s => zoom.querySelector(s);
  swipe?.(zoom, z("[data-a=prev]"), z("[data-a=next]"), z("img"));

  // ----- 읽기: 작은 사진만 새것부터 30장씩, 화면을 내릴 때 이어서 읽고, 큰 사진은 누를 때 읽어요 -----
  const url = d => URL.createObjectURL(new Blob([d.toUint8Array()], { type: "image/jpeg" }));
  const drop = () => { more = null; list?.forEach(p => URL.revokeObjectURL(p.s)); list = end = null; };
  async function load(next, size = PAGE) {
    const n = next ? turn : ++turn, m = month; if (!next) drop(); draw();
    const row = d => { const { u, at, t, k } = d.data(); return { id: d.id, u, at, k, s: url(t) }; };
    try {
      if (m === "fav") return await loadFavs(n, row);
      const s = await F.getDocs(query(PHOTOS, ...inMonth(m), orderBy("k", "desc"), ...(next && end ? [F.startAfter(end)] : []), limit(size)));
      if (n !== turn) return;
      const have = new Set(next ? list.map(p => p.id) : []);
      list = [...(next ? list : []), ...s.docs.filter(d => !have.has(d.id)).map(row)];
      end = s.size === size ? s.docs[s.size - 1] : null; draw(); watch();
    } catch (e) { console.warn(e); if (n !== turn) return; list = list || []; draw(); say("사진을 불러오지 못했어요. 잠시 뒤 다시 해 주세요."); }
  }
  // 담은 사진은 한 번에 모두 읽어요. 여기서 ♥를 빼도 다른 칸으로 갈 때까지는 남겨서, 잘못 눌렀으면 다시 담을 수 있어요
  async function loadFavs(n, row) {
    const ids = [...(favs() || [])], parts = []; for (let i = 0; i < ids.length; i += 30) parts.push(ids.slice(i, i + 30)); // 이름으로는 한 번에 서른 장까지 찾을 수 있어요
    const got = await Promise.all(parts.map(p => F.getDocs(query(PHOTOS, where(F.documentId(), "in", p))))); if (n !== turn) return;
    const docs = got.flatMap(s => s.docs), have = new Set(docs.map(d => d.id));
    list = docs.map(row).sort((a, b) => a.k < b.k ? 1 : -1); end = null; draw(); watch();
    if (!got.some(s => s.metadata.fromCache)) ids.forEach(id => { if (!have.has(id)) fav(id, false).catch(() => {}); }); // 그 사이에 지워진 사진은 담은 표시도 치워요
  }
  // 이어서 읽기. 화면을 내릴 때와 단추, 크게 보기가 겹쳐도 한 번만 읽어요
  function loadMore(size) {
    if (!more && end) { const p = more = load(true, size).finally(() => { if (more === p) more = null; }); }
    return more || Promise.resolve();
  }
  // "사진 더 보기" 단추가 화면에 가까워지면 저절로 이어 읽어요. 읽지 못하면 다시 지켜보지 않아서 단추로 이어 가요
  const eye = window.IntersectionObserver && new IntersectionObserver(l => { if (l.at(-1).isIntersecting) { eye.disconnect(); loadMore(); } }, { rootMargin: "300px" });
  const watch = () => { eye?.disconnect(); if (end) eye?.observe($("[data-a=more]")); };
  function count(months) {
    const u = me;
    months.filter(m => !m || m.length === 4 || open(m)).forEach(m => F.getCountFromServer(query(PHOTOS, ...inMonth(m))).then(s => { if (me === u) { counts.set(m, s.data().count); draw(); } }, e => console.warn(e)));
  }
  const countYear = () => count(["", String(year), ...Array.from({ length: 12 }, (_, i) => key(year, i + 1))]);
  const recount = l => count([...new Set(["", String(year), ...l.map(m => m.slice(0, 4)), ...l])]); // 사진이 바뀐 달과 그 달이 들어 있는 칸
  function go(m) { month = m; picks = null; if (m && m !== "fav") year = Number(m.slice(0, 4)); first = load(); }

  // ----- 그리기 -----
  function draw() {
    if (!on) return;
    const now = thisMonth(), n = month === "fav" ? list?.length : counts.get(month), all = counts.get("");
    set($(".ala"), `<button type="button" data-a="m" data-m="" aria-pressed="${!month}">전체 사진<small>${all ? all + "장" : "&nbsp;"}</small></button>` + (favs() ? `<button type="button" data-a="m" data-m="fav" aria-pressed="${month === "fav"}">♥ 즐겨찾는 사진<small>${favs().size ? favs().size + "장" : "&nbsp;"}</small></button>` : ""));
    $("[data-a=add]").textContent = busy || "+ 사진 올리기"; $("[data-a=add]").disabled = $("[data-a=dir]").disabled = !!busy;
    $("[data-a=dir]").hidden = !matchMedia("(pointer:fine)").matches; // 폴더는 컴퓨터에서만 고를 수 있어요
    const yb = $(".alY"); yb.textContent = `${year}년`; yb.toggleAttribute("aria-current", month === String(year)); yb.setAttribute("aria-expanded", openY === year); $(".alm").hidden = openY !== year; $("[data-a=py]").disabled = year <= Number(FIRST.slice(0, 4)); $("[data-a=ny]").disabled = year >= Number(now.slice(0, 4));
    set($(".alm"), Array.from({ length: 12 }, (_, i) => { const m = key(year, i + 1), c = counts.get(m); return `<button type="button" data-a="m" data-m="${m}" aria-pressed="${m === month}"${open(m) ? "" : " disabled"}>${i + 1}월<small>${c ? c + "장" : "&nbsp;"}</small></button>`; }).join(""));
    $(".aln").textContent = title(month) + (n ? ` · ${month === "fav" ? "" : "사진 "}${n}장` : "");
    const mine = list?.some(can), pb = $("[data-a=pick]"), v = $(".alv"); $(".alr").textContent = told; $(".alr").hidden = !told;
    pb.hidden = !mine || month === "fav"; pb.textContent = picks ? "고르기 끝" : "골라서 지우기·옮기기"; pb.disabled = !!busy; v.hidden = !picks;
    if (picks) { v.firstElementChild.textContent = picks.size ? `${picks.size}장 골랐어요` : "지우거나 옮길 사진을 누르세요"; $("[data-a=move]").disabled = $("[data-a=kill]").disabled = !picks.size || !!busy; $("[data-a=all]").disabled = !!busy; $("[data-a=all]").textContent = picks.size && !end && list.every(p => !can(p) || picks.has(p.id)) ? "고른 것 풀기" : "모두 고르기"; }
    set($(".lgg"), !list ? '<p class="empty">불러오는 중…</p>' : list.length ? list.map((p, i) => (!whole() || (i && monthOf(list[i - 1]) === monthOf(p)) ? "" : `<h4>${name(monthOf(p))}</h4>`) + `<button type="button" data-a="see" data-id="${esc(p.id)}" aria-label="${esc(nm(p.u))} 님이 올린 사진 ${i + 1}"><img src="${p.s}" alt=""></button>`).join("") : month === "fav" ? '<p class="empty">아직 담은 사진이 없어요. 사진을 크게 보고 ♡를 누르면 여기에 모여요.</p>' : `<p class="empty">${month ? title(month) + " " : ""}사진이 아직 없어요. 첫 사진을 올려 보세요!</p>`);
    // 고른 표시는 사진을 다시 그리지 않고 붙였다 떼요
    root.querySelectorAll(".lgg [data-id]").forEach((b, i) => { b.classList.toggle("fv", !!favs()?.has(b.dataset.id)); b.disabled = !!picks && !can(list[i]); if (picks) b.setAttribute("aria-pressed", picks.has(b.dataset.id)); else b.removeAttribute("aria-pressed"); });
    $("[data-a=more]").hidden = !end;
  }
  const [selY, selM] = root.querySelectorAll(".alv select");
  function startPick() {
    picks = new Set(); told = ""; const opt = (n, t) => `<option value="${n}">${n}${t}</option>`, y0 = Number(FIRST.slice(0, 4)), y1 = Number(thisMonth().slice(0, 4));
    selY.innerHTML = Array.from({ length: y1 - y0 + 1 }, (_, i) => opt(y1 - i, "년")).join(""); selM.innerHTML = Array.from({ length: 12 }, (_, i) => opt(i + 1, "월")).join("");
    const m = monthOf(list[0]); selY.value = m.slice(0, 4); selM.value = Number(m.slice(5));
  }
  // 고른 사진을 다른 달로. 달 안의 차례(찍은 때)는 그대로 둬요
  async function move() {
    const to = key(selY.value, selM.value), from = month, l = list.filter(p => picks.has(p.id) && monthOf(p) !== to), btn = $("[data-a=move]");
    if (!l.length) return say("이미 그 달에 있는 사진이에요. 옮길 년도와 달을 골라 주세요.");
    if (!open(to)) return say(`${name(FIRST)}부터 이번 달까지만 옮길 수 있어요.`);
    btn.disabled = true; const u = me;
    try {
      for (let i = 0; i < l.length; i += 400) { const b = F.writeBatch(db); l.slice(i, i + 400).forEach(p => b.update(doc(PHOTOS, p.id), { k: to + p.k.slice(7) })); await commit(b); }
      if (me !== u) return; recount([to, ...l.map(monthOf)]); if (month === from) go(whole() ? from : to); say(`✓ ${l.length}장을 ${name(to)}로 옮겼어요`, true);
    } catch (e) { console.error(e); say("옮기지 못했어요. 잠시 뒤 다시 시도해 주세요."); draw(); }
  }
  // 지금 보는 칸에서 내가 지울 수 있는 사진을 모두 골라요. 아직 안 읽은 사진도 끝까지 읽은 다음에 골라요
  async function pickAll() {
    const p = picks, n = turn, btn = $("[data-a=all]");
    if (btn.textContent === "고른 것 풀기") { p.clear(); return draw(); }
    btn.disabled = true; btn.textContent = "모두 읽는 중…";
    while (end) { const e = end; await loadMore(200); if (n !== turn || picks !== p) return; if (end === e) return draw(); } // 읽지 못하면 고르지 않아요
    list.forEach(x => { if (can(x)) p.add(x.id); }); draw();
  }
  // 물어보는 창. yes 를 누르면 run 을 해요
  let run = null;
  function confirm(h, p, yes, f) {
    run = f; sure.querySelector("h2").textContent = h; sure.querySelector("p").textContent = p;
    $("[data-a=yes]").textContent = yes; sure.showModal(); $("[data-a=keep]").focus();
  }
  function askDel() {
    const p = list?.find(p => p.id === view); if (!p) return;
    confirm("이 사진을 지워 달라고 할까요?", `올린 ${nm(p.u)} 님에게 쪽지가 가요. 쪽지에는 내 닉네임이 보여요.`, "쪽지 보내기", async () => {
      const b = z("[data-a=req]"); b.disabled = true; b.textContent = "보내는 중…";
      await ask(p.id, p.u, name(monthOf(p))); if (view === p.id) { const did = asked(p.id); b.disabled = did; b.textContent = did ? "삭제 요청함" : "삭제 요청"; }
    });
  }
  function askKill() {
    const l = list.filter(p => picks.has(p.id)), other = l.filter(p => p.u !== me).length; if (!l.length) return;
    confirm(`사진 ${l.length}장을 지울까요?`, `${other ? `다른 분이 올린 사진 ${other}장도 들어 있어요. ` : ""}지우면 이음에서는 되돌릴 수 없어요.`, `${l.length}장 지우기`, kill);
  }
  async function kill() {
    const u = me, l = list.filter(p => picks.has(p.id)), gone = new Set(); let stuck = false;
    const show = () => { busy = `${gone.size}/${l.length}장 지우는 중…`; draw(); };
    const wipe = part => { const b = F.writeBatch(db); part.forEach(p => { b.delete(doc(PHOTOS, p.id)); b.delete(doc(PICS, p.id)); }); return commit(b); };
    // 그 사이에 다른 분이 지운 사진이 섞이면 묶음이 통째로 안 돼요. 그때는 한 장씩 다시 하고, 이미 없는 사진은 지운 것으로 해요
    const one = p => wipe([p]).catch(async e => { if ((await F.getDoc(doc(PHOTOS, p.id))).exists()) throw e; });
    told = ""; show();
    // 한 묶음씩 차례로 보내요. 여럿을 함께 보내면 하나가 막혔을 때 이미 지운 묶음까지 다시 보내져서 실패로 나와요. 보안 규칙이 한 묶음에서 확인할 수 있는 문서가 스무 개라서 여덟 장씩
    for (let i = 0; i < l.length && !stuck && me === u; i += 8) {
      const part = l.slice(i, i + 8);
      try { await wipe(part); part.forEach(p => gone.add(p.id)); } catch (e) {
        try { for (const p of part) { await one(p); gone.add(p.id); } } catch (e2) { console.error(e2); stuck = true; }
      }
      if (me === u) show();
    }
    if (me !== u) return; busy = ""; picks = null; // 나갔다가 다시 들어온 동안에는 화면을 건드리지 않아요
    if (list) { list.forEach(p => { if (gone.has(p.id)) URL.revokeObjectURL(p.s); }); list = list.filter(p => !gone.has(p.id)); }
    if (gone.size) { stored(); recount(l.filter(p => gone.has(p.id)).map(monthOf)); }
    draw(); watch(); const left = l.length - gone.size;
    if (left) { told = `${gone.size}장을 지웠고 ${left}장은 지우지 못했어요. 잠시 뒤 다시 해 주세요.`; draw(); say(told); } else say(`✓ 사진 ${gone.size}장을 지웠어요`, true);
  }
  function getBig(id) {
    if (!big.has(id)) { big.set(id, F.getDoc(doc(PICS, id)).then(d => { if (!d.exists()) throw new Error("no picture"); return url(d.data().d); })); big.get(id).catch(() => big.delete(id)); }
    return big.get(id);
  }
  function heart() { const b = z("[data-a=fav]"), on = !!favs()?.has(view); b.hidden = !favs(); b.setAttribute("aria-pressed", on); b.textContent = on ? "♥" : "♡"; }
  function see(id) {
    const i = list?.findIndex(p => p.id === id) ?? -1, p = list?.[i], img = z("img"); if (!p) return;
    view = id; armed = false; img.src = p.s; img.alt = `${nm(p.u)} 님이 올린 사진`; // 큰 사진이 올 때까지 작은 사진을 먼저 보여요
    const d = new Date(p.at?.toMillis?.() ?? Date.now());
    z(".lgq").textContent = `${nm(p.u)} 님이 ${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일에 올림`;
    z("[data-a=prev]").disabled = !i; z("[data-a=next]").disabled = i === list.length - 1;
    z("[data-a=del]").hidden = !can(p); z("[data-a=del]").textContent = "지우기";
    const q = z("[data-a=req]"); q.hidden = can(p) || !canAsk(); q.disabled = asked(id); q.textContent = asked(id) ? "삭제 요청함" : "삭제 요청";
    heart(); if (!zoom.open) zoom.showModal();
    getBig(id).then(s => { if (view === id) img.src = s; }, e => { console.warn(e); if (view === id) say("큰 사진을 불러오지 못했어요."); });
    if (end && i >= list.length - 3) loadMore().then(() => { if (view === id) z("[data-a=next]").disabled = list.at(-1)?.id === id; }); // 끝에 가까워지면 이어서 읽어요
  }
  const step = n => { const p = list?.[list.findIndex(p => p.id === view) + n]; if (p) see(p.id); };
  zoom.addEventListener("close", () => { view = null; });

  // ----- 올리기: 줄이면서 다시 그려서 찍은 곳 같은 정보도 사라져요 -----
  async function shrink(f) {
    const s = URL.createObjectURL(f), img = new Image();
    try { img.src = s; await img.decode(); return [await squeeze(img, PIC, PIC_MAX), await squeeze(img, THUMB, THUMB_MAX, true)]; } finally { URL.revokeObjectURL(s); }
  }
  async function upload(all) {
    const movies = all.filter(f => /^video\//.test(f.type)).length, fs = all.filter(f => /^image\//.test(f.type) || (!f.type && /\.(jpe?g|png|webp|gif|heic)$/i.test(f.name)));
    const u = me, t0 = Date.now(), now = thisMonth(), into = new Map(), seen = new Set(); picks = null; told = "";
    let next = 0, ended = 0, done = 0, bad = 0, plain = 0, twin = 0, bytes = 0, why = "";
    async function one(f, i) {
      const id = await idOf(f); if (seen.has(id)) return twin++; // 고른 것 안에 같은 사진이 두 번 들어 있을 때
      seen.add(id); if ((await F.getDoc(doc(PHOTOS, id))).exists()) return twin++;
      let p; try { p = await shrink(f); } catch (e) { console.warn(e); return bad++; }
      const at = await takenAt(f), m = at ? new Date(at + KST).toISOString().slice(0, 7) : now, size = p[0].d.length + p[1].d.length;
      if (me !== u || why) return; if (!room(bytes + size)) return why = "full"; bytes += size;
      const b = F.writeBatch(db);
      b.set(doc(PICS, id), { d: F.Bytes.fromUint8Array(p[0].d) });
      b.set(doc(PHOTOS, id), { k: `${m}|${at || t0 + fs.length - i}`, u, at: F.serverTimestamp(), w: p[0].w, h: p[0].h, t: F.Bytes.fromUint8Array(p[1].d), b: p[0].d.length }); // 날짜를 모르는 사진은 이번 달에 고른 차례대로
      await commit(b); done++; into.set(m, (into.get(m) || 0) + 1); if (!at) plain++;
    }
    const show = () => { busy = `${ended}/${fs.length}장 올리는 중…`; draw(); };
    async function hand() {
      while (next < fs.length && !why && me === u) {
        const i = next++;
        try { await one(fs[i], i); } catch (e) { console.error(e); why = why || "net"; return; }
        ended++; if (me === u) show();
      }
    }
    if (fs.length) { show(); await Promise.all(Array.from({ length: HANDS }, hand)); }
    busy = ""; if (me !== u) return;
    const l = [...into.keys()].sort().reverse(), left = fs.length - done - bad - twin;
    if (done) { stored(); const stay = !month || l.some(m => m.startsWith(month)); if (!month) year = Number(l[0].slice(0, 4)); recount(l); countYear(); go(stay ? month : l[0]); }
    const lines = [
      done && (l.length > 6 ? `${name(l.at(-1))}부터 ${name(l[0])}까지 ${l.length}달에 ${done}장을 넣었어요.` : `${l.map(m => `${name(m)} ${into.get(m)}장`).join(", ")}을 넣었어요.`),
      plain && `찍은 날짜가 없는 ${plain}장은 이번 달에 넣었으니, 다른 때 사진이면 "골라서 지우기·옮기기"로 옮겨 주세요.`,
      twin && `이미 있는 사진 ${twin}장은 건너뛰었어요.`, movies && `동영상 ${movies}개는 올릴 수 없어요.`, bad && `${bad}장은 열 수 없는 사진이에요.`,
      why === "full" && `저장 공간이 얼마 남지 않아서 ${left}장은 올리지 않았어요.`,
      why === "net" && `${left}장은 저장하지 못했어요. 같은 사진을 다시 고르면 남은 것부터 이어서 올려요.`, !fs.length && !movies && "올릴 사진이 없어요."
    ].filter(Boolean);
    told = lines.join(" "); draw(); if (done) say(`✓ 사진 ${done}장을 올렸어요`, true); else say(told);
  }
  file.onchange = () => { const l = [...file.files]; file.value = ""; if (l.length) upload(l); };
  dir.onchange = () => { const l = [...dir.files].filter(f => !JUNK(f)); dir.value = ""; upload(l); };
  addEventListener("beforeunload", e => { if (busy) e.preventDefault(); }); // 올리는 동안 창을 닫으려고 하면 한 번 물어요
  async function remove() {
    const id = view, m = month, was = list?.find(p => p.id === id), b = F.writeBatch(db), btn = z("[data-a=del]");
    if (!armed) { armed = true; btn.textContent = "정말 지울까요?"; return; } // 한 번 더 눌러야 지워요
    btn.disabled = true; b.delete(doc(PHOTOS, id)); b.delete(doc(PICS, id));
    try {
      await commit(b); if (view === id) zoom.close(); stored(); recount(was ? [monthOf(was)] : []);
      if (month === m && list) { const p = list.find(p => p.id === id); if (p) URL.revokeObjectURL(p.s); list = list.filter(p => p.id !== id); }
      draw(); say("✓ 사진을 지웠어요", true);
    } catch (e) { console.error(e); say("지우지 못했어요. 잠시 뒤 다시 시도해 주세요."); } finally { btn.disabled = false; }
  }

  root.addEventListener("click", e => {
    const b = e.target.closest("[data-a]"), k = b?.dataset.a; if (!k) return;
    if (k === "add" || k === "dir") room(0) ? needName(() => (k === "add" ? file : dir).click()) : say("저장 공간이 얼마 남지 않아서 사진은 잠시 쉬어요.");
    if (k === "m") { told = ""; const m = b.dataset.m; go(m && m === month ? m.slice(0, 4) : m); } // 고른 달을 다시 누르면 그 해 전체로
    if (k === "y") { openY = openY === year ? 0 : year; if (!openY || month.startsWith(String(year))) draw(); else { told = ""; go(String(year)); } } // 월별 카드를 펼치며 그 해 사진을 보여 줘요. 접을 때는 보던 사진 그대로
    if (k === "py" || k === "ny") { told = ""; openY = 0; year += k === "ny" ? 1 : -1; go(String(year)); countYear(); }
    if (k === "more") { b.disabled = true; loadMore().finally(() => { b.disabled = false; }); }
    if (k === "see") { const id = b.dataset.id; if (!picks) see(id); else { picks.has(id) ? picks.delete(id) : picks.add(id); draw(); } }
    if (k === "pick") { if (picks) picks = null; else startPick(); draw(); }
    if (k === "move") move();
    if (k === "all") pickAll();
    if (k === "kill") askKill();
    if (k === "keep") sure.close();
    if (k === "yes") { const f = run; run = null; sure.close(); f?.(); }
    if (k === "req") askDel();
    if (k === "fav" && favs()) { const on = !favs().has(view); fav(view, on).then(() => say(on ? "✓ 즐겨찾는 사진에 담았어요. 내 메뉴에서 모아 볼 수 있어요" : "✓ 즐겨찾는 사진에서 뺐어요", true), e => { console.error(e); say("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."); }); }
    if (k === "prev" || k === "next") step(k === "next" ? 1 : -1);
    if (k === "del") remove();
    if (k === "shut") zoom.close();
  });

  // 컴퓨터 오른쪽 새 소식에 보여 줄 최신 사진 네 장. 갤러리와 똑같이 가장 최근에 찍은 것부터예요. 처음 부를 때부터 들어서, 올리거나 지우면 저절로 바뀌어요
  let news = null, unNews = null;
  function peek() {
    if (!ready) return []; const u = me;
    if (!unNews) unNews = F.onSnapshot(query(PHOTOS, orderBy("k", "desc"), limit(4)), s => {
      if (me !== u) return; const old = new Map((news || []).map(p => [p.id, p]));
      news = s.docs.map(d => { const p = old.get(d.id); old.delete(d.id); return { id: d.id, k: d.data().k, s: p?.s || url(d.data().t) }; });
      old.forEach(p => URL.revokeObjectURL(p.s)); changed();
    }, e => console.warn(e)); // 못 읽으면 그 칸만 안 보여요
    return news || [];
  }

  return {
    peek,
    // 내 메뉴의 "즐겨찾는 사진". 갤러리 화면을 열기 전에 불러요
    openFavs() { told = ""; if (on) go("fav"); else want = "fav"; },
    paintFavs() { if (!favs() && month === "fav" && on) go(""); draw(); if (zoom.open) heart(); }, // 담은 사진이 바뀌었을 때
    // 쪽지에서 온 사진 하나 크게 보기. 갤러리 화면이 열린 다음에 불러요
    async show(id) {
      const u = me, d = await F.getDoc(doc(PHOTOS, id)); if (me !== u || !on) return;
      if (!d.exists()) return say("이미 지워진 사진이에요.");
      go(monthOf(d.data())); const n = turn; countYear(); await first; // 그 달을 읽고, 없으면 끝까지 이어 읽어요
      while (n === turn && end && !list.some(p => p.id === id)) { const e = end; await loadMore(200); if (end === e) return; }
      if (n === turn && on) see(id);
    },
    foot(link, text) { const g = $(".alg"); g.hidden = !link; g.firstElementChild.textContent = link && text || ""; if (link) g.lastElementChild.href = link; else g.lastElementChild.removeAttribute("href"); }, // 맨 아래 드라이브 줄. 주인에게만
    ready: () => ready, busy: () => !!busy,
    // 달 고르는 칸은 사진이 있는 가장 새 해부터 보여 줘요
    start(u) {
      me = u;
      F.getDocs(query(PHOTOS, orderBy("k", "desc"), limit(1))).then(s => { if (me !== u) return; ready = true; month = ""; openY = 0; year = Number((s.empty ? thisMonth() : s.docs[0].data().k).slice(0, 4)); changed(); }, e => console.warn(e));
    },
    stop() { unNews?.(); news?.forEach(p => URL.revokeObjectURL(p.s)); unNews = news = null; this.foot(""); turn++; if (sure.open) sure.close(); eye?.disconnect(); drop(); big.forEach(p => p.then(URL.revokeObjectURL, () => {})); big.clear(); counts.clear(); if (zoom.open) zoom.close(); me = null; ready = on = false; busy = told = want = ""; picks = null; set($(".lgg"), ""); root.hidden = true; },
    open(v) { const fresh = v && !on; on = v; root.hidden = !v; if (!v) told = ""; if (!v) eye?.disconnect(); if (fresh) { go(want); want = ""; countYear(); } else draw(); },
    // 저장 공간(바이트). 작은 사진은 한 장에 20KB 로 어림해요
    bytes: async () => { if (!ready) return 0; const s = (await F.getAggregateFromServer(PHOTOS, { b: F.sum("b"), n: F.count() })).data(); return s.b + s.n * 20000; }
  };
}
