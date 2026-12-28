// 휴대폰 알림 (index.html 이 불러요). 이음을 닫아 두어도 쪽지가 오거나, 누가 나를 부르거나, 내 희망곡에 파트를 신청하거나 대화방에 글을 쓰면 휴대폰에 알려 줘요
// 보내는 일은 이음 주인의 구글 계정에 있는 프로그램(Apps Script)이 해요. 그 프로그램이 로그인한 본인인지, 정말 방금 쓴 글인지 다시 확인해요
// 알림을 켠 기기의 번호는 그 프로그램 안에만 저장하고, 이음 저장소(Firestore)에는 적지 않아요. 알림에는 쪽지나 글의 내용을 넣지 않아요
// 알림의 말과 눌렀을 때 가는 곳은 sw.js 에 있어요
const KEY = "om-push", DAY = 864e5;

// url: 보내는 프로그램 주소, sdk: Firebase 알림 도구 주소, changed(): 켜짐이 바뀌었을 때
export function createPush({ mn, url, app, auth, sdk, standalone, dlg, say, changed }) {
  const W = url.slice(-16, -5); // 프로그램 주소의 끝. 주소가 바뀌면 켜 둔 기기를 새 프로그램에 바로 다시 알려요
  let me = null, admin = null, busy = false, blocks = null, seats = null, msg = "";
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const can = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  // 이 기기에 적어 두는 것: { u 켠 회원, d 기기 번호, at 마지막으로 알린 때, b 그때 차단한 회원, j 그때 묶인 깜짝 합주, a 운영자 알림까지 받는지, w 그때 알린 프로그램 }
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };
  const save = v => { try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch (e) {} };
  const isOn = () => { const r = read(); return !!(can && me && r?.u === me && Notification.permission === "granted"); };
  const within = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("시간이 너무 오래 걸려요")), ms))]);

  async function ask(a, more) {
    const u = auth.currentUser; if (!u) throw new Error("로그인 안 됨");
    // 글자로만 보내야 브라우저가 미리 묻지 않아요. keepalive: 보내자마자 이음을 닫아도 끝까지 가요
    const r = await (await fetch(url, { method: "POST", keepalive: true, body: JSON.stringify({ a, t: await u.getIdToken(), ...more }) })).json();
    if (!r.ok) throw new Error("알림 프로그램이 받아 주지 않았어요"); return r;
  }
  const kit = async () => { const M = await import(sdk); return [M, M.getMessaging(app)]; };
  async function join() { // 기기 번호를 받아서 프로그램에 알려요. 번호는 가끔 바뀌어요
    const u = me, was = read(), [M, m] = await kit(), reg = await within(navigator.serviceWorker.ready, 10000);
    const d = await M.getToken(m, { serviceWorkerRegistration: reg }); if (!d) throw new Error("기기 번호를 받지 못했어요");
    const b = blocks, j = seats; if (me !== u) return;
    const got = await ask("on", { d, ...(was?.u === u && was.d !== d && { old: was.d }), ...(b && { b }), ...(j && { j }) });
    if (me === u) save({ u, d, at: Date.now(), b: b ? b.join() : was?.b, j: j ? j.join() : was?.j, a: !!got.a, w: W });
  }
  async function quit(a = "off") { // 둘 가운데 하나만 되어도 이 기기에는 더 오지 않아요
    const r = read(); if (!r) return true;
    const cut = navigator.serviceWorker.ready.then(g => g.pushManager.getSubscription()).then(x => x?.unsubscribe());
    const l = await Promise.allSettled([ask(a, { d: r.d }), within(cut, 5000)]), done = l.some(x => x.status === "fulfilled");
    if (done && read()?.d === r.d) save(null); return done;
  }

  // ----- 화면 -----
  const p = (t, c = "") => `<p${c ? ` class="${c}"` : ""} style="margin:0;word-break:keep-all">${t}</p>`, btn = (k, t, c = "ghost") => `<button type="button" class="${c}" data-p="${k}"${busy ? " disabled" : ""}>${t}</button>`;
  function draw() {
    changed(); if (!dlg.open) return;
    let body, btns = "";
    if (!can) body = ios && !standalone
      ? p("아이폰과 아이패드에서는 <b>홈 화면에 추가한 이음</b>에서만 알림을 켤 수 있어요.") + p(`전체 메뉴의 <b>${mn("installBtn")}</b> 안내를 따라 홈 화면에 추가한 뒤, 홈 화면의 이음을 열어 다시 와 주세요.`)
      : ios ? p("이 아이폰에서는 알림을 받을 수 없어요. 설정 → 일반 → 소프트웨어 업데이트에서 <b>iOS 16.4 이상</b>으로 올려 주세요.")
      : p("이 브라우저에서는 알림을 받을 수 없어요. <b>Chrome</b>에서 이음을 열어 주세요.");
    else if (Notification.permission === "denied") body = p("이 기기에서 이음 알림이 막혀 있어요.") + p(ios
      ? "아이폰의 <b>설정 → 알림 → 이음</b>에서 <b>알림 허용</b>을 켜고 다시 와 주세요."
      : "주소창 왼쪽의 단추(앱이면 <b>휴대폰 설정 → 애플리케이션 → 이음 → 알림</b>)에서 알림을 <b>허용</b>으로 바꾸고 다시 와 주세요.");
    else if (isOn()) { body = p("<b>✓ 이 기기에서 알림이 켜져 있어요.</b>"); if (ios) body += p("알림에 이음 그림 대신 회색 글자가 나오면, 홈 화면의 이음을 지우고 Safari에서 다시 추가한 뒤 알림을 켜 주세요. 올린 글은 그대로 있어요.", "hint"); btns = btn("off", "알림 끄기") + btn("test", "시험 알림 받기", "pri"); }
    else { body = p("이음을 닫아 두어도 이 기기로 알려 드려요."); btns = btn("on", busy ? "켜는 중…" : "알림 켜기", "pri"); }
    dlg.innerHTML = `<div class="dl"><h2 id="pushT" tabindex="-1">휴대폰 알림</h2>${body}
      ${p("이럴 때 알려 드려요")}
      <ul style="margin:-8px 0 0;padding-left:1.2em;line-height:1.7"><li>나에게 쪽지가 왔을 때</li><li>${mn("l")}에서 누가 @로 나를 불렀을 때</li><li>내가 올렸거나 신청한 희망곡에 다른 분이 파트를 신청했을 때</li><li>그 희망곡의 대화방에 다른 분이 글을 썼을 때</li><li>깜짝 합주의 익명 대화방이 열리거나, 거기에 새 글이 왔거나, 누구인지 밝혀졌을 때</li>${admin ? "<li>새로 온 분이 가입을 신청했을 때 (운영자만)</li>" : ""}</ul>
      ${p("알림에는 보낸 분의 닉네임만 나오고 쪽지나 글의 내용은 나오지 않아요. 파트 신청과 대화방 글은 곡 이름도 나와요. 익명 대화방 글은 닉네임 대신 파트 이름만 나와요. 휴대폰과 컴퓨터를 함께 쓰면 기기마다 따로 켜 주세요.", "hint")}
      <p class="warn" role="status" style="margin:0"${msg ? "" : " hidden"}>${msg}</p>
      <div class="row"><button type="button" class="ghost" data-close>닫기</button>${btns}</div></div>`;
  }
  const act = {
    async on() {
      if (await Notification.requestPermission() !== "granted") return; // 아이폰은 누른 바로 그때만 물어볼 수 있어서 맨 먼저 해요
      await join(); say("✓ 이 기기에서 알림을 켰어요", true);
    },
    async off() { if (!await quit()) throw new Error("끄지 못함"); say("✓ 이 기기에서 알림을 껐어요", true); },
    async test() { await ask("test", { d: read().d }); msg = "시험 알림을 보냈어요. 1분 안에 안 오면 휴대폰 설정에서 이음 알림이 켜져 있는지 봐 주세요."; }
  };
  dlg.addEventListener("click", async e => {
    if (e.target.closest("[data-close]")) return dlg.close();
    const k = e.target.closest("[data-p]")?.dataset.p; if (!k || busy) return;
    busy = true; msg = ""; const job = act[k](); draw();
    try { await job; } catch (er) { console.error("push", er); msg = { on: "알림을 켜지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.", off: "끄지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.", test: "시험 알림을 보내지 못했어요. 잠시 뒤 다시 해 주세요." }[k]; }
    busy = false; draw();
  });

  // 켜 둔 기기는 하루에 한 번, 그리고 차단한 회원이나 프로그램 주소가 바뀌었을 때 다시 알려요
  async function renew() {
    const r = read(); if (!can || !me || !r || busy) return;
    if (r.u !== me) return void quit().catch(() => {}); // 이 기기를 전에 쓰던 다른 회원의 알림은 멈춰요
    if (Notification.permission !== "granted") return void quit().then(changed, () => {});
    const sub = await navigator.serviceWorker.ready.then(g => g.pushManager.getSubscription()).catch(() => null);
    if (sub && r.w === W && (admin === null || admin === !!r.a) && Date.now() - r.at < DAY && (!blocks || blocks.join() === r.b) && (!seats || seats.join() === (r.j || ""))) return;
    await join().catch(e => console.warn("push", e));
  }

  return {
    isOn, open() { msg = ""; if (!dlg.open) dlg.showModal(); draw(); dlg.querySelector("#pushT").focus(); },
    start(u) { me = u; blocks = seats = null; changed(); renew(); }, stop() { me = blocks = seats = admin = null; },
    admin(v) { if (admin === v) return; admin = v; if (isOn()) renew(); }, // 운영자는 가입 신청도 알려요. 프로그램이 정말 운영자인지 다시 확인해요
    want() { ask("want").catch(e => console.warn("push", e)); }, // 방금 가입을 신청했다고 운영자에게 알려요. 아직 회원이 아닌 분이 불러요
    blocks(l) { blocks = [...l].sort().slice(0, 100); if (isOn()) renew(); },
    seats(l) { seats = l.slice(-12); if (isOn()) renew(); }, // 내가 묶인 깜짝 합주들. 프로그램이 정말 묶였는지 확인하고, 그 합주의 소식을 이 기기로 보내요
    // 방금 저장한 것을 알려요. k: note 쪽지, post 수다 글, com 수다 댓글, part 파트 신청, chat 대화방 글(s: 곡), say 익명 대화방 글, jam 익명 대화방이 열림, open 누구인지 밝혀짐(s: 합주). to: 부른 회원들 (쪽지, 파트 신청, 대화방 글은 프로그램이 받는 사람을 직접 읽어요)
    tell(k, id, to, s) { ask("tell", { k, id, ...(to && { to }), ...(s && { s }) }).catch(e => console.warn("push", e)); },
    // 로그아웃 전에: 다음에 이 기기를 쓰는 분에게 내 알림이 가지 않게 해요. 인터넷이 느려도 3초만 기다려요
    async out() { if (read()) await within(quit(), 3000).catch(() => {}); },
    gone() { quit("gone").catch(() => {}); if (!read()) ask("gone").catch(() => {}); } // 계정 탈퇴: 다른 기기에 켜 둔 것까지
  };
}
