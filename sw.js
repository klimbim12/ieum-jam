// 홈 화면 앱 설치와 휴대폰 알림용 서비스 워커 (v10)
// 캐시는 쓰지 않아요. 페이지 열기(navigate) 요청만 받아서 늘 새 버전인지 물어보며 가져오고,
// 인터넷이 끊겼을 때만 짧은 안내를 보여 줘요. (예전 안드로이드 Chrome은 fetch 처리기가 있어야 설치 가능)
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  if (e.request.mode !== "navigate") return;
  // 누리집이 10분 동안 옛 파일을 다시 쓰게 해서, 새 버전이 나왔는지 열 때마다 물어봐요. 그대로면 받아 둔 것을 써서 느려지지 않아요
  e.respondWith(fetch(e.request, { cache: "no-cache" }).catch(() => new Response(
    '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>이음</title><body style="font-family:sans-serif;background:#16171c;color:#f6f4ef;display:grid;place-items:center;height:100vh;margin:0;text-align:center"><div><h2>인터넷에 연결되어 있지 않아요</h2><p>연결된 뒤 다시 열어 주세요.</p><button onclick="location.reload()" style="font-size:16px;padding:10px 18px;border:0;border-radius:99px;background:#ff5a36;color:#fff">다시 열기</button></div>',
    { headers: { "Content-Type": "text/html; charset=utf-8" } })));
});

// ----- 휴대폰 알림 (push.js 에서 켜요) -----
// 보내는 프로그램은 무엇(k), 보낸 분 이름(n), 글(id)만 보내요. 파트 신청이면 곡(s)과 "파트를"(p)도, 대화방 글과 깜짝 합주면 곡(s)도요. 익명 대화방 글은 이름 자리에 파트가 와요. 아이폰은 받을 때마다 꼭 보여 줘야 해서, 모르는 것이 와도 짧게 보여 줘요
self.addEventListener("push", e => {
  let d = {}; try { d = e.data.json().data || {}; } catch (x) {}
  const n = d.n || "이음 회원";
  // 아이폰은 이 아래에 "from 이음"(manifest 의 name)을 붙이고, 아이콘은 홈 화면에 추가할 때 받은 것을 써요. 둘 다 여기서는 못 바꿔요
  const [title, body] = {
    note: [`💌 ${n} 님의 쪽지`, "새 쪽지가 도착했어요. 눌러서 읽어 보세요."],
    call: [`🎵 ${n} 님이 불렀어요`, "무대 뒤 수다에서 나를 찾고 있어요."],
    join: [`🙋 ${n} 님이 가입을 신청했어요`, "눌러서 확인하고 승인해 주세요."],
    part: ["🎸 희망곡에 새 신청이 왔어요", `${n}님이 ${d.s}에 ${d.p} 신청하셨습니다.`],
    chat: [`💬 ${n} 님이 글을 썼어요`, `${d.s} 대화방에 새 글이 있어요. 눌러서 읽어 보세요.`],
    say: [`🎭 ${n} 님이 글을 썼어요`, `${d.s} 익명 대화방에 새 글이 있어요. 눌러서 읽어 보세요.`],
    jam: ["🎉 익명 대화방이 열렸어요!", `${d.s}, 함께할 분이 모였어요. 인사를 나눠 보세요.`],
    open: ["🎭 누구인지 밝혀졌어요!", `${d.s} · 오늘 함께할 분들을 눌러서 확인해 보세요.`],
    test: ["🎶 알림이 이어졌어요", "새 소식이 오면 이렇게 알려 드려요."]
  }[d.k] || ["🎵 이음", "새 소식이 있어요. 눌러서 확인해 보세요."];
  e.waitUntil(self.registration.showNotification(title, { body, icon: "icons/icon-192.png?v=2", tag: [d.k, d.u, d.id, d.p].join("-"), renotify: true, data: { k: d.k, id: d.id } }));
});
// 누르면 열려 있는 이음으로, 없으면 새로 열어요. 게임을 하는 창은 건드리지 않아요
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const { k, id } = e.notification.data || {}, home = self.registration.scope;
  e.waitUntil((async () => {
    const w = (await self.clients.matchAll({ type: "window", includeUncontrolled: true })).find(c => [home, home + "index.html"].includes(c.url.split(/[?#]/)[0]));
    if (w) { try { await w.focus(); w.postMessage({ go: k, id }); return; } catch (x) {} }
    await self.clients.openWindow(home + (["note", "call", "join", "part", "chat", "say", "jam", "open"].includes(k) ? "?go=" + k + (id ? "&id=" + encodeURIComponent(id) : "") : ""));
  })());
});
