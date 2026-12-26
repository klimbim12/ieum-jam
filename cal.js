// 캘린더와 생일: 오픈마이크 날짜와 생일을 달력에 보여 주고, 생일 당일에는 맨 위 공지 자리에 축하를 띄워요
// 생일은 Firestore birthdays/{회원} 에 { m 월, d 일, l 음력이면 true } 로만 저장해요. 태어난 해는 받지 않아요

// 팀 연습은 practice/{자동} 에 { team 팀, w 매주 연습하는 요일(0 일요일) 또는 d 하루만 연습하는 날짜, s 시작, e 끝 (안 적으면 없음), off 매주 연습에서 쉬는 날짜들 }. 누가 넣었는지는 적지 않아요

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

// 공휴일: 「관공서의 공휴일에 관한 규정」(2026. 5. 11. 시행) 제2조·제3조대로 계산해요. 선거일과 임시공휴일은 관리자 화면에서 더해요
// 대체공휴일: sub 가 1 이면 토·일요일과, 2 면 일요일과 겹칠 때. 둘 다 평일에 다른 공휴일과 겹칠 때도 생겨요. 0 이면 없어요
const FIXED = [["01-01", "신정", 0], ["03-01", "삼일절", 1], ["05-01", "노동절", 1], ["05-05", "어린이날", 1], ["06-06", "현충일", 0], ["07-17", "제헌절", 1], ["08-15", "광복절", 1], ["10-03", "개천절", 1], ["10-09", "한글날", 1], ["12-25", "성탄절", 1]];
const cache = {};
export function holidays(y) {
  if (cache[y]) return cache[y];
  const add = (d, n) => iso(new Date(Date.parse(d + "T00:00:00Z") + n * DAY)), dow = d => new Date(d + "T00:00:00Z").getUTCDay();
  const all = FIXED.map(([d, n, sub]) => [`${y}-${d}`, n, sub]), three = (m, d, n) => { const c = lunarDate(y, m, d); if (c) [-1, 0, 1].forEach(i => all.push([add(iso(c), i), i ? n + " 연휴" : n, 2])); };
  three(1, 1, "설날"); three(8, 15, "추석"); const b = lunarDate(y, 4, 8); if (b) all.push([iso(b), "부처님 오신 날", 1]);
  all.sort((a, b) => a[0].localeCompare(b[0]));
  const out = {}, subs = []; all.forEach(([d, n]) => (out[d] = out[d] || []).push(n));
  for (const d of Object.keys(out)) {
    const here = all.filter(h => h[0] === d), w = dow(d);
    if (w % 6) { if (here.length > 1 && here.some(h => h[2])) subs.push([d, here.find(h => h[2] === 1)?.[1] || here[0][1]]); }
    else here.forEach(h => { if (h[2] === 1 || (h[2] === 2 && !w)) subs.push([d, h[1]]); });
  }
  subs.forEach(([d, n]) => { let t = d; do t = add(t, 1); while (dow(t) % 6 === 0 || out[t]); out[t] = [`대체공휴일 (${n.replace(" 연휴", "")})`]; });
  return cache[y] = out;
}

