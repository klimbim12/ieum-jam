// 이음마일리지와 내 캐릭터 꾸미기 (index.html 이 불러요. 그림과 물건 목록은 avatar.js)
//   mile/{uid}    내 통장: b 잔액, own 산 물건, s 곡, r 후기, t 수다 글, q 수다 댓글, f 악보, w 자작시, j 악기 신청, gv 오늘 선물한 만큼, y 생일(이 일곱은 처음 쓸 때 생겨요), g 게임한 날, c 댓글, e 반응한 후기, ed 오늘 반응 수, op 방금 한 일. 본인만 읽어요
//   avatars/{uid} 캐릭터 모양. 모두에게 보여요
//   settings/mileage 적립표. 관리자 화면에서 바꿔요
//   mileGifts/{id} 선물: u 준 사람, to 받는 사람, k m 회원끼리 또는 a 운영자가 준 것, n 얼마, w 고른 한마디 또는 x 까닭, at, g 0 기다리는 중, 1 받음, 2 거절, 3 돌려받음
// 한도와 잔액은 보안 규칙이 다시 확인해요. 규칙을 게시하기 전에는 통장이 읽히지 않아서 화면에 아무것도 안 보여요
import { CAT, COLOR, FIRST, DEFS, SETS, LEGEND, MYTH, GENESIS, title, special, avatar, backdrop, faceImg, item, price, tag, owned, pack, unpack, whoFace, watchFaces, standImg, shadeImg, sceneUrl } from "./avatar.js?v=11";

export const BASE = { song: 100, review: 100, game: 50, comment: 20, react: 5, talk: 100, reply: 30, sheet: 100, poem: 100, part: 50, gift: 200, songMax: 6, reviewMax: 1, gameMax: 10, commentMax: 2, reactMax: 2, talkMax: 7, replyMax: 10, sheetMax: 5, poemMax: 1, partMax: 3, giveMax: 300, birth: 500 };
const WORDS = ["고마워요", "축하해요", "응원해요", "함께 연주해서 즐거웠어요", "생일 축하해요", "그냥 주고 싶어서요"], WEEK = 7 * 864e5, GIVE_MIN = 10; // 한마디는 뒤에만 더해요(순서가 저장돼요). 규칙은 열 개까지 받아요
const TALK_FROM = Date.parse("2026-12-26T00:00:00+09:00"), TALK_MIN = 20, REPLY_MIN = 5, POEM_MIN = 50; // 수다, 악보, 자작시, 악기 신청은 이날부터 한 것만, 글자 수가 이만큼은 돼야. 보안 규칙과 같은 값이에요(자작시는 규칙에 10자로 적혀 있고, 50자는 여기서만 봐요)
const REVIEW_MIN = 20, PLAYED = "ieum-played";
const kst = ms => new Date(ms + 9 * 36e5), monOf = ms => { const d = kst(ms); return d.getUTCFullYear() + "-" + (d.getUTCMonth() + 1); }, dayOf = ms => monOf(ms) + "-" + kst(ms).getUTCDate();
const num = n => Number(n).toLocaleString("ko-KR");

const CSS = `
#avDlg[open]{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;border-radius:0;background:var(--bg);color:var(--ink);overscroll-behavior:contain}
#avDlg .admbar>div{max-width:1088px}.av-pt{font:400 26px/1.1 "Black Han Sans",sans-serif;color:#ffd24d;white-space:nowrap;margin-left:auto}.av-pt.minus{color:#ff8b6e}.av-pt small{display:block;font:500 12px/1.3 "Noto Sans KR",sans-serif;color:#c9c7c0}
.av-w{max-width:1120px;margin:0 auto;padding:0 16px calc(110px + env(safe-area-inset-bottom))}
.av-nav{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:12px 0}.av-nav button{border:1.5px solid var(--line);background:var(--card)}.av-nav [aria-pressed=true],.av-pill[aria-pressed=true]{background:var(--ink);color:var(--bg);border-color:var(--ink);font-weight:700}
.av-room{position:relative;height:min(44vh,400px);min-height:280px;overflow:hidden;margin:0 -16px;isolation:isolate}.av-room .av-bg{position:absolute;inset:0;width:100%;height:100%}.av-room .av{position:absolute;inset:8px 0 6px;width:100%;height:calc(100% - 14px)}
.av-nm{display:flex;align-items:center;gap:8px;padding:12px 0}.av-nm label{font-weight:700;flex:none}.av-nm input{flex:1}
.av-pill{border:1.5px solid var(--line);background:var(--card);border-radius:99px;padding:0 14px;flex:none}
.av-tabs{display:flex;gap:6px;overflow-x:auto;padding:4px 3px 10px;margin:0 -3px;scrollbar-width:none}
.av-sw{display:grid;grid-template-columns:repeat(8,minmax(0,44px));gap:7px;padding:2px 0 12px}.av-sw button{width:100%;min-height:0;aspect-ratio:1;padding:0;border-radius:50%;border:2px solid var(--line);background:var(--c)}.av-sw [aria-pressed=true]{outline:3px solid var(--acc);outline-offset:2px}
.av-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(98px,1fr));gap:10px}
.av-it{background:var(--card);border:2px solid var(--line);border-radius:16px;padding:0 0 9px;overflow:hidden;display:flex;flex-direction:column;align-items:stretch;text-align:center;font-size:14px;line-height:1.35}
.av-it .th{display:block;background:#fff1c9;height:104px;overflow:hidden;margin-bottom:7px}.av-it .th svg{display:block;width:100%;height:100%}.av-it b{font-weight:500;padding:0 4px}.av-it i{font-style:normal;font-weight:700;color:var(--acc)}.av-it i.own{color:var(--teal)}
.av-it[aria-pressed=true]{border-color:var(--acc);box-shadow:0 0 0 1px var(--acc)}
.av-it{position:relative;isolation:isolate}.av-it .off{font-size:12px;font-weight:700;line-height:1.3;background:var(--teal);color:#fff;border-radius:99px;padding:4px 10px;margin:4px auto 0}.av-it .nw{position:absolute;right:7px;top:7px;z-index:1;background:#ff5a36;color:#fff;font:700 11px/1 "Noto Sans KR",sans-serif;padding:4px 7px;border-radius:99px}
.av-it.g1 .th{background:linear-gradient(160deg,#e3f3ff,#f3e6ff)}.av-it.g2{border-color:#e0b23c}.av-it.g2 .th{background:linear-gradient(160deg,#3a2c6e,#8a4f9e 60%,#ffb86b);position:relative;overflow:hidden}.av-it.g2 .th:after{content:"";position:absolute;inset:-40% auto -40% -60%;width:40%;background:linear-gradient(90deg,#fff0,#ffffff70,#fff0);transform:rotate(18deg)}.av-it.g3{border-color:#ff9a3c;box-shadow:0 0 0 1px #ffc933,0 4px 16px #ffb03c55}.av-it.g3 .th{background:radial-gradient(circle at 50% 40%,#fff6cf,#ffc94d 55%,#ff8fc0);position:relative;overflow:hidden}.av-it.g3 .th:after{content:"";position:absolute;inset:-40% auto -40% -60%;width:40%;background:linear-gradient(90deg,#fff0,#ffffffb0,#fff0);transform:rotate(18deg)}.av-it .wn{display:block;font-size:12px;line-height:1.35;color:var(--soft,inherit);opacity:.85}.av-it .gr{font-style:normal;font-size:12px;font-weight:700;color:#a36a00}
.av-it:is(.g4,.g5){border-color:#0000;background:linear-gradient(var(--card),var(--card)) padding-box,linear-gradient(135deg,#ff7ac8,#ffd86b,#6ff0c0,#5fb8ff,#a878ff) border-box;box-shadow:0 0 0 1px #a878ff66,0 6px 18px #a878ff55}.av-it:is(.g2,.g3,.g4,.g5)[aria-pressed=true]{outline:3px solid var(--acc);outline-offset:2px}.av-it.g5{box-shadow:0 0 0 2px #ffd84a,0 8px 24px #ff7ac877}
.av-it:is(.g4,.g5) .th{background:radial-gradient(circle at 50% 40%,#6a3fd0,#1d1358 75%);position:relative;overflow:hidden}.av-it:is(.g4,.g5) .th:after{content:"";position:absolute;inset:-40% auto -40% -60%;width:40%;background:linear-gradient(90deg,#fff0,#ffffff70,#fff0);transform:rotate(18deg)}
@media(prefers-reduced-motion:no-preference){.av-it:is(.g2,.g3,.g4,.g5) .th:after{animation:avShine 3.6s ease-in-out infinite}.av-room.yay .av{animation:avYay .7s ease-out}}@keyframes avShine{0%,55%{left:-60%}100%{left:130%}}@keyframes avYay{30%{transform:translateY(-26px) scale(1.04)}60%{transform:none}78%{transform:translateY(-8px)}}
.av-pop{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:2}.av-pop i{position:absolute;left:50%;top:46%;width:10px;height:14px;border-radius:3px;opacity:0;animation:avPop 1.3s ease-out forwards}@keyframes avPop{0%{opacity:1;transform:translate(0,0)}100%{opacity:0;transform:translate(var(--x),var(--y)) rotate(var(--r))}}
.av-sets{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}.av-set{padding:0 0 11px;border:2px solid var(--line);border-radius:18px;overflow:hidden;background:var(--card);display:block;text-align:center;font-size:15px;line-height:1.4}.av-set[aria-pressed=true]{border-color:var(--acc);box-shadow:0 0 0 1px var(--acc)}.av-set .sc{position:relative;display:block;height:176px;overflow:hidden;margin-bottom:8px}.av-set .av-bg{position:absolute;inset:0;width:100%;height:100%}.av-set .av{position:absolute;inset:8px 0 4px;width:100%;height:calc(100% - 12px)}.av-set b,.av-set i{display:block;font-style:normal}.av-set i{color:var(--acc);font-weight:700}.av-set i.own{color:var(--teal)}
.av-wish{display:grid;grid-template-columns:84px 1fr;gap:4px 14px;align-items:center;background:var(--card);border:1px solid var(--line);border-radius:18px;padding:12px;margin-bottom:14px}.av-wish .th{grid-row:1/4;height:84px;border-radius:12px;overflow:hidden;background:#fff1c9}.av-wish .th svg{display:block;width:100%;height:100%}.av-wish p{margin:0;font-size:15px;line-height:1.4}.av-wish .av-bar{grid-column:2;margin:2px 0}.av-wish .row{grid-column:1/-1;margin-top:6px}
.av-buy{position:fixed;left:0;right:0;bottom:0;background:#16171c;color:#fff;padding:12px 16px calc(12px + env(safe-area-inset-bottom));z-index:2}.av-buy>div{max-width:1088px;margin:0 auto;display:flex;align-items:center;gap:8px}.av-buy p{margin:0;flex:1;font-size:15px;line-height:1.35}.av-buy p b{color:#ffd24d}.av-buy button{flex:none;padding:0 14px}@media(max-width:520px){.av-buy>div{flex-wrap:wrap}.av-buy p{flex:1 0 100%}.av-buy button{flex:1}}.av-buy .ghost{border-color:#555862}
#avDlg h3{font:400 24px/1.2 "Black Han Sans",sans-serif;margin:24px 0 10px}
.av-earn{display:grid;gap:10px;margin-top:4px}.av-earn>div{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px 16px;display:grid;grid-template-columns:1fr auto;gap:2px 12px;align-items:center}.av-earn strong{font-size:18px}.av-earn em{font:400 30px/1 "Black Han Sans",sans-serif;color:var(--acc)}.av-earn p{margin:0;color:var(--mute);font-size:15px;grid-column:1/-1}.av-earn button{grid-column:1/-1;margin-top:8px}
.av-bar{height:8px;border-radius:9px;background:var(--line);grid-column:1/-1;margin-top:8px;overflow:hidden}.av-bar u{display:block;height:100%;background:var(--teal)}
.av-set small{display:block;padding:0 10px;color:var(--mute);font-size:14px;overflow-wrap:anywhere}
:is(.av-idea,.av-rec) :is(textarea,input){font:inherit;font-weight:400;font-size:16px;color:inherit;width:100%;box-sizing:border-box;border:1.5px solid var(--line);border-radius:12px;background:var(--bg);padding:10px 12px;resize:vertical}:is(.av-idea,.av-rec) ul{list-style:none;margin:0;padding:0}:is(.av-idea,.av-rec) li{border-top:1px dashed var(--line);padding:10px 0;display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center;justify-content:space-between}:is(.av-idea,.av-rec) li p{margin:0;flex:1 0 100%;white-space:pre-wrap;overflow-wrap:anywhere}:is(.av-idea,.av-rec) small{color:var(--mute);font-size:14px}:is(.av-idea,.av-rec) li button{min-height:40px;font-size:14px}
:is(.av-gift,.av-idea,.av-rec){margin:0 0 14px;background:var(--card);border:1px solid var(--line);border-radius:18px;padding:0 16px}:is(.av-gift,.av-idea,.av-rec) summary{padding:14px 0;font-weight:700;font-size:18px;cursor:pointer}:is(.av-gift,.av-idea,.av-rec) form{display:grid;gap:12px;padding:0 0 16px}:is(.av-gift,.av-idea,.av-rec) label{display:grid;gap:4px;font-weight:700}:is(.av-gift,.av-idea,.av-rec) :is(select,input){font:inherit;font-weight:400;font-size:16px;color:inherit;width:100%;min-height:48px;border:1.5px solid var(--line);border-radius:12px;background:var(--bg);padding:0 12px}:is(.av-gift,.av-idea,.av-rec) .qk{display:flex;flex-wrap:wrap;gap:6px}
.av-got{background:var(--accbg);border-radius:18px;padding:14px 16px;margin-bottom:12px;display:grid;gap:6px}.av-got p{margin:0}.av-got small{color:var(--mute);font-size:14px}.av-got .row{margin-top:4px}.av-list small{display:block;color:var(--mute);font-size:14px}
.av-list{list-style:none;margin:0;padding:0}.av-list li{border-top:1px solid var(--line);padding:10px 0;display:flex;gap:12px;justify-content:space-between}.av-list li span{overflow-wrap:anywhere}.av-list li strong{flex:none}.av-rule li{display:block}.av-rule b{display:block}
.chip:has(.fc){display:inline-flex;align-items:center}.chip .fc{margin:0 6px 0 -8px}.rvc .who .fc{margin-right:8px}#meBtn .fc{position:absolute;inset:0;width:100%!important;height:100%!important}
/* 휴대폰: 아래로 내려도 내 캐릭터와 칸 고르기가 위에 남아요. 내린 만큼(--avc) 줄어들고, 줄어든 만큼 아래를 비워서 화면이 튀지 않아요 (shrink) */
@media(max-width:859px){.av-left{display:contents}.av-room{position:sticky;top:var(--avt,60px);z-index:1;height:calc(var(--avh) - var(--avc,0px));min-height:0;margin-bottom:var(--avc,0px);--avh:max(280px,min(44vh,400px))}.av-tabs{position:sticky;top:calc(var(--avt,60px) + var(--avs,200px));z-index:1;background:var(--bg);margin:0 -16px;padding:8px 16px}.av-dress>div:last-child{min-height:70vh}}
@media(max-width:859px) and (max-height:500px){.av-dress{display:grid;grid-template-columns:38vw minmax(0,1fr);gap:0 16px;align-items:start}.av-left{display:block;position:sticky;top:var(--avt,60px)}.av-room{position:relative;top:0;margin:0;border-radius:18px;--avh:calc(100vh - var(--avt,60px) - 76px)}.av-tabs{top:var(--avt,60px);margin:0;padding:8px 0}}
@media(min-width:860px){.av-dress{display:grid;grid-template-columns:400px minmax(0,1fr);gap:28px;align-items:start}.av-left{position:sticky;top:76px}.av-room{margin:0;border-radius:22px;height:440px}.av-tabs{flex-wrap:wrap}.av-earn{grid-template-columns:repeat(3,1fr)}.av-two{display:grid;grid-template-columns:1fr 1fr;gap:0 32px}}`;

