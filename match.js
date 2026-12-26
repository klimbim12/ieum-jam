/* ── 온라인 대결: 오락실 게임들이 함께 쓰는 대결 방 ──
   방 하나가 Firestore matches/{방} 문서 하나예요. 보안 규칙에 matches 블록이 있어야 하고, 게시 전이면 단추를 눌렀을 때 준비 중이라고 알려요.
   g 게임 이름(영어 소문자) · q 문제나 설정(게임이 정하는 글) · n 문제 수 · i 지금 몇 번째(-1 모으는 중, n 이면 끝) · r 몇 번째 판 · at 문제가 시작된 서버 시각
   p { 회원: { j 들어온 때, r 하고 있는 판, a 끝낸 문제와 점수 "0:950 1:0 ", s 점수, c 작은 숫자(콤보 등), t 마지막 소식(서버 시각) } } 저마다 자기 칸만 고쳐요

   새 게임에 넣는 법: const duel = IeumMatch({ net, game, show, home, make, sec, ask, ... })
     net { on, st, uid, name, F, db }   game "emoji"   title 초대할 때 쓰는 이름
     show(html) 화면 바꾸기   home() 게임 첫 화면으로
     make(room) → { q, n }   한 판을 시작할 때 문제를 만들어요 (시작을 누른 기기에서 한 번)
     sec(i, room) → 그 문제에 주는 시간(초)
     ask({ i, n, room, sum, got }) 문제 시작. 흐른 시간은 duel.clock(), 끝나면 duel.answer(점수, { html, c })
     halt() 문제가 넘어가거나 방을 나가서 하던 문제를 멈춰야 할 때
   있어도 되고 없어도 되는 것: about 방 안 설명 · unit "문제" 대신 쓸 말("게임" 등) · small 첫 화면 단추의 작은 글 · doing 순위 표의 "푸는 중" 대신 쓸 말 · max 몇 명까지(8) · room(room, host) 기다리는 방에 보여 줄 설정 html(host 가 true 일 때만 고치게 하고, 고치면 duel.set(글)) · after(room, got) 결과 아래 html
     tap() 방 만들기·들어가기·준비·시작 단추를 누른 바로 그 순간(소리 켜기용) · idle 이만큼(초) 소식이 없는 분은 기다리지 않아요. live 를 자주 보내는 게임만
     ownCount true 면 5, 4, 3, 2, 1, 시작을 게임이 직접 세요(ask 가 바로 불리고 duel.clock() 이 -5.7 부터, 마지막 0.7초가 "시작!") · reveal 다 풀고 다음으로 넘어가기까지(초, 4)
   방을 만든 분이 방장이고, 나가거나 1분 넘게 자리를 비우면 다음으로 먼저 들어온 분이 방장이에요. 들어온 분은 준비하기, 방장은 한 명이라도 준비하면 시작하기. 준비를 안 누른 분은 그 판을 쉬어요.
   준비는 r 에 적어요: 다음 판을 준비하면 r = 지금 판 + RD, 쉬는 분은 -1. 시작하면 5, 4, 3, 2, 1, 시작을 서버 시각에 맞춰 함께 세요
   각자 속도로 끝까지 하는 게임은 n 을 1 로 하고, 다 끝났을 때 answer 를 한 번 불러요. room.q 는 다음 판까지 남아 있어서 make 에서 다시 읽을 수 있어요.
   하는 중에 점수를 보내려면 duel.live(점수, 콤보). 알아서 몇 초에 한 번만 보내요. 순위 줄은 duel.chips() 를 화면에 넣으면 저절로 바뀌어요.
   번갈아 두는 게임: 둘 때마다 duel.move(k, v). k 는 0~69, v 는 아홉 자리까지의 수이고, 같은 k 는 바꿔 적어요. 문제가 바뀌면 지워져요. a 칸이 400자까지라 한 분이 한 문제에 서른 번쯤이에요
     방이 바뀔 때마다 moved() 가 불려요. duel.people() → 이번 판을 하는 분들을 들어온 순서로 [{ u, me, name(html), moves: { k: v } }]
   첫 화면에는 duel.button($("자리")), 로그인 상태가 바뀌면 duel.refresh() (true 면 대결 화면이 떠 있는 것)
   10분 동안 시작하지 않은 방은 저절로 닫혀요(만든 때나 앞 판이 끝난 때부터). 목록에서 사라지고, 안에 있던 분은 방에서 나와요. 남은 기록은 한 시간 뒤 새 방을 만들 때 지워요
   기다리는 동안 연습하기: 같은 게임 페이지를 ?practice=1 로 방 위에 얹어서(iframe) 혼자 하기를 해요. 방은 뒤에 그대로 있고, 누가 들어오거나 겨루던 판이 끝나거나 준비한 판이 시작되면 저절로 닫고 대결방으로 돌아와요. 게임에서 따로 할 일은 없어요
   색은 CSS 변수 --m-ink, --m-paper, --m-me, --m-font, 첫 화면 단추 --m-hot(없으면 --m-me) */
