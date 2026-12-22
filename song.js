/* 정답을 맞히면 그 노래를 유튜브로 들려줘요. 이모지 노래 맞히기와 이음 초성 노래방이 같이 써요.

   쓰는 법: <script src="song.js"></script> 를 게임 코드보다 먼저 넣고
     IeumSong.mountSwitch(칸)          첫 화면의 노래 켬/끔 단추. 처음에는 끔이고 이 기기에 기억해요
     IeumSong.mount(칸, 제목, 가수)     정답 화면의 노래 자리. 꺼져 있으면 아무것도 안 보여요
   칸을 지우면(다음 문제로 넘어가면) 노래도 멈춰요.

   노래 더하기: 아래 VIDEOS 에 '제목|가수|유튜브 영상 id' 한 줄(가수 이름이 두 가지면 쉼표로). 유튜브에서 '퍼가기'가 되는 공식 영상만 넣어요.
   목록에 없는 노래는 유튜브에서 찾아보는 단추가 나와요. */
window.IeumSong = (() => {
const VIDEOS = `
아침 이슬|양희은|sOAChW1BXAA
나 어떡해|샌드페블즈|hI4F0DjkzCI
님과 함께|남진|DmdElFfweMg
고향역|나훈아|QwFdW_KNE5Q
돌아와요 부산항에|조용필|4uDf1A3TN9s
잊혀진 계절|이용|Mo_1_oVeKDc
아파트|윤수일|WvP1g7eic0U
어쩌다 마주친 그대|송골매|CbOeYbBe9Mk
바람 바람 바람|김범룡|vIbMPoTdcVo
붉은 노을|이문세|Xnv60QXd1ro
광화문 연가|이문세|eL5kww1v2R0
남행열차|김수희|ivZt3GKsDJM
이등병의 편지|김광석|NyekYb4y114
서른 즈음에|김광석|TdipH7Z3HKQ
난 알아요|서태지와 아이들|pfK330aFmrk
여름 안에서|듀스|m6_RywRGBkw
기억의 습작|전람회|F3rOrGWVb3Q
캔디|H.O.T.|gG3Q-eea138
거위의 꿈|인순이|v6gxRF_qYTU
해변의 여인|쿨|x28aE-d2chY
배반의 장미|엄정화|Iwc1lyTDCjg
말 달리자|크라잉넛|7QhJm8-UlKw
어머님께|god|OBERys7Dtt4
낭만 고양이|체리필터|-1WBJY_0_O8
눈의 꽃|박효신|BY4sHNaV4WU
걱정 말아요 그대|전인권|1EbLYGqSw7o
나는 나비|YB,윤도현밴드|U0Lljwv8djo
겁쟁이|버즈|GSXvwmamkoU
거짓말|빅뱅|2Cv3phvP8Ro
총 맞은 것처럼|백지영|weee_FzO2AI
사랑의 배터리|홍진영|qb-eWHxZaGM
외톨이야|씨엔블루|q4IBBlzgfCE
잔소리|아이유|7_JEkO6KvVo
벚꽃 엔딩|버스커 버스커|KvthiAoGTfo
강남스타일|싸이|9bZkp7q19f0
봄 사랑 벚꽃 말고|하이포,HIGH4|ouR4nn1G9r4
양화대교|자이언티,Zion.T|uLUvHUzd4UA
밤편지|아이유|BzYnNdJhZQw
봄날|방탄소년단|xEeFrLSkMm8
작은 것들을 위한 시|방탄소년단|XsX3ATc3FbA
사랑을 했다|아이콘,iKON|vecSVX1QYbQ
`;
const norm = s => s.toLowerCase().replace(/[^0-9a-z가-힣]/g, '');
const LIST = VIDEOS.trim().split('\n').map(l => l.split('|')).map(([t, a, id]) => ({ t: norm(t), a: a.split(',').map(norm), id }));
const find = (title, artist) => { const t = norm(title), a = norm(artist); return LIST.find(v => v.t === t && v.a.some(b => a.includes(b) || b.includes(a)))?.id; };

const KEY = 'ieum-song';
const isOn = () => { try { return localStorage.getItem(KEY) === 'on' } catch { return false } };
const setOn = on => { try { localStorage.setItem(KEY, on ? 'on' : 'off') } catch {} };

const css = document.createElement('style');
css.textContent = `.sg{display:flex;flex-direction:column;gap:8px;text-align:left}
.sg-tv{position:relative;width:100%;aspect-ratio:16/9;min-height:200px;border-radius:16px;overflow:hidden;background:#111}
.sg-tv iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.sg-row{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 18px}
.sg-row a,.sg-row button{min-height:44px;display:inline-flex;align-items:center;font-weight:700;font-size:15px;color:inherit;text-decoration:underline;text-underline-offset:4px;background:none;border:0;padding:0;cursor:pointer}
.sg-row .sg-yt{padding:0 18px;border:3px solid;border-radius:14px;text-decoration:none}
.sg p{margin:0;font-size:14px;line-height:1.5;text-align:center}
.sg-sw{width:100%;min-height:60px;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:12px;padding:8px 14px;border:3px solid #321028;border-radius:16px;background:#fff8ee;color:#321028;font:inherit;text-align:left;cursor:pointer}
.sg-sw b,.sg-sw small{display:block;line-height:1.35}.sg-sw small{font-size:14px}
.sg-sw i{position:relative;width:58px;height:32px;border-radius:16px;border:3px solid #321028;background:#e6d8d2}
.sg-sw i::after{content:"";position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#321028}
.sg-sw[aria-checked=true] i{background:#ffdc3d}.sg-sw[aria-checked=true] i::after{left:29px}`;
document.head.append(css);

function mountSwitch(el) {
  if (!el) return;
  const draw = () => {
    const on = isOn();
    el.innerHTML = `<button type="button" class="sg-sw" role="switch" aria-checked="${on}"><span><b>맞히면 노래 듣기 ${on ? '켬' : '끔'}</b><small>${on ? '정답을 맞히면 유튜브로 노래가 나와요' : '켜면 정답 노래를 유튜브로 들려줘요'}</small></span><i aria-hidden="true"></i></button>`;
    el.firstChild.onclick = () => { setOn(!on); draw(); el.firstChild.focus(); };
  };
  draw();
}

// 유튜브 재생 도구: 영상이 막혔는지 알아내는 데만 써요. 못 불러와도 영상은 그대로 나와요
let api;
const loadApi = () => api ??= new Promise((ok, no) => {
  if (window.YT?.Player) return ok(window.YT);
  window.onYouTubeIframeAPIReady = () => ok(window.YT);
  const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { api = null; no(new Error('iframe_api')); }; document.head.append(s);
});

function mount(el, title, artist) {
  if (!el) return;
  if (!isOn()) { el.innerHTML = ''; return; }
  const id = find(title, artist), look = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(`${artist} ${title}`);
  const row = (href, text, cls) => `<div class="sg-row"><a${cls} href="${href}" target="_blank" rel="noopener">${text}</a><button type="button">노래 끄기</button></div>`;
  const button = why => { el.innerHTML = `<div class="sg">${why}${row(look, '▶ 유튜브에서 노래 듣기', ' class="sg-yt"')}</div>`; off(); };
  const off = () => el.querySelector('button').onclick = () => { setOn(false); el.innerHTML = ''; };
  if (!id) return button('');
  const q = new URLSearchParams({ autoplay: 1, playsinline: 1, rel: 0, enablejsapi: 1, origin: location.origin });
  el.innerHTML = `<div class="sg"><div class="sg-tv"><iframe src="https://www.youtube.com/embed/${id}?${q}" title="유튜브 노래 영상" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
  <p>노래가 안 나오면 화면의 ▶를 눌러 주세요.</p>${row('https://www.youtube.com/watch?v=' + id, '유튜브에서 열기', '')}</div>`;
  off();
  const frame = el.querySelector('iframe');
  loadApi().then(YT => { if (frame.isConnected) new YT.Player(frame, { events: { onError: () => frame.isConnected && button('<p>이 영상은 여기서 틀 수 없어요.</p>') } }); }).catch(() => {});
}
return { mount, mountSwitch, isOn, find };
})();
