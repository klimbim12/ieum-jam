// 캘린더와 생일: 오픈마이크 날짜와 생일을 달력에 보여 주고, 생일 당일에는 맨 위 공지 자리에 축하를 띄워요
// 생일은 Firestore birthdays/{회원} 에 { m 월, d 일, l 음력이면 true } 로만 저장해요. 태어난 해는 받지 않아요

// 음력 표 (한국 음력. korean_lunar_calendar 와 브라우저의 dangi 달력으로 맞춰 봤어요. 2050년까지). 해:음력 1월 1일의 양력 날짜:달마다 30일이면 1, 29일이면 0 (윤달 포함):윤달 (없으면 0)
const LUNAR = Object.fromEntries(`2026:02-17:101001010111:0 2027:02-07:010100100111:0 2028:01-27:0110100100110:5 2029:02-13:110110010011:0 2030:02-03:010110101010:0 2031:01-23:1010101101010:3 2032:02-11:100101101101:0 2033:01-31:0100101011101:11 2034:02-19:010010101110:0 2035:02-08:101001001101:0 2036:01-28:1101001001101:6 2037:02-15:110100100101:0 2038:02-04:110101010010:0 2039:01-24:1101101010100:5 2040:02-12:101101101010:0 2041:02-01:100101101101:0 2042:01-22:0100101011011:2 2043:02-10:010010011011:0 2044:01-30:1010010010111:7 2045:02-17:101001001011:0 2046:02-06:101100100101:0 2047:01-26:1011010100101:5 2048:02-14:011011010100:0 2049:02-02:101011011010:0 2050:01-23:100101011011:3`.split(" ").map(r => { const [y, s, b, l] = r.split(":"); return [y, { s: Date.parse(`${y}-${s}T00:00:00Z`), b, l: Number(l) }]; }));
const LAST = 2050, DAY = 864e5, LEN = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
export const dayMax = (m, lunar) => lunar ? 30 : LEN[m - 1];

// 음력 y년 m월 d일이 양력으로 언제인지. 그해 그 달이 29일까지면 30일은 29일로 봐요. 윤달이 아닌 보통 달로 세요
function lunarDate(y, m, d) {
  const r = LUNAR[y]; if (!r) return null;
  const i = m - 1 + (r.l && m > r.l ? 1 : 0); let t = r.s;
  for (let k = 0; k < i; k++) t += (r.b[k] === "1" ? 30 : 29) * DAY;
  return new Date(t + (Math.min(d, r.b[i] === "1" ? 30 : 29) - 1) * DAY);
}
const iso = d => d.toISOString().slice(0, 10);
// 이 생일이 양력 y년에는 며칠인지. 음력 생일은 한 해에 두 번이거나 없을 수도 있어요. 2월 29일은 윤년이 아니면 28일
export function birthDates(b, y) {
  if (b.l) return [y - 1, y].map(k => lunarDate(k, b.m, b.d)).filter(d => d && d.getUTCFullYear() === y).map(iso);
  const last = new Date(Date.UTC(y, b.m, 0)).getUTCDate();
  return [iso(new Date(Date.UTC(y, b.m - 1, Math.min(b.d, last))))];
}

const CSS = `
#bday{white-space:pre-line;text-wrap:balance;background:#fff0b8}.notice+#bday{border-top:1px solid #0001}
.mon #calBtn{display:inline-block;width:auto;height:auto;min-height:44px;margin-top:8px;padding:0 16px;border-radius:99px;background:var(--t-hbtn,#2a2c34);color:var(--t-hbtnink,#fff);font-size:16px;font-weight:700}
#bdIn{border:0;margin:0;padding:12px 0 0;border-top:1px solid var(--line);display:grid;gap:10px}#bdIn legend{float:left;padding:0;font-weight:700;font-size:16px}#bdIn legend small{font-weight:400;color:var(--mute);font-size:14px}
#bdIn .pick{clear:both}#bdIn .sel{display:grid;grid-template-columns:1fr 1fr;gap:8px}#bdIn select{font:inherit;font-size:16px;color:inherit;width:100%;min-height:48px;border:1.5px solid var(--line);border-radius:12px;background:var(--card);padding:0 12px}#bdIn label{--pc:var(--acc)}#bdIn .hint{font-size:14px}
.calh{display:flex;align-items:center;justify-content:space-between;gap:8px}.calh h2{font:400 26px/1.2 "Black Han Sans",sans-serif;text-align:center}.calh button{flex:none;width:48px;height:48px;border:1.5px solid var(--line);font-size:22px;line-height:1}.calh button:disabled{opacity:.3;cursor:default}
.cal{width:100%;table-layout:fixed;border-collapse:collapse}.cal th{font-size:14px;font-weight:500;color:var(--mute);padding:4px 0}.cal td{height:56px;padding:4px 0;border-top:1px solid var(--line);text-align:center;vertical-align:top;font-size:16px;line-height:1.3}
.cal td>span{display:inline-block;min-width:26px;border-radius:13px}.cal .now>span{background:var(--ink);color:var(--bg);font-weight:700}.cal i{display:block;font-style:normal;font-size:17px;line-height:1.3;white-space:nowrap}.cal i small{font-size:12px;font-weight:700}
.cal td.om{background:var(--accbg);font-weight:700;color:var(--acc)}.cal td.om.now>span{background:var(--acc);color:var(--card)}
.call{list-style:none;margin:0;padding:0}.call li{display:grid;grid-template-columns:5.6em minmax(0,1fr);gap:10px;padding:10px 0;border-top:1px solid var(--line);overflow-wrap:anywhere}.call time{color:var(--mute)}.call .om b{color:var(--acc)}.call small{display:inline-block;color:var(--mute);font-size:14px}.call .fc{margin-right:6px;vertical-align:middle}`;