window.IeumMatch = cfg => {
  const { net, game, show } = cfg, MAX = cfg.max || 8, GO = .7, LEAD = 5 + GO, GRACE = 2, REVEAL = cfg.reveal ?? 4, FRESH = 8 * 6e4, OLD = 36e5, GONE = 6e4, SHUT = 10 * 6e4, RD = 1e6;
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), num = n => n.toLocaleString('ko-KR'), $ = s => document.querySelector(s);
  let d = null, id = null, mine = null, key = '', mode = '', due = 0, stop = null, unlist = null, off = 0, best = Infinity, sync = null, pinged = 0, sent = 0, drawn = 0, busy = 0;
  const solo = self !== top && new URLSearchParams(location.search).has('practice'); // 방 위에 얹힌 연습 화면
  let link = solo ? null : new URLSearchParams(location.search).get('room');
  if (link && /KAKAOTALK/i.test(navigator.userAgent)) location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(location.href); // 카카오톡 안에서는 로그인이 안 돼요

  document.head.insertAdjacentHTML('beforeend', `<style>
.mt{display:flex;flex-direction:column;gap:14px;--i:var(--m-ink,#17174a);--p:var(--m-paper,#fffaf0);--f:var(--m-font,"Do Hyeon","Noto Sans KR",sans-serif)}
.mt>:empty{display:none}.mt p,.mt h2,.mt h3{margin:0}
.mt-b{display:flex;flex-direction:column;align-items:center;justify-content:center;width:100%;min-height:54px;padding:8px 14px;border-radius:14px;border:3px solid var(--m-ink,#17174a);background:var(--m-paper,#fffaf0);color:var(--m-ink,#17174a);font-weight:700;font-size:17px;line-height:1.3;text-align:center;text-decoration:none;cursor:pointer}
.mt-b.on{background:var(--m-ink,#17174a);color:var(--m-paper,#fffaf0)}.mt-b.hot{background:var(--m-hot,var(--m-me,#ffd6e4));min-height:64px;font-size:19px}.mt-b:disabled{opacity:.55;cursor:default}
.mt-b small{font-weight:500;font-size:14px}
.mt-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.mt-l{list-style:none;margin:0;padding:0;background:var(--m-paper,#fffaf0);color:var(--m-ink,#17174a);border:3px solid var(--m-ink,#17174a);border-radius:14px;overflow:hidden}
.mt-l li{display:grid;grid-template-columns:30px minmax(0,1fr) auto;gap:8px;align-items:center;padding:8px 14px;min-height:46px;margin:0;border:0}
.mt-l li+li{border-top:1px solid #0002}.mt-l .me{background:var(--m-me,#ffd6e4)}
.mt-l b,.mt-l .s{font:400 20px/1.2 var(--m-font,"Do Hyeon","Noto Sans KR",sans-serif);font-variant-numeric:tabular-nums}
.mt-l .w{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500}.mt-l .s small{display:inline;font:500 14px/1 "Noto Sans KR",sans-serif;margin-right:6px}
.mt-l button{min-height:40px;padding:4px 14px;border-radius:10px;border:0;background:var(--m-ink,#17174a);color:var(--m-paper,#fffaf0);font:700 15px/1.2 "Noto Sans KR",sans-serif;cursor:pointer}
.mt-c{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;min-height:34px;flex:none}.mt-c::-webkit-scrollbar{display:none}
.mt-c span{flex:none;display:flex;align-items:center;gap:5px;max-width:150px;height:34px;padding:0 10px;border-radius:17px;background:var(--m-paper,#fffaf0);color:var(--m-ink,#17174a);font-size:14px;font-weight:500;white-space:nowrap}
.mt-c span.me{background:var(--m-me,#ffd6e4)}.mt-c i{font-style:normal;overflow:hidden;text-overflow:ellipsis}.mt-c b{font-variant-numeric:tabular-nums}
.mt-n{font:400 clamp(110px,38vw,170px)/1 var(--m-font,"Do Hyeon","Noto Sans KR",sans-serif);text-align:center}
.mt-m{background:var(--m-ink,#17174a);color:var(--m-paper,#fffaf0);border-radius:12px;padding:10px 14px}
.mt-stat{text-align:center;font-weight:700}
.mt-out{align-self:center;min-height:44px;padding:0 18px;border:0;background:none;color:inherit;font:700 15px/1.3 "Noto Sans KR",sans-serif;text-decoration:underline;text-underline-offset:4px;cursor:pointer}
.mt-p{position:fixed;inset:0;z-index:50;display:flex;flex-direction:column;background:var(--m-ink,#17174a)}.mt-p iframe{flex:1;width:100%;min-height:0;border:0;display:block}
.mt-p>div{display:flex;align-items:center;gap:8px;padding:8px 10px;color:var(--m-paper,#fffaf0)}.mt-p p{flex:1;min-width:0;margin:0;font:700 14px/1.35 "Noto Sans KR",sans-serif}
.mt-p button{flex:none;min-height:44px;padding:4px 14px;border-radius:12px;border:2px solid var(--m-paper,#fffaf0);background:none;color:inherit;font:700 15px/1.2 "Noto Sans KR",sans-serif;cursor:pointer}.mt-p button.on{background:var(--m-me,#ffd6e4);border-color:var(--m-me,#ffd6e4);color:var(--m-ink,#17174a)}
.mt-t{position:fixed;z-index:60;left:50%;top:max(14px,env(safe-area-inset-top,0px));transform:translateX(-50%);width:max-content;max-width:min(420px,calc(100% - 28px));padding:12px 18px;border-radius:16px;border:3px solid var(--m-ink,#17174a);background:var(--m-paper,#fffaf0);color:var(--m-ink,#17174a);font:700 17px/1.35 "Noto Sans KR",sans-serif;text-align:center;box-shadow:0 6px 20px #0005;pointer-events:none;animation:mtT .25s}
@keyframes mtT{from{opacity:0;transform:translate(-50%,-16px)}}@media(prefers-reduced-motion:reduce){.mt-t{animation:none}}
${solo ? '.back,#duel{display:none!important}' : ''}
</style>`);

  /* 이름과 얼굴 */
  const names = {}; let faces = {}, faceAt = 0, asked = null;
  const who = u => (faces[u] ? faces[u] + ' ' : '') + esc(u === net.uid ? net.name : names[u] || '회원'), plain = u => u === net.uid ? net.name : names[u] || '회원';
  async function meet(us) {
    const { F, db } = net, miss = us.filter(u => !(u in names));
    if (!faceAt) { faceAt = 1; window.ieumFaces?.(F, db).then(m => { faces = m; paint(); }); }
    miss.forEach(u => names[u] = '');
    if (miss.length) asked = Promise.all([asked, ...miss.map(async u => { try { names[u] = (await F.getDoc(F.doc(db, 'users', u))).data()?.name || ''; } catch (e) { delete names[u]; } })]).then(paint);
    return asked; // 이미 묻고 있는 이름도 함께 기다려요
  }

  /* 시계: 내 소식이 서버에 적힌 시각으로 이 기기의 시계가 얼마나 다른지 재요. 가장 빨리 다녀온 때를 믿어요 */
  const now = () => Date.now() + off, ms = t => t ? t.toMillis() : now();
  const clock = () => (now() - ms(d.at)) / 1000 - (d.i ? 0 : LEAD);
  function measure() {
    const t = d?.p[net.uid]?.t; if (!sync?.b || !t || t.toMillis() === sync.old) return;
    const trip = sync.b - sync.a, mid = (sync.a + sync.b) / 2; sync = null; if (trip >= best) return;
    best = trip; off = t.toMillis() - mid;
  }
  const ref = x => net.F.doc(net.db, 'matches', x), T = () => net.F.serverTimestamp();
  async function write() {
    const { F } = net, s = sync ? null : sync = { a: Date.now(), old: d?.p[net.uid]?.t?.toMillis() }; pinged = sent = Date.now();
    try { await F.updateDoc(ref(id), new F.FieldPath('p', net.uid), { ...mine, t: T() }); if (s) { s.b = Date.now(); measure(); } } catch (e) { if (sync === s) sync = null; throw e; }
  }
  const tell = () => write().catch(e => console.error(e));

  /* 방 살피기 */
  const MOVE = 30, logs = a => (a || '').trim().split(' ').filter(Boolean).map(x => x.split(':').map(Number)), pack = l => l.map(([k, v]) => `${k}:${v} `).join('');
  const got = a => Object.fromEntries(logs(a).filter(x => x[0] < MOVE)), moves = a => logs(a).filter(x => x[0] >= MOVE); // 30번부터는 번갈아 두는 게임의 수
  const fresh = (x, u) => u === net.uid || now() - ms(x.p[u].t) < FRESH;
  const here = x => Object.keys(x.p).filter(u => fresh(x, u)).sort((a, b) => x.p[a].j - x.p[b].j);
  const awake = (x, u) => u === net.uid || now() - ms(x.p[u].t) < GONE;
  const seat = u => u === net.uid ? mine : d.p[u], isReady = u => seat(u).r === d.r + RD;
  const host = () => { const l = here(d); return l.find(u => awake(d, u)) || l[0]; };
  const inPlay = () => Object.keys(d.p).filter(u => { const e = seat(u); return e.r === d.r || e.r === d.r + RD && e.a; }).map(u => { const e = seat(u); return { u, t: d.p[u].t, ...e, got: got(e.a) }; }).sort((a, b) => b.s - a.s || a.j - b.j);
  const place = (l, x) => l.findIndex(y => y.s === x.s) + 1;
  const idle = x => (x.i < 0 || x.i >= x.n) && now() - ms(x.at) > SHUT;
  const running = () => d && d.i >= 0 && d.i < d.n;
  const waiting = () => inPlay().filter(x => !(d.i in x.got) && (x.u === net.uid || !d.i || (d.i - 1) in x.got) && !(cfg.idle && x.u !== net.uid && now() - ms(x.t) > cfg.idle * 1000 && clock() > cfg.idle)); // 앞 문제도 못 끝낸 분은 나간 것으로 보고 기다리지 않아요

  /* 방 목록 */
  const query = () => { const { F, db } = net; return F.query(F.collection(db, 'matches'), F.where('g', '==', game), F.limit(40)); };
  const alive = s => s.docs.map(x => ({ id: x.id, ...x.data() })).filter(x => x.at && !idle(x) && Object.keys(x.p).some(u => now() - ms(x.p[u].t) < FRESH)).sort((a, b) => ms(b.at) - ms(a.at));
  const ready = () => net.on && net.st === 'in' && net.name;
  async function button(el) { // 로그인 전이나 규칙 게시 전에도 단추는 늘 보여요. 방 개수는 읽힌 뒤에 작은 글만 바꿔요
    if (!el || !net.on || solo) return;
    if (!el.querySelector('[data-m=lobby]')) el.innerHTML = `<button class="mt-b hot" data-m="lobby"><span>온라인 모드</span><small>${cfg.small || '회원들과 같은 문제로 겨뤄요'}</small></button>`;
    if (!ready()) return;
    try { const n = alive(await net.F.getDocs(query())).filter(x => x.i < 0 || x.i >= x.n).length, e = el.querySelector('[data-m=lobby] small'); if (n && e) e.textContent = `지금 방 ${n}개가 기다리고 있어요`; }
    catch (e) { console.error(e); }
  }
  const why = (e, t) => e.code === 'permission-denied' ? '아직 준비 중이에요. 운영자가 보안 규칙을 게시하면 열려요.' : t;
  let rooms = null, msg = '';
  function lobby(note = '') {
    mode = 'lobby'; msg = note; unlist?.(); unlist = null; rooms = null;
    if (!ready()) return show(`<div class="mt"><h2>온라인 모드</h2>${net.on && net.st === 'wait' ? '<p>불러오는 중…</p>' : net.st === 'in' ? '<p>이음 회원끼리 겨루는 곳이에요. 이음 첫 화면에서 가입한 뒤에 다시 열어 주세요.</p><a class="mt-b on" href="./" target="_top">이음 첫 화면으로</a>'
      : '<p>로그인한 회원끼리 겨뤄요. 로그인한 뒤 초대 링크를 다시 누르면 방으로 들어가요.</p><p>홈 화면에 이음을 두고 쓰신다면, 거기서 이 게임을 열고 <b>온라인 모드</b>를 누르면 열린 방이 보여요.</p><a class="mt-b on" href="./" target="_top">이음에서 구글로 로그인하기</a>'}<button class="mt-b" data-m="home">처음으로</button></div>`);
    show(`<div class="mt"><h2>온라인 모드</h2><p>${cfg.about || '모두 같은 문제를 한꺼번에 풀어요. 빨리 맞힐수록 점수가 높아요.'} ${MAX}명까지 함께할 수 있어요.</p>${msg ? `<p class="mt-m" role="alert">${msg}</p>` : ''}
      <button class="mt-b on" data-m="new">새 방 만들기</button><h3>열린 방</h3><div id="mtRooms"><p>불러오는 중…</p></div><button class="mt-out" data-m="home">처음으로</button></div>`);
    unlist = net.F.onSnapshot(query(), s => { rooms = alive(s); meet([...new Set(rooms.flatMap(here))]); paint(); }, e => { console.error(e); const b = $('#mtRooms'); if (b) b.innerHTML = `<p>${why(e, '방을 불러오지 못했어요. 인터넷을 확인하고 다시 열어 주세요.')}</p>`; const m = $('[data-m=new]'); if (m && e.code === 'permission-denied') m.disabled = true; });
  }
  const list = () => !rooms.length ? '<p>아직 열린 방이 없어요. 방을 만들고 회원들을 불러 보세요.</p>' : `<ul class="mt-l">${rooms.map(x => {
    const h = here(x), on = x.i >= 0 && x.i < x.n; return `<li><b>${h.length}명</b><span class="w">${h.map(who).join(', ')}</span>${h.length >= MAX && !x.p[net.uid] ? '<span>가득 찼어요</span>' : `<button data-m="join" data-id="${x.id}">${on ? '구경하며 기다리기' : '들어가기'}</button>`}</li>`; }).join('')}</ul>`;

  /* 들어가고 나가기 */
  const url = r => { const u = new URL(location.href); r ? u.searchParams.set('room', r) : u.searchParams.delete('room'); return u; };
  async function make() {
    if (busy) return; busy = 1; const { F, db, uid } = net, me = { j: Math.round(now()), r: -1, a: '', s: 0, c: 0 }, x = F.doc(F.collection(db, 'matches'));
    try { await F.setDoc(x, { g: game, q: '', n: 0, i: -1, r: 0, at: T(), p: { [uid]: { ...me, t: T() } } }); listen(x.id, me); sweep(); }
    catch (e) { console.error(e); lobby(why(e, '방을 만들지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.')); }
    busy = 0;
  }
  async function join(x) {
    if (busy) return; busy = 1; const { F, uid } = net;
    try {
      const v = (await F.getDoc(ref(x))).data(), mineOld = v?.p[uid];
      if (!v || v.g !== game || !v.at || idle(v)) lobby('이 방은 이미 닫혔어요. 새 방을 만들어 보세요.');
      else if (!mineOld && Object.keys(v.p).length >= MAX) lobby(`방이 가득 찼어요. ${MAX}명까지 들어갈 수 있어요.`);
      else {
        const { t, ...e } = mineOld || { j: Math.max(0, ...Object.values(v.p).map(e => e.j)) + 1, r: -1, a: '', s: 0, c: 0 };
        await F.updateDoc(ref(x), new F.FieldPath('p', uid), { ...e, t: T() }); listen(x, e);
      }
    } catch (e) { console.error(e); lobby(e.code === 'permission-denied' ? '방에 들어가지 못했어요. 자리가 막 찼거나 아직 이음 회원이 아니에요.' : '방에 들어가지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.'); }
    busy = 0;
  }
  function listen(x, me) {
    unlist?.(); unlist = null; stop?.(); id = x; mine = me; d = null; key = warned = ''; mode = 'in'; pinged = Date.now(); history.replaceState(history.state, '', url(x));
    show('<div class="mt"><p>방에 들어가는 중…</p></div>');
    stop = net.F.onSnapshot(ref(x), s => {
      const v = s.data(); if (id !== x) return;
      if (!v || !v.p[net.uid]) { drop(); return lobby('방이 닫혔어요.'); }
      if (!v.at) return; // 내가 막 바꾼 것. 서버 시각이 정해지면 다시 와요
      const first = !d, come = first ? [] : Object.keys(v.p).filter(u => !d.p[u]); d = v; measure(); if (first) tell(); // 한 번 더 다녀와서 시계를 더 꼭 맞춰요
      meet(Object.keys(d.p)); const k = d.r + ':' + d.i; if (k !== key) { key = k; turn(); } else paint();
      if (come.length) greet(come);
    }, e => { console.error(e); drop(); lobby('방과 연결이 끊겼어요. 다시 들어가 주세요.'); });
  }
  function drop() { back(); stop?.(); stop = null; cfg.halt?.(); d = id = mine = sync = null; key = mode = ''; link = null; history.replaceState(history.state, '', url()); }
  function leave(note = '') {
    const { F, uid } = net, x = id, alone = d && Object.keys(d.p).every(u => u === uid); drop();
    (alone ? F.deleteDoc(ref(x)) : F.updateDoc(ref(x), new F.FieldPath('p', uid), F.deleteField())).catch(e => console.error(e)); lobby(note);
  }
  async function sweep() { // 오래전에 끝난 방 정리
    const { F, db } = net;
    try { (await F.getDocs(F.query(F.collection(db, 'matches'), F.where('at', '<', new Date(now() - OLD * 1.1)), F.limit(20)))).forEach(x => { if (Object.values(x.data().p).every(e => now() - ms(e.t) > OLD)) F.deleteDoc(x.ref).catch(() => {}); }); } catch (e) { console.error(e); }
  }

  /* 기다리는 동안 연습하기와 들어왔다는 알림 */
  let pad = null, note = 0, calm = 0, warned = '';
  function practice() {
    if (pad || !d) return; $('.mt-t')?.remove(); pad = document.createElement('div'); pad.className = 'mt-p';
    pad.innerHTML = `<div><p id="mtB" role="status"></p><button id="mtBgo" class="on" hidden></button><button data-m="room">방으로</button></div><iframe src="${location.pathname}?practice=1" title="${esc(cfg.title)} 연습하기" allow="autoplay"></iframe>`;
    document.body.append(pad); paint();
  }
  function recall() { if (!pad) return false; back(); calm = Date.now() + 700; scrollTo(0, 0); return true; } // 저절로 돌아올 때. 연습하던 손가락이 방의 단추를 누르지 않게 잠깐 막아요
  function back() { pad?.remove(); pad = null; } // 연습하던 소리도 함께 멈춰요
  function bar() {
    const t = $('#mtB'), b = $('#mtBgo'); if (!t) return;
    const h = here(d), boss = host() === net.uid, set = isReady(net.uid), ok = others(), rest = running();
    const say = rest ? '이번 판이 끝나면 준비할 수 있어요' : h.length < 2 ? '다른 분을 기다리며 연습하는 중' : boss ? ok.length ? `${h.length}명 중 ${ok.length}명이 준비했어요` : `${h.length}명이 모였어요. 준비를 기다려요` : set ? '준비했어요. 시작하면 연습이 닫혀요' : `${plain(host())}님이 방장이에요`;
    if (t.textContent !== say) t.textContent = say;
    b.hidden = rest || (boss ? !ok.length : false); b.dataset.m = boss ? 'start' : 'ready'; b.textContent = boss ? '시작하기' : set ? '준비 취소' : '준비하기';
  }
  function toast(t) {
    $('.mt-t')?.remove(); clearTimeout(note); const e = document.createElement('div'); e.className = 'mt-t'; e.setAttribute('role', 'status'); e.textContent = t; document.body.append(e); note = setTimeout(() => e.remove(), 4500);
    try { navigator.vibrate?.(120); } catch (x) {}
  }
  async function greet(us) { // 새로 들어온 분. 겨루는 중에는 방해하지 않아요
    const was = (mode === 'wait' || mode === 'final') && recall(); // 연습은 바로 멈추고 대결방으로
    await meet(us); if (!d || !['wait', 'final', 'rest'].includes(mode)) return;
    toast((us.length > 2 ? `${plain(us[0])}님과 ${us.length - 1}명이 들어왔어요` : `${us.map(plain).join('님, ')}님이 들어왔어요`) + (was ? '. 연습을 멈추고 대결방으로 돌아왔어요' : ''));
  }

  /* 한 판 */
  function prep() { // 누르면 준비, 한 번 더 누르면 취소
    if (!d || running()) return; mine.r = isReady(net.uid) ? mine.a ? d.r : -1 : d.r + RD; tell(); paint();
  }
  const others = () => here(d).filter(u => u !== net.uid && isReady(u));
  async function start() {
    if (busy || !d || running() || host() !== net.uid || !others().length) return; busy = 1;
    try { mine.r = d.r + RD; await write(); const { q, n } = cfg.make(d); await net.F.updateDoc(ref(id), { q, n, i: 0, r: d.r + 1, at: T() }); } catch (e) { console.error(e); }
    busy = 0;
  }
  function turn() {
    if (mode !== 'in' && mine.r === d.r && d.i < d.n) mine.a = pack(Object.entries(got(mine.a))); // 앞 문제에서 둔 수는 지워요. 새로고침해서 돌아온 때는 그대로
    due = 0; if (mode === 'play') cfg.halt?.();
    if (d.i < 0) { mode = 'wait'; return drawWait(); }
    if (mine.r !== d.r) {
      const join = mine.r === d.r - 1 + RD && d.i < d.n, old = mine.r !== -1 || mine.a;
      if (join || mine.r !== d.r + RD) { mine = { ...mine, r: join ? d.r : -1, a: '', s: 0, c: 0 }; if (old) tell(); }
      if (!join && d.i < d.n) { mode = 'rest'; show(`<div class="mt"><h2>이번 판은 쉬어요</h2><p>지금 겨루는 중이에요${d.n > 1 ? ` (${d.i + 1}/${d.n})` : ''}. 끝나면 다음 판을 준비할 수 있어요.</p><ol class="mt-l" id="mtL"></ol><button class="mt-b" data-m="practice">기다리는 동안 연습하기</button><button class="mt-out" data-m="leave">방에서 나가기</button></div>`); return paint(); }
    }
    else if (d.i && !((d.i - 1) in got(mine.a)) && d.i <= d.n) { mine.a += `${d.i - 1}:0 `; tell(); }
    if (d.i >= d.n) return final();
    recall(); // 준비한 판이 시작되면 연습은 닫아요
    if (d.i in got(mine.a)) { mode = 'shown'; return reveal(''); }
    if (clock() < 0 && !cfg.ownCount) { mode = 'count'; return show(`<div class="mt" style="margin:auto 0"><h2 style="text-align:center">곧 시작해요</h2><p class="mt-n" id="mtN" role="timer">5</p>${chips()}</div>`); }
    ask();
  }
  function ask() { mode = 'play'; cfg.ask({ i: d.i, n: d.n, room: d, sum: mine.s, got: got(mine.a) }); }
  function answer(p, { html = '', c } = {}) {
    if (mode !== 'play') return; p = Math.max(0, Math.round(p));
    const g = got(mine.a); g[d.i] = p; mine.a = pack([...Object.entries(g), ...moves(mine.a)]); mine.s = Object.values(g).reduce((a, b) => a + b, 0); if (c != null) mine.c = c;
    mode = 'shown'; tell(); reveal(html);
  }
  function move(k, v) { if (mode !== 'play' || !(k >= 0 && k < 70)) return; mine.a = pack([...logs(mine.a).filter(x => x[0] !== MOVE + k), [MOVE + k, v]]); tell(); }
  const people = () => inPlay().sort((a, b) => a.j - b.j).map(x => ({ u: x.u, me: x.u === net.uid, name: who(x.u), moves: Object.fromEntries(moves(x.a).map(([k, v]) => [k - MOVE, v])) }));
  function live(s, c = 0) {
    if (mode !== 'play') return; mine.s = Math.round(s); mine.c = c;
    if (Date.now() - sent > Math.max(3000, inPlay().length * 750)) tell(); paint();
  }
  const chipsIn = () => inPlay().map(x => `<span class="${x.u === net.uid ? 'me' : ''}">${faces[x.u] || ''}<i>${esc(plain(x.u))}</i><b>${d.i in x.got ? '✓ ' : ''}${num(x.s)}</b></span>`).join('');
  const chips = () => `<div class="mt-c" id="mtC" aria-label="지금 순위">${chipsIn()}</div>`;
  const table = end => { const l = inPlay(); return l.map(x => `<li class="${x.u === net.uid ? 'me' : ''}"><b>${end && l.length > 1 && place(l, x) === 1 ? '👑' : place(l, x)}</b><span class="w">${who(x.u)}</span><span class="s">${end ? '' : `<small>${d.i in x.got ? x.got[d.i] ? '+' + num(x.got[d.i]) : '놓침' : cfg.doing || '푸는 중'}</small>`}${num(x.s)}</span></li>`).join(''); };
  const stat = () => { const w = waiting(); return w.length ? w.length > 3 ? `${w.length}명이 아직 하고 있어요` : `${w.map(x => esc(plain(x.u))).join(', ')}님을 기다려요` : d.i + 1 < d.n ? `곧 다음 ${cfg.unit || '문제'}로 넘어가요` : '곧 결과가 나와요'; };
  function reveal(html) { show(`${html}<div class="mt"><ol class="mt-l" id="mtL">${table()}</ol><p class="mt-stat" id="mtS" aria-live="polite">${stat()}</p><button class="mt-out" data-m="leave">대결에서 나가기</button></div>`); }

  function drawWait() {
    show(`<div class="mt"><h2>대결방</h2><p>${cfg.about || '모두 같은 문제를 한꺼번에 풀어요.'} 준비하기를 누르고 기다리면 방장이 시작해요.</p><div id="mtSet"></div>
      <div><h3 style="margin-bottom:8px">들어온 분</h3><ul class="mt-l" id="mtW"></ul></div><p class="mt-stat" id="mtS" aria-live="polite"></p><button class="mt-b on" id="mtGo"></button><button class="mt-b" data-m="practice">기다리는 동안 연습하기</button><button class="mt-b" data-m="share">초대 링크 보내기</button><button class="mt-out" data-m="leave">방에서 나가기</button></div>`); paint();
  }
  function final() {
    mode = 'final'; recall(); const l = inPlay(), me = l.find(x => x.u === net.uid), top = l.filter(x => x.s === l[0]?.s);
    if (me && Object.keys(me.got).length) window.ieumPlayed?.();
    const t = !me ? '이번 판이 끝났어요' : l.length < 2 ? '혼자 끝까지 남았어요' : top.length > 1 && top.includes(me) ? '비겼어요! 한 판 더?' : top.includes(me) ? '내가 이겼어요!' : `${esc(plain(l[0].u))}님이 이겼어요!`;
    show(`<div class="mt"><h2 role="status">${t}</h2><ol class="mt-l" id="mtE"></ol><div id="mtSet"></div><p class="mt-stat" id="mtS" aria-live="polite"></p><button class="mt-b on" id="mtGo"></button><div class="mt-two"><button class="mt-b" data-m="share">더 부르기</button><button class="mt-b" data-m="leave">나가기</button></div></div>${me && cfg.after?.(d, me.got) || ''}`); paint();
  }
  // 화면을 새로 그리지 않고 바뀐 줄만 고쳐요
  function paint() {
    drawn = Date.now();
    const put = (s, h) => { const e = $(s); if (e && e._h !== h) { e._h = h; e.innerHTML = h; } };
    if (mode === 'lobby') { if (rooms) put('#mtRooms', list()); return; }
    if (!d) return; if (pad) bar();
    if (mode === 'wait' || mode === 'final') {
      const h = here(d), go = $('#mtGo'); put('#mtSet', cfg.room?.(d, host() === net.uid) || ''); put('#mtW', h.map((u, i) => `<li class="${u === net.uid ? 'me' : ''}"><b>${i + 1}</b><span class="w">${who(u)}</span><span>${!awake(d, u) ? '자리 비움' : u === host() ? '방장' : isReady(u) ? '✓ 준비 완료' : '준비 전'}</span></li>`).join('')); put('#mtE', table(true));
      const boss = host() === net.uid, set = isReady(net.uid), ok = others(), end = mode === 'final';
      if (go) { go.dataset.m = boss ? 'start' : 'ready'; go.disabled = boss && !ok.length; go.classList.toggle('on', boss || !set); go.textContent = boss ? end ? '한 판 더 시작하기' : '시작하기' : set ? '준비 취소' : end ? '한 판 더 준비하기' : '준비하기'; }
      const rest = h.filter(u => u !== host() && !isReady(u) && awake(d, u)).length, chief = esc(plain(host()));
      put('#mtS', boss ? h.length < 2 ? '다른 분이 들어오기를 기다려요' : !ok.length ? '한 분이라도 준비하면 시작할 수 있어요' : rest ? `${ok.length}명이 준비했어요. 준비 전인 분은 이번 판을 쉬어요` : '모두 준비했어요. 시작하기를 눌러 주세요' : set ? `준비했어요. ${chief}님이 시작하면 함께 시작해요` : `준비하기를 누르면 방장 ${chief}님이 시작해요`);
      return;
    }
    put('#mtC', chipsIn()); if (mode === 'shown' || mode === 'rest') put('#mtL', table()); if (mode === 'shown') put('#mtS', stat()); if (mode === 'play') cfg.moved?.();
  }
  async function share() {
    const u = url(id).href, say = `${cfg.title} 온라인 모드에 초대해요!`;
    try { if (navigator.share) return await navigator.share({ title: cfg.title, text: say, url: u }); } catch (e) { if (e.name === 'AbortError') return; }
    let ok = 0; try { await navigator.clipboard.writeText(`${say}\n${u}`); ok = 1; } catch (e) {}
    const s = $('#mtS'); if (s) { s._h = ''; s.innerHTML = ok ? '초대 링크를 복사했어요. 단톡방에 붙여 넣어 주세요' : `<span style="font-weight:500;overflow-wrap:anywhere;-webkit-user-select:text;user-select:text">${esc(u)}</span>`; }
  }
  setInterval(() => {
    if (!d) { if (mode === 'lobby' && rooms && Date.now() - drawn > 15000) { rooms = rooms.filter(x => !idle(x)); paint(); } return; }
    if (mode === 'wait' || mode === 'final') {
      const old = now() - ms(d.at); if (idle(d) && !busy) return leave('10분 동안 시작하지 않아서 방이 닫혔어요. 새 방을 만들어 주세요.');
      if (old > SHUT - 6e4 && warned !== key) { warned = key; toast('1분 안에 시작하지 않으면 방이 닫혀요'); }
      if (!document.hidden && Date.now() - pinged > (here(d).length > 1 ? 2e4 : 18e4)) tell(); if (Date.now() - drawn > 5000) paint(); return;
    } // 아직 있다고 알려요
    if (mode === 'count') { const c = clock(); if (c >= 0) return ask(); const e = $('#mtN'), n = -c <= GO ? '시작!' : '' + Math.min(5, Math.ceil(-c - GO)); if (e && e.textContent !== n) e.textContent = n; return; }
    if (!running() || clock() < 0) return;
    if (!due) {
      const all = !waiting().length; if (!all && clock() < cfg.sec(d.i, d) + GRACE) return;
      const l = inPlay().filter(x => d.i in x.got).sort((a, b) => a.j - b.j), k = l.findIndex(x => x.u === net.uid); // 먼저 온 분의 기기가 넘기고, 못 넘기면 다음 분이 넘겨요
      due = Date.now() + ((all ? REVEAL : REVEAL / 2) + (k < 0 ? l.length : k) * 1.3) * 1000;
    } else if (Date.now() >= due) { due = Date.now() + 4000; net.F.updateDoc(ref(id), { i: d.i + 1, at: T() }).catch(() => {}); }
  }, 150);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && d && Date.now() - pinged > 1e4) tell(); });
  document.addEventListener('click', e => {
    const b = e.target.closest?.('[data-m]'); if (!b || Date.now() < calm) return; if (/^(new|join|ready|start|practice|room)$/.test(b.dataset.m)) cfg.tap?.();
    ({ lobby: () => lobby(), new: make, join: () => join(b.dataset.id), leave: () => leave(), ready: prep, start, share, practice, room: back, home() { unlist?.(); unlist = null; mode = ''; link = null; history.replaceState(history.state, '', url()); cfg.home(); } })[b.dataset.m]?.();
  });
  return {
    button, chips, answer, live, move, people, clock: () => clock(), get on() { return !!d; }, get room() { return d; },
    set: q => net.F.updateDoc(ref(id), { q }).catch(e => console.error(e)),
    refresh() { // 로그인 상태가 바뀌었을 때. 초대 링크로 왔으면 바로 방으로 가요
      if (d || busy || mode === 'in') return true;
      if (link && net.st !== 'wait') { const x = link; if (ready()) { link = null; join(x); } else lobby(); return true; }
      if (mode === 'lobby') { lobby(msg); return true; } return false;
    }
  };
};