const CSS = `
#calBtn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:52px;margin-top:14px;padding:0 16px;border-radius:16px;background:var(--t-hbtn,#2a2c34);color:var(--t-hbtnink,#fff);font-size:19px;font-weight:700}#calBtn[hidden]{display:none}#calBtn svg{width:26px;height:26px;flex:none}
.calf{display:grid;grid-template-columns:1fr 1fr;gap:8px}.calf button{min-height:48px;padding:4px 8px;font-size:15px;line-height:1.3}.calf button:last-child:nth-child(odd){grid-column:1/-1}
.cal td button{display:block;width:100%;min-height:0;padding:0;border-radius:6px;font:inherit;line-height:1.3;color:inherit;overflow-wrap:anywhere}.call button{min-height:40px;margin:-6px 0;padding:0 8px 0 0;text-align:left;border-radius:8px}.call button u{color:var(--acc);font-size:14px;font-weight:700;text-underline-offset:3px;white-space:nowrap}
#calDlg.full{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;border-radius:0;overscroll-behavior:contain}.full .dl{padding:calc(12px + env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) calc(16px + env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left))}
.full .cal td{height:max(70px,calc((100dvh - 250px) / var(--rows)));border:1px solid var(--line)}.full .cal td button{font-size:12px;font-weight:700;letter-spacing:-.3px;color:var(--ink);background:var(--bg);margin-top:3px;padding:3px 1px}.full .call,.full #calR{order:9}
@media(min-width:720px){.full .cal td{font-size:22px}.full .cal td>span{min-width:36px;border-radius:18px}.full .cal td>em{font-size:16px}.full .cal td button{font-size:17px;padding:6px}.full .cal i{font-size:24px}.full .calh h2{font-size:36px}}
#wiL p{white-space:pre-wrap;overflow-wrap:anywhere}#wiX{min-height:80px;resize:vertical;line-height:1.6}#wishDlg h3{margin:6px 0 0;font-size:16px}#wiL{margin:0;border:0;padding:0;max-height:38vh;overflow:auto}
#calSave .dl>a{display:grid;place-items:center;min-height:48px;border-radius:12px;font-weight:700;text-decoration:none;border:1.5px solid var(--line);color:var(--ink)}
#bdIn{border:0;margin:0;padding:12px 0 0;border-top:1px solid var(--line);display:grid;gap:10px}#bdIn legend{float:left;padding:0;font-weight:700;font-size:16px}#bdIn legend small{font-weight:400;color:var(--mute);font-size:14px}
#bdIn .pick{clear:both}#bdIn .sel{display:grid;grid-template-columns:1fr 1fr;gap:8px}#bdIn select{font:inherit;font-size:16px;color:inherit;width:100%;min-height:48px;border:1.5px solid var(--line);border-radius:12px;background:var(--card);padding:0 12px}#bdIn label{--pc:var(--acc)}#bdIn .hint{font-size:14px}
.calh{display:flex;align-items:center;justify-content:space-between;gap:8px}.calh h2{font:400 26px/1.2 "Black Han Sans",sans-serif;text-align:center}.calh button{flex:none;width:48px;height:48px;border:1.5px solid var(--line);font-size:22px;line-height:1}.calh button:disabled{opacity:.3;cursor:default}
.swh{display:none;margin:0;text-align:center;font-size:14px;color:var(--mute)}
#calDlg,#prDs,.mon{touch-action:pan-y pinch-zoom}#calDlg{overflow-x:hidden}
@media(pointer:coarse){.calh,#prDs .prm{position:relative;justify-content:center}.calh button,.prm button{position:absolute;width:1px;height:1px;min-height:0;padding:0;border:0;overflow:hidden;clip-path:inset(50%)}.swh{display:block}.calh+.swh{margin-top:-8px}.prm+.swh{margin:-4px 0 6px}}
.cal{width:100%;table-layout:fixed;border-collapse:collapse}.cal th{font-size:14px;font-weight:500;color:var(--mute);padding:4px 0}.cal td{height:56px;padding:4px 0;border-top:1px solid var(--line);text-align:center;vertical-align:top;font-size:16px;line-height:1.3}
.cal td>span{display:inline-block;min-width:26px;border-radius:13px}.cal .red{color:light-dark(#c92a2a,#ff9b9b)}.cal td>em{display:block;font-style:normal;font-size:11px;line-height:1.25;letter-spacing:-.4px;word-break:keep-all}.cal .now>span{background:var(--ink);color:var(--bg);font-weight:700}.cal i{display:block;font-style:normal;font-size:17px;line-height:1.3;white-space:nowrap}.cal i small{font-size:12px;font-weight:700}
.cal td.om{background:var(--accbg);font-weight:700;color:var(--acc)}.cal td.om.now>span{background:var(--acc);color:var(--card)}
.call{list-style:none;margin:0;padding:0}.call li{display:grid;grid-template-columns:5.6em minmax(0,1fr);gap:10px;padding:10px 0;border-top:1px solid var(--line);overflow-wrap:anywhere}.call time{color:var(--mute)}.call .red{color:light-dark(#c92a2a,#ff9b9b)}.call .om b{color:var(--acc)}.call small{display:inline-block;color:var(--mute);font-size:14px}.call .fc{margin-right:6px;vertical-align:middle}
#calRL,#pdL{list-style:none;margin:0;padding:0}#calRL button{display:flex;align-items:center;gap:10px;width:100%;min-height:44px;padding:4px 0;border-top:1px dashed var(--line);border-radius:0;text-align:left;font-size:15px}#calRL u{margin-left:auto;flex:none;font-size:14px;color:var(--mute);text-underline-offset:3px}
.pt{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;border:1.5px solid var(--tc);border-radius:5px;background:var(--tc);color:#fff;font-weight:700}#calRL .pt,#pdL .pt{flex:none;max-width:9em;padding:3px 9px;font-size:15px;border-radius:8px}.pt.no{background:none;color:var(--mute);border-style:dashed;text-decoration:line-through}
.cal td .prd{padding:0 1px;background:none!important}.prd .pt{margin-top:2px;padding:1px 0;font-size:10.500px;line-height:1.35;letter-spacing:-.6px;text-overflow:clip;white-space:normal;word-break:keep-all}.full .cal td .prd .pt{font-size:11.500px;margin-top:3px}
#pdL li{display:grid;gap:8px;padding:12px 0;border-top:1px dashed var(--line)}#pdL li:first-child{border-top:0}#pdL .who{display:flex;flex-wrap:wrap;align-items:center;gap:8px}#pdL .row{justify-content:flex-start;margin:0}
#prForm fieldset{border:0;margin:0;padding:0}#prForm legend{padding:0;margin-bottom:6px;font-weight:700;font-size:15px}#prForm legend small{font-weight:400;color:var(--mute)}#prForm .pick label{--pc:var(--acc);padding:6px 12px;min-height:44px}.prm{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px}.prm button{width:44px;min-height:44px;padding:0;font-size:20px}.prm button:disabled{opacity:.3}.prg{display:grid;grid-template-columns:repeat(7,1fr);gap:3px;text-align:center}.prg i{font-style:normal;font-size:13px;color:var(--mute)}.prg button{min-height:42px;padding:0;border-radius:10px;font-size:16px;background:var(--bg)}.prg button{display:flex;flex-direction:column;align-items:stretch;gap:2px;padding:7px 1px 3px;line-height:1.3;font-weight:400}.prg .pt{border-width:0;padding:1px 0;font-size:10.500px;line-height:1.35;letter-spacing:-.6px;text-overflow:clip;white-space:normal;word-break:keep-all}.prg button[aria-pressed=true] .pt{box-shadow:0 0 0 1px var(--card)}
@media(max-width:385px){.prg{gap:2px}.prg button{padding-inline:0}.prg .pt{font-size:10px;letter-spacing:-.9px}}
#prW .pt{padding:1px 6px;font-size:13px}#prAt{display:grid;gap:6px;margin-top:10px;padding:10px 12px;border-radius:12px;background:var(--bg);font-size:15px}#prAt div,#prAt div>span{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px}#prAt .pt{padding:1px 8px;font-size:14px}
.prg button:disabled{opacity:.35}.prg button[aria-pressed=true]{background:var(--acc);color:var(--card);font-weight:700}.prg .red{color:light-dark(#c92a2a,#ff9b9b)}.prt{display:flex;align-items:center;gap:8px}.prt input{flex:1;min-width:0}#prForm select{font:inherit;font-size:16px;color:inherit;width:100%;min-height:48px;border:1.5px solid var(--line);border-radius:12px;background:var(--card);padding:0 12px}
@media(min-width:720px){.prd .pt,.prg .pt{font-size:13px;padding:1px 3px}.full .cal td .prd .pt{font-size:15px;padding:3px 6px}}
/* 작은 화면: 창이 화면을 채우고, 달력과 단추 줄은 늘 보여요. 넘치는 일정 목록만 안에서 넘겨요 */
.calb{display:contents}
@media(max-width:719px),(max-height:560px){#calDlg[open]{position:fixed;inset:0;width:100%;height:100dvh;max-width:none;max-height:none;margin:0;border-radius:0;overflow:hidden;overscroll-behavior:contain}
#calDlg .dl{display:flex;flex-direction:column;gap:6px;height:100%;box-sizing:border-box;padding:10px 12px}#calDlg .swh{margin:-4px 0 0;font-size:13px}#calDlg .calh{min-height:32px}
.calb{display:flex;flex-direction:column;flex:1;min-height:0;overflow:auto;overscroll-behavior:contain}#calDlg:not(.full) .cal td{height:46px;padding:2px 0}#calDlg:not(.full) .cal i{font-size:15px;line-height:1.2}
.calb .cal{flex:none}.calb .call{flex:none}#calDlg .call li{padding:8px 0}
#calDlg .calf{flex:none;display:flex;flex-wrap:wrap;gap:6px}#calDlg .calf button{flex:1 1 calc(50% - 3px);min-height:44px;padding:2px 4px;font-size:15px;line-height:1.25;white-space:nowrap}@media(min-width:560px){#calDlg .calf button{flex:1 1 0}}
.full .cal td{height:max(58px,calc((100dvh - 215px) / var(--rows)))}}@media(max-width:719px) and (max-height:600px){#calDlg .swh{display:none}}`;

