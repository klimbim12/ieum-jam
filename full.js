// 한 판 끝내면 적어 둬요. 이음이 보고 이음마일리지를 하루에 한 번 쌓아 줘요 (mile.js)
window.ieumPlayed = () => { try { localStorage.setItem("ieum-played", Date.now()); } catch (e) {} };
// 랭킹 이름 옆에 붙일 회원 캐릭터 얼굴: { 회원: 그림 }. 아직 못 읽으면 빈 채로 랭킹만 보여요
let faceOn = false; const faceDocs = {};
window.ieumFaces = async (F, db) => {
  try {
    const [av, s] = await Promise.all([import("./avatar.js?v=11"), F.getDocs(F.collection(db, "avatars"))]), m = {};
    s.forEach(d => { m[d.id] = av.whoFace(av.faceImg(d.data(), 28), d.id); faceDocs[d.id] = d.data(); });
    if (!faceOn) { faceOn = true; av.watchFaces(u => faceDocs[u], (u, img) => img.parentElement.textContent.trim()); } // 얼굴을 누르면 크게 보기
    return m;
  } catch (e) { return {}; }
};
// 게임 페이지를 따로 열었을 때(휴대폰) "이음으로 돌아가기" 위에 전체화면 버튼을 붙여요.
// 이음 안(iframe)에서는 바깥에 버튼이 있고, 아이폰·아이패드에서는 버튼을 보여 주지 않아요 (아래 설명).
(() => {
  const d = document, el = d.documentElement;
  const ua = navigator.userAgent, ios = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (ios) {
    // 더 넘길 곳이 없는데 끌면 바깥 페이지가 움직이거나 새로고침돼요. 크게 보고 있을 때만 막아요 (안쪽 스크롤은 그대로)
    const big = () => top === self || !!(window.frameElement && frameElement.closest(".fix"));
    let t0 = null;
    addEventListener("touchstart", e => { t0 = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
    addEventListener("touchmove", e => {
      if (!t0 || !e.cancelable || !big()) return;
      const dx = e.touches[0].clientX - t0.x, dy = e.touches[0].clientY - t0.y;
      if (Math.abs(dy) < Math.abs(dx)) return;
      for (let n = e.target; n && n.nodeType === 1; n = n.parentElement) {
        const root = n === d.scrollingElement;
        if (n.scrollHeight <= n.clientHeight + 1 || !(root || /auto|scroll/.test(getComputedStyle(n).overflowY))) continue;
        if (dy > 0 ? n.scrollTop > 0 : n.scrollTop + n.clientHeight < n.scrollHeight - 1) return;
      }
      e.preventDefault();
    }, { passive: false });
    if (top === self) el.style.overscrollBehavior = "none";
    return; // 아이폰은 전체화면이 안 되고, 아이패드는 아래로 쓸면 닫혀 버려서 버튼을 넣지 않아요
  }
  if (top !== self || !(d.fullscreenEnabled || d.webkitFullscreenEnabled)) return;
  const now = () => d.fullscreenElement || d.webkitFullscreenElement;
  const label = () => now() ? "전체화면 끝내기" : "⛶ 전체화면으로 하기";
  const add = () => {
    const back = d.querySelector("a.back");
    if (!back || d.querySelector(".fullbtn")) return;
    const b = d.createElement("button");
    b.type = "button"; b.className = "back fullbtn"; b.textContent = label();
    b.onclick = e => {
      e.stopPropagation();
      const p = now() ? (d.exitFullscreen || d.webkitExitFullscreen).call(d) : (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
      if (p && p.catch) p.catch(() => {});
    };
    back.before(b);
  };
  new MutationObserver(add).observe(d.body, { childList: true, subtree: true });
  ["fullscreenchange", "webkitfullscreenchange"].forEach(t => d.addEventListener(t, () => { const b = d.querySelector(".fullbtn"); if (b) b.textContent = label(); }));
  add();
})();
