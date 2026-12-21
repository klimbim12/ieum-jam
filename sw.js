// 홈 화면 앱 설치용 서비스 워커 (v2)
// 캐시는 쓰지 않아요. 페이지 열기(navigate) 요청만 받아서 그대로 인터넷에서 가져오고,
// 인터넷이 끊겼을 때만 짧은 안내를 보여 줘요. (예전 안드로이드 Chrome은 fetch 처리기가 있어야 설치 가능)
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  if (e.request.mode !== "navigate") return;
  e.respondWith(fetch(e.request).catch(() => new Response(
    '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>이음</title><body style="font-family:sans-serif;background:#16171c;color:#f6f4ef;display:grid;place-items:center;height:100vh;margin:0;text-align:center"><div><h2>인터넷에 연결되어 있지 않아요</h2><p>연결된 뒤 다시 열어 주세요.</p><button onclick="location.reload()" style="font-size:16px;padding:10px 18px;border:0;border-radius:99px;background:#ff5a36;color:#fff">다시 열기</button></div>',
    { headers: { "Content-Type": "text/html; charset=utf-8" } })));
});