// 팀 색. 1부에 늘 있는 팀은 차례대로, 다른 팀은 이름으로 정해져서 언제나 같은 색이에요. 모두 흰 글씨가 잘 보이는 색
const BASE = ["#1864ab", "#2b7a35", "#862e9c", "#b04a00", "#0b7285", "#c2255c"], MORE = ["#5f3dc4", "#6b5900", "#495057", "#7a3b1d"];
// 처음부터 들어 있는 매주 연습 [요일, 팀]. 월~목은 오후 6시~9시, 금요일은 시간 없이. 고치거나 쉬면 practice/base{요일} 에 적히고, 지우면 그 자리의 off 에 "gone" 을 적어 숨겨요
const FIRST = [[1, "바라"], [2, "자아실현"], [3, "뮤스"], [4, "한새"], [5, "달의이름"]].map(([w, team]) => ({ id: "base" + w, team, w, ...(w < 5 ? { s: "18:00", e: "21:00" } : {}), off: [] }));
const FREE = ["달의이름", "밴드 병아리"]; // 그때그때 날짜를 정하는 팀. 고르면 날짜 고르기가 먼저 나와요
const DAYS = "일월화수목금토", clock = t => { const [h, m] = t.split(":").map(Number); return `${h < 12 ? "오전" : "오후"} ${h % 12 || 12}시${m ? ` ${m}분` : ""}`; };
const span = p => !p.s ? "" : clock(p.s) + (p.e ? "~" + (p.s < "12:00" === p.e < "12:00" ? clock(p.e).slice(3) : clock(p.e)) : "");