// o: { F, db, track, esc, say, names, face, openDay, start, rnd, edit, ready }
export function createCal(o) {
  const $ = i => document.getElementById(i), { doc, collection, onSnapshot } = o.F, setDoc = o.track(o.F.setDoc), deleteDoc = o.track(o.F.deleteDoc);
  const today = () => iso(new Date(Date.now() + 9 * 36e5)), shift = (k, n) => iso(new Date(Date.UTC(Number(k.slice(0, 4)), Number(k.slice(5)) - 1 + n, 1))).slice(0, 7);
  let uid = null, un = null, all = null, cur = null, timer = null; // all: 회원마다 생일. null 이면 아직 못 읽음 (규칙 게시 전이거나 불러오는 중)
  document.head.append(Object.assign(document.createElement("style"), { textContent: CSS }));

  function watch() {
    un = un || onSnapshot(collection(o.db, "birthdays"), s => {
      const first = !all; all = {}; s.forEach(d => { all[d.id] = d.data(); });
      if (first) { if ($("nameDlg").open) fill(); o.ready(true); }
      draw();
    }, () => { un = null; all = null; o.ready(false); draw(); });
  }
  const start = u => { uid = u; watch(); };
  function stop() { un?.(); un = all = uid = null; clearTimeout(timer); o.ready(false); $("bday").hidden = true; $("bdIn").hidden = true; }

  // 그 달의 생일: [날짜, 회원] 을 날짜와 이름 순서로
  function births(k) {
    const names = o.names();
    return Object.entries(all || {}).filter(([u]) => names[u]).flatMap(([u, b]) => birthDates(b, Number(k.slice(0, 4))).filter(d => d.startsWith(k)).map(d => [d, u]))
      .sort((a, b) => a[0].localeCompare(b[0]) || names[a[1]].localeCompare(names[b[1]], "ko"));
  }

  // 맨 위 축하. 한국 시각 0시에 저절로 바뀌어요
  function banner() {
    clearTimeout(timer); if (!uid) return;
    const t = today(), who = births(t.slice(0, 7)).filter(x => x[0] === t).map(x => x[1]), names = o.names(), rest = who.filter(u => u !== uid);
    const text = [who.includes(uid) && `🎂 ${names[uid]} 님, 생일을 진심으로 축하해요! 🎉`, rest.length && `🎂 오늘은 ${rest.map(u => names[u] + " 님").join(", ")} 생일이에요. 함께 축하해 주세요! 🎉`].filter(Boolean).join("\n");
    if ($("bday").textContent !== text) $("bday").textContent = text;
    $("bday").hidden = !text;
    timer = setTimeout(draw, Math.min(DAY - (Date.now() + 9 * 36e5) % DAY + 500, 6 * 36e5));
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) draw(); });

  function draw() {
    if (!uid) return;
    banner();
    if ($("calDlg").open) grid();
  }

  // ----- 달력 창 -----
  const first = () => [today().slice(0, 7), o.start].sort()[0];
  function open(k) { cur = k; watch(); $("calDlg").showModal(); grid(); $("calDlg").scrollTop = 0; }
  function grid() {
    const [y, m] = cur.split("-").map(Number), now = today(), n = new Date(Date.UTC(y, m, 0)).getUTCDate(), names = o.names(), list = births(cur), by = {};
    list.forEach(([d, u]) => (by[d] = by[d] || []).push(u));
    const om = cur >= o.start ? iso(o.openDay(cur)) : "", week = d => "일월화수목금토"[new Date(d + "T00:00:00Z").getUTCDay()];
    $("calT").textContent = `${y}년 ${m}월`; $("calP").disabled = cur <= first(); $("calN").disabled = cur >= LAST + "-12";
    const cells = Array(new Date(Date.UTC(y, m - 1, 1)).getUTCDay()).fill("<td></td>");
    for (let i = 1; i <= n; i++) {
      const d = `${cur}-${String(i).padStart(2, "0")}`, b = by[d];
      cells.push(`<td class="${[d === om && "om", d === now && "now"].filter(Boolean).join(" ")}"${d === now ? ' aria-current="date"' : ""}><span>${i}</span>${d === om || b ? `<i>${d === om ? '<span role="img" aria-label="오픈마이크">🎤</span>' : ""}${b ? `<span role="img" aria-label="생일 ${b.length}명">🎂</span>${b.length > 1 ? `<small>${b.length}</small>` : ""}` : ""}</i>` : ""}</td>`);
    }
    while (cells.length % 7) cells.push("<td></td>");
    $("calG").innerHTML = `<thead><tr>${[..."일월화수목금토"].map(w => `<th scope="col">${w}</th>`).join("")}</tr></thead><tbody>${cells.map((c, i) => (i % 7 ? "" : "<tr>") + c + (i % 7 === 6 ? "</tr>" : "")).join("")}</tbody>`;
    const rows = list.map(([d, u]) => [d, 1, `🎂 ${o.face(u, 24)}<b>${o.esc(names[u])}</b> 님 생일${all[u].l ? ` <small>음력 ${all[u].m}월 ${all[u].d}일</small>` : ""}`]);
    if (om) rows.push([om, 0, `🎤 <b>${m}월 오픈마이크</b> <small>${o.rnd(cur)}회</small>`]);
    rows.sort((a, b) => a[0].localeCompare(b[0]) || a[1] - b[1]);
    $("calL").innerHTML = rows.map(([d, b, h]) => `<li${b ? "" : ' class="om"'}><time datetime="${d}">${Number(d.slice(8))}일 ${week(d)}요일</time><span>${h}</span></li>`).join("")
      + (all && !list.length ? '<li style="display:block"><small>이 달에는 아직 적어 둔 생일이 없어요.</small></li>' : "");
    $("calMe").hidden = !all; $("calMe").textContent = all?.[uid] ? "🎂 내 생일 고치기" : "🎂 내 생일 적기";
  }
  $("calP").onclick = () => { cur = shift(cur, -1); grid(); };
  $("calN").onclick = () => { cur = shift(cur, 1); grid(); };
  $("calMe").onclick = () => o.edit();

  // ----- 이름 창 안의 생일 칸 -----
  const picked = () => { const m = Number($("bdM").value), d = Number($("bdD").value); return { m, d, l: $("bdL").checked }; };
  function days() {
    const { m, d, l } = picked(), max = m ? dayMax(m, l) : 0;
    $("bdD").innerHTML = '<option value="">일</option>' + Array.from({ length: max }, (_, i) => `<option value="${i + 1}">${i + 1}일</option>`).join("");
    $("bdD").value = d && d <= max ? d : ""; $("bdD").disabled = !m; info();
  }
  function info() {
    const b = picked(), t = today(), y = Number(t.slice(0, 4)); $("bdD").setCustomValidity("");
    const next = b.m && b.d && b.l && [y, y + 1, y + 2].flatMap(k => birthDates(b, k)).sort().find(d => d >= t);
    $("bdH").textContent = (next ? `다음 음력 생일은 양력 ${next.slice(0, 4)}년 ${Number(next.slice(5, 7))}월 ${Number(next.slice(8))}일이에요. ` : "") + "회원 모두의 캘린더에 보이고, 생일날 맨 위에 축하가 떠요. 지우려면 월에서 '적지 않음'을 골라요.";
  }
  function fill() {
    $("bdIn").hidden = !all; if (!all) return;
    const b = all[uid];
    $("bdM").innerHTML = '<option value="">적지 않음</option>' + LEN.map((_, i) => `<option value="${i + 1}">${i + 1}월</option>`).join("");
    $("bdL").checked = !!b?.l; $("bdS").checked = !b?.l; $("bdM").value = b?.m || ""; days();
    $("bdD").value = b?.d || ""; info();
  }
  $("bdM").onchange = $("bdL").onchange = $("bdS").onchange = days; $("bdD").onchange = info;
  // 월만 고르고 일을 안 골랐으면 알려 줘요
  function check() {
    const b = picked(); if ($("bdIn").hidden || !b.m || b.d) return true;
    $("bdD").setCustomValidity("며칠인지도 골라 주세요"); $("bdD").reportValidity(); return false;
  }
  // 바뀐 것이 있을 때만 저장해요
  async function save() {
    if ($("bdIn").hidden || !all) return;
    const b = picked(), was = all[uid], ref = doc(o.db, "birthdays", uid);
    if (!b.m) { if (was) { await deleteDoc(ref); o.say("✓ 생일을 지웠어요", true); } return; }
    if (was && was.m === b.m && was.d === b.d && was.l === b.l) return;
    await setDoc(ref, b); o.say("✓ 생일을 저장했어요", true);
  }
  return { start, stop, draw, open, fill, check, save };
}