// F: firestore 함수들, track: 저장이 늦으면 알려 주는 포장, say(글, 잘됐는지), myName(), changed(): 화면 다시 그리기, go(어디): 이음 화면으로
// reviews 가 거짓이면 후기로 쌓는 칸(후기, 댓글, 반응)을 안 보여요. 이미 받은 것은 기록에 그대로 나와요
// members(): 선물할 수 있는 회원 [[id, 보이는 이름]]
export function createMile({ mn, F, db, reviews, dlg, esc, track, say, myName, nm, changed, go, members }) {
  let uid = null, M = null, cfg = null, looks = {}, un = [], ready = false, busy = false, seen = false, posts = null, bad = new Set(), gone = new Set(); // gone: 방금 지워서 아직 목록에 남아 있을 수 있는 글
  let view = "dress", tab = "pick", outfit = -1, wish = null, tryOn = {}, look = null, saveT = 0, paying = false, named = false; // named: 이름이 서버에 저장됐는지. 규칙은 이름이 있는 회원에게만 통장을 만들어 줘요
  let maker = false, ideas = null, makers = [], picks = null, gin = null, gout = null, giving = null, arm = "", armAt = 0; // gin 받은 선물, gout 준 선물(null 이면 아직 못 읽음. 새 보안 규칙을 게시하기 전에는 선물 칸이 안 보여요), arm 한 번 더 눌러야 하는 단추
  document.head.insertAdjacentHTML("beforeend", `<style>${CSS}</style>`);
  const C = () => ({ ...BASE, ...cfg }), ref = () => F.doc(db, "mile", uid), today = () => kst(Date.now()).getUTCDate();

  function stop() {
    un.forEach(f => f()); un = []; unIdea = null; clearTimeout(saveT); saveT = 0; outfit = -1; wish = null;
    maker = false; ideas = null; makers = []; picks = null; uid = M = cfg = posts = look = gin = gout = null; giving = null; arm = ""; looks = {}; seen = ready = busy = paying = named = false; looked = {}; bad = new Set(); gone = new Set(); tryOn = {};
    if (dlg.open) dlg.close(); dlg.innerHTML = "";
  }
  function start(u) {
    stop(); uid = u;
    try { const [k, i] = (localStorage.getItem("ieum-wish-" + u) || "").split(":"); if (CAT[k] && Object.hasOwn(CAT[k][1], i)) wish = [k, i]; } catch (e) {} // 갖고 싶은 것 하나. 이 기기에만 적어 둬요
    const quiet = e => { if (e.code !== "permission-denied") console.error(e); };
    un = [
      F.onSnapshot(F.doc(db, "users", u), { includeMetadataChanges: true }, s => { const was = named; named = s.exists() && !!s.data().name && !s.metadata.hasPendingWrites && !s.metadata.fromCache; if (named && !was) sync(); }, quiet),
      F.onSnapshot(ref(), s => {
        if (s.metadata.hasPendingWrites || (s.metadata.fromCache && !s.exists())) return;
        M = s.data() || null; ready = true; sync(); draw(); changed();
      }, e => { quiet(e); ready = false; changed(); }),
      F.onSnapshot(F.doc(db, "settings", "makers"), s => { makers = s.data()?.u || []; maker = makers.includes(u); if (maker) watchIdeas(u, quiet); draw(); }, quiet), // 새 보안 규칙을 게시하기 전에는 아무도 아니에요
      F.onSnapshot(F.collection(db, "makerPicks"), s => {
        picks = s.docs.map(d => ({ ...d.data({ serverTimestamps: "estimate" }), id: d.id })).map(x => ({ ...x, at: x.at?.toMillis?.() ?? Date.now(), ...readPick(x.l) })).filter(x => Object.keys(x.s).length).sort((a, b) => b.at - a.at); draw(); changed();
      }, e => { quiet(e); picks = null; }),
      F.onSnapshot(F.doc(db, "settings", "mileage"), s => { cfg = s.data() || {}; bad.clear(); sync(); draw(); changed(); }, e => { quiet(e); }),
      ...["to", "u"].map(k => F.onSnapshot(F.query(F.collection(db, "mileGifts"), F.where(k, "==", u)), s => {
        const l = s.docs.map(d => ({ ...d.data({ serverTimestamps: "estimate" }), id: d.id })).map(g => ({ ...g, at: g.at?.toMillis?.() ?? Date.now() })).sort((a, b) => b.at - a.at);
        if (k === "to") gin = l; else gout = l.filter(g => g.k === "m"); if (!s.metadata.hasPendingWrites) sync(); draw(); changed();
      }, e => { quiet(e); if (k === "to") gin = null; else gout = null; })),
      F.onSnapshot(F.collection(db, "avatars"), s => { looks = {}; seen = true; s.forEach(d => looks[d.id] = d.data()); if (saveT || paying) looks[uid] = packed(); else look = null; draw(); changed(); }, quiet)
    ];
  }

  // 의상 제작자가 관리자에게 보낸 영감 (makerIdeas). 못 읽으면 칸이 안 보여요
  let unIdea = null;
  function watchIdeas(u, quiet) {
    if (unIdea) return;
    un.push(unIdea = F.onSnapshot(F.query(F.collection(db, "makerIdeas"), F.where("u", "==", u)), s => {
      ideas = s.docs.map(d => ({ ...d.data({ serverTimestamps: "estimate" }), id: d.id })).map(x => ({ ...x, at: x.at?.toMillis?.() ?? Date.now() })).sort((a, b) => b.at - a.at); draw();
    }, e => { quiet(e); ideas = null; draw(); }));
  }
  function drawIdeas() {
    const box = $(".av-idea"); box.hidden = !maker || !ideas || tab !== "pick"; if (box.hidden) return;
    const day = t => { const d = kst(t); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; };
    box.querySelector("ul").innerHTML = ideas.map(x => `<li><p>${esc(x.x)}</p><small>${day(x.at)} · ${x.r ? "✓ 관리자가 읽었어요" : "아직 안 읽었어요"}</small><button type="button" class="ghost" data-idel="${x.id}">${arm === "idel" + x.id ? "한 번 더 누르면 지워져요" : "지우기"}</button></li>`).join("");
  }
  async function sendIdea(e) {
    e.preventDefault(); const f = e.target, x = f.x.value.trim(), b = f.querySelector(".pri"), u = uid; if (!x || b.disabled) return;
    b.disabled = true;
    try { await track(F.addDoc)(F.collection(db, "makerIdeas"), { u, x, at: F.serverTimestamp(), r: false }); if (uid === u) { f.reset(); say("✓ 관리자에게 영감을 보냈어요", true); } }
    catch (er) { console.error(er); if (uid === u) say("보내지 못했어요. 쓴 글은 그대로 있으니 잠시 뒤 다시 해 주세요."); }
    b.disabled = false;
  }

  // 의상 제작자가 추천한 코디 (makerPicks). 몸(얼굴, 머리)은 빼고 걸친 것만 담아요. 제작자에서 빠지면 추천도 안 보여요
  const PICK = ["top", "bot", "acc", "hat", "eye", "back", "st", "fx", "inst", "spk", "pal", "stage"], PICK_MAX = 12;
  function readPick(l) {
    const s = {}; let tc;
    for (const kv of String(l ?? "").split(";")) { const [k, v] = kv.split("="); if (PICK.includes(k) && Object.hasOwn(CAT[k][1], v)) s[k] = v; else if (k === "tc" && COLOR.tc[1][v]) tc = +v; }
    return { s, tc };
  }
  const nowPick = () => PICK.filter(k => ["top", "bot"].includes(k) || mine()[k] !== bare(k)).map(k => [k, mine()[k]]);
  const picked = () => (picks || []).filter(p => makers.includes(p.u));
  // 한 벌 코디: 정해 둔 것은 번호, 제작자의 추천은 "p:문서"
  const setOf = id => { const p = String(id).startsWith("p:") && picked().find(x => "p:" + x.id === id); return p ? [p.n, p.s, p.tc] : SETS[id]; };
  function drawRec() {
    const box = $(".av-rec"); box.hidden = !maker || !picks || tab !== "pick"; if (box.hidden) return;
    box.querySelector("[data-rn]").textContent = nowPick().filter(([k, i]) => i !== "auto").map(([k, i]) => CAT[k][1][i].n).join(", ");
    box.querySelector("ul").innerHTML = picks.filter(p => p.u === uid).map(p => `<li><p><b>${esc(p.n)}</b>${p.x ? "<br>" + esc(p.x) : ""}</p><button type="button" class="ghost" data-rdel="${p.id}">${arm === "rdel" + p.id ? "한 번 더 누르면 내려가요" : "추천 내리기"}</button></li>`).join("");
  }
  async function sendRec(e) {
    e.preventDefault(); const f = e.target, n = f.n.value.trim(), x = f.x.value.trim(), b = f.querySelector(".pri"), u = uid; if (!n || b.disabled) return;
    if (picks.filter(p => p.u === u).length >= PICK_MAX) return say(`추천은 ${PICK_MAX}개까지 올릴 수 있어요. 예전 추천을 하나 내리고 다시 해 주세요.`);
    b.disabled = true; const l = nowPick().map(([k, i]) => `${k}=${i};`).join("") + (item("top", mine().top).c ? `tc=${mine().tc};` : "");
    try { await track(F.addDoc)(F.collection(db, "makerPicks"), { u, n, x, l, at: F.serverTimestamp() }); if (uid === u) { f.reset(); say("✓ 회원들에게 코디를 추천했어요", true); } }
    catch (er) { console.error(er); if (uid === u) say("추천하지 못했어요. 쓴 글은 그대로 있으니 잠시 뒤 다시 해 주세요."); }
    b.disabled = false;
  }

  // 통장을 한 번 고쳐요. make(지금 통장) 이 바뀔 칸을 주고, also(tx) 는 꼭 함께 저장할 다른 글이에요
  async function write(make, also) {
    const u = uid, r = ref();
    const next = await track(() => F.runTransaction(db, async tx => {
      const now = (await tx.get(r)).data(), patch = make(now); let v = null;
      if (patch) { v = { ...now, ...patch }; tx.set(r, v); }
      also?.(tx); return v;
    }))();
    if (next && uid === u) M = next;
    return next;
  }
  const F1 = c => ({ reviews: "r", reviewComments: "c", lounge: "t", loungeComments: "q", files: "f", poems: "w", chat: "j" })[c] || "s"; // 모아 둔 곳 → 통장 칸
  const keyOf = (c, id, r) => F1(c) === "s" ? c + ":" + id : r ? r + ":" + id : id; // r: 수다 댓글이면 어느 글에 달았는지, 악보(files)와 악기 신청(chat)이면 어느 곡 아래인지
  const find = (f, key) => M && Object.keys(M[f] || {}).find(m => key in M[f][m]);
  const count = (f, m) => { const x = M[f]?.[m]; return Array.isArray(x) ? x.length : Object.keys(x || {}).length; };

  // 아직 안 받은 것을 찾아 하나씩 받아요: 첫 선물, 내가 올린 곡과 후기, 오늘 한 게임
  function nextEarn() {
    const c = C();
    if (!M) return bad.has("gift") || !named ? null : { id: "gift", amt: c.gift, make: now => now ? null : { b: c.gift, own: [], s: {}, r: {}, g: {}, c: {}, e: {}, ed: { d: "", n: 0 }, op: { k: "gift" } } };
    const list = [
      ...posts.songs.map(p => ({ ...p, f: "s", key: p.c + ":" + p.id, amt: c.song, max: c.songMax, op: { k: "song", c: p.c, id: p.id } })),
      ...posts.comments.map(p => ({ ...p, f: "c", day: 1, key: p.id, amt: c.comment, max: c.commentMax, op: { k: "comment", id: p.id } })),
      ...posts.talks.filter(p => p.at >= TALK_FROM && [...p.x].length >= TALK_MIN).map(p => ({ ...p, f: "t", day: 1, key: p.id, amt: c.talk, max: c.talkMax, op: { k: "talk", id: p.id } })),
      ...posts.replies.filter(p => p.at >= TALK_FROM && [...p.x].length >= REPLY_MIN).map(p => ({ ...p, f: "q", day: 1, key: p.r + ":" + p.id, amt: c.reply, max: c.replyMax, op: { k: "reply", id: p.id } })),
      ...posts.sheets.filter(p => p.at >= TALK_FROM).map(p => ({ ...p, f: "f", day: 1, key: p.r + ":" + p.id, amt: c.sheet, max: c.sheetMax, op: { k: "sheet", id: p.id, r: p.r } })),
      ...posts.poems.filter(p => p.at >= TALK_FROM && [...p.x].length >= POEM_MIN).map(p => ({ ...p, f: "w", day: 1, key: p.id, amt: c.poem, max: c.poemMax, op: { k: "poem", id: p.id } })),
      ...posts.joins.filter(p => p.at >= TALK_FROM).map(p => ({ ...p, f: "j", day: 1, key: p.r + ":" + p.id, amt: c.part, max: c.partMax, op: { k: "part", id: p.id, r: p.r } })),
      ...posts.reviews.filter(p => [...p.x].length >= REVIEW_MIN).map(p => ({ ...p, f: "r", key: p.id, amt: c.review, max: c.reviewMax, op: { k: "review", id: p.id } }))
    ].filter(p => p.at && p.amt > 0).sort((a, b) => a.at - b.at);
    for (const p of list) {
      const m = (p.day ? dayOf : monOf)(p.at); if (bad.has(p.key) || gone.has(p.key) || find(p.f, p.key) || count(p.f, m) >= p.max) continue;
      return { id: p.key, amt: p.amt, make: now => p.key in (now[p.f]?.[m] || {}) ? null : { b: now.b + p.amt, [p.f]: { ...now[p.f], [m]: { ...now[p.f]?.[m], [p.key]: p.amt } }, op: p.op } };
    }
    // 운영자가 준 것은 바로 받고, 거절됐거나 7일이 지난 선물은 돌려받아요
    for (const g of [...(gin || []).filter(g => g.k === "a" && g.g === 0), ...(gout || []).filter(g => g.g === 2 || (g.g === 0 && Date.now() > g.at + WEEK + 6e4))]) {
      const k = "@" + g.id, back = g.k === "m"; if (bad.has(k)) continue;
      return { id: k, amt: g.n, msg: back ? `선물한 마일리지 ${num(g.n)}이 돌아왔어요` : `🎁 운영자가 이음마일리지 ${num(g.n)}을 주었어요: ${g.x}`, make: now => ({ b: now.b + g.n, op: { k: back ? "back" : "got", id: g.id } }), also: tx => tx.update(F.doc(db, "mileGifts", g.id), { g: back ? 3 : 1 }), done: () => { g.g = back ? 3 : 1; } };
    }
    // 생일: 7일 전까지 적어 둔 생일만, 한 해에 한 번
    const bd = posts.birth;
    if (bd && c.birth && gin && !M.y?.[bd.y] && !bad.has("birth") && (!bd.at || bd.at <= Date.parse(bd.d + "T00:00:00+09:00") - WEEK))
      return { id: "birth", amt: c.birth, msg: `🎂 생일 축하해요! 이음마일리지 ${num(c.birth)}을 선물로 드려요`, make: now => now.y?.[bd.y] ? null : { b: now.b + c.birth, y: { ...now.y, [bd.y]: c.birth }, op: { k: "birth", y: bd.y } } };
    let played = null; try { played = localStorage.getItem(PLAYED); } catch (e) {}
    if (played && !bad.has("game")) {
      const m = monOf(Date.now()), d = today(), days = M.g[m] || [];
      if (days.includes(d) || days.length >= c.gameMax || !c.game) { unplay(); return null; }
      return { id: "game", amt: c.game, done: unplay, make: now => (now.g[m] || []).includes(d) ? null : { b: now.b + c.game, g: { ...now.g, [m]: [...(now.g[m] || []), d] }, op: { k: "game" } } };
    }
    return null;
  }
  // 다른 회원의 후기에 반응을 남겼을 때 불러요. 한 후기에 한 번, 하루 한도까지만 쌓여요
  async function reacted(id) {
    const c = C(), d = dayOf(Date.now()), used = () => M.ed.d === d ? M.ed.n : 0;
    if (!ready || !M || !cfg || !c.react || M.e[id] || used() >= c.reactMax) return;
    try {
      const v = await write(now => {
        const n = now.ed.d === d ? now.ed.n : 0; if (now.e[id] || n >= c.reactMax) return null;
        return { b: now.b + c.react, e: { ...now.e, [id]: [d, c.react] }, ed: { d, n: n + 1 }, op: { k: "react", id } };
      });
      if (v) { say(`✓ 이음마일리지 ${num(c.react)}이 쌓였어요`, true); draw(); changed(); }
    } catch (e) { console.warn("mile react", e); }
  }
  // 그 후기에 남긴 내 반응이 하나도 안 남게 될 때: 받은 마일리지도 함께 빼요
  async function unreact(id, del) {
    let amt = 0;
    await write(now => {
      amt = 0; if (!now?.e[id]) return null;
      const { [id]: v, ...e } = now.e; amt = v[1];
      return { b: now.b - amt, e, ed: v[0] === now.ed.d ? { d: now.ed.d, n: now.ed.n - 1 } : now.ed, op: { k: "noreact", id } };
    }, del);
    draw(); changed(); return amt;
  }
  const unplay = () => { try { localStorage.removeItem(PLAYED); } catch (e) {} };
  async function sync() {
    if (!ready || !cfg || !posts || busy) return;
    busy = true; const u = uid, more = []; let sum = 0, gift = false;
    try {
      for (let e; uid === u && (e = nextEarn());) {
        try { if (await write(e.make, e.also)) { if (e.msg) more.push(e.msg); else sum += e.amt; if (e.id === "gift") gift = true; } e.done?.(); if (e.id === "gift" && !M) break; }
        catch (er) { console.warn("mile", e.id, er); bad.add(e.id); } // 규칙이 안 받아 준 것은 다시 열 때까지 또 해 보지 않아요
      }
    } finally { if (uid === u) busy = false; }
    if (uid !== u) return;
    if (sum || more.length) { say([...more, !sum ? "" : gift ? `✓ 이음마일리지가 열렸어요! ${num(sum)}을 받았어요. 오른쪽 위 내 메뉴에서 캐릭터를 꾸며 보세요` : `✓ 이음마일리지 ${num(sum)}이 쌓였어요`].filter(Boolean).join("\n"), true); draw(); changed(); }
  }

  // ----- 선물 -----
  const waiting = () => (gin || []).filter(g => g.k === "m" && g.g === 0 && Date.now() < g.at + WEEK), gaveToday = () => M.gv?.d === dayOf(Date.now()) ? M.gv.n : 0;
  const canGive = () => Math.max(0, Math.min(C().giveMax - gaveToday(), M.b));
  // 한 번 더 눌러야 하는 단추. 빠르게 두 번 눌린 것은 한 번으로 쳐요
  const sure = k => { if (arm === k) { if (Date.now() - armAt < 500) return false; arm = ""; return true; } arm = k; armAt = Date.now(); return false; };
  async function give(to, n, w) {
    const r = F.doc(F.collection(db, "mileGifts")), d = dayOf(Date.now());
    await write(now => { const sum = (now.gv?.d === d ? now.gv.n : 0) + n; if (now.b < n || sum > C().giveMax) throw { code: "short" }; return { b: now.b - n, gv: { d, n: sum }, op: { k: "give", id: r.id } }; },
      tx => tx.set(r, { u: uid, to, k: "m", n, w, g: 0, at: F.serverTimestamp() }));
  }
  async function answer(id, yes) {
    const g = waiting().find(g => g.id === id), r = F.doc(db, "mileGifts", id), u = uid; if (!g || giving) return;
    giving = id; draw();
    try {
      if (yes) await write(now => ({ b: now.b + g.n, op: { k: "got", id } }), tx => tx.update(r, { g: 1 })); else await track(F.updateDoc)(r, { g: 2 });
      if (uid !== u) return; g.g = yes ? 1 : 2; say(yes ? `✓ 이음마일리지 ${num(g.n)}을 받았어요` : "✓ 거절했어요. 마일리지는 준 분에게 돌아가요", true);
    } catch (e) { console.error(e); if (uid === u) say("저장하지 못했어요. 잠시 뒤 다시 해 주세요."); }
    if (uid === u) { giving = null; draw(); changed(); }
  }

  // 내 글을 내가 지울 때: 받은 마일리지를 빼는 것과 지우는 것을 한 번에 저장해요. 뺀 만큼을 돌려줘요
  async function drop(c, id, del, r) {
    const f = F1(c), key = keyOf(c, id, r); let amt = 0;
    gone.add(key);
    await write(now => {
      const m = Object.keys(now?.[f] || {}).find(m => key in now[f][m]); amt = 0; if (!m) return null;
      const { [key]: v, ...rest } = now[f][m]; amt = v;
      return { b: now.b - v, [f]: { ...now[f], [m]: rest }, op: f === "s" ? { k: "nosong", c, id, m } : { k: { r: "noreview", c: "nocomment", t: "notalk", q: "noreply", f: "nosheet", w: "nopoem", j: "nopart" }[f], id, m, ...(r && { r }) } };
    }, del).catch(e => { gone.delete(key); throw e; });
    draw(); changed(); return amt;
  }
  // 운영자가 지운 내 수다 글과 댓글과 시, 운영자나 곡 주인이 지운 내 악보: 이음을 열 때 하루 한 번, 최근 14일 것 가운데 화면에 없는 것이 정말 지워졌는지 보고 받은 마일리지를 빼요
  // 글이 통째로 지워져서 함께 사라진 댓글은 그대로 둬요
  let looked = {};
  async function lookGone(k) { // k: "" 수다, f 악보, w 시
    if (looked[k] || !ready || !M || !posts?.[{ f: "sheetOn", w: "poemOn" }[k] || "talkOn"]) return; looked[k] = true;
    const u = uid, box = `ieum-mile-look-${k && k + "-"}${u}`, day = dayOf(Date.now()), from = Date.now() - 14 * 864e5; let sum = 0;
    try { if (localStorage.getItem(box) === day) return; } catch (e) {}
    const here = new Set(k === "f" ? posts.sheets.map(p => p.r + ":" + p.id) : k === "w" ? posts.poems.map(p => p.id) : [...posts.talks.map(p => p.id), ...posts.replies.map(p => p.r + ":" + p.id)]), old = d => { const [y, m, n] = d.split("-"); return Date.UTC(y, m - 1, n) < from; };
    const keys = f => Object.entries(M[f] || {}).filter(([d]) => !old(d)).flatMap(([, x]) => Object.keys(x)).filter(k => !here.has(k)).slice(-60);
    const none = async (...at) => !(await F.getDocFromServer(F.doc(db, ...at))).exists();
    try {
      if (k === "w") for (const id of keys("w")) if (await none("poems", id)) { if (uid !== u) return; sum += await drop("poems", id); }
      if (k === "f") for (const x of keys("f")) { const [r, id] = x.split(":"); if (await none("songs", r, "files", id)) { if (uid !== u) return; sum += await drop("files", id, null, r); } }
      if (!k) for (const id of keys("t")) if (await none("lounge", id)) { if (uid !== u) return; sum += await drop("lounge", id); }
      if (!k) for (const x of keys("q")) { const [r, id] = x.split(":"); if (await none("loungeComments", id) && !await none("lounge", r)) { if (uid !== u) return; sum += await drop("loungeComments", id, null, r); } }
      if (uid === u) localStorage.setItem(box, day);
    } catch (e) { console.warn("mile look", e); }
    if (sum && uid === u) say(`${k === "f" ? "지워진 악보로" : k === "w" ? "지워진 시로" : mn("l") + "에서 지워진 글로"} 받은 이음마일리지 ${num(sum)}이 빠졌어요`, true);
  }

  // ----- 꾸미기 화면 -----
  const $ = s => dlg.querySelector(s);
  const mine = () => look = look || (looks[uid] ? unpack(looks[uid]) : { ...FIRST, name: [...(myName() || "")].slice(0, 8).join("") });
  // 의상 제작자는 꾸미기의 모든 물건을 사지 않아도 써요 (settings/makers, 관리자 화면에서 골라요)
  const everything = Object.keys(CAT).flatMap(k => Object.keys(CAT[k][1]).filter(i => price(k, i)).map(i => tag(k, i)));
  const gear = () => !M ? [] : maker ? [...M.own, ...everything] : M.own;
  const packed = () => pack(mine(), gear());
  function save(now) {
    clearTimeout(saveT); saveT = 0; looks[uid] = packed(); changed();
    const send = () => { saveT = 0; track(F.setDoc)(F.doc(db, "avatars", uid), packed()).catch(e => { console.error(e); say("캐릭터를 저장하지 못했어요. 잠시 뒤 다시 해 주세요."); }); };
    if (now) send(); else saveT = setTimeout(send, 900);
  }
  function open(v) {
    if (!ready || !M) return; view = v || "dress"; tryOn = {}; outfit = -1; look = null;
    dlg.innerHTML = `${DEFS}<div class="admbar"><div><h2 id="avT">내 캐릭터</h2><div class="av-pt" aria-live="polite"></div><button type="button" data-x>‹ 이음으로</button></div></div>
      <div class="av-w"><div class="av-nav"><button type="button" data-v="dress">꾸미기</button><button type="button" data-v="earn">이음마일리지</button></div>
      <section class="av-dress" data-s="dress"><div class="av-left"><div class="av-room"></div>
        <div class="av-nm"><label for="avName">이름</label><input id="avName" maxlength="8" autocomplete="off" placeholder="8자까지"><button type="button" class="av-pill" data-sign>이름판</button></div></div>
        <div><div class="av-tabs"></div><details class="av-rec" hidden><summary>👗 회원들에게 코디 추천하기</summary><form>
        <p class="hint" style="margin:0">지금 내 캐릭터가 걸친 그대로 추천해요. 옷, 모자, 악기 칸에서 먼저 입혀 보세요. 얼굴과 머리는 빼고 담아요.</p><p style="margin:0"><b>담을 것</b> <span data-rn></span></p>
        <label>코디 이름<input name="n" maxlength="20" autocomplete="off" required placeholder="예: 봄밤의 산책"></label>
        <label>한마디 (안 써도 돼요)<input name="x" maxlength="80" autocomplete="off" placeholder="예: 잔잔한 어쿠스틱 곡에 어울려요"></label><button class="pri">이 코디 추천하기</button></form><ul></ul></details><details class="av-idea" hidden><summary>💡 관리자에게 영감 보내기</summary><form>
        <label>떠오른 생각<textarea name="x" maxlength="500" rows="4" required placeholder="예: 봄 공연에 어울리는 연둣빛 자수 조끼를 만들면 좋겠어요"></textarea></label>
        <p class="hint" style="margin:0">만들고 싶은 옷이나 물건, 색, 분위기, 어울리는 팀이나 곡을 자유롭게 적어 주세요. 운영자들만 읽어요.</p><button class="pri">영감 보내기</button></form><ul></ul></details><div class="av-pick"></div><div class="av-sw"></div><p class="hint av-tip" style="margin:0 0 10px"></p><div class="av-grid"></div></div></section>
      <section data-s="earn"><div class="av-gin"></div><details class="av-gift" hidden><summary>🎁 마일리지 선물하기</summary><form>
        <label>받는 분<select name="to" required></select></label>
        <label>얼마나<input name="n" type="number" inputmode="numeric" min="${GIVE_MIN}" step="1" value="100" required></label><div class="qk">${[50, 100, 200, 300].map(n => `<button type="button" class="av-pill" data-gn="${n}">${n}</button>`).join("")}</div>
        <label>한마디<select name="w">${WORDS.map((x, i) => `<option value="${i}">${x}</option>`).join("")}</select></label>
        <p class="hint" data-gh style="margin:0"></p><button class="pri">선물하기</button></form></details><div class="av-eb"></div></section></div>
      <div class="av-buy" hidden><div><p></p><button type="button" class="ghost" data-undo>벗기</button><button type="button" class="ghost" data-want>♡ 찜</button><button type="button" class="pri" data-pay></button></div></div>`;
    $("#avName").value = mine().name;
    $("#avName").oninput = e => { mine().name = [...e.target.value].slice(0, 8).join(""); draw(); save(); };
    $(".av-idea form").onsubmit = sendIdea; $(".av-rec form").onsubmit = sendRec; const gf = $(".av-gift form"); gf.to.innerHTML = `<option value="">받는 분을 골라 주세요</option>` + (members?.() || []).map(([u, n]) => `<option value="${esc(u)}">${esc(n)}</option>`).join("");
    gf.oninput = () => { arm = ""; drawGift(); };
    gf.onsubmit = async e => {
      e.preventDefault(); const to = gf.to.value, n = Number(gf.n.value), u = uid; if (!to || giving || n > canGive() || !Number.isInteger(n)) return;
      if (!sure("give")) return drawGift();
      giving = "give"; drawGift();
      try { await give(to, n, Number(gf.w.value)); if (uid !== u) return; say(`✓ ${nm(to)} 님에게 이음마일리지 ${num(n)}을 선물했어요`, true); gf.to.value = ""; $(".av-gift").open = false; }
      catch (er) { console.warn("give", er); if (uid === u) say(er.code === "permission-denied" ? "이분에게는 지금 선물할 수 없어요. 마일리지는 그대로예요." : "선물하지 못했어요. 마일리지는 그대로예요. 잠시 뒤 다시 해 주세요."); }
      if (uid === u) { giving = null; draw(); changed(); }
    };
    if (!dlg.open) dlg.showModal(); draw(); dlg.scrollTop = 0; shrink(true);
  }
  function drawGift() {
    const box = $(".av-gift"), f = box.querySelector("form"), c = C(); box.hidden = !gin || !gout || !c.giveMax; if (!gin) return;
    const max = canGive(), n = Number(f.n.value), over = n > max, b = f.querySelector(".pri"); f.n.max = Math.max(GIVE_MIN, max);
    f.querySelectorAll("[data-gn]").forEach(x => { x.setAttribute("aria-pressed", +x.dataset.gn === n); x.disabled = +x.dataset.gn > max; });
    $("[data-gh]").textContent = `${max < GIVE_MIN ? (M.b < GIVE_MIN ? "선물할 마일리지가 모자라요." : "오늘은 더 선물할 수 없어요. 내일 다시 해 주세요.") : `지금 ${num(max)}까지 선물할 수 있어요.`} 선물은 하루에 모두 합쳐 ${num(c.giveMax)}까지예요. 받는 분이 거절하거나 7일 안에 받지 않으면 돌아와요.`;
    b.disabled = !!giving || max < GIVE_MIN || over; b.textContent = giving === "give" ? "선물하는 중…" : arm === "give" ? `${nm(f.to.value)} 님에게 ${num(n)}, 한 번 더 눌러요` : "선물하기";
    const day = t => { const d = kst(t); return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`; };
    $(".av-gin").innerHTML = waiting().map(g => `<div class="av-got"><p><b>🎁 ${esc(nm(g.u))} 님이 마일리지 ${num(g.n)}을 선물했어요</b></p><p>“${WORDS[g.w] || "선물이에요"}”</p><small>${day(g.at + WEEK)}까지 받을 수 있어요</small><div class="row"><button type="button" class="ghost" data-gno="${esc(g.id)}" ${giving ? "disabled" : ""}>${arm === "no" + g.id ? "정말 거절할까요?" : "거절"}</button><button type="button" class="pri" data-gok="${esc(g.id)}" ${giving ? "disabled" : ""}>수락</button></div></div>`).join("");
  }
  // 선물 기록: 준 것과 받은 것을 새것부터
  function giftRows() {
    const day = t => { const d = kst(t); return `${d.getUTCFullYear()}년 ${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`; }, w = g => WORDS[g.w] ? ` “${WORDS[g.w]}”` : "";
    return [...(gin || []).filter(g => g.g === 1).map(g => ({ at: g.at, t: g.k === "a" ? `운영자가 준 마일리지<small>${day(g.at)} · ${esc(g.x)}</small>` : `${esc(nm(g.u))} 님에게 받음<small>${day(g.at)}${w(g)}</small>`, v: g.n })),
      ...(gout || []).map(g => ({ at: g.at, t: `${esc(nm(g.to))} 님에게 선물<small>${day(g.at)} · ${g.g === 1 ? "받았어요" : g.g === 0 && Date.now() < g.at + WEEK ? "기다리는 중이에요" : "돌아왔어요"}</small>`, v: g.g === 1 || g.g === 0 ? -g.n : 0 }))].sort((a, b) => b.at - a.at);
  }
  // 휴대폰에서 아래로 내리면 캐릭터 자리를 줄여요. 끝까지 줄면 화면의 4분의 1쯤이라 입은 모습과 물건이 함께 보여요
  let size = null; // { full, small, nav }: 화면 크기가 바뀔 때만 다시 재요
  function shrink(again) {
    const r = $(".av-room"), s = dlg.style; if (!r || view !== "dress") return;
    if (!size || again === true) {
      s.setProperty("--avt", $(".admbar").offsetHeight + "px"); s.setProperty("--avc", "0px");
      const full = r.offsetHeight, small = Math.min(full, Math.max(140, Math.round(innerHeight * .25)));
      size = { full, small, nav: $(".av-nav").offsetHeight }; s.setProperty("--avs", small + "px");
    }
    s.setProperty("--avc", Math.max(0, Math.min(size.full - size.small, dlg.scrollTop - size.nav)) + "px");
  }
  // 칸을 바꾸면 그 칸의 처음부터 보여요. 내 캐릭터는 줄어든 채로 위에 남아요
  function toTop() {
    const t = $(".av-tabs"); if (getComputedStyle(t).position !== "sticky") return;
    const y = t.parentElement.getBoundingClientRect().top - dlg.getBoundingClientRect().top + dlg.scrollTop - parseFloat(getComputedStyle(t).top);
    if (dlg.scrollTop > y) dlg.scrollTop = y;
  }
  // 산 물건을 벗으면 처음 모습으로 (모자나 안경은 없음, 옷은 후드티)
  const bare = k => CAT[k][1].no ? "no" : FIRST[k];
  const mineOf = k => Object.keys(CAT[k][1]).filter(i => price(k, i) && owned(gear(), k, i));
  const press = b => `aria-pressed="${!!b}"`;
  function draw() {
    if (!dlg.open || !M) return;
    const o = { ...mine(), ...tryOn }, pt = $(".av-pt");
    pt.innerHTML = `<small>이음마일리지</small>${num(M.b)}`; pt.classList.toggle("minus", M.b < 0);
    dlg.querySelectorAll(".av-nav [data-v]").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === view));
    dlg.querySelectorAll("[data-s]").forEach(s => s.hidden = s.dataset.s !== view);
    view === "dress" ? drawDress(o) : (drawGift(), drawEarn());
    const t = Object.entries(tryOn), sum = t.reduce((a, [k, i]) => a + price(k, i), 0), lack = sum - M.b;
    $(".av-buy").hidden = !t.length || view !== "dress";
    $(".av-buy p").innerHTML = `${t.length > 2 ? `${item(...t[0]).n} 등 ${t.length}가지` : t.map(([k, i]) => item(k, i).n).join(", ")}<br><b>${num(sum)}</b>${lack > 0 ? ` (${num(lack)} 모자라요)` : ""}`;
    const one = t.length === 1 && t[0]; $("[data-want]").hidden = !one;
    if (one) { const on = wish?.[0] === one[0] && wish[1] === one[1]; $("[data-want]").textContent = on ? "♥ 찜했어요" : "♡ 찜"; $("[data-want]").setAttribute("aria-pressed", on); }
    $("[data-pay]").textContent = paying ? "사는 중…" : lack > 0 ? "모으는 법 보기" : "사기"; $("[data-pay]").disabled = paying;
  }
  function drawDress(o) {
    $(".av-room").innerHTML = backdrop(o.stage) + avatar(o, { label: "내 캐릭터" });
    $("[data-sign]").setAttribute("aria-pressed", !!o.sign);
    const tabs = $(".av-tabs"), sx = tabs.scrollLeft;
    tabs.innerHTML = `<button type="button" class="av-pill" data-tab="pick" ${press(tab === "pick")}>✨ 추천</button><button type="button" class="av-pill" data-tab="own" ${press(tab === "own")}>🎒 내 물건</button>` + Object.entries(CAT).map(([k, c]) => `<button type="button" class="av-pill" data-tab="${k}" ${press(k === tab)}>${c[0]}</button>`).join(""); tabs.scrollLeft = sx;
    const sw = tab === "hair" ? "hc" : ["face", "shape", "ear", "nose"].includes(tab) ? "skin" : tab === "top" && item("top", o.top).c ? "tc" : "";
    $(".av-sw").hidden = !sw;
    $(".av-sw").innerHTML = sw ? COLOR[sw][1].map((c, i) => `<button type="button" style="--c:${c}" data-c="${sw}:${i}" aria-label="${COLOR[sw][0]} ${i + 1}" ${press(o[sw] === i)}></button>`).join("") : "";
    drawRec(); drawIdeas(); $(".av-pick").innerHTML = ""; if (tab === "pick") { $(".av-tip").hidden = true; return drawPick(o); }
    if (tab === "own") { $(".av-tip").hidden = true; return drawOwn(o); }
    const shut = ["joy", "sing", "star"].includes(o.face), skirt = item("top", o.top).skirt;
    const tip = tab === "bot" && skirt ? "지금 입은 옷은 치마까지 한 벌이라 바지가 안 보여요. 다른 옷으로 갈아입으면 보여요."
      : tab === "ey" && shut ? "지금 표정은 눈을 감거나 별눈이에요. 눈을 고르면 표정이 '방긋'으로 바뀌어요."
      : tab === "ear" && (o.hair === "bob" || o.hat === "phones") ? "지금 머리나 헤드폰이 귀를 가려요. 다른 것으로 바꾸면 보여요."
      : tab === "back" && ["long", "wave", "rain"].includes(o.hair) ? "긴 머리가 등을 조금 가려요. 짧은 머리나 묶은 머리로 바꾸면 더 잘 보여요."
      : tab === "st" ? `응원봉을 ${Object.keys(CAT.st[1]).filter(k => price("st", k) && owned(gear(), "st", k)).length} / ${Object.keys(CAT.st[1]).length - 1}개 모았어요. 두 손으로 연주할 때는 등에 꽂아요.` : "";
    $(".av-tip").textContent = tip; $(".av-tip").hidden = !tip;
    $(".av-grid").innerHTML = Object.keys(CAT[tab][1]).map(k => cell(tab, k, o)).join("");
  }
  // 물건 하나의 그림. 고르는 것이 잘 보이게 다른 것은 잠깐 벗겨요
  function shot(tab, k, o) {
    if (tab === "stage") return backdrop(k);
    const l = { ...o, [tab]: k };
    if (["hair", "shape", "ear"].includes(tab)) l.hat = "no";
    if (tab === "ey") { l.face = "smile"; l.eye = "no"; } if (tab === "nose") l.eye = "no";
    if (tab === "shape" || tab === "ear") { l.eye = "no"; l.hair = "neat"; }
    if (tab === "back" && ["long", "wave", "rain"].includes(l.hair)) l.hair = "bob";
    for (const x of ["spk", "pal", "st", "acc", "back", "fx"]) if (tab !== x) l[x] = "no"; if (tab !== "inst") l.inst = "no";
    if (tab === "bot" && item("top", o.top).skirt) l.top = "hood";
    return avatar(l, { box: CAT[tab][2] });
  }
  const MARK = { 전설: "👑", 신화: "🌈", 태초: "🌌" };
  const grade = p => p >= GENESIS ? 5 : p >= MYTH ? 4 : p >= LEGEND ? 3 : p >= 600 ? 2 : p >= 300 ? 1 : 0;
  // 몇 분이 걸치고 있는지. 이름은 적지 않아요
  function worn(k, i) {
    const n = Object.entries(looks).filter(([u, d]) => u !== uid && unpack(d)[k] === i).length;
    return n ? `<span class="wn">${n}분이 걸쳤어요</span>` : price(k, i) >= LEGEND && !owned(gear(), k, i) ? '<span class="wn">첫 주인공을 기다려요</span>' : "";
  }
  // 다른 회원의 캐릭터를 보다가 그 물건을 내가 입어 봐요. 이미 가진 것은 바로 입고, 없는 것은 미리 입어 보기로
  function wearSame(list) {
    if (!ready || !M) return; document.querySelectorAll("dialog[open]").forEach(x => { if (x !== dlg) x.close(); });
    open("dress"); if (!dlg.open) return;
    for (const [k, i] of list) if (owned(gear(), k, i)) mine()[k] = i; else tryOn[k] = i;
    tab = list.length === 1 ? list[0][0] : "pick"; save(); draw(); dlg.scrollTop = 0;
  }
  // 다른 회원이 지금 걸친 멋진 물건: 값이 큰 것부터 여섯 가지
  function hot() {
    const seen = new Map(); for (const [u, d] of Object.entries(looks)) if (u !== uid) for (const [k, i] of special(unpack(d), 150)) if (!owned(gear(), k, i)) seen.set(k + ":" + i, price(k, i));
    return [...seen].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([x]) => x.split(":"));
  }
  function cell(tab, k, o) {
    const m = item(tab, k), own = owned(gear(), tab, k), g = grade(m.p);
    return `<button type="button" class="av-it g${g}" data-k="${tab}" data-i="${k}" ${press(o[tab] === k)}>${m.nw && !(m.p && own) ? '<span class="nw">새로 나옴</span>' : ""}<span class="th">${shot(tab, k, o)}</span><b>${m.n}</b>${g >= 3 ? `<span class="gr">${MARK[title(m.p)]} ${title(m.p)}</span>` : g === 2 ? '<span class="gr">★ 아주 특별한</span>' : ""}${m.p >= 300 ? worn(tab, k) : ""}<i class="${own ? "own" : ""}">${!m.p ? "무료" : own ? (owned(M.own, tab, k) ? "내 것" : "제작자") : num(m.p)}</i>${m.p && own && o[tab] === k ? '<span class="off">벗기</span>' : ""}</button>`;
  }
  // 갖고 싶은 것까지 얼마나 남았는지
  function wishCard(btn) {
    if (!wish || owned(gear(), ...wish)) return "";
    const [k, i] = wish, p = price(k, i), left = p - M.b, c = C(), n = c.talk && c.talkMax ? Math.ceil(left / c.talk) : 0;
    return `<div class="av-wish"><span class="th">${shot(k, i, mine())}</span><p><b>♥ ${item(k, i).n}</b></p><div class="av-bar"><u style="width:${Math.max(0, Math.min(100, M.b / p * 100))}%"></u></div><p>${left > 0 ? `${num(left)} 더 모으면 내 것이에요${n && n <= 50 ? `. 수다 글 ${n}개면 돼요` : ""}` : "지금 살 수 있어요!"}</p><div class="row"><button type="button" class="ghost" data-nowant>찜 빼기</button>${btn ? `<button type="button" class="pri" data-wear>입어 보기</button>` : ""}</div></div>`;
  }
  // 추천: 갖고 싶은 것, 한 벌 코디(내 얼굴로 미리 입어 봐요), 새로 나온 것
  function drawPick(o) {
    const me1 = { ...FIRST, ...Object.fromEntries(["shape", "ey", "nose", "ear", "skin", "hair", "hc", "face", "tc"].map(k => [k, o[k]])), name: o.name, sign: 0 };
    const left = s => Object.entries(s).filter(([k, i]) => !owned(gear(), k, i)).reduce((a, [k, i]) => a + price(k, i), 0);
    if (outfit !== -1 && !setOf(outfit)) outfit = -1;
    const rec = picked().slice(0, PICK_MAX), card = (id, n, s, tc, by = "") => `<button type="button" class="av-set" data-set="${id}" ${press(outfit === id)}><span class="sc">${backdrop(s.stage || "mint")}${avatar({ ...me1, ...s, ...(tc !== undefined && { tc }) })}</span><b>${n}</b>${by}<i class="${left(s) ? "" : "own"}">${left(s) ? num(left(s)) : "모두 내 것"}</i></button>`;
    $(".av-pick").innerHTML = wishCard(true) + (rec.length ? `<h3 style="margin-top:4px">👗 의상 디자이너의 추천</h3><div class="av-sets">${rec.map(p => card("p:" + p.id, esc(p.n), p.s, p.tc, `<small>${esc(nm(p.u))} 님${p.x ? " · " + esc(p.x) : ""}</small>`)).join("")}</div>` : "")
      + `<h3 style="margin-top:${rec.length ? "18px" : "4px"}">한 벌로 입어 봐요</h3><div class="av-sets">${SETS.map(([n, s], j) => card(String(j), n, s)).join("")}</div>`
      + (outfit === -1 ? "" : `<h3 id="avParts" tabindex="-1">${esc(setOf(outfit)[0])}에 든 것</h3><p class="hint" style="margin:0 0 10px">하나씩 빼거나, 마음에 드는 것만 살 수 있어요.</p><div class="av-grid2 av-grid">${Object.entries(setOf(outfit)[1]).map(([k, i]) => cell(k, i, o)).join("")}</div>`);
    const h = hot(), lg = Object.keys(CAT).flatMap(k => Object.keys(CAT[k][1]).map(i => [k, i])).filter(([k, i]) => price(k, i) >= LEGEND).sort((a, b) => price(...a) - price(...b));
    const shelf = (n, say) => { const l = lg.filter(x => title(price(...x)) === n && !owned(gear(), ...x)); return l.length ? `<h3>${MARK[n]} ${n} 물건</h3><p class="hint" style="margin:0 0 10px">하나라도 걸치면 내 얼굴 동그라미에 ${say} 테두리가 빛나요.</p><div class="av-grid av-grid2">${l.map(([k, i]) => cell(k, i, o)).join("")}</div>` : ""; };
    $(".av-pick").insertAdjacentHTML("beforeend", (h.length ? `<h3>다른 회원이 걸친 멋진 물건</h3><div class="av-grid av-grid2">${h.map(([k, i]) => cell(k, i, o)).join("")}</div>` : "") + shelf("태초", "무지갯빛에 금빛을 두른") + shelf("신화", "무지갯빛") + shelf("전설", "금빛"));
    $(".av-dress .av-grid:not(.av-grid2)").innerHTML = "";
  }
  // 내 물건: 산 것만 종류별로. 누르면 입고, 입은 것을 누르면 벗어요
  function drawOwn(o) {
    const l = Object.keys(CAT).map(k => [k, mineOf(k)]).filter(([, x]) => x.length), n = l.reduce((a, [, x]) => a + x.length, 0), on = l.some(([k]) => price(k, mine()[k]));
    $(".av-pick").innerHTML = n ? `<div class="row" style="align-items:center;justify-content:space-between"><h3 style="margin:4px 0">${maker ? "입을 수 있는" : "내가 산"} 물건 ${n}개</h3><button type="button" class="ghost" data-bare style="flex:none" ${on ? "" : "disabled"}>모두 벗기</button></div><p class="hint" style="margin:0">누르면 바로 입고, 입은 것을 한 번 더 누르면 벗어요. 벗어도 내 물건이에요.</p>`
      + l.map(([k, x]) => `<h3>${CAT[k][0]} ${x.length}</h3><div class="av-grid av-grid2">${x.map(i => cell(k, i, o)).join("")}</div>`).join("")
      : `<h3 style="margin-top:4px">아직 산 물건이 없어요</h3><p class="hint">마음에 드는 것을 사면 여기에 종류별로 모여요.</p><button type="button" class="ghost" data-tab="pick">추천 물건 보기</button>`;
    $(".av-dress .av-grid:not(.av-grid2)").innerHTML = "";
  }
  function setWish(w) { wish = w; try { w ? localStorage.setItem("ieum-wish-" + uid, w.join(":")) : localStorage.removeItem("ieum-wish-" + uid); } catch (e) {} }
  function party() {
    const r = $(".av-room"); if (!r || matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    r.classList.add("yay"); r.insertAdjacentHTML("beforeend", `<div class="av-pop" aria-hidden="true">${Array.from({ length: 34 }, (_, i) => `<i style="--x:${Math.round(Math.cos(i * 2.4) * (70 + i * 5))}px;--y:${Math.round(Math.sin(i * 2.4) * (50 + i * 4) + 40)}px;--r:${i * 47}deg;background:${["#ff5a36", "#ffd24d", "#1fa9a6", "#8a5cc4", "#ff8fb0"][i % 5]}"></i>`).join("")}</div>`);
    setTimeout(() => { r.classList.remove("yay"); r.querySelector(".av-pop")?.remove(); }, 1500);
  }
  function drawEarn() {
    const c = C(), m = monOf(Date.now()), mo = m.split("-")[1], done = (M.g[m] || []).includes(today());
    const card = (n, amt, max, unit, used, d, b, to, w = mo + "월에") => amt && max ? `<div><strong>${n}</strong><em>+${num(amt)}</em><p>${d}</p><div class="av-bar"><u style="width:${Math.min(100, used / max * 100)}%"></u></div><p>${w} ${used} / ${max}${unit}</p><button type="button" class="ghost" data-go-to="${to}">${b}</button></div>` : "";
    const title = key => { const [a, b] = key.split(":"), s = posts?.names?.[b || a]; return s ? esc(s) : "지워진 곡"; };
    // 댓글과 반응은 날마다 적혀 있어서 달마다 모아 보여요
    const rows = [], by = {}, add = (d, f, v) => { const k = d.split("-").slice(0, 2).join("-"), x = by[k] = by[k] || { c: [0, 0], e: [0, 0], t: [0, 0], q: [0, 0], f: [0, 0], w: [0, 0], j: [0, 0] }; x[f][0]++; x[f][1] += v; };
    for (const f of ["c", "t", "q", "f", "w", "j"]) Object.entries(M[f] || {}).forEach(([d, x]) => Object.values(x).forEach(v => add(d, f, v))); Object.values(M.e).forEach(([d, v]) => add(d, "e", v));
    for (const k of [...new Set([...Object.keys(M.s), ...Object.keys(M.r), ...Object.keys(M.g), ...Object.keys(by)])].sort((a, b) => { const [y, n] = a.split("-"), [z, k] = b.split("-"); return z - y || k - n; })) {
      const [y, n] = k.split("-"), g = (M.g[k] || []).length, w = `${y}년 ${n}월`;
      Object.entries(M.s[k] || {}).forEach(([key, v]) => rows.push([`${w} · 곡 ${title(key)}`, v]));
      Object.values(M.r[k] || {}).forEach(v => rows.push([`${w} · 후기`, v]));
      if (by[k]?.t[0]) rows.push([`${w} · 수다 글 ${by[k].t[0]}개`, by[k].t[1]]);
      if (by[k]?.q[0]) rows.push([`${w} · 수다 댓글 ${by[k].q[0]}개`, by[k].q[1]]);
      if (by[k]?.f[0]) rows.push([`${w} · 악보 ${by[k].f[0]}개`, by[k].f[1]]);
      if (by[k]?.w[0]) rows.push([`${w} · 자작시 ${by[k].w[0]}편`, by[k].w[1]]);
      if (by[k]?.j[0]) rows.push([`${w} · 희망곡 악기 신청 ${by[k].j[0]}번`, by[k].j[1]]);
      if (by[k]?.c[0]) rows.push([`${w} · 후기 댓글 ${by[k].c[0]}개`, by[k].c[1]]);
      if (by[k]?.e[0]) rows.push([`${w} · 반응 ${by[k].e[0]}번`, by[k].e[1]]);
    }
    const spent = M.own.map(x => { const [k, i, p] = x.split(":"); return [`산 물건 · ${CAT[k]?.[1][i]?.n || "없어진 물건"}`, -p]; }).reverse();
    Object.entries(M.y || {}).forEach(([y, v]) => rows.unshift([`${y}년 생일 선물`, v]));
    // 게임은 날짜만 적혀 있어서, 잔액에서 다른 것을 모두 뺀 나머지로 얼마 받았는지 세요. 하루 10이던 때와 지금 값으로 딱 맞을 때만 따로 적고, 아니면 첫 선물과 묶어서 적어요
    const days = Object.values(M.g).reduce((a, x) => a + x.length, 0), vals = f => Object.values(M[f] || {}).flatMap(x => Object.values(x)), all = l => l.reduce((a, v) => a + v, 0);
    const rest = M.b - all([..."srctqfwj"].flatMap(vals)) - all(Object.values(M.e).map(x => x[1])) - all(Object.values(M.y || {})) - all(M.own.map(x => -x.split(":")[2])) - all((gin || []).filter(x => x.g === 1).map(x => x.n)) + all((gout || []).filter(x => x.g !== 3).map(x => x.n));
    const won = rest - c.gift, fits = days ? Array.from({ length: days + 1 }, (_, i) => i * 10 + (days - i) * c.game).includes(won) : !won;
    if (fits) { if (days) rows.push([`게임한 날 모두 ${days}일`, won]); if (c.gift) rows.push(["첫 선물", c.gift]); } else rows.push([(days ? `첫 선물과 게임한 날 ${days}일` : "첫 선물") + (won > days * Math.max(50, c.game) ? ", 그 밖에 받은 것" : ""), rest]); // 운영자가 준 기록을 지우면 받은 만큼이 여기에 남아요
    const gifts = giftRows(), li = ([t, v]) => `<li><span>${t}</span><strong>${v === "" ? "" : (v > 0 ? "+" : "") + num(v)}</strong></li>`;
    $(".av-eb").innerHTML = `${wishCard(true)}<div class="av-earn">
      ${card("수다에 글 쓰기", c.talk, c.talkMax, "개", count("t", dayOf(Date.now())), `${esc(mn("l"))}에 ${TALK_MIN}자 이상 쓴 글이 하루에 ${c.talkMax}개까지 쌓여요.`, "글 쓰러 가기", "talk", "오늘")}
      ${card("수다에 댓글 달기", c.reply, c.replyMax, "개", count("q", dayOf(Date.now())), `다른 회원의 글에 ${REPLY_MIN}자 이상 단 댓글이 하루에 ${c.replyMax}개까지 쌓여요.`, "댓글 달러 가기", "talk", "오늘")}
      ${card("악보 올리기", c.sheet, c.sheetMax, "개", count("f", dayOf(Date.now())), `${esc(mn("libBtn"))}이나 2부 곡 카드에 올린 악보가 하루에 ${c.sheetMax}개까지 쌓여요.`, "악보 올리러 가기", "sheet", "오늘")}
      ${card("자작시 올리기", c.poem, c.poemMax, "편", count("w", dayOf(Date.now())), `${esc(mn("s"))}에 ${POEM_MIN}자 이상 쓴 자작시가 하루에 ${c.poemMax}편까지 쌓여요.`, "시 올리러 가기", "poem", "오늘")}
      ${card("희망곡 악기 신청하기", c.part, c.partMax, "번", count("j", dayOf(Date.now())), `다른 회원이 올린 2부 곡에 신청하면 하루에 ${c.partMax}번까지 쌓여요.`, "신청하러 가기", "song", "오늘")}
      ${card("곡 올리기", c.song, c.songMax, "곡", count("s", m), `1부와 2부를 합쳐 한 달에 ${c.songMax}곡까지 쌓여요.`, "곡 올리러 가기", "song")}
      ${!reviews ? "" : card("후기 쓰기", c.review, c.reviewMax, "번", count("r", m), `한 달에 ${c.reviewMax}번, ${REVIEW_MIN}자 이상 쓴 후기에 쌓여요.`, "후기 쓰러 가기", "review")}
      ${card("게임하기", c.game, c.gameMax, "일", count("g", m), `아무 게임이나 하루에 한 번, 한 달에 ${c.gameMax}일까지 쌓여요.`, done ? "오늘은 받았어요. 그래도 한판?" : esc(mn("g")) + " 가기", "game")}
      ${!reviews ? "" : card("댓글 달기", c.comment, c.commentMax, "개", count("c", dayOf(Date.now())), `다른 회원의 후기에 단 댓글이 하루에 ${c.commentMax}개까지 쌓여요.`, "댓글 달러 가기", "review", "오늘")}
      ${!reviews ? "" : card("반응 남기기", c.react, c.reactMax, "번", M.ed.d === dayOf(Date.now()) ? M.ed.n : 0, `다른 회원의 후기에 한 번씩, 하루에 ${c.reactMax}번까지 쌓여요.`, "반응하러 가기", "review", "오늘")}
      ${gin && c.birth ? `<div><strong>생일</strong><em>+${num(c.birth)}</em><p>생일에 이음을 열면 저절로 받아요. 그날 못 열었으면 7일 안에 열어도 돼요. 생일은 내 프로필 수정에서 적고, 7일 전까지는 적어 두어야 해요.</p></div>` : ""}</div>
      <div class="av-two"><div>${gifts.length ? `<h3>선물 기록</h3><ul class="av-list">${gifts.map(g => li([g.t, g.v])).join("")}</ul>` : ""}<h3>내 기록</h3><ul class="av-list">${[...rows, ...spent].map(li).join("") || `<li><span>아직 기록이 없어요. ${esc(mn("l"))}에 한마디 남겨 보세요!</span></li>`}</ul></div>
      <div><h3>지우면 이렇게 돼요</h3><ul class="av-list av-rule">
        <li><b>내가 올린 곡이나 악보, 시, 글, 댓글을 지우거나 악기 신청을 취소하${reviews ? "거나 반응을 빼" : ""}면</b>받은 마일리지가 다시 사라져요.</li>
        <li><b>운영자가 내 수다 글이나 댓글, 시를 지워도</b>받은 마일리지가 사라져요.</li>
        <li><b>운영자나 곡을 올린 회원이 내 악보를 지워도</b>받은 마일리지가 사라져요.</li>
        <li><b>이미 다 썼다면</b>산 물건은 그대로 두고 마일리지가 마이너스가 돼요. 다시 모을 때까지 새로 살 수 없어요.</li>
        <li><b>다른 회원이 내 곡이나, 내가 댓글 달거나 신청한 글과 곡을 지우면</b>마일리지는 그대로예요.</li>
        <li><b>지운 곡을 운영자가 되살리면</b>사라졌던 마일리지도 돌아와요.</li></ul></div></div>`;
  }
  // 입어 본 것을 하나씩 사요. 중간에 끊겨도 산 것까지는 남아요
  async function pay() {
    const t = Object.entries(tryOn), sum = t.reduce((a, [k, i]) => a + price(k, i), 0);
    if (sum > M.b) { view = "earn"; draw(); dlg.scrollTop = 0; return; }
    paying = true; draw(); const u = uid; let got = 0;
    try {
      for (const [k, i] of t) {
        await write(now => owned(now.own, k, i) ? null : { b: now.b - price(k, i), own: [...now.own, tag(k, i)], op: { k: "buy" } });
        if (uid !== u) return;
        mine()[k] = i; delete tryOn[k]; got++; if (wish?.[0] === k && wish[1] === i) setWish(null);
      }
      say("✓ 샀어요. 이제 언제든 입을 수 있어요", true);
    } catch (e) { console.error(e); if (uid === u) say(got ? "다 사지는 못했어요. 산 것까지는 내 것이에요. 잠시 뒤 다시 해 주세요." : "사지 못했어요. 마일리지는 그대로예요. 잠시 뒤 다시 해 주세요."); }
    if (uid !== u) return;
    paying = false; if (got) save(true); draw(); if (got) party();
  }
  dlg.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b || paying) return; const d = b.dataset; let moved = false;
    if ("x" in d) return dlg.close();
    if (d.goTo) { dlg.close(); return go(d.goTo); }
    if ("pay" in d) return pay();
    if (d.gok) return answer(d.gok, true);
    if (d.gno) { if (sure("no" + d.gno)) return answer(d.gno, false); drawGift(); return $(`[data-gno="${d.gno}"]`)?.focus(); }
    if (d.rdel) { if (sure("rdel" + d.rdel)) track(F.deleteDoc)(F.doc(db, "makerPicks", d.rdel)).then(() => say("✓ 추천을 내렸어요", true)).catch(er => { console.error(er); say("내리지 못했어요. 잠시 뒤 다시 해 주세요."); }); drawRec(); return $(`[data-rdel="${d.rdel}"]`)?.focus(); }
    if (d.idel) { if (sure("idel" + d.idel)) track(F.deleteDoc)(F.doc(db, "makerIdeas", d.idel)).then(() => say("✓ 보낸 영감을 지웠어요", true)).catch(er => { console.error(er); say("지우지 못했어요. 잠시 뒤 다시 해 주세요."); }); drawIdeas(); return $(`[data-idel="${d.idel}"]`)?.focus(); }
    if (d.gn) { $(".av-gift form").n.value = d.gn; arm = ""; return drawGift(); }
    if (d.v) { view = d.v; dlg.scrollTop = 0; }
    else if ("bare" in d) { for (const k of Object.keys(CAT)) if (price(k, mine()[k])) mine()[k] = bare(k); tryOn = {}; outfit = -1; save(); }
    else if (d.tab) { tab = d.tab; moved = true; if (matchMedia("(max-width:859px)").matches) b.scrollIntoView({ inline: "center", block: "nearest" }); }
    else if ("want" in d) { const t = Object.entries(tryOn)[0]; setWish(wish?.[0] === t[0] && wish[1] === t[1] ? null : t); }
    else if ("nowant" in d) setWish(null);
    else if ("wear" in d) { tryOn = { [wish[0]]: wish[1] }; outfit = -1; view = "dress"; dlg.scrollTop = 0; }
    else if (d.set) {
      tryOn = {}; const j = setOf(d.set) ? d.set : -1; outfit = outfit === j ? -1 : j;
      if (outfit !== -1) { const [, s, tc] = setOf(j); if (tc !== undefined) mine().tc = tc; for (const [k, i] of Object.entries(s)) if (owned(gear(), k, i)) mine()[k] = i; else tryOn[k] = i; save(); }
    }
    else if (d.c) { const [k, i] = d.c.split(":"); mine()[k] = +i; save(); }
    else if ("sign" in d) { mine().sign = mine().sign ? 0 : 1; save(); }
    else if ("undo" in d) { tryOn = {}; outfit = -1; }
    else if (d.i) {
      const k = d.k;
      if (k === "ey" && ["joy", "sing", "star"].includes(mine().face)) { mine().face = "smile"; save(); }
      if (price(k, d.i) && !tryOn[k] && mine()[k] === d.i) { mine()[k] = bare(k); save(); }
      else if (owned(gear(), k, d.i)) { mine()[k] = d.i; delete tryOn[k]; save(); }
      else if (tryOn[k] === d.i) delete tryOn[k]; else tryOn[k] = d.i;
    } else return;
    draw(); if (moved) toTop(); shrink(d.v === "dress");
    const sel = d.i ? `[data-k="${d.k}"][data-i="${d.i}"]` : d.set ? `[data-set="${d.set}"]` : d.tab ? `[data-tab="${d.tab}"]` : d.c ? `[data-c="${d.c}"]` : "";
    if (sel) $(sel)?.focus({ preventScroll: true });
  });
  dlg.addEventListener("scroll", () => shrink(), { passive: true }); addEventListener("resize", () => { if (dlg.open) { size = null; shrink(true); } });
  dlg.addEventListener("close", () => { if (uid && saveT) save(true); });
  // 게임 화면(같은 주소의 다른 창이나 안쪽 창)에서 한 판 끝냈다고 적어 두면 여기서 받아요
  addEventListener("storage", e => { if (e.key === PLAYED && e.newValue) sync(); });
  addEventListener("pageshow", () => sync()); document.addEventListener("visibilitychange", () => { if (!document.hidden) sync(); });

  watchFaces(u => looks[u], nm, wearSame); // 얼굴을 누르면 크게 보기
  return {
    start, stop, open, drop, reacted, unreact,
    // 종에 보여 줄 것: 받을지 기다리는 선물과, 지난 7일 동안 운영자가 준 것 [{ id, t 글, at }]
    alerts: () => !M ? [] : [...waiting().map(g => ({ id: g.id, at: g.at, wait: true, t: `🎁 ${nm(g.u)} 님이 마일리지 ${num(g.n)}을 선물했어요. 받을지 골라 주세요` })), ...(gin || []).filter(g => g.k === "a" && g.g === 1 && Date.now() < g.at + WEEK).map(g => ({ id: g.id, at: g.at, t: `🎁 운영자가 마일리지 ${num(g.n)}을 주었어요: ${g.x}` }))].sort((a, b) => b.at - a.at),
    giftsOn: () => !!gin, picks: () => picked(),
    ready: () => ready && !!M, balance: () => num(M?.b ?? 0), rates: C, ratesReady: () => ready && !!cfg,
    paid: (c, id, r) => !!find(F1(c), keyOf(c, id, r)), paidReact: id => !!M?.e[id],
    face: (u, size, plain) => looks[u] ? whoFace(faceImg(looks[u], size), u, nm(u), plain || u === uid) : "", // plain: 단추 안에 넣는 얼굴
    // 1부와 2부 무대에 서는 온몸 그림. 캐릭터들을 읽기 전에는 onStage 가 false 예요. 안 꾸민 회원은 처음 모습으로 서요
    onStage: () => seen, dressed: u => !!looks[u], shade: shadeImg, scene: sceneUrl,
    stand: (u, part) => looks[u] ? whoFace(standImg(looks[u], part), u, nm(u), true) : standImg(null, part),
    // 지금 올라와 있는 내 글: songs [{c, id, at}], reviews [{id, at, x}], comments [{id, at}] (다른 회원의 후기에 쓴 것), talks [{id, at, x}] 수다 글, replies [{id, r, at, x}] 다른 회원의 수다 글 r 에 단 댓글, talkOn 수다를 읽었는지, sheets [{id, r, at}] 곡 r 아래에 올린 악보, sheetOn 악보 목록을 읽었는지, poems [{id, at, x}] 자작시, poemOn 시를 읽었는지, joins [{id, r, at}] 다른 회원의 곡 r 에 악기를 신청한 기록, birth 지난 7일 안의 내 생일 {y, d, at}, names {id: 제목}
    posts(p) {
      posts = p; const has = new Set([...p.songs.map(s => s.c + ":" + s.id), ...p.reviews.map(r => r.id), ...p.comments.map(x => x.id), ...p.talks.map(x => x.id), ...p.replies.map(x => x.r + ":" + x.id), ...[...p.sheets, ...p.joins].map(x => x.r + ":" + x.id), ...p.poems.map(x => x.id)]);
      for (const k of [...gone, ...bad]) if (!has.has(k) && k !== "gift" && k !== "game" && k !== "birth" && k[0] !== "@") { gone.delete(k); bad.delete(k); } // 목록에서 사라졌으면 되살아났을 때 다시 받아요
      sync(); lookGone(""); lookGone("f"); lookGone("w");
    }
  };
}
