// 월별 테마: 보고 있는 달에 따라 배경, 그림, 글씨 색이 바뀌어요 (모양은 theme.css)
// THEMES 에 달 번호로 하나씩 넣어요. 없는 달은 원래 모습 그대로예요
//   색 이름: stage 머리 배경, h… 머리 글씨와 버튼, bg·ink·mute·pacc 바탕과 그 위 글씨, card·c… 카드, teal 확정 색
//   snow: 머리에 눈이 내리게, art: 머리 아래쪽 그림 (1200×200, 휴대폰에서는 가운데 700쯤만 보여요)
{
  // 그림 조각: P 도형, C 원, E 타원, G 옮기고 키우기, L 선
  const P=(d,f,x="")=>`<path d="${d}" fill="${f}" ${x}/>`, C=(x,y,r,f,e="")=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`, E=(x,y,a,b,f,e="")=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${e}/>`;
  const G=(x,y,s,c,r=0)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${c}</g>`, L=(d,c,w=3)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join("");
  const hills=(a,b,c)=>P("M0 130Q150 80 330 118T700 104T1010 112T1200 92V200H0Z",a)+P("M0 158Q200 112 420 146T800 138T1200 132V200H0Z",b)+(c?P("M0 182Q260 156 560 178T1200 170V200H0Z",c):"");
  const base=P("M0 190Q300 176 600 189T1200 185V201H0Z","var(--t-bg)");
  const tier=(y,w,h,c,sh,sn)=>P(`M0 ${y-h}C${w*.3} ${y-h*.45} ${w*.6} ${y-h*.2} ${w} ${y}Q0 ${y+h*.24} ${-w} ${y}C${-w*.6} ${y-h*.2} ${-w*.3} ${y-h*.45} 0 ${y-h}Z`,c)+P(`M0 ${y-h}C${w*.3} ${y-h*.45} ${w*.6} ${y-h*.2} ${w} ${y}Q${w*.5} ${y+h*.12} ${w*.15} ${y+h*.12}Q${w*.35} ${y-h*.4} 0 ${y-h}Z`,sh)+(sn?P(`M0 ${y-h}C${w*.3} ${y-h*.45} ${w*.45} ${y-h*.34} ${w*.52} ${y-h*.3}Q${w*.3} ${y-h*.2} ${w*.14} ${y-h*.42}Q0 ${y-h*.2} ${-w*.16} ${y-h*.4}Q${-w*.3} ${y-h*.2} ${-w*.52} ${y-h*.3}C${-w*.45} ${y-h*.34} ${-w*.3} ${y-h*.45} 0 ${y-h}Z`,sn):"");
  const tree=(x,y,s,c,sh,sn,x2="")=>G(x,y,s,`<rect x="-6" y="-14" width="12" height="16" fill="#5b3a28"/>`+tier(-10,46,52,c,sh,sn)+tier(-42,36,46,c,sh,sn)+tier(-70,25,42,c,sh,sn)+x2);
  const gift=(x,y,s,c,r)=>G(x,y,s,`<rect x="-20" y="-28" width="40" height="28" rx="2" fill="${c}"/><rect x="6" y="-28" width="14" height="28" fill="#0002"/><rect x="-23" y="-36" width="46" height="10" rx="2" fill="${c}"/><rect x="-4" y="-36" width="8" height="36" fill="${r}"/>`+P("M0-36C-18-54-24-38 0-36C18-54 24-38 0-36Z",r));
  const house=(x,y,s,w,roof,win,sn)=>G(x,y,s,`<rect x="-30" y="-36" width="60" height="38" fill="${w}"/><rect x="12" y="-36" width="18" height="38" fill="#0002"/><rect x="14" y="-66" width="10" height="22" fill="${w}"/>`+P("M-38-34 0-68 38-34Z",roof)+P("M-40-33 0-71 40-33Q30-28 22-36Q12-42 0-54Q-14-40-24-35Q-32-28-40-33Z",sn)+`<rect x="-20" y="-26" width="13" height="14" rx="1.5" fill="${win}"/><rect x="7" y="-26" width="13" height="14" rx="1.5" fill="${win}"/><path d="M-13.500-26v14M13.500-26v14M-20-19h13M7-19h13" stroke="${w}" stroke-width="1.6"/>`);
  const snowman=(x,y,s,sc)=>G(x,y,s,C(0,-24,27,"#fff")+P("M10-49A27 27 0 0 1 4 2.600A34 34 0 0 0 10-49Z","#c9dcef")+C(0,-66,19,"#fff")+P("M7-83.500A19 19 0 0 1 3-47.300A25 25 0 0 0 7-83.500Z","#c9dcef")+L("M-26-32-48-52M-42-47l-9 1M26-32 48-50M42-45l8 3","#6b4630",3.5)+P("M-18-54Q0-44 18-54L19-46Q0-36-19-46Z",sc)+P("M8-46 20-44 22-22 11-22Z",sc)+C(-6,-70,2.4,"#222")+C(7,-70,2.4,"#222")+P("M0-66 17-62 0-60Z","#f2802e")+`<rect x="-19" y="-86" width="38" height="5" rx="2" fill="#2b2f3f"/><rect x="-12" y="-106" width="24" height="21" fill="#2b2f3f"/><rect x="-12" y="-92" width="24" height="5" fill="${sc}"/>`+C(0,-30,2.4,"#222")+C(0,-18,2.4,"#222"));
  const petal=(n,l,w,f)=>many(n,i=>`<path transform="rotate(${i*360/n})" d="M0 0C${-w} ${-l*.4} ${-w} ${-l} 0 ${-l}C${w} ${-l} ${w} ${-l*.4} 0 0Z" fill="${f}"/>`);
  const camellia=(x,y,s,c,d)=>G(x,y,s,P("M0 0C-30-6-44 10-50 24C-28 30-8 22 0 0ZM0 0C30-10 46 4 52 16C32 28 10 22 0 0Z","#2f6b45")+petal(5,30,17,c)+G(0,0,.62,petal(5,28,16,d),36)+many(8,i=>C(6*Math.cos(i*.785),6*Math.sin(i*.785),2.6,"#ffd45e"))+C(0,0,4,"#f2a81d"));
  const snowBase=P("M0 176Q200 150 420 170T820 164T1200 160V201H0Z","#fff")+P("M0 186Q200 168 420 182T820 178T1200 176V201H0Z","#dfeaf2")+base;

  const THEMES = {
    // 함박눈 아침: 눈사람과 빨간 목도리
    1: { snow: true, color: {
      stage: "#b3dbf4", hink: "#10314d", hsub: "#1f4865", hacc: "#a80f27", haccink: "#fff", hbtn: "#d3ecfa", hbtnink: "#10314d", hon: "#fff", honink: "#10314d",
      bg: "#dcf0fb", ink: "#10314d", mute: "#3f6079", pacc: "#b3132b",
      card: "#fff", cink: "#17344b", cmute: "#52697b", cline: "#d5e5ef", cacc: "#c41f37", caccink: "#fff", cbg: "#edf6fb", teal: "#14757a" },
      art: () => C(880,48,24,"#fff6cf")+C(880,48,36,"#fff6cf",'opacity=".4"')+E(330,42,60,12,"#e6f5fd")+E(370,32,36,14,"#e6f5fd")+hills("#cbe7f7","#e4f3fb")+many(8,i=>tree(60+i*160,164-(i%2)*9,.72,"#6fa9b8","#5791a3","#fff"))+snowBase+house(380,182,1.05,"#d9584f","#a83c37","#fff0b3","#fff")+snowman(610,188,1.02,"#c41f37")+tree(760,186,1.2,"#2f7f79","#24645f","#fff")+gift(530,192,.62,"#ffd15c","#c41f37")+base },
    // 함박눈 아침: 눈 속의 동백
    2: { snow: true, color: {
      stage: "#cfc8f0", hink: "#2a2150", hsub: "#463c70", hacc: "#ab1238", haccink: "#fff", hbtn: "#e6e1fa", hbtnink: "#2a2150", hon: "#fff", honink: "#2a2150",
      bg: "#ece8fb", ink: "#2a2150", mute: "#5c5284", pacc: "#ab1238",
      card: "#fff", cink: "#2f2653", cmute: "#655c86", cline: "#dfd9f2", cacc: "#b81a40", caccink: "#fff", cbg: "#f5f2fd", teal: "#2b6e52" },
      art: () => hills("#ddd7f6","#ebe7fb")+many(7,i=>tree(50+i*185,162-(i%2)*8,.62,"#9d94cf","#867cbc","#fff"))+snowBase+L("M300 190C360 150 420 150 470 118M400 156C440 164 470 168 500 160M900 190C850 156 790 150 742 120M820 152C780 166 750 168 716 164","#6b4630",6)+camellia(470,112,1,"#d42a4c","#ec5470")+camellia(400,152,.8,"#d42a4c","#ec5470")+camellia(520,160,.95,"#c41f40","#e84a68")+camellia(738,116,1.05,"#d42a4c","#ec5470")+camellia(812,152,.85,"#c41f40","#e84a68")+camellia(690,166,.75,"#d42a4c","#ec5470")+[[620,184],[580,188],[655,190]].map(([x,y])=>E(x,y,8,4,"#d42a4c")).join("")+base }
  };

  const bar = document.querySelector("meta[name=theme-color]"), barColor = bar.content;
  let now = 0;
  // month: "2027-01" 같은 글자. 달이 바뀔 때만 다시 그려요
  window.setTheme = month => {
    const m = Number(month.slice(5)), t = THEMES[m], b = document.body;
    if (m === now) return;
    now = m;
    document.querySelectorAll("#art, #snow").forEach(e => e.remove());
    [...b.style].filter(k => k.startsWith("--t-")).forEach(k => b.style.removeProperty(k));
    b.toggleAttribute("data-theme-on", !!t);
    bar.content = t ? t.color.stage : barColor;
    if (!t) return;
    for (const k in t.color) b.style.setProperty("--t-" + k, t.color[k]);
    const flakes = t.snow ? `<div id="snow" aria-hidden="true">${many(innerWidth < 720 ? 16 : 30, i =>
      `<i style="left:${(i * 61.8 + 7) % 100}%;top:${i * 37 % 92}%;opacity:${.35 + i % 4 * .12};--s:${6 + i % 3 * 3}px;--d:${15 + i * 7 % 12}s;--w:-${(i * 3.1).toFixed(1)}s;--x:${(i % 5 - 2) * 22}px"></i>`)}</div>` : "";
    document.querySelector("header").insertAdjacentHTML("afterbegin",
      `${flakes}<div id="art" aria-hidden="true"><svg viewBox="0 0 1200 200" preserveAspectRatio="xMidYMax slice">${t.art()}</svg></div>`);
  };
}
