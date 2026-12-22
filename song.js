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
고래사냥|송창식|ndYc4C8CVfs
여행을 떠나요|조용필|JTLtsP6ZFJk
비처럼 음악처럼|김현식|lZaOiTaFYks
만남|노사연|aJ3t9c9giVs
못 찾겠다 꾀꼬리|조용필|o_qxnJJgxPk
친구여|조용필|AafOAktPjCc
모나리자|조용필|aCSFJ8GRyRE
아름다운 강산|이선희|8wnFymBL8zw
독도는 우리 땅|정광태|atx49pH2Svw
호랑나비|김흥국|FvRjJJG5RCE
화개장터|조영남|BXrjZOc6gW0
담배가게 아가씨|송창식|V2sYdYKgSCo
비 내리는 영동교|주현미|2feAJNWamuY
파란 나라|혜은이|WKhKrmKzdTQ
제주도의 푸른 밤|최성원|dfjf3Cu52RY
잘못된 만남|김건모|kXXFlw5n6LE
달팽이|패닉|2VT7ZLprnBM
거위의 꿈|카니발|ibV8OBDe4aY
백만 송이 장미|심수봉|VGq9Q_W8cDs
버스 안에서|자자|sZ0e2k-AuxA
인형의 꿈|일기예보|fY0uTSYHvA4
벌써 일년|브라운 아이즈|LZlIqfMn4cc
보고 싶다|김범수|S6GaBfPV2t4
하늘을 달리다|이적|-m2DLMhb31U
응급실|izi|r283MESB8HM
비행기|거북이|-CYezUeha1Q
마지막 인사|빅뱅|7B2SyAf7EB4
사랑비|김태우|0vPZpzvUCuQ
바람이 분다|이소라|Ut78DIarILc
소주 한 잔|임창정|sF9sv9lT83A
좋은 날|아이유|OIHlzvEKncQ
여수 밤바다|버스커 버스커|eO8w9xFArpE
밥만 잘 먹더라|옴므|BrR_gaatQoM
별빛달빛|시크릿|iTVfJ1j7o-A
나 혼자|씨스타|E0ZHXVp_wUE
오랜 날 오랜 밤|악동뮤지션,AKMU,악뮤|wEQpfil0IYA
오늘부터 우리는|여자친구|YYHyAIFG3iI
별이 빛나는 밤|마마무|LjUXm0Zy_dk
우주를 줄게|볼빨간사춘기|9U8uA702xrE
주저하는 연인들을 위해|잔나비|GpQ222I1ULc
첫눈처럼 너에게 가겠다|에일리|6rS7OUGXUik
스물다섯, 스물하나|자우림|gIM3cz4_Bpw
으르렁|엑소,EXO|I3dezFzsNss
눈, 코, 입|태양|UwuAPyOImoI
한 페이지가 될 수 있게|데이식스,DAY6|vnS_jn2uibs
아모르 파티|김연자|c_50MnyEDvk
신호등|이무진|SK6Sm2Ki9tI
밤양갱|비비|smdmEhkIRVc
라일락|아이유|04tYkKUPPv4
취중고백|김민석|xg8hEEz6-mc
사건의 지평선|윤하|BBdC1rl5sKY
사랑인가 봐|멜로망스|UoBsiQW23IY
왜 불러|송창식|H4FUMFXuv_w
밤배|둘다섯|4pfgGVfUXXo
당신은 모르실 거야|혜은이|HGfLGpCgZa8
제3한강교|혜은이|xpT74g_v44A
감수광|혜은이|qbfJfeoPnu4
꽃밭에서|정훈희|UwFjBdv_Q1U
킬리만자로의 표범|조용필|i5_2ktluGzI
그것만이 내 세상|들국화|H-Aolad2JKM
소녀|이문세|ZmTc8nSp4tw
옛사랑|이문세|jdwGke-kWzs
희망사항|변진섭|4trNHg095yo
어젯밤 이야기|소방차|AFioMpYqBvQ
보이지 않는 사랑|신승훈|eAQbJwsR4EI
미소 속에 비친 그대|신승훈|SsVdpdLR4lc
흐린 기억 속의 그대|현진영|pU_cB5sl2eY
칵테일 사랑|마로니에|h0iNw_Z50O8
날개 잃은 천사|룰라|nDpHhFjt5r0
이 밤의 끝을 잡고|솔리드|UGUIsjzGgeo
말해줘|지누션|F7_zeUePINE
커플|젝스키스|42GaJk4YNLQ
삐에로는 우릴 보고 웃지|김완선|EH-J450Q0Zs
검은 고양이 네로|터보|M9CnuQ8X5Pg
초대|엄정화|eFVfBbiYvm0
가시|버즈|ZhI9tQP4Abw
남자를 몰라|버즈|lnoY6MxJGao
사랑 안 해|백지영|a63LRa9ugQg
하루하루|빅뱅|MzCbEdtNbJ0
너랑 나|아이유|f_iQRO5BdCM
스물셋|아이유|42Gtm4-Ax2U
분홍신|아이유|Q0xvVgKJxfs
팔레트|아이유|d9IxdwEFk1c
하루 끝|아이유|gJtNx3P02Z4
꺼내 먹어요|자이언티,Zion.T|Ibb5RhoKfzE
여행|볼빨간사춘기|xRbPAVnqtcs
헤어져줘서 고마워|벤|KJ1IY9D_Nn8
사랑은 늘 도망가|임영웅|LKQ-18LoFQk
천일동안|이승환|mMVdPKvokVc
마법의 성|더 클래식|gGLwpLSL7uA
개똥벌레|신형원|AmiW4qnT_e0
사랑하기 때문에|유재하|6O8oM-vPRtY
J에게|이선희|GpgRMHBXJ6s
아! 옛날이여|이선희|-MwWmhh4lj4
빙글빙글|나미|HNX2PfgkQEQ
꿍따리 샤바라|클론|LxQEFnfMSMc
어머나|장윤정|sbJOr6XHZYc
텔미|원더걸스|3vVHy0XoIN4
쏘리 쏘리|슈퍼주니어|x6QA3m58DQw
소원을 말해봐|소녀시대|6SwiSpudKWI
다행이다|이적|WRJZwkLUg-w
넌 내게 반했어|노브레인|2wMl58LZu7E
모든 날, 모든 순간|폴킴|A8-ENEqhQjg
너를 만나|폴킴|YBzJ0jmHv-4
천년의 사랑|박완규|nk1O402Hdc0
나는 반딧불|황가람|qJwymrRXOLI
봄봄봄|로이킴|k3-BDy55tq4
그때 헤어지면 돼|로이킴|SkN_hWI6n28
후라이의 꿈|악뮤,AKMU,악동뮤지션|3kGAlp_PNUg
뱅뱅뱅|빅뱅|2ips2mM7Zqw
뚜두뚜두|블랙핑크|IHNzOHi8sJs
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