// o: { F, db, track, esc, say, names, face, openDay, start, rnd, teams, base, banner, ready, changed, needName, canNote, note, fail, isAdmin }
export function createCal(o) {
  const $ = i => document.getElementById(i), { doc, collection, onSnapshot } = o.F, setDoc = o.track(o.F.setDoc), deleteDoc = o.track(o.F.deleteDoc);
  const today = () => iso(new Date(Date.now() + 9 * 36e5)), shift = (k, n) => iso(new Date(Date.UTC(Number(k.slice(0, 4)), Number(k.slice(5)) - 1 + n, 1))).slice(0, 7);
  let unH = null, extra = null; // extra: 운영자가 더한 공휴일 { 날짜: 이름 }. null 이면 아직 못 읽음
  let uid = null, un = null, all = null, cur = null, timer = null; // all: 회원마다 생일. null 이면 아직 못 읽음 (규칙 게시 전이거나 불러오는 중)
  document.head.append(Object.assign(document.createElement("style"), { textContent: CSS }));

  function watch() {
    un = un || onSnapshot(collection(o.db, "birthdays"), s => {
      const first = !all; all = {}; s.forEach(d => { all[d.id] = d.data(); });
      if (first) { if ($("nameDlg").open) fill(); o.ready(true); }
      draw();
    }, () => { un = null; all = null; o.ready(false); draw(); });
  }
  function watchDays() {
    unH = unH || onSnapshot(collection(o.db, "holidays"), s => { extra = {}; s.forEach(d => { extra[d.id] = d.data().n; }); draw(); drawDay(); o.changed(); }, () => { unH = null; extra = null; draw(); o.changed(); });
  }
  // ----- 팀 연습 -----
  let unP = null, prs = FIRST, prOk = false, pid = null, pday = null, pArm = null; // prs: 연습 일정들. prOk 가 false 면 아직 못 읽어서(규칙 게시 전이거나 불러오는 중) 기본 일정만 보이고 고칠 수 없어요
  function watchPr() {
    unP = unP || onSnapshot(collection(o.db, "practice"), s => { const l = s.docs.map(d => ({ id: d.id, ...d.data() })); prs = [...FIRST.filter(b => !l.some(p => p.id === b.id)), ...l].filter(p => !p.off?.includes("gone")); prOk = true; draw(); drawDay(); if ($("prDlg").open) drawPick(); }, () => { unP = null; prs = FIRST; prOk = false; draw(); drawDay(); });
  }
  const dow = d => new Date(d + "T00:00:00Z").getUTCDay(), dayT = d => `${Number(d.slice(5, 7))}월 ${Number(d.slice(8))}일 ${DAYS[dow(d)]}요일`;
  const color = t => { const i = o.base.indexOf(t); return i < 0 ? MORE[[...t].reduce((a, c) => (a * 31 + c.codePointAt(0)) % 9973, 7) % MORE.length] : BASE[i % BASE.length]; };
  const order = (a, b) => (a.s || "99").localeCompare(b.s || "99") || (o.base.indexOf(a.team) + 99) % 99 - (o.base.indexOf(b.team) + 99) % 99 || a.team.localeCompare(b.team, "ko");
  // 오픈마이크 하는 날(운영자가 바꾼 날짜도)에는 연습을 넣을 수 없어요. 이미 넣은 연습도 그날은 안 보이고, 날짜가 바뀌면 다시 보여요 (보안 규칙의 practice 도 같은 날을 막아요)
  // 명절과 공휴일(대체공휴일, 운영자가 더한 날도)에는 매주 연습이 빠지고, 날짜를 골라 직접 넣은 연습만 보여요
  const omDay = d => d.slice(0, 7) >= o.start && iso(o.openDay(d.slice(0, 7))) === d;
  // 한 팀은 하루에 한 번만 보여요. 날짜를 골라 넣은 연습이 매주 연습보다 먼저예요
  const once = l => [...l].sort((a, b) => !a.d - !b.d || order(a, b) || a.id.localeCompare(b.id)).filter((p, i, a) => a.findIndex(x => x.team === p.team) === i);
  const on = d => omDay(d) ? [] : once(prs.filter(p => p.d ? p.d === d : p.w === dow(d) && !offs(d).length)).sort(order), rests = (p, d) => (p.off || []).includes(d);
  const tag = (p, no) => `<span class="pt${no ? " no" : ""}" style="--tc:${color(p.team)}">${o.esc(p.team)}</span>`;
  // 매주 연습과 앞으로 할 하루 연습을 한 줄씩 모아 봐요
  function drawPr() {
    $("calPr").hidden = !prOk; $("calR").hidden = true; const t = today(), l = prs.filter(p => !p.d || p.d >= t); if (!l.length) return;
    $("calR").hidden = false; $("calRN").textContent = `${l.length}개`;
    $("calRL").innerHTML = l.sort((a, b) => (a.d || "").localeCompare(b.d || "") || (a.w + 6) % 7 - (b.w + 6) % 7 || order(a, b)).map(p => `<li><button type="button" data-pe="${o.esc(p.id)}"${prOk ? "" : " disabled"}>${tag(p)}<span>${p.d ? dayT(p.d) : `매주 ${DAYS[p.w]}요일`}${p.s ? " " + span(p) : ""}${p.d && omDay(p.d) ? "<br>오픈마이크 날이라 연습에서 빠졌어요" : ""}</span>${prOk ? "<u>고치기</u>" : ""}</button></li>`).join("");
  }
  // 날짜 고르기: 달력에서 여러 날을 눌러 골라요. 고칠 때는 하루만 골라 옮겨요
  let pkM = "", pk = new Set(), kindSet = false;
  // 그날 이미 있는 연습. 지금 고치고 있는 일정과 그날 쉬는 팀은 빼요
  const there = d => on(d).filter(p => p.id !== pid && !rests(p, d));
  function drawPick() {
    const t = today(), n = new Date(Date.UTC(Number(pkM.slice(0, 4)), Number(pkM.slice(5)), 0)).getUTCDate(), l = [...pk].sort();
    $("prMt").textContent = `${pkM.slice(0, 4)}년 ${Number(pkM.slice(5))}월`; $("prMp").disabled = pkM <= t.slice(0, 7); $("prMn").disabled = pkM >= LAST + "-12";
    $("prDn").textContent = l.length ? l.map(d => `${Number(d.slice(5, 7))}/${Number(d.slice(8))}`).join(", ") : pid ? "" : "여러 날을 골라도 돼요";
    const om = o.openDay(pkM), omIn = omDay(iso(om)); $("prOm").hidden = !omIn; $("prOm").textContent = omIn ? `🎤 ${dayT(iso(om))}은 오픈마이크 하는 날이라 연습을 넣을 수 없어요.` : "";
    const has = l.filter(d => there(d).length); $("prAt").hidden = !has.length;
    $("prAt").innerHTML = has.length ? "<b>고른 날에 이미 있는 연습</b>" + has.map(d => `<div><span>${dayT(d)}</span>${there(d).map(p => `<span>${tag(p)}${span(p)}</span>`).join("")}</div>`).join("") : "";
    $("prG").innerHTML = [...DAYS].map(x => `<i>${x}</i>`).join("") + "<span></span>".repeat(dow(pkM + "-01")) + Array.from({ length: n }, (_, i) => { const d = `${pkM}-${String(i + 1).padStart(2, "0")}`; return `<button type="button" data-d="${d}" aria-label="${dayT(d)}${omDay(d) ? " 오픈마이크" : ""}${there(d).map(p => `, ${o.esc(p.team)} ${span(p)}`).join("")}" aria-pressed="${pk.has(d)}"${omDay(d) || d < t && !pk.has(d) ? " disabled" : ""}${!pk.has(d) && (offs(d).length || !dow(d)) ? ' class="red"' : ""}><span>${i + 1}</span>${omDay(d) ? "<span>🎤</span>" : there(d).map(p => tag(p)).join("")}</button>`; }).join("");
  }
  const err = t => { $("prErr").textContent = t; $("prErr").hidden = !t; if (t) $("prErr").scrollIntoView({ block: "nearest" }); };
  $("prG").onclick = e => { const b = e.target.closest("[data-d]"); if (!b) return; const d = b.dataset.d; if (pid) pk = new Set([d]); else if (!pk.delete(d)) pk.add(d); err(""); drawPick(); $("prG").querySelector(`[data-d="${d}"]`).focus(); };
  $("prMp").onclick = () => { pkM = shift(pkM, -1); drawPick(); }; $("prMn").onclick = () => { pkM = shift(pkM, 1); drawPick(); };
  function setKind(days) { $("prKd").checked = days; $("prKw").checked = !days; $("prDs").hidden = !days; $("prWs").hidden = $("prH").hidden = days; err(""); }
  // 매주 요일이 이미 있는 팀은 하루 더 넣는 일이 많으니 날짜 고르기가 먼저 나와요
  const guess = () => { const t = $("prTeam").value; setKind(!t || FREE.includes(t) || prs.some(p => !p.d && p.team === t)); };
  $("prKd").onchange = $("prKw").onchange = () => { kindSet = true; setKind($("prKd").checked); };
  function editPr(id) {
    const p = prs.find(x => x.id === id); pid = p ? id : null; pArm = null; kindSet = !!p; pk = new Set(p?.d && !omDay(p.d) ? [p.d] : []); pkM = p?.d ? p.d.slice(0, 7) : [cur || "", today().slice(0, 7)].sort()[1];
    const l = [...new Set([...o.teams(), ...prs.map(x => x.team)])];
    $("prT").textContent = p ? "연습 일정 고치기" : "연습 일정 넣기";
    $("prTeam").innerHTML = l.map(t => `<option value="${o.esc(t)}">${o.esc(t)}</option>`).join("") + '<option value="">다른 팀 (이름 적기)</option>';
    $("prTeam").value = p ? p.team : l[0]; $("prNew").value = ""; newTeam();
    $("prW").innerHTML = [1, 2, 3, 4, 5, 6, 0].map(w => `<label><input type="${p ? "radio" : "checkbox"}" name="prW" value="${w}"${p?.w === w ? " checked" : ""}>${DAYS[w]}${prs.filter(x => !x.d && x.w === w && x.id !== id).sort(order).map(x => tag(x)).join("")}</label>`).join("");
    $("prMany").hidden = !!p; $("prS").value = p?.s || ""; $("prE").value = p?.e || ""; $("prDel").hidden = !p; $("prDel").textContent = p && !p.d ? "매주 일정 지우기" : "일정 지우기"; $("prK").hidden = !!p; if (p) setKind(!!p.d); else guess(); drawPick();
    $("prDlg").showModal(); $("prDlg").scrollTop = 0;
  }
  const newTeam = () => { const v = !$("prTeam").value; $("prNewL").hidden = !v; $("prNew").required = v; };
  $("prTeam").onchange = () => { newTeam(); err(""); if (!kindSet) guess(); if (!$("prNewL").hidden) $("prNew").focus(); };
  $("prS").oninput = $("prE").oninput = $("prW").onchange = () => err("");
  $("prForm").onsubmit = async ev => {
    ev.preventDefault(); if (!prOk) return;
    const team = $("prTeam").value || $("prNew").value.trim(), ws = [...$("prW").querySelectorAll(":checked")].map(x => Number(x.value)), s = $("prS").value, e = $("prE").value, byDay = $("prKd").checked, ds = [...pk].sort(); if (!team) return;
    if (byDay ? !ds.length : !ws.length) return err(byDay ? "연습하는 날짜를 골라 주세요." : "연습하는 요일을 골라 주세요.");
    const mic = byDay && ds.find(omDay); if (mic) { pk.delete(mic); drawPick(); return err(`${dayT(mic)}은 오픈마이크 하는 날이라 연습을 넣을 수 없어요. 다른 날을 골라 주세요.`); }
    if (e && !s) return err("시작 시간도 적어 주세요.");
    if (e && e <= s) return err("끝나는 시간이 시작 시간보다 늦어야 해요.");
    const same = p => p.id !== pid && p.team === team && (p.s || "") === s, dup = byDay && ds.find(d => on(d).some(p => p.id !== pid && p.team === team && (p.d || same(p) && !rests(p, d))));
    if (dup) return err(`${team} 팀은 ${dayT(dup)}에 이미 연습 일정이 있어요. 그 일정을 눌러 고쳐 주세요.`);
    if (!byDay && prs.some(p => p.id !== pid && p.team === team && !p.d && ws.includes(p.w))) return err("이 팀은 그 요일에 이미 매주 일정이 있어요. 그 일정을 눌러 고쳐 주세요.");
    const was = prs.find(p => p.id === pid), v = k => ({ team, ...(byDay ? { d: k } : { w: k }), ...(s ? { s } : {}), ...(e ? { e } : {}), off: !byDay && was?.w === k ? was.off || [] : [] });
    $("prDlg").close();
    try {
      // 보안 규칙이 날짜마다 그 달의 오픈마이크 날을 읽어서(한 번에 20번까지) 8개씩 나눠 저장해요
      const ks = byDay ? ds : ws, bs = []; ks.forEach((k, i) => { if (i % 8 === 0) bs.push(o.F.writeBatch(o.db)); bs.at(-1).set(pid ? doc(o.db, "practice", pid) : doc(collection(o.db, "practice")), v(k)); });
      await o.track(() => Promise.all(bs.map(b => b.commit())))(); o.say("✓ 연습 일정을 저장했어요 · 모두에게 보여요", true);
    } catch (er) { o.fail(er); }
  };
  $("prDel").onclick = () => {
    if (!pArm) { pArm = true; const p = prs.find(x => x.id === pid); $("prDel").textContent = p && !p.d ? `모든 ${DAYS[p.w]}요일에서 지워져요. 한 번 더 눌러요` : "정말 지울까요? 한 번 더 눌러요"; return; }
    $("prDlg").close(); const b = FIRST.find(x => x.id === pid), ref = doc(o.db, "practice", pid);
    (b ? setDoc(ref, { team: b.team, w: b.w, off: ["gone"] }) : deleteDoc(ref)).then(() => o.say("✓ 연습 일정을 지웠어요", true)).catch(o.fail);
  };
  // 그날의 연습: 하루만 쉬거나 다시 해요
  function openPd(d) { pday = d; drawDay(); $("pdDlg").showModal(); }
  function drawDay() {
    if (!pday) return; const l = on(pday);
    $("pdT").textContent = `🥁 ${dayT(pday)} 연습`;
    $("pdL").innerHTML = l.map(p => { const no = rests(p, pday); return `<li><div class="who">${tag(p, no)}<span>${no ? "이날은 쉬어요" : span(p) || "연습해요"}</span></div>${prOk ? `<div class="row">${p.d ? "" : `<button type="button" class="ghost" data-po="${o.esc(p.id)}">${no ? "다시 연습해요" : "이날은 쉬어요"}</button>`}<button type="button" class="ghost" data-pe="${o.esc(p.id)}">${p.d ? "옮기거나 지우기" : "매주 일정 고치기"}</button></div>` : ""}</li>`; }).join("") || '<li><p class="hint">이날은 연습이 없어요.</p></li>';
  }
  $("pdDlg").addEventListener("close", () => { pday = null; });
  $("pdL").onclick = e => {
    const b = e.target.closest("button"), d = pday; if (!b) return;
    if (b.dataset.pe) { $("pdDlg").close(); return editPr(b.dataset.pe); }
    const p = prs.find(x => x.id === b.dataset.po); if (!p) return;
    const no = rests(p, d), ref = doc(o.db, "practice", p.id), old = shift(today().slice(0, 7), -1), many = (p.off || []).length > 80;
    // 쉬는 날이 많이 쌓이면 지난 것부터 비워요
    const put = v => p.id.startsWith("base") ? setDoc(ref, { team: p.team, w: p.w, ...(p.s ? { s: p.s } : {}), ...(p.e ? { e: p.e } : {}), ...v }, { merge: true }) : o.track(o.F.updateDoc)(ref, v);
    put({ off: no ? o.F.arrayRemove(d) : many ? [...p.off.filter(x => x >= old), d].slice(-100) : o.F.arrayUnion(d) }).then(() => o.say(no ? `✓ ${p.team} 팀, 이날 다시 연습해요` : `✓ ${p.team} 팀, 이날은 쉬어요`, true)).catch(o.fail);
  };
  $("calPr").onclick = () => editPr();
  $("calRL").onclick = e => { const b = e.target.closest("[data-pe]"); if (b) editPr(b.dataset.pe); };

  // 그날의 공휴일 이름들. 계산한 것과 운영자가 더한 것
  const offs = d => [...(holidays(Number(d.slice(0, 4)))[d] || []), ...(extra?.[d] ? [extra[d]] : [])];
  const start = u => { uid = u; watch(); watchDays(); watchPr(); };
  function stop() { un?.(); unH?.(); unP?.(); unP = pday = null; prs = FIRST; prOk = false; unH = extra = null; un = all = uid = null; clearTimeout(timer); o.ready(false); $("bdIn").hidden = true; closeWish(); }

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
    o.banner([who.includes(uid) && [`🎂 ${names[uid]} 님, 생일을 진심으로 축하해요! 🎉`, [uid]], rest.length && [`🎂 오늘은 ${rest.map(u => names[u] + " 님").join(", ")} 생일이에요. 함께 축하해 주세요! 🎉`, rest]].filter(Boolean));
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
  let full = false;
  function open(k = today().slice(0, 7)) { cur = [k, first()].sort()[1]; setFull(false); watch(); watchDays(); watchPr(); $("calDlg").showModal(); grid(); toTop(); }
  const toTop = () => { $("calDlg").scrollTop = $("calG").parentNode.scrollTop = 0; };
  function grid() {
    const [y, m] = cur.split("-").map(Number), now = today(), n = new Date(Date.UTC(y, m, 0)).getUTCDate(), names = o.names(), list = births(cur), by = {};
    list.forEach(([d, u]) => (by[d] = by[d] || []).push(u));
    const om = cur >= o.start ? iso(o.openDay(cur)) : "", week = d => "일월화수목금토"[new Date(d + "T00:00:00Z").getUTCDay()];
    $("calT").textContent = `${y}년 ${m}월`; $("calP").disabled = cur <= first(); $("calN").disabled = cur >= LAST + "-12";
    const cells = Array(new Date(Date.UTC(y, m - 1, 1)).getUTCDay()).fill("<td></td>");
    for (let i = 1; i <= n; i++) {
      const d = `${cur}-${String(i).padStart(2, "0")}`, b = by[d], off = offs(d), pr = on(d);
      cells.push(`<td class="${[d === om && "om", d === now && "now", (off.length || cells.length % 7 === 0) && "red"].filter(Boolean).join(" ")}"${d === now ? ' aria-current="date"' : ""}><span>${i}</span>${off.length ? `<em>${o.esc(off.map(x => x.replace(/ \(.*/, "").replace("대체공휴일", "대체 공휴일")).join(" "))}</em>` : ""}${d === om || (b && !full) ? `<i>${d === om ? '<span role="img" aria-label="오픈마이크">🎤</span>' : ""}${b && !full ? `<button type="button" data-w="${b.length > 1 ? "" : o.esc(b[0])}" data-d="${d}" aria-label="${i}일 생일 ${b.length}명">🎂${b.length > 1 ? `<small>${b.length}</small>` : ""}</button>` : ""}</i>` : ""}${b && full ? b.map(u => `<button type="button" data-w="${o.esc(u)}" data-d="${d}">🎂 ${o.esc(names[u])}</button>`).join("") : ""}${pr.length ? `<button type="button" class="prd" data-pd="${d}" aria-label="${i}일 연습: ${o.esc(pr.map(p => p.team + (rests(p, d) ? " 쉼" : "")).join(", "))}">${pr.map(p => tag(p, rests(p, d))).join("")}</button>` : ""}</td>`);
    }
    while (cells.length % 7) cells.push("<td></td>");
    $("calG").style.setProperty("--rows", cells.length / 7);
    $("calG").innerHTML = `<thead><tr>${[..."일월화수목금토"].map(w => `<th scope="col"${w === "일" ? ' class="red"' : ""}>${w}</th>`).join("")}</tr></thead><tbody>${cells.map((c, i) => (i % 7 ? "" : "<tr>") + c + (i % 7 === 6 ? "</tr>" : "")).join("")}</tbody>`;
    const rows = list.map(([d, u]) => [d, 1, `<button type="button" data-w="${o.esc(u)}" data-d="${d}">🎂 ${o.face(u, 24, true)}<b>${o.esc(names[u])}</b> 님 생일${all[u].l ? ` <small>음력 ${all[u].m}월 ${all[u].d}일</small>` : ""} <u>${u === uid ? "축하 보기" : "축하하기"}</u></button>`]);
    for (let i = 1; i <= n; i++) { const d = `${cur}-${String(i).padStart(2, "0")}`; offs(d).forEach(x => rows.push([d, -1, `<b class="red">${o.esc(x)}</b>`])); }
    if (om) rows.push([om, 0, `🎤 <b>${m}월 오픈마이크</b> <small>${o.rnd(cur)}회</small>`]);
    rows.sort((a, b) => a[0].localeCompare(b[0]) || a[1] - b[1]);
    $("calL").innerHTML = rows.map(([d, b, h]) => `<li${b === 0 ? ' class="om"' : ""}><time datetime="${d}">${Number(d.slice(8))}일 ${week(d)}요일</time><span>${h}</span></li>`).join("")
      + (all && !list.length ? '<li style="display:block"><small>이 달에는 아직 적어 둔 생일이 없어요.</small></li>' : "");
    $("calSv").hidden = !om; drawPr();
  }
  $("calP").onclick = () => { cur = shift(cur, -1); grid(); toTop(); };
  $("calN").onclick = () => { cur = shift(cur, 1); grid(); toTop(); };
  // 전체화면: 칸이 화면에 꽉 차고, 생일인 분 이름이 칸 안에 보여요
  function setFull(on) { full = on; $("calDlg").classList.toggle("full", on); $("calFull").textContent = on ? "작게 보기" : "⛶ 전체화면 보기"; }
  $("calFull").onclick = () => { setFull(!full); grid(); toTop(); };
  $("calDlg").addEventListener("click", e => {
    const p = e.target.closest("[data-pd]"); if (p) return openPd(p.dataset.pd);
    const b = e.target.closest("[data-w]"); if (!b) return;
    if (b.dataset.w) return wish(b.dataset.w, b.dataset.d);
    $("calL").querySelector(`[data-d="${b.dataset.d}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" }); // 여러 명이면 아래 목록에서 골라요
  });

  // ----- 오픈마이크를 내 휴대폰 캘린더에 저장 -----
  // 시작 시각은 달마다 달라서 하루 종일 일정으로 넣어요. 날짜가 바뀌어도 저장한 일정은 따라 바뀌지 않아요
  let icsUrl = "";
  $("calSv").onclick = () => {
    const d = iso(o.openDay(cur)), a = d.replace(/-/g, ""), b = iso(new Date(Date.parse(d) + DAY)).replace(/-/g, ""), t = `이음 오픈마이크 (${o.rnd(cur)}회)`, url = location.origin + location.pathname;
    $("csT").textContent = `${Number(d.slice(5, 7))}월 ${Number(d.slice(8))}일 오픈마이크를 내 캘린더에 저장`;
    $("csG").href = "https://calendar.google.com/calendar/render?" + new URLSearchParams({ action: "TEMPLATE", text: t, dates: a + "/" + b, details: url });
    URL.revokeObjectURL(icsUrl);
    icsUrl = URL.createObjectURL(new Blob([["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ieum//openmic//KO", "BEGIN:VEVENT", `UID:openmic-${cur}@ieum-jam`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`, `DTSTART;VALUE=DATE:${a}`, `DTEND;VALUE=DATE:${b}`, `SUMMARY:${t}`, `URL:${url}`, "TRANSP:TRANSPARENT", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n")], { type: "text/calendar;charset=utf-8" }));
    $("csI").href = icsUrl; $("csI").download = `ieum-openmic-${cur}.ics`; $("calSave").showModal();
  };
  $("csG").onclick = $("csI").onclick = () => setTimeout(() => $("calSave").close(), 300);

  // ----- 생일 축하: 쪽지(둘만)와 댓글(모두) -----
  // 댓글은 wishes/{자동} { to 생일인 회원, d 생일 날짜, u 쓴 회원, x 글, at, ed 고쳤는지 }. 쓴 사람이 고치고, 쓴 사람, 받은 사람, 운영자가 지울 수 있어요
  let unW = null, wTo = null, wDay = null, wishes = null, wArm = null;
  function closeWish() { unW?.(); unW = wTo = wishes = wArm = null; if ($("wishDlg").open) $("wishDlg").close(); }
  function wish(u, d) {
    closeWish(); wTo = u; wDay = d;
    const name = o.names()[u] || "", mine = u === uid;
    $("wiT").textContent = mine ? "🎂 내 생일을 축하해요!" : `🎂 ${name} 님의 생일`;
    $("wiS").textContent = `${d.slice(0, 4)}년 ${Number(d.slice(5, 7))}월 ${Number(d.slice(8))}일`;
    $("wiNote").hidden = mine || !o.canNote(u); $("wiX").value = ""; $("wiX").placeholder = mine ? "고마운 마음을 남겨 보세요." : "생일을 축하하는 한마디를 남겨 주세요.";
    const w = o.F.query(collection(o.db, "wishes"), o.F.where("to", "==", u));
    unW = onSnapshot(w, s => { wishes = s.docs.map(x => ({ id: x.id, ...x.data({ serverTimestamps: "estimate" }) })).filter(x => x.d === d).sort((a, b) => a.at.toMillis() - b.at.toMillis()); drawWish(); }, () => { wishes = null; drawWish(); });
    drawWish(); $("wishDlg").showModal();
  }
  function drawWish() {
    $("wiBox").hidden = !wishes; if (!wishes) return;
    const names = o.names();
    $("wiL").innerHTML = wishes.map(w => `<li><div class="who">${o.face(w.u, 24)}<b>${o.esc(names[w.u] || "알 수 없음")}</b><div class="ced">${o.canFix() && w.u === uid ? `<button type="button" data-fix="${o.esc(w.id)}">수정</button>` : ""}${w.u === uid || wTo === uid || o.isAdmin() ? `<button type="button" data-del="${o.esc(w.id)}">${wArm === w.id ? "정말 지울까요?" : "지우기"}</button>` : ""}</div></div><p>${o.esc(w.x)}${w.ed ? " <small>(수정됨)</small>" : ""}</p></li>`).join("") || '<li><p class="hint">아직 댓글이 없어요. 첫 축하를 남겨 주세요!</p></li>';
  }
  $("wishDlg").addEventListener("close", () => { if (wTo) closeWish(); });
  $("wiL").onclick = e => {
    const fx = e.target.closest("[data-fix]"), w = fx && wishes?.find(x => x.id === fx.dataset.fix); if (w) return o.fixCom(doc(o.db, "wishes", w.id), w.x, false, 200);
    const id = e.target.closest("[data-del]")?.dataset.del; if (!id) return;
    if (wArm !== id) { wArm = id; return drawWish(); }
    wArm = null; deleteDoc(doc(o.db, "wishes", id)).then(() => o.say("✓ 댓글을 지웠어요", true)).catch(o.fail);
  };
  $("wiNote").onclick = () => o.needName(() => o.note(wTo));
  $("wishForm").onsubmit = e => {
    e.preventDefault(); const x = $("wiX").value.trim(), to = wTo, d = wDay; if (!x || !wishes) return;
    o.needName(() => { $("wiX").value = ""; o.track(o.F.addDoc)(collection(o.db, "wishes"), { to, d, u: uid, x, at: o.F.serverTimestamp() }).then(() => o.say("✓ 축하를 남겼어요 · 모두에게 보여요", true)).catch(er => { if (wTo === to && !$("wiX").value) $("wiX").value = x; o.fail(er); }); });
  };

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
    $("bdH").textContent = (next ? `다음 음력 생일은 양력 ${next.slice(0, 4)}년 ${Number(next.slice(5, 7))}월 ${Number(next.slice(8))}일이에요. ` : "") + `회원 모두의 ${o.mn("cal")}에 보이고, 생일날 맨 위에 축하가 떠요. 지우려면 월에서 '적지 않음'을 골라요.`;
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
    // at: 적은 때. 생일 마일리지에 써요. 새 보안 규칙을 게시하기 전에는 받아 주지 않아서 빼고 다시 저장해요
    await setDoc(ref, { ...b, at: o.F.serverTimestamp() }).catch(e => { if (e.code !== "permission-denied") throw e; return setDoc(ref, b); }); o.say("✓ 생일을 저장했어요", true);
  }
  // 내 생일이 오늘이거나 지난 7일 안이면 { y: 어느 해 생일인지, d: 날짜, at: 적은 때 }. 음력은 음력 해로 세서 해마다 꼭 한 번이에요
  function myBirth() {
    const b = all?.[uid], t = today(), Y = Number(t.slice(0, 4)); if (!b) return null;
    const x = [Y - 1, Y].map(y => ({ y, d: b.l ? (d => d && iso(d))(lunarDate(y, b.m, b.d)) : birthDates(b, y)[0] })).find(x => x.d && x.d <= t && Date.parse(t) - Date.parse(x.d) <= 7 * DAY);
    return x ? { ...x, at: b.at?.toMillis?.() ?? 0 } : null;
  }
  // 관리자 화면의 회원 정보에 보여 줄 생일. 보기만 해요
  const bday = u => all[u] ? `${all[u].l ? "음력 " : ""}${all[u].m}월 ${all[u].d}일` : "";
  return { myBirth, bday, start, stop, draw, open, fill, check, save, watchDays, extra: () => extra, offs, wish, today, births };
}
