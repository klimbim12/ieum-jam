// 오늘의 무대: "공연순서 전체화면"에서 한 팀씩 크게 보기 (index.html 이 불러요)
// 진행자용: 팀을 누르면 팀 배경과 곡, 무대에 서는 분들이 크게 나오고 이전·다음으로 넘겨요. 오른쪽 끝에서 쓸면 나만 보는 대본, 왼쪽 끝에서 쓸면 진행자들이 함께 쓰는 대본이 나와요 (함께 쓰는 대본은 진행자가 두 명 이상일 때만)
// 관객용: 공연 날부터 팀마다, 또는 공연 전체로 후기를 써요. 후기는 무대 뒤 수다에 해시태그(#102회오픈마이크 #한새)를 붙여 올려요
// hosts/{회원} = { at }: 진행자. 운영자가 관리자 화면에서 더하고 빼요. 운영자와 진행자만 읽어요
// hostNotes/{회원} = { n: { "2027-01": { 팀 이름이나 곡 id: 글 } }, at }: 나만 보는 대본. 진행자 본인만 읽고 써요. 운영자도, 다른 진행자도 못 읽어요
// hostNotes/together: 함께 쓰는 대본. 모양은 같고 진행자들만 읽고 써요
// 보안 규칙을 게시하기 전에는 진행자가 없으니 진행자용이 안 보여요
const NOTE = 2000, SAY = 900; // 대본과 후기의 가장 긴 길이

// 둘이 같은 칸을 함께 쓸 때 서로의 글을 지우지 않게 합쳐요. b 는 고치기 전, l 은 내 글, r 은 다른 분이 저장한 글
export function merge(b, l, r) {
  if (l === r || r === b) return l; if (l === b) return r;
  const cut = x => { let p = 0, q = 0; const n = Math.min(b.length, x.length); while (p < n && b[p] === x[p]) p++; while (q < n - p && b[b.length - 1 - q] === x[x.length - 1 - q]) q++; return [p, b.length - q, x.slice(p, x.length - q)]; };
  const L = cut(l), R = cut(r), [A, B] = L[0] <= R[0] ? [L, R] : [R, L];
  return A[1] <= B[0] ? b.slice(0, A[0]) + A[2] + b.slice(A[1], B[0]) + B[2] + b.slice(B[1]) : l + (R[2].trim() ? "\n" + R[2] : "");
}

// 한 팀이 크게 선 무대. pics 의 넷째 값은 아직 빈 파트라는 표시예요. 1부 팀 카드와 2부 곡 카드의 그림을 누르면 나오는 창(index.html #teamBig)도 이것을 써요
export function stageOf(r, esc) {
  const n = r.pics.length, wide = innerWidth > innerHeight * 1.1, m = wide ? 10 : 5, k = Math.ceil(n / Math.ceil(n / m)) || 1; // 한 줄에 다 못 서면 줄마다 고르게
  return `<div class="lvt"><h2 class="${[...r.name].length > 6 ? "lg" : ""}${[...r.name].length > 14 ? " xl" : ""}" tabindex="-1">${esc(r.name)}</h2>${r.lines.map(l => `<p>${l}</p>`).join("")}</div><div class="lvm"></div>${n ? `<div class="lvp" style="--k:${k};--r:${Math.ceil(n / k)}">${r.pics.map(([p, m, my, open]) => `<i>${m ? `<b${my ? ' class="me"' : open ? ' class="op"' : ""}>${esc(m)}</b>` : ""}${p}</i>`).join("")}</div>` : ""}`;
}
export const stageBg = (r, esc) => r.bg ? ` style="--bg2:${esc(r.bg.replace(/"/g, "'"))}"` : "";

