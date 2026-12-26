// 게임들이 같이 쓰는 소리 켜기.
// 아이폰은 다른 앱에 다녀오면 소리 장치(AudioContext)가 "켜져 있다"고 하면서 소리를 안 낼 때가 있어요 (WebKit 버그 276687, 291892).
// 그래서 화면을 떠났다 돌아왔거나 장치의 시계가 멈춰 있으면, 다음에 누를 때 장치를 새로 만들어요.
// 쓰는 법: const wake = ieumSound(ac => { 새 장치에 볼륨·울림 잇기 });  누르는 순간(await 전에) ac = wake();
window.ieumSound = build => {
  let ac = null, left = false, at = 0, clock = -1;
  const leave = () => { left = true; };
  document.addEventListener("visibilitychange", () => { if (document.hidden) leave(); });
  addEventListener("pagehide", leave);
  const session = type => { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch (e) {} };
  const wake = () => {
    const t = performance.now();
    if (ac) {
      const stuck = ac.state === "running" && t - at > 500 && ac.currentTime === clock;
      // 새 장치는 손가락으로 누른 때에만 소리를 낼 수 있어요. 저절로 나오는 소리라면 다음에 누를 때까지 미뤄요
      const tapped = !navigator.userActivation || navigator.userActivation.isActive;
      if (ac.state === "closed" || tapped && (left || stuck || ac.state === "interrupted")) {
        if (ac.state !== "closed") ac.close().catch(() => {});
        ac = null; session("auto");
      }
    }
    session("playback"); // 아이폰 무음 스위치가 켜져 있어도 들리게
    if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); left = false; at = 0; build?.(ac); }
    if (ac.state !== "running") ac.resume().catch(e => console.error(e));
    if (!at || t - at > 500) { at = t; clock = ac.currentTime; }
    return ac;
  };
  wake.fresh = () => ac?.state === "running" && !left; // 누르지 않아도 바로 소리를 내도 되는지
  return wake;
};
