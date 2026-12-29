// 관리자 모드: 메뉴 고치기와 새 소식 칸 고치기(makeEditor). 새 소식은 months/news { news: { o, t, h } }
// 메뉴 고치기: 운영자가 관리자 모드에서 정한 메뉴의 순서, 이름, 숨기기를 모든 회원의 메뉴에 입혀요.
// 처음 메뉴는 index.html 의 .mnb 그대로예요. 줄마다 이름표가 있어요: data-k, 없으면 data-mn, 그것도 없으면 id
// 저장: months/menu { menu: { o: 순서(묶음 안의 줄은 앞에 ">"), t: { 이름표: 바꾼 이름 }, h: [숨긴 줄] } }. months 는 운영자만 쓰고 회원은 읽는 자리라 여기에 둬요
// 나중에 코드에 새 줄을 더하면, 저장해 둔 순서에 없어도 처음 메뉴에서 바로 앞이던 줄 다음에 저절로 나와요
export const NAME_MAX = 16;
const isStr = x => typeof x === "string";

// 처음 메뉴 def [{ k, group, up 들어 있는 묶음 }] 에 저장한 것을 입혀요. 모르는 줄은 버리고, 빠진 줄은 제자리에 넣어요
export function merge(def, saved) {
  const by = Object.fromEntries(def.map(r => [r.k, r])), out = [], seen = new Set(); let g = null;
  for (const x of Array.isArray(saved?.o) ? saved.o : []) {
    if (!isStr(x)) continue; const sub = x[0] === ">", k = sub ? x.slice(1) : x, d = Object.hasOwn(by, k) && by[k];
    if (!d) { if (!sub) g = null; continue; } // 없어진 묶음에 있던 줄은 앞 묶음에 붙지 않고 밖으로 나와요
    if (seen.has(k)) continue; seen.add(k);
    if (d.group) g = k; else if (!sub) g = null;
    out.push({ k, group: d.group, up: d.group ? null : g });
  }
  def.forEach((d, i) => {
    if (seen.has(d.k)) return; seen.add(d.k);
    const p = def[i - 1]; let at = p ? out.findIndex(r => r.k === p.k) : -1, up = null;
    if (d.up) { if (p && (p.k === d.up || out[at].up === d.up)) up = d.up; else { at = last(out, d.up); up = d.up; } }
    else if (at >= 0) at = last(out, out[at].up || p.k);
    out.splice(at + 1, 0, { k: d.k, group: d.group, up });
  });
  return out;
}
// 이 줄(묶음이면 그 안의 마지막 줄)이 있는 자리
const last = (rows, k) => rows.findLastIndex(r => r.k === k || r.up === k);
export const pack = rows => rows.map(r => (r.up ? ">" : "") + r.k);

// 한 칸 위(-1)나 아래(1)로. 묶음은 통째로 움직이고, 줄은 묶음을 만나면 그 안으로 들어가고 끝에서는 밖으로 나와요
export function step(rows, k, by) {
  const i = rows.findIndex(r => r.k === k), me = rows[i], out = rows.slice();
  if (me.group) {
    const end = last(rows, k), block = rows.slice(i, end + 1), rest = rows.filter(r => !block.includes(r));
    if (by < 0) { if (!i) return rows; const p = rows[i - 1]; rest.splice(rest.findIndex(r => r.k === (p.up || p.k)), 0, ...block); return rest; }
    const n = rows[end + 1]; if (!n) return rows; rest.splice(last(rest, n.k) + 1, 0, ...block); return rest;
  }
  const n = rows[i + by];
  if (me.up) {
    if (n && (n.up === me.up)) { out[i] = n; out[i + by] = me; return out; }
    if (by > 0) { out[i] = { ...me, up: null }; return out; }
    out[i] = n; out[i - 1] = { ...me, up: null }; return out;
  }
  if (!n) return rows;
  if (by < 0) { if (n.up || n.group) { out[i] = { ...me, up: n.up || n.k }; return out; } }
  else if (n.group) { out[i] = n; out[i + 1] = { ...me, up: n.k }; return out; }
  out[i] = n; out[i + by] = me; return out;
}
// 끌어서 놓기: to 줄의 위(after 거짓)나 아래에. 묶음은 다른 묶음 안에 못 들어가고 그 앞이나 뒤에 놓여요
export function drop(rows, k, to, after) {
  const me = rows.find(r => r.k === k), t = rows.find(r => r.k === to);
  if (!me || !t || to === k || t.up === k) return rows;
  const block = rows.filter(r => r.k === k || r.up === k), rest = rows.filter(r => !block.includes(r));
  if (me.group) { const top = t.up || t.k; rest.splice(after ? last(rest, top) + 1 : rest.findIndex(r => r.k === top), 0, ...block); return rest; }
  rest.splice(rest.indexOf(t) + (after ? 1 : 0), 0, { ...me, up: t.group ? (after ? t.k : null) : t.up }); return rest;
}

