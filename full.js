// 게임 페이지를 따로 열었을 때(휴대폰) "이음으로 돌아가기" 위에 전체화면 버튼을 붙여요.
// 이음 안(iframe)에서는 바깥에 버튼이 있고, 아이폰은 웹페이지 전체화면이 안 돼서 보여 주지 않아요.
(() => {
  const d = document, el = d.documentElement;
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