// rows(): 지금 부의 순서 [{ key, name, lines: [곡 줄 html], play: [줄마다 음악 틀기 단추 html](시락만), pics: [[그림, 별명, 나인지]], bg }], tuneNow(): 지금 나오는 음악의 단추 html, held(): 공연 날이 됐는지, from(): 공연 날 0시(밀리초), draw(): 바깥 목록 다시 그리기
export function createLive({ F, db, root, esc, track, rows, part, month, round, held, from, nm, lounge, mn, needName, draw, tuneNow }) {
  const { doc, onSnapshot, serverTimestamp } = F, save = track(F.setDoc);
  let me = null, host = false, aud = false, key = null, open = "", saveT, state = "", unHost, unAll, mates = [], last = "";
  const drafts = {}; let revs = null, revFor = "", sending = false, msg = "";
  const $ = s => root.querySelector(s), ALL = "*";

  // ----- 대본: me 는 나만 보는 대본(오른쪽), us 는 함께 쓰는 대본(왼쪽) -----
  const S = { me: { notes: {}, edits: {} }, us: { notes: {}, edits: {} } }, SIDES = ["me", "us"], dir = w => w === "me" ? 1 : -1;
  const noteOf = (w, k) => S[w].edits[month()]?.[k] ?? S[w].notes[month()]?.[k] ?? "", dirty = w => Object.keys(S[w].edits).length > 0;
  const T = w => $(`textarea[data-w=${w}]`);
  function flush() {
    clearTimeout(saveT); if (!me) return;
    for (const w of SIDES) {
      const s = S[w], e = s.edits; if (!s.un || !dirty(w)) continue;
      const n = {}; s.edits = {};
      for (const m in e) { n[m] = {}; s.notes[m] = { ...s.notes[m] }; for (const k in e[m]) { const x = e[m][k], on = !!x.trim(); n[m][k] = on ? x : F.deleteField(); if (on) s.notes[m][k] = x; else delete s.notes[m][k]; } }
      say("저장하는 중");
      save(doc(db, "hostNotes", w === "me" ? me : "together"), { n, at: serverTimestamp() }, { merge: true }).then(() => { if (!dirty(w)) say("저장됐어요"); }, er => {
        console.error(er); if (!s.un) return; for (const m in e) s.edits[m] = { ...e[m], ...s.edits[m] }; say("저장하지 못했어요. 인터넷 연결을 확인해 주세요"); }); // 못 저장한 글은 남겨 두고 다음에 다시 저장해요
    }
  }
  const say = t => { state = t; root.querySelectorAll(".lvs").forEach(s => s.textContent = t); };
  function got(w, n) { // 다른 기기나 다른 진행자가 저장한 글이 왔어요
    const s = S[w], m = month(), was = s.notes[m]?.[key] ?? "";
    for (const a in s.edits) for (const k in s.edits[a]) s.edits[a][k] = merge(s.notes[a]?.[k] ?? "", s.edits[a][k], n[a]?.[k] ?? "");
    s.notes = n; const t = T(w);
    if (t && t === document.activeElement && was !== (n[m]?.[key] ?? "") && t.value !== noteOf(w, key)) { // 쓰고 있던 자리를 지켜요
      const o = t.value, v = noteOf(w, key), c = t.selectionStart; let p = 0; while (p < c && o[p] === v[p]) p++;
      t.value = v; const q = p < c ? Math.max(p, c + v.length - o.length) : c; t.setSelectionRange(q, q);
    }
    paint(); draw();
  }
  const listen = w => { S[w].un ||= onSnapshot(doc(db, "hostNotes", w === "me" ? me : "together"), d => got(w, d.data()?.n || {}), e => { console.warn(e); S[w].un = null; }); };
  const unlisten = w => { S[w].un?.(); S[w] = { notes: {}, edits: {} }; if (open === w) open = ""; };
  function start(u) {
    me = u;
    unHost = onSnapshot(doc(db, "hosts", u), d => {
      const was = host; host = d.exists(); if (was === host) return;
      if (host) {
        listen("me");
        unAll = onSnapshot(F.collection(db, "hosts"), s => { mates = s.docs.map(x => x.id).filter(x => x !== me); if (mates.length) listen("us"); else { flush(); unlisten("us"); } paint(true); draw(); }, e => console.warn(e));
      } else { drop(); if (!aud) key = null; }
      paint(true); draw();
    }, () => { unHost = null; });
  }
  function drop() { flush(); unAll?.(); unAll = null; mates = []; SIDES.forEach(unlisten); }
  function stop() { drop(); unHost?.(); unHost = null; me = null; host = aud = false; revs = null; revFor = ""; for (const k in drafts) delete drafts[k]; close(); }

  // ----- 후기 -----
  const tag = s => { const t = s.replace(/[^\p{L}\p{N}_]+/gu, "").slice(0, 28); return "#" + (/^\d*$/.test(t) ? "곡" + t : t); };
  const evTag = () => `#${round()}회오픈마이크`, dkey = () => month() + "|" + part() + "|" + key;
  async function loadRevs() {
    const m = month(), t = evTag(), u = me; if (revFor !== m) { revs = null; revFor = m; }
    try { const l = (await lounge().since(from())).filter(p => lounge().tagged(p.x, t)); if (me === u && month() === m) { revs = l; paint(); } } catch (e) { console.warn(e); }
  }
  // 글 끝에 붙인 해시태그 줄은 떼고 보여요
  const body = x => x.replace(/\n+#[^\n]*$/, "");
  const revsOf = r => (revs || []).filter(p => !r || lounge().tagged(p.x, tag(r.name).toLowerCase()));
  function send() {
    const b = $("#lvR"), k = dkey(), x = (drafts[k] || "").trim(); if (sending) return;
    if (!x) { msg = "후기를 먼저 적어 주세요."; paint(true); return $("#lvR").focus(); }
    const r = now(), all = key === ALL; if (!all && !r) return;
    needName(async () => {
      sending = true; msg = ""; paint(true);
      try { await lounge().write(`${x}\n\n${evTag()}${all ? "" : " " + tag(r.name)}`); if ((drafts[k] || "").trim() === x) delete drafts[k]; msg = "✓ 후기를 남겼어요"; await loadRevs(); }
      catch (e) { console.error(e); msg = "남기지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요."; }
      sending = false; paint(true);
    });
  }

  // ----- 화면 -----
  const now = () => rows().find(r => r.key === key);
  const can = () => !!me && (host && !aud || held() && !!lounge()?.ready()); // 목록에서 팀을 누를 수 있는지
  // solo: 진행자용. 낭송마다 음악 단추를 붙이고, 음악이 나오는 채로 다른 팀으로 넘겼으면 거기서도 멈출 수 있게 해요
  const stage = r => stageOf(r, esc), solo = r => { const t = r.play ? "" : tuneNow(), l = r.lines.map((x, i) => x + (r.play?.[i] || "")); return stage({ ...r, lines: t ? [...l, t] : l }); }, bg = r => stageBg(r, esc);
  const HEAD = { me: ["내 대본", "나만 볼 수 있어요", "소개할 말이나 챙길 것을 적어요. 나만 볼 수 있어요."], us: ["함께 대본", "", "진행자들이 함께 쓰는 대본이에요. 누가 어떤 말을 할지 적어 보세요."] };
  function drawer(w, r) {
    const on = open === w, [t, sub, ph] = HEAD[w];
    return `<aside class="lvd ${w}${on ? " on" : open ? " dim" : ""}" data-w="${w}"><button type="button" class="lvg" aria-expanded="${on}" aria-label="${t} ${on ? "숨기기" : "보기"}"><span>${t}<i${noteOf(w, key) ? "" : " hidden"}></i></span></button><div class="lvo"${on ? "" : " inert"}><div><strong>${esc(r.name)}</strong><button type="button" data-v="hide">숨기기</button></div><small>${t} · ${w === "us" ? esc(mates.map(nm).join(", ")) + " 님과 함께 써요" : sub}</small><textarea data-w="${w}" maxlength="${NOTE}" aria-label="${esc(r.name)} ${t}" placeholder="${ph}"></textarea><small class="lvs" role="status"></small></div></aside>`;
  }
  // html 이 그대로면 다시 그리지 않고, 쓰는 중인 칸은 건드리지 않아요
  function paint(force) {
    root.hidden = !key; root.parentElement.classList.toggle("big", !!key);
    if (!key) { last = ""; root.textContent = ""; return; }
    const l = rows(), i = l.findIndex(r => r.key === key), r = l[i];
    if (!r && key !== ALL || aud && !held()) { key = null; paint(); return draw(); } // 그사이 순서에서 빠졌어요
    let h;
    if (aud) {
      const t = r ? r.name : "공연 전체", list = revsOf(r);
      h = `<div class="lva">${r ? `<div class="lvst"${bg(r)}><div class="lvb"><span></span><button type="button" data-v="list">전체 순서</button></div>${stage(r)}</div>` : `<div class="lvb"><span></span><button type="button" data-v="list">전체 순서</button></div>`}
        <form class="lvw"><h2${r ? "" : ' tabindex="-1"'}>${esc(t)} 후기</h2><textarea id="lvR" maxlength="${SAY}" aria-label="${esc(t)} 후기" placeholder="좋았던 순간이나 전하고 싶은 말을 적어 주세요"></textarea><p class="lve" role="status">${esc(msg)}</p><button class="lvn"${sending ? " disabled" : ""}>${sending ? "남기는 중…" : "후기 남기기"}</button><p class="lvh">남긴 후기는 ${esc(mn("l"))}에도 올라가서 모두 함께 봐요.</p></form>
        <div class="lvl">${list.map(p => `<article><b>${esc(nm(p.u))}</b><p>${esc(body(p.x))}</p></article>`).join("")}</div></div>`;
    } else {
      const p = l[i - 1], n = l[i + 1];
      h = `<div class="lvst"${bg(r)}><div class="lvb"><span>${i + 1} / ${l.length}</span><button type="button" data-v="list">전체 순서</button></div>${solo(r)}
        ${SIDES.filter(w => w === "me" || mates.length).map(w => drawer(w, r)).join("")}</div>
        <div class="lvf"><button type="button" class="lvq" data-to="${p ? esc(p.key) : ""}"${p ? "" : " disabled"}>이전</button><button type="button" class="lvn" ${n ? `data-to="${esc(n.key)}"` : 'data-v="list"'}>${n ? `<span>다음: ${esc(n.name)}</span><small>${n.lines.join(", ")}</small>` : "마지막 순서예요<small>전체 순서 보기</small>"}</button></div>`;
    }
    const box = root.contains(document.activeElement) && document.activeElement.matches("textarea");
    if (h !== last && (force || !box)) { const y = root.scrollTop; root.innerHTML = last = h; root.scrollTop = y; }
    const R = $("#lvR");
    for (const w of SIDES) { const N = T(w); if (N && N !== document.activeElement) N.value = noteOf(w, key); if (N) dot(w); }
    root.querySelectorAll(".lvs").forEach(x => x.textContent = state);
    if (R && R !== document.activeElement) R.value = drafts[dkey()] || "";
  }
  function go(k) { flush(); key = k; msg = state = ""; paint(true); root.scrollTop = 0; if (aud) loadRevs(); (aud ? $("h2") : $(".lvn"))?.focus({ preventScroll: true }); }
  function back() { const k = key; close(); draw(); return k; }
  function close() { flush(); key = null; msg = state = ""; g = null; paint(); }
  const dot = w => { $(`.lvd.${w} .lvg i`).hidden = !noteOf(w, key).trim(); };
  function slide(v) { // 대본을 꺼내고 숨겨요. v 는 꺼낼 쪽, 빈 글이면 모두 숨기기. 다시 그리지 않아서 부드럽게 움직여요
    open = v;
    for (const w of SIDES) {
      const d = $(".lvd." + w), on = v === w; if (!d) continue;
      const b = d.querySelector(".lvg"), t = T(w);
      d.style.transform = ""; d.classList.remove("drag"); d.classList.toggle("on", on); d.classList.toggle("dim", !!v && !on);
      if (!on && document.activeElement === t) t.blur(); d.querySelector(".lvo").inert = !on;
      b.setAttribute("aria-expanded", on); b.setAttribute("aria-label", `${HEAD[w][0]} ${on ? "숨기기" : "보기"}`); dot(w);
    }
    if (!v) flush();
    last = ""; // 다음에 그릴 때는 지금 모습으로
  }

  root.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.classList.contains("lvg")) { const w = b.parentElement.dataset.w; if (!moved) slide(open === w ? "" : w); }
    else if (b.dataset.v === "hide") { const w = open; slide(""); $(`.lvd.${w} .lvg`)?.focus(); }
    else if (b.dataset.v === "list") back();
    else if (b.dataset.to) go(b.dataset.to);
  });
  root.addEventListener("submit", e => { e.preventDefault(); send(); });
  root.addEventListener("input", e => {
    if (e.target.id === "lvR") drafts[dkey()] = e.target.value;
    const w = e.target.dataset.w; if (w) { (S[w].edits[month()] ??= {})[key] = e.target.value; clearTimeout(saveT); saveT = setTimeout(flush, 900); }
  });
  root.addEventListener("focusout", e => { if (e.target.dataset.w) flush(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) flush(); });
  addEventListener("pagehide", flush);
  addEventListener("resize", () => { if (key) paint(); });
  addEventListener("keydown", e => { // 컴퓨터의 화살표 키와 발표용 리모컨
    if (!key || aud || e.target.matches?.("textarea") || document.querySelector("dialog[open]")) return;
    const d = ["ArrowRight", "PageDown"].includes(e.key) ? 1 : ["ArrowLeft", "PageUp"].includes(e.key) ? -1 : 0; if (!d) return;
    e.preventDefault(); const l = rows(), n = l[l.findIndex(r => r.key === key) + d]; if (n) go(n.key);
  });

  // ----- 쓸기: 화면 끝이나 손잡이에서 안쪽으로 쓸면 대본이 나오고, 열린 대본을 바깥쪽으로 쓸면 숨어요. 마우스는 손잡이만 끌어요 -----
  let g = null, moved = false;
  // 아이폰이 화면 끝 쓸기를 "이전 화면"으로 알아듣지 않게 해요. 단추와 글칸은 그대로 눌려요
  root.addEventListener("touchstart", e => { const x = e.touches[0].clientX; if (!aud && (x < 28 || x > innerWidth - 28) && e.cancelable && e.target.closest(".lvst") && !e.target.closest("button,textarea")) e.preventDefault(); }, { passive: false });
  root.addEventListener("pointerdown", e => {
    moved = false; g = null; const st = e.target.closest(".lvst"); if (aud || !st || !e.isPrimary || e.target.closest("[data-v]")) return;
    const hd = e.target.closest(".lvg"), q = st.getBoundingClientRect(); if (!hd && e.pointerType === "mouse") return;
    const w = e.target.closest(".lvd")?.dataset.w || (open ? "" : q.right - e.clientX < 72 ? "me" : e.clientX - q.left < 72 ? "us" : ""), d = w && $(".lvd." + w); if (!d) return;
    g = { x: e.clientX, y: e.clientY, w: d.offsetWidth, o: open === w, s: w, id: e.pointerId, t: e.timeStamp, d, hd, on: false };
  });
  document.addEventListener("pointermove", e => {
    if (!g || e.pointerId !== g.id) return;
    const x = (e.clientX - g.x) * dir(g.s), y = e.clientY - g.y;
    if (!g.on) {
      if (Math.abs(x) < 8 && Math.abs(y) < 8) return;
      if (Math.abs(y) > Math.abs(x)) { g = null; return; }
      g.on = moved = true; g.d.classList.add("drag"); g.hd?.setPointerCapture(g.id);
    }
    g.dx = x; g.p = Math.max(0, Math.min(g.w, (g.o ? 0 : g.w) + x)); g.d.style.transform = `translateX(${g.p * dir(g.s)}px)`;
  });
  const done = e => { if (!g || e.pointerId !== g.id) return; const q = g; g = null; if (q.on) slide((Math.abs(q.dx) / (e.timeStamp - q.t) > .35 ? q.dx < 0 : q.p < q.w / 2) ? q.s : ""); };
  document.addEventListener("pointerup", done); document.addEventListener("pointercancel", done);

  return {
    start, stop, close, paint, go, can, ALL, isHost: () => host, aud: () => aud, shown: () => !!key, noted: k => host && !aud && SIDES.some(w => noteOf(w, k).trim()),
    role(a) { aud = a; if (key) close(); draw(); }, // 진행자용과 관객용 바꾸기. 진행자가 아니면 늘 관객용
    opened(a) { aud = a || !host; }
  };
}