// 이름과 숨기기를 저장한 것에서 읽어요
const pick = (c, k, first) => { const t = c?.t; return t && typeof t === "object" && Object.hasOwn(t, k) && isStr(t[k]) && t[k].trim().slice(0, NAME_MAX) || first; }, hid = (c, k) => Array.isArray(c?.h) && c.h.includes(k);
// 새 소식 칸처럼 묶음이 없는 목록에 저장한 것을 입혀요. def [{ k, keep }], names { k: 처음 이름 } → 보일 차례대로 [k, 이름]. keep 은 숨길 수 없는 칸
export const arrange = (def, names, c) => merge(def, c).filter(r => def.find(d => d.k === r.k).keep || !hid(c, r.k)).map(r => [r.k, pick(c, r.k, names[r.k])]);

// nav 메뉴, box 관리자 모드의 목록, save(값 또는 null) 저장, esc
export function makeMenu({ nav, box, note, save, esc, tell, fail }) {
  const key = e => e.dataset.k || e.dataset.mn || e.id, label = e => [...e.childNodes].find(c => c.nodeType === 3 && c.data.trim());
  const el = {}, name0 = {}, def = [], head = {};
  const adm = nav.querySelector("#admBtn").closest(".mng"), plain = new Set();
  nav.querySelectorAll(".mng").forEach(s => {
    if (s === adm) return; let g = null;
    s.querySelectorAll(":scope>h3>.mnf,:scope>button,:scope>a").forEach(b => {
      const k = key(b); el[k] = b; name0[k] = label(b).data.trim();
      if (b.matches(".mnf")) { g = k; head[k] = s; def.push({ k, group: true, up: null }); if (!("in" in s.dataset)) plain.add(k); }
      else def.push({ k, group: false, up: g });
    });
  });
  const nameOf = (c, k) => pick(c, k, name0[k]);
  let cur = null; // 메뉴에 입혀 둔 것(글로 바꿔 견줘요)

  function paint(c) {
    const s = JSON.stringify(c || null); if (s === cur) return; cur = s;
    let sec = null; nav.querySelectorAll(".mng").forEach(x => { if (x !== adm && !Object.values(head).includes(x)) x.remove(); });
    for (const r of merge(def, c)) {
      const b = el[r.k], put = sect => { if (sect !== adm) adm.before(sect); };
      label(b).data = nameOf(c, r.k); b.classList.toggle("mnoff", hid(c, r.k));
      if (r.group) { sec = null; put(head[r.k]); head[r.k].classList.toggle("gone", hid(c, r.k)); continue; }
      b.classList.toggle("mnt", !r.up);
      if (r.up) { head[r.up].append(b); continue; }
      if (!sec) { sec = document.createElement("section"); sec.className = "mng"; sec.dataset.in = ""; put(sec); }
      sec.append(b);
    }
  }

  return makeEditor({ def, name0, paint, box, note, save, esc, tell, fail, what: "메뉴" });
}

