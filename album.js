// 사진갤러리 (index.html 이 불러요): 년도와 달마다 사진을 모아 두는 곳. 이미지만 올릴 수 있고, 저절로 지워지지 않아요
// photos/{id} = { k: "2026-12|올린 때(밀리초)", u: 올린 사람, at, w 너비, h 높이, t: 목록용 작은 사진, b: 큰 사진 크기 }, photoPics/{같은 id} = { d: 큰 사진 }
// k 하나로 달을 고르고 차례도 정해요 (칸이 하나라 Firestore 색인을 따로 만들지 않아도 돼요)
// 보안 규칙을 게시하기 전에는 읽히지 않아서(ready 가 false) 메뉴 줄도 안 보여요
const PIC = 1280, PIC_MAX = 150000, THUMB = 320, THUMB_MAX = 25000; // 긴 쪽(픽셀)과 저장 크기(바이트). 보안 규칙에는 200000, 30000 까지로 적혀 있어요
const FIRST = "2016-08", PAGE = 30, ONCE = 100; // 이음이 시작한 달, 한 번에 보여 주는 사진, 한 번에 올리는 사진
const KST = 9 * 36e5, thisMonth = () => new Date(Date.now() + KST).toISOString().slice(0, 7);
const name = m => `${m.slice(0, 4)}년 ${Number(m.slice(5))}월`;

