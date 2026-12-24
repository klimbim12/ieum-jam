// 사진갤러리 (index.html 이 불러요): 올리면 찍은 날짜에 맞춰 년도와 달로 저절로 나뉘는 곳. 이미지만 올릴 수 있고, 저절로 지워지지 않아요
// photos/{id} = { k: "2026-12|찍은 때(밀리초, 모르면 올린 때)", u: 올린 사람, at, w 너비, h 높이, t: 목록용 작은 사진, b: 큰 사진 크기 }, photoPics/{같은 id} = { d: 큰 사진 }
// k 하나로 달을 고르고 차례도 정해요 (칸이 하나라 Firestore 색인을 따로 만들지 않아도 돼요)
// 보안 규칙을 게시하기 전에는 읽히지 않아서(ready 가 false) 메뉴 줄도 안 보여요
const PIC = 1280, PIC_MAX = 150000, THUMB = 320, THUMB_MAX = 25000; // 긴 쪽(픽셀)과 저장 크기(바이트). 보안 규칙에는 200000, 30000 까지로 적혀 있어요
const FIRST = "2016-08", PAGE = 30, HANDS = 3; // 이음이 시작한 달, 한 번에 보여 주는 사진, 동시에 올리는 사진
// 폴더째 고르면 텔레그램이 내보낸 폴더의 미리보기 사진과 그림 단추, 스티커는 빼요
const JUNK = f => /_thumb\.\w+$/i.test(f.name) || /\/(css|js|images|stickers|video_files|round_video_messages|voice_messages)\//.test("/" + f.webkitRelativePath);
const KST = 9 * 36e5, thisMonth = () => new Date(Date.now() + KST).toISOString().slice(0, 7);
const name = m => `${m.slice(0, 4)}년 ${Number(m.slice(5))}월`;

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

