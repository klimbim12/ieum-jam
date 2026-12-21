// 홈 화면 앱 설치용 서비스 워커. 캐시는 쓰지 않아요 (항상 최신 버전을 불러오도록)
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