// root: 갤러리 화면, squeeze: 사진 줄이기(lounge.js), track: 저장이 늦으면 알려 주는 포장, room(): 사진을 더 받아도 되는지, stored(): 저장 공간을 쓰거나 비웠을 때, changed(): 바깥도 다시 그려야 할 때
export function createAlbum({ F, db, squeeze, swipe, root, esc, track, say, nm, needName, isAdmin, room, stored, changed }) {
  const { doc, collection, query, where, orderBy, limit } = F, PHOTOS = collection(db, "photos"), PICS = collection(db, "photoPics"), commit = track(b => b.commit());
  let me = null, ready = false, on = false, month = "", year = 0, list = null, end = null, turn = 0, view = null, armed = false, busy = "";
  const counts = new Map(), big = new Map(); // 달마다 사진 수, 크게 읽은 사진
  const $ = s => root.querySelector(s), set = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h; } };
  const inMonth = m => [where("k", ">=", m + "|"), where("k", "<", m + "}")]; // "}" 는 "|" 바로 다음 글자
  const open = m => m >= FIRST && m <= thisMonth(), key = (y, i) => `${y}-${String(i).padStart(2, "0")}`;

  root.innerHTML = `<div class="alt"><h2 id="alT" tabindex="-1">사진갤러리</h2><button type="button" class="pri" data-a="add"></button><input type="file" accept="image/*" multiple hidden></div>
    <div class="aly"><button type="button" data-a="py" aria-label="앞 년도">‹</button><b aria-live="polite"></b><button type="button" data-a="ny" aria-label="다음 년도">›</button></div>
    <div class="alm" role="group" aria-label="달 고르기"></div>
    <h3 class="aln" aria-live="polite"></h3><div class="lgg"></div><button type="button" class="ghost lgm" data-a="more" hidden>사진 더 보기</button>
    <dialog class="lgz" aria-label="사진 크게 보기"><div class="dl"><img alt=""><p class="lgq"></p><div class="row"><button type="button" class="ghost" data-a="prev" aria-label="앞 사진">‹</button><button type="button" class="ghost" data-a="next" aria-label="다음 사진">›</button><button type="button" class="ghost" data-a="del" style="color:var(--acc)"></button><button type="button" class="pri" data-a="shut">닫기</button></div></div></dialog>`;
  const file = $("[type=file]"), zoom = $(".lgz"), z = s => zoom.querySelector(s);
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
      list = [...(more ? list : []), ...s.docs.filter(d => !have.has(d.id)).map(d => { const { u, at, t } = d.data(); return { id: d.id, u, at, s: url(t) }; })];
      end = s.size === PAGE ? s.docs[s.size - 1] : null;
    } catch (e) { console.warn(e); if (n !== turn) return; list = list || []; say("사진을 불러오지 못했어요. 잠시 뒤 다시 해 주세요."); }
    draw();
  }
  function count(months) {
    const u = me;
    months.filter(open).forEach(m => F.getCountFromServer(query(PHOTOS, ...inMonth(m))).then(s => { if (me === u) { counts.set(m, s.data().count); draw(); } }, e => console.warn(e)));
  }
  const countYear = () => count(Array.from({ length: 12 }, (_, i) => key(year, i + 1)));
  function go(m) { month = m; year = Number(m.slice(0, 4)); load(); }

  // ----- 그리기 -----
  function draw() {
    if (!on) return;
    const now = thisMonth(), n = counts.get(month);
    $("[data-a=add]").textContent = busy || `+ ${Number(month.slice(5))}월 사진 올리기`; $("[data-a=add]").disabled = !!busy;
    $(".aly b").textContent = year + "년"; $("[data-a=py]").disabled = year <= Number(FIRST.slice(0, 4)); $("[data-a=ny]").disabled = year >= Number(now.slice(0, 4));
    set($(".alm"), Array.from({ length: 12 }, (_, i) => { const m = key(year, i + 1), c = counts.get(m); return `<button type="button" data-a="m" data-m="${m}" aria-pressed="${m === month}"${open(m) ? "" : " disabled"}>${i + 1}월<small>${c ? c + "장" : "&nbsp;"}</small></button>`; }).join(""));
    $(".aln").textContent = name(month) + (n ? ` · 사진 ${n}장` : "");
    set($(".lgg"), !list ? '<p class="empty">불러오는 중…</p>' : list.length ? list.map((p, i) => `<button type="button" data-a="see" data-id="${esc(p.id)}" aria-label="${esc(nm(p.u))} 님이 올린 사진 ${i + 1}, 크게 보기"><img src="${p.s}" alt=""></button>`).join("") : `<p class="empty">${name(month)} 사진이 아직 없어요. 첫 사진을 올려 보세요!</p>`);
    $("[data-a=more]").hidden = !end;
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
    z("[data-a=del]").hidden = p.u !== me && !isAdmin(); z("[data-a=del]").textContent = "지우기";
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
  file.onchange = async () => {
    const all = [...file.files], fs = all.filter(f => !/^video\//.test(f.type)).slice(0, ONCE), m = month, u = me, t0 = Date.now(); file.value = "";
    const movies = all.filter(f => /^video\//.test(f.type)).length, over = all.length - movies - fs.length; let done = 0, bad = 0, lost = 0;
    for (const [i, f] of fs.entries()) {
      busy = `${i + 1}/${fs.length}장 올리는 중…`; draw(); let p;
      try { p = await shrink(f); } catch (e) { console.warn(e); bad++; continue; }
      if (me !== u) break;
      const id = doc(PHOTOS).id, b = F.writeBatch(db);
      b.set(doc(PICS, id), { d: F.Bytes.fromUint8Array(p[0].d) });
      b.set(doc(PHOTOS, id), { k: `${m}|${t0 + fs.length - i}`, u, at: F.serverTimestamp(), w: p[0].w, h: p[0].h, t: F.Bytes.fromUint8Array(p[1].d), b: p[0].d.length }); // 고른 차례대로 보이게
      try { await commit(b); done++; } catch (e) { console.error(e); lost = fs.length - i; break; }
    }
    busy = ""; if (me !== u) return;
    if (done) { stored(); count([m]); if (month === m) load(); }
    draw();
    const no = [movies && `동영상 ${movies}개는 올릴 수 없어요`, bad && `${bad}장은 열 수 없는 사진이에요`, over && `한 번에 ${ONCE}장까지라 ${over}장은 남았어요`, lost && `${lost}장은 저장하지 못했어요. 잠시 뒤 다시 올려 주세요`].filter(Boolean).join(". ");
    if (no) say((done ? `${done}장을 올렸어요. ` : "") + no + (/요$/.test(no) ? "." : "")); else if (done) say(`✓ ${name(m)}에 사진 ${done}장을 올렸어요`, true);
  };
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
    if (k === "add") room() ? needName(() => file.click()) : say("저장 공간이 얼마 남지 않아서 사진은 잠시 쉬어요.");
    if (k === "m") go(b.dataset.m);
    if (k === "py" || k === "ny") { year += k === "ny" ? 1 : -1; draw(); countYear(); }
    if (k === "more") { b.disabled = true; load(true).finally(() => { b.disabled = false; }); }
    if (k === "see") see(b.dataset.id);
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
    stop() { turn++; drop(); big.forEach(p => p.then(URL.revokeObjectURL, () => {})); big.clear(); counts.clear(); if (zoom.open) zoom.close(); me = null; ready = on = false; busy = ""; set($(".lgg"), ""); root.hidden = true; },
    open(v) { const first = v && !on; on = v; root.hidden = !v; if (first) { go(month); countYear(); } else draw(); },
    // 저장 공간(바이트). 작은 사진은 한 장에 20KB 로 어림해요
    bytes: async () => { if (!ready) return 0; const s = (await F.getAggregateFromServer(PHOTOS, { b: F.sum("b"), n: F.count() })).data(); return s.b + s.n * 20000; }
  };
}