// ----- 관리자 모드의 목록 하나: 메뉴와 새 소식 칸이 함께 써요 -----
// name0 { k: 처음 이름 }(부를 때마다 읽어서 바뀌어도 돼요), paint(값) 화면에 입히기, what 안내에 쓰는 이름
export function makeEditor({ def, name0, paint, box, note, save, esc, tell, fail, what }) {
  const nameOf = (c, k) => pick(c, k, name0[k]);
  let now = null; // 저장된 것
  let rows = [], t = {}, h = new Set(), open = null, dirty = false, busy = false;
  const value = () => { // 처음과 다른 것만 담아요. 모두 처음 그대로면 null
    const o = pack(rows), v = {}, ks = def.map(r => r.k), tt = ks.filter(k => t[k]).map(k => [k, t[k]]), hh = ks.filter(k => h.has(k));
    if (o.join() !== pack(def).join()) v.o = o; if (tt.length) v.t = Object.fromEntries(tt); if (hh.length) v.h = hh; return Object.keys(v).length ? v : null; };
  const take = c => { rows = merge(def, c); t = Object.fromEntries(def.map(r => [r.k, nameOf(c, r.k)]).filter(([k, n]) => n !== name0[k])); h = new Set(def.map(r => r.k).filter(k => hid(c, k))); };
  let was = ""; // 저장된 것을 같은 꼴로 다듬은 글. 고친 것이 있는지 견줘요
  const norm = c => { const keep = [rows, t, h]; take(c); const v = value(); [rows, t, h] = keep; return JSON.stringify(v); };
  const changed = () => { was ||= norm(now); dirty = JSON.stringify(value()) !== was; };
  const shown = k => t[k] || name0[k];
  function draw() {
    if (!dirty) take(now);
    note.textContent = dirty ? "아직 저장하지 않았어요. 저장하면 모든 회원의 " + what + (what === "메뉴" ? "가" : "이") + " 바뀌어요." : "";
    const q = s => box.parentNode.querySelector(s); q("[data-me=save]").disabled = !dirty || busy; q("[data-me=reset]").disabled = !value() || busy;
    if (box.contains(document.activeElement) && document.activeElement.matches("input:not([type=checkbox])")) return;
    const html = rows.map((r, i) => { const n = esc(shown(r.k)), k = esc(r.k), off = h.has(r.k) || r.up && h.has(r.up), end = i === rows.length - 1 || r.group && last(rows, r.k) === rows.length - 1;
      return `<li data-k="${k}" class="${r.group ? "g" : ""}${r.up ? " ch" : ""}${off ? " off" : ""}"><span class="grip" aria-hidden="true">≡</span><button type="button" class="mrn" data-me="edit" aria-expanded="${open === r.k}"><span>${n}</span>${h.has(r.k) ? "<small>숨김</small>" : ""}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4.500L16.500 4 20 7.500 8.500 19Z"/></svg></button><button type="button" class="ghost" data-me="up" aria-label="${n} 위로"${i ? "" : " disabled"}>▲</button><button type="button" class="ghost" data-me="down" aria-label="${n} 아래로"${end && !r.up ? " disabled" : ""}>▼</button>${open === r.k
        ? `<div class="mre"><label>이름<input maxlength="${NAME_MAX}" value="${esc(shown(r.k))}" placeholder="${esc(name0[r.k])}" autocomplete="off" enterkeyhint="done"></label>${def.find(d => d.k === r.k).keep ? `<p class="hint">꼭 봐야 하는 소식이라 숨길 수 없어요.</p>` : `<label class="ntop"><input type="checkbox"${h.has(r.k) ? " checked" : ""}>${r.group ? "묶음째 " : ""}${what}에서 숨기기</label>`}</div>` : ""}</li>`; }).join("");
    if (box._h !== html) { const f = box.contains(document.activeElement) && document.activeElement, fk = f && f.closest("li").dataset.k, fm = f && f.dataset.me; box._h = html; box.innerHTML = html;
      if (fk) { const li = [...box.children].find(x => x.dataset.k === fk); const b = li?.querySelector(fm ? `[data-me=${fm}]` : "input[type=checkbox]"); (b?.disabled ? li.querySelector(".mrn") : b)?.focus({ preventScroll: true }); } }
  }
  const redo = () => { changed(); draw(); };
  // 아이폰은 단추를 눌러도 이름 칸이 그대로 잡혀 있어서, 다시 그리기 전에 손을 떼게 해요
  const letGo = () => { const a = document.activeElement; if (box.contains(a) && a.matches("input:not([type=checkbox])")) a.blur(); };
  box.addEventListener("click", e => {
    const b = e.target.closest("[data-me]"); if (!b) return; letGo(); const li = b.closest("li"), k = li.dataset.k, m = b.dataset.me;
    if (m === "edit") { open = open === k ? null : k; draw(); return; }
    const y = li.getBoundingClientRect().top; rows = step(rows, k, m === "up" ? -1 : 1); redo();
    // 옮긴 줄이 손가락 아래에 그대로 있게 화면을 따라 움직여요
    const x = [...box.children].find(x => x.dataset.k === k); box.closest("dialog").scrollBy(0, x.getBoundingClientRect().top - y);
  });
  box.addEventListener("input", e => {
    const li = e.target.closest("li"), k = li.dataset.k;
    if (e.target.type === "checkbox") { letGo(); e.target.checked ? h.add(k) : h.delete(k); redo(); return; }
    const v = e.target.value.replace(/\s+/g, " ").trim(); if (v && v !== name0[k]) t[k] = v; else delete t[k];
    li.querySelector(".mrn>span").textContent = shown(k); redo();
  });
  box.addEventListener("keydown", e => { if (e.key === "Enter" && !e.isComposing && e.target.matches("input:not([type=checkbox])")) { e.preventDefault(); e.target.blur(); } });
  box.parentNode.addEventListener("click", e => {
    const m = e.target.closest("[data-me=save],[data-me=reset]")?.dataset.me; if (!m) return; letGo();
    if (m === "reset") { rows = merge(def, null); t = {}; h = new Set(); open = null; redo(); return; }
    if (busy) return; const v = value(); busy = true; draw();
    save(v).then(() => { busy = false; now = v; was = ""; open = null; changed(); paint(now); draw(); tell(); }).catch(e => { busy = false; draw(); fail(e); });
  });

  // ≡ 를 끌어서 옮기기
  function drag(g, y0) {
    const li = g.closest("li"), k = li.dataset.k, dlg = box.closest("dialog"), grp = li.classList.contains("g"), s0 = dlg.scrollTop; let to = null, after = false, y = y0, raf = 0;
    const kids = grp ? [...box.children].filter(x => rows.find(r => r.k === x.dataset.k)?.up === k) : [], moving = [li, ...kids]; moving.forEach(x => x.classList.add("dragging"));
    const clear = () => box.querySelectorAll(".drop-a,.drop-b").forEach(x => x.classList.remove("drop-a", "drop-b"));
    const place = () => {
      moving.forEach(x => x.style.transform = `translateY(${y - y0 + dlg.scrollTop - s0}px)`); clear(); to = null;
      const rest = [...box.children].filter(x => !moving.includes(x)); if (!rest.length) return;
      let x = rest.find(x => y < x.getBoundingClientRect().bottom); after = !x; x ||= rest[rest.length - 1];
      const r = x.getBoundingClientRect(); if (!after) after = y > r.top + r.height / 2;
      to = x.dataset.k; let mark = x;
      if (grp) { const up = rows.find(r => r.k === to).up || to; mark = rest[after ? rest.findLastIndex(z => z.dataset.k === up || rows.find(r => r.k === z.dataset.k).up === up) : rest.findIndex(z => z.dataset.k === up)]; }
      mark.classList.add(after ? "drop-a" : "drop-b");
    };
    const tick = () => { const d = y < 130 && y < y0 - 8 ? -8 : y > innerHeight - 70 && y > y0 + 8 ? 8 : 0; // 그쪽으로 끌었을 때만 화면을 따라 움직여요
      if (d) { dlg.scrollBy(0, d); place(); } raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick);
    return { move(v) { y = v; place(); }, end(okay) { cancelAnimationFrame(raf); clear(); moving.forEach(x => { x.classList.remove("dragging"); x.style.transform = ""; }); if (okay && to) { rows = drop(rows, k, to, after); redo(); } } };
  }
  box.addEventListener("pointerdown", e => {
    const g = e.target.closest(".grip"); if (!g || e.pointerType === "touch" || e.button) return; e.preventDefault(); const d = drag(g, e.clientY);
    const mv = v => d.move(v.clientY), up = v => { removeEventListener("pointermove", mv); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); d.end(v.type === "pointerup"); };
    addEventListener("pointermove", mv); addEventListener("pointerup", up); addEventListener("pointercancel", up);
  });
  box.addEventListener("touchstart", e => {
    const g = e.target.closest(".grip"); if (!g || e.touches.length > 1) return; e.preventDefault(); document.activeElement?.blur(); const d = drag(g, e.touches[0].clientY);
    const mv = v => { v.preventDefault(); d.move(v.touches[0].clientY); }, up = v => { g.removeEventListener("touchmove", mv); g.removeEventListener("touchend", up); g.removeEventListener("touchcancel", up); d.end(v.type === "touchend"); };
    g.addEventListener("touchmove", mv, { passive: false }); g.addEventListener("touchend", up); g.addEventListener("touchcancel", up);
  }, { passive: false });

  return {
    // 저장된 것이 바뀌었을 때. on 이 거짓이면(로그아웃) 처음 메뉴로
    show(c, on) { now = c || null; was = ""; if (dirty) changed(); paint(on ? now : null); },
    draw, dirty: () => dirty,
  };
}