// root: 갤러리 화면, squeeze: 사진 줄이기(lounge.js), track: 저장이 늦으면 알려 주는 포장, room(b): 사진을 b 바이트 더 받아도 되는지, stored(): 저장 공간을 쓰거나 비웠을 때, changed(): 바깥도 다시 그려야 할 때
export function createAlbum({ F, db, squeeze, swipe, root, esc, track, say, nm, needName, isAdmin, room, stored, changed }) {
  const { doc, collection, query, where, orderBy, limit } = F, PHOTOS = collection(db, "photos"), PICS = collection(db, "photoPics"), commit = track(b => b.commit());
  let me = null, ready = false, on = false, month = "", year = 0, list = null, end = null, turn = 0, view = null, armed = false, busy = "", picks = null, told = "";
  const counts = new Map(), big = new Map(); // 달마다 사진 수, 크게 읽은 사진. picks: 옮기려고 고른 사진들(고르는 중이 아니면 null), told: 올린 결과
  const $ = s => root.querySelector(s), set = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h; } };
  const inMonth = m => [where("k", ">=", m + "|"), where("k", "<", m + "}")]; // "}" 는 "|" 바로 다음 글자
  const can = p => p.u === me || isAdmin(); // 지우고 옮기는 것은 올린 분과 운영자
  const open = m => m >= FIRST && m <= thisMonth(), key = (y, i) => `${y}-${String(i).padStart(2, "0")}`;

  root.innerHTML = `<div class="alt"><h2 id="alT" tabindex="-1">사진갤러리</h2><button type="button" class="pri" data-a="add"></button><input type="file" accept="image/*" multiple hidden><input type="file" webkitdirectory multiple hidden></div>
    <div class="aly"><button type="button" data-a="py" aria-label="앞 년도">‹</button><b aria-live="polite"></b><button type="button" data-a="ny" aria-label="다음 년도">›</button></div>
    <div class="alm" role="group" aria-label="달 고르기"></div>
    <p class="alr" role="status"></p><button type="button" class="ghost ald" data-a="dir">📁 폴더째 올리기</button><div class="alh"><h3 class="aln" aria-live="polite"></h3><button type="button" class="ghost" data-a="pick"></button></div>
    <div class="alv" hidden><span aria-live="polite"></span><select aria-label="옮길 년도"></select><select aria-label="옮길 달"></select><button type="button" class="pri" data-a="move">옮기기</button></div><div class="lgg"></div><button type="button" class="ghost lgm" data-a="more" hidden>사진 더 보기</button>
    <dialog class="lgz" aria-label="사진 크게 보기"><div class="dl"><img alt=""><p class="lgq"></p><div class="row"><button type="button" class="ghost" data-a="prev" aria-label="앞 사진">‹</button><button type="button" class="ghost" data-a="next" aria-label="다음 사진">›</button><button type="button" class="ghost" data-a="del" style="color:var(--acc)"></button><button type="button" class="pri" data-a="shut">닫기</button></div></div></dialog>`;
  const [file, dir] = root.querySelectorAll("[type=file]"), zoom = $(".lgz"), z = s => zoom.querySelector(s);
  swipe?.(zoom, z("[data-a=prev]"), z("[data-a=next]"), z("img"));

  // ----- 읽기: 고른 달의 작은 사진만 30장씩 읽고, 큰 사진은 누를 때 읽어요 -----
  const url = d => URL.createObjectURL(new Blob([d.toUint8Array()], { type: "image/jpeg" }));
  const drop = () => { list?.forEach(p => URL.revokeObjectURL(p.s)); list = end = null; };
  async function load(more) {
    const n = more ? turn : ++turn, m = month; if (!more) drop(); draw();
    try {
      const s = await F.getDocs(query(PHOTOS, ...inMonth(m), orderBy("k", "desc"), ...(more && end ? [F.startAfter(end)] : []), limit(PAGE)));
      if (n !== turn) return;
      const have = new Set(more ? list.map(p => p.id) : []);
      list = [...(more ? list : []), ...s.docs.filter(d => !have.has(d.id)).map(d => { const { u, at, t } = d.data(); return { id: d.id, u, at, k: d.data().k, s: url(t) }; })];
      end = s.size === PAGE ? s.docs[s.size - 1] : null;
    } catch (e) { console.warn(e); if (n !== turn) return; list = list || []; say("사진을 불러오지 못했어요. 잠시 뒤 다시 해 주세요."); }
    draw();
  }
  function count(months) {
    const u = me;
    months.filter(open).forEach(m => F.getCountFromServer(query(PHOTOS, ...inMonth(m))).then(s => { if (me === u) { counts.set(m, s.data().count); draw(); } }, e => console.warn(e)));
  }
  const countYear = () => count(Array.from({ length: 12 }, (_, i) => key(year, i + 1)));
  function go(m) { month = m; picks = null; year = Number(m.slice(0, 4)); load(); }

  // ----- 그리기 -----
  function draw() {
    if (!on) return;
    const now = thisMonth(), n = counts.get(month);
    $("[data-a=add]").textContent = busy || "+ 사진 올리기"; $("[data-a=add]").disabled = $("[data-a=dir]").disabled = !!busy;
    $("[data-a=dir]").hidden = !matchMedia("(pointer:fine)").matches; // 폴더는 컴퓨터에서만 고를 수 있어요
    $(".aly b").textContent = year + "년"; $("[data-a=py]").disabled = year <= Number(FIRST.slice(0, 4)); $("[data-a=ny]").disabled = year >= Number(now.slice(0, 4));
    set($(".alm"), Array.from({ length: 12 }, (_, i) => { const m = key(year, i + 1), c = counts.get(m); return `<button type="button" data-a="m" data-m="${m}" aria-pressed="${m === month}"${open(m) ? "" : " disabled"}>${i + 1}월<small>${c ? c + "장" : "&nbsp;"}</small></button>`; }).join(""));
    $(".aln").textContent = name(month) + (n ? ` · 사진 ${n}장` : "");
    const mine = list?.some(can), pb = $("[data-a=pick]"), v = $(".alv"); $(".alr").textContent = told; $(".alr").hidden = !told;
    pb.hidden = !mine; pb.textContent = picks ? "그만두기" : "골라서 옮기기"; v.hidden = !picks;
    if (picks) { v.firstElementChild.textContent = picks.size ? `${picks.size}장을` : "옮길 사진을 누르세요"; $("[data-a=move]").disabled = !picks.size; }
    set($(".lgg"), !list ? '<p class="empty">불러오는 중…</p>' : list.length ? list.map((p, i) => `<button type="button" data-a="see" data-id="${esc(p.id)}"${picks ? ` aria-pressed="${picks.has(p.id)}"${can(p) ? "" : " disabled"}` : ""} aria-label="${esc(nm(p.u))} 님이 올린 사진 ${i + 1}, ${picks ? "고르기" : "크게 보기"}"><img src="${p.s}" alt=""></button>`).join("") : `<p class="empty">${name(month)} 사진이 아직 없어요. 첫 사진을 올려 보세요!</p>`);
    $("[data-a=more]").hidden = !end;
  }
  const [selY, selM] = root.querySelectorAll(".alv select");
  function startPick() {
    picks = new Set(); told = ""; const opt = (n, t) => `<option value="${n}">${n}${t}</option>`, y0 = Number(FIRST.slice(0, 4)), y1 = Number(thisMonth().slice(0, 4));
    selY.innerHTML = Array.from({ length: y1 - y0 + 1 }, (_, i) => opt(y1 - i, "년")).join(""); selM.innerHTML = Array.from({ length: 12 }, (_, i) => opt(i + 1, "월")).join("");
    selY.value = month.slice(0, 4); selM.value = Number(month.slice(5));
  }
  // 고른 사진을 다른 달로. 달 안의 차례(찍은 때)는 그대로 둬요
  async function move() {
    const to = key(selY.value, selM.value), from = month, l = list.filter(p => picks.has(p.id)), btn = $("[data-a=move]");
    if (to === from) return say("지금 보고 있는 달이에요. 옮길 년도와 달을 골라 주세요.");
    if (!open(to)) return say(`${name(FIRST)}부터 이번 달까지만 옮길 수 있어요.`);
    btn.disabled = true; const u = me;
    try {
      for (let i = 0; i < l.length; i += 400) { const b = F.writeBatch(db); l.slice(i, i + 400).forEach(p => b.update(doc(PHOTOS, p.id), { k: to + p.k.slice(7) })); await commit(b); }
      if (me !== u) return; count([from, to]); if (month === from) go(to); say(`✓ ${l.length}장을 ${name(to)}로 옮겼어요`, true);
    } catch (e) { console.error(e); say("옮기지 못했어요. 잠시 뒤 다시 시도해 주세요."); draw(); }
  }
  function getBig(id) {
    if (!big.has(id)) { big.set(id, F.getDoc(doc(PICS, id)).then(d => { if (!d.exists()) throw new Error("no picture"); return url(d.data().d); })); big.get(id).catch(() => big.delete(id)); }
    return big.get(id);
  }
  function see(id) {
    const i = list?.findIndex(p => p.id === id) ?? -1, p = list?.[i], img = z("img"); if (!p) return;
    view = id; armed = false; img.src = p.s; img.alt = `${nm(p.u)} 님이 올린 사진`; // 큰 사진이 올 때까지 작은 사진을 먼저 보여요
    const d = new Date(p.at?.toMillis?.() ?? Date.now());
    z(".lgq").textContent = `${nm(p.u)} 님이 ${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일에 올림`;
    z("[data-a=prev]").disabled = !i; z("[data-a=next]").disabled = i === list.length - 1;
    z("[data-a=del]").hidden = !can(p); z("[data-a=del]").textContent = "지우기";
    if (!zoom.open) zoom.showModal();
    getBig(id).then(s => { if (view === id) img.src = s; }, e => { console.warn(e); if (view === id) say("큰 사진을 불러오지 못했어요."); });
    if (end && i >= list.length - 3) load(true).then(() => { if (view === id) z("[data-a=next]").disabled = list.at(-1)?.id === id; }); // 끝에 가까워지면 이어서 읽어요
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
    if (done) { stored(); count(l); go(into.has(month) ? month : l[0]); }
    const lines = [
      done && (l.length > 6 ? `${name(l.at(-1))}부터 ${name(l[0])}까지 ${l.length}달에 ${done}장을 넣었어요.` : `${l.map(m => `${name(m)} ${into.get(m)}장`).join(", ")}을 넣었어요.`),
      plain && `찍은 날짜가 없는 ${plain}장은 이번 달에 넣었으니, 다른 때 사진이면 "골라서 옮기기"로 옮겨 주세요.`,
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
    const id = view, m = month, b = F.writeBatch(db), btn = z("[data-a=del]");
    if (!armed) { armed = true; btn.textContent = "정말 지울까요?"; return; } // 한 번 더 눌러야 지워요
    btn.disabled = true; b.delete(doc(PHOTOS, id)); b.delete(doc(PICS, id));
    try {
      await commit(b); if (view === id) zoom.close(); stored(); count([m]);
      if (month === m && list) { const p = list.find(p => p.id === id); if (p) URL.revokeObjectURL(p.s); list = list.filter(p => p.id !== id); }
      draw(); say("✓ 사진을 지웠어요", true);
    } catch (e) { console.error(e); say("지우지 못했어요. 잠시 뒤 다시 시도해 주세요."); } finally { btn.disabled = false; }
  }

  root.addEventListener("click", e => {
    const b = e.target.closest("[data-a]"), k = b?.dataset.a; if (!k) return;
    if (k === "add" || k === "dir") room(0) ? needName(() => (k === "add" ? file : dir).click()) : say("저장 공간이 얼마 남지 않아서 사진은 잠시 쉬어요.");
    if (k === "m") { told = ""; go(b.dataset.m); }
    if (k === "py" || k === "ny") { year += k === "ny" ? 1 : -1; draw(); countYear(); }
    if (k === "more") { b.disabled = true; load(true).finally(() => { b.disabled = false; }); }
    if (k === "see") { const id = b.dataset.id; if (!picks) see(id); else { picks.has(id) ? picks.delete(id) : picks.add(id); draw(); root.querySelector(`[data-id="${id}"]`)?.focus({ preventScroll: true }); } }
    if (k === "pick") { if (picks) picks = null; else startPick(); draw(); }
    if (k === "move") move();
    if (k === "prev" || k === "next") step(k === "next" ? 1 : -1);
    if (k === "del") remove();
    if (k === "shut") zoom.close();
  });

  return {
    ready: () => ready, busy: () => !!busy,
    // 사진이 있는 가장 새 달부터 보여 줘요
    start(u) {
      me = u;
      F.getDocs(query(PHOTOS, orderBy("k", "desc"), limit(1))).then(s => { if (me !== u) return; ready = true; month = s.empty ? thisMonth() : s.docs[0].data().k.slice(0, 7); year = Number(month.slice(0, 4)); changed(); }, e => console.warn(e));
    },
    stop() { turn++; drop(); big.forEach(p => p.then(URL.revokeObjectURL, () => {})); big.clear(); counts.clear(); if (zoom.open) zoom.close(); me = null; ready = on = false; busy = told = ""; picks = null; set($(".lgg"), ""); root.hidden = true; },
    open(v) { const first = v && !on; on = v; root.hidden = !v; if (!v) told = ""; if (first) { go(month); countYear(); } else draw(); },
    // 저장 공간(바이트). 작은 사진은 한 장에 20KB 로 어림해요
    bytes: async () => { if (!ready) return 0; const s = (await F.getAggregateFromServer(PHOTOS, { b: F.sum("b"), n: F.count() })).data(); return s.b + s.n * 20000; }
  };
}
