// 월별 테마: 보고 있는 달에 따라 배경, 그림, 글씨 색이 바뀌어요 (모양은 theme.css)
// 예약: 그림(art)과 내리는 것(fall), 전구(lights)는 앱의 첫 화면이 그 달로 넘어가는 날(앞 달 오픈마이크 4일 뒤 화요일 0시)부터 보여요. 그전에는 그 달의 배경색과 글씨 색만 입혀요
// 규칙: "이음" 글자는 첫 화면, 휴대폰 맨 윗줄, 컴퓨터 제목에서 늘 같은 바탕과 색이에요. 달 테마든 며칠만 쓰는 이벤트 테마든 아래 look() 한곳에서 나와 저절로 맞아요
// 이벤트 테마 더하기: THEMES 에 이름으로 한 덩어리(예: "스승의 날": { color: {…}, art: … }), DAYS 에 날짜와 그 이름(예: "05-15": "스승의 날")을 적어요
// THEMES 에 달 번호로 하나씩 있어요. "2027-01" 처럼 해까지 적은 것은 그해 그 달에만 먼저 써요. 한 달만 바꾸려면 그 달 덩어리만 고치고, 지우면 그 달은 원래 모습이에요
//   color: stage 머리 배경, h… 머리 글씨와 버튼, bg·ink·mute·pacc 바탕과 그 위 글씨, card·c… 카드, teal 확정 색
//   fall: 머리에 내리는 것 (FALL), lights: 맨 위 전구 색, dark: 카드까지 어두운 달
//   splash: 이음을 여는 첫 화면을 따로 꾸밀 때. color 는 글자와 바탕 색, art 는 화면 가득 까는 그림 (없으면 그 달 머리 색만). art 가 있는 달은 넘어가는 효과 없이 바로 메인 화면이 나와요
//     bar 는 휴대폰 맨 윗줄, band 는 컴퓨터 머리 위쪽에 까는 첫 화면 그림 조각 (없으면 바탕 색만). color 를 따로 적으면 컴퓨터에서도 이음 뒤가 첫 화면과 같은 색 띠가 돼요
//   icon: 이음 그림을 그 달에 맞춘 것. "이, 음, 밑줄, 음표" 색과, 음표 사이에 넣는 작은 그림(가운데가 0,0 이고 32 안쪽). 배경 위에 바로 놓이니 글자는 배경과 또렷이 다른 색으로. 없으면 그 테마의 머리 글씨 색
//   sky: 머리 전체에 까는 그림 (글씨 뒤라서 바탕과 비슷한 색만)
//   art: 머리 아래쪽 그림 (1200×200, 휴대폰에서는 가운데 700쯤만 보여요)
{
  // 그림 조각: P 도형, C 원, E 타원, G 옮기고 키우기, L 선
  const P=(d,f,x="")=>`<path d="${d}" fill="${f}" ${x}/>`, C=(x,y,r,f,e="")=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`, E=(x,y,a,b,f,e="")=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${e}/>`;
  const G=(x,y,s,c,r=0)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${c}</g>`, L=(d,c,w=3)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join("");
  const hills=(a,b,c)=>P("M0 130Q150 80 330 118T700 104T1010 112T1200 92V200H0Z",a)+P("M0 158Q200 112 420 146T800 138T1200 132V200H0Z",b)+(c?P("M0 182Q260 156 560 178T1200 170V200H0Z",c):"");
  const base=P("M0 190Q300 176 600 189T1200 185V201H0Z","var(--t-bg)");
  const tier=(y,w,h,c,sh,sn)=>P(`M0 ${y-h}C${w*.3} ${y-h*.45} ${w*.6} ${y-h*.2} ${w} ${y}Q0 ${y+h*.24} ${-w} ${y}C${-w*.6} ${y-h*.2} ${-w*.3} ${y-h*.45} 0 ${y-h}Z`,c)+P(`M0 ${y-h}C${w*.3} ${y-h*.45} ${w*.6} ${y-h*.2} ${w} ${y}Q${w*.5} ${y+h*.12} ${w*.15} ${y+h*.12}Q${w*.35} ${y-h*.4} 0 ${y-h}Z`,sh)+(sn?P(`M0 ${y-h}C${w*.3} ${y-h*.45} ${w*.45} ${y-h*.34} ${w*.52} ${y-h*.3}Q${w*.3} ${y-h*.2} ${w*.14} ${y-h*.42}Q0 ${y-h*.2} ${-w*.16} ${y-h*.4}Q${-w*.3} ${y-h*.2} ${-w*.52} ${y-h*.3}C${-w*.45} ${y-h*.34} ${-w*.3} ${y-h*.45} 0 ${y-h}Z`,sn):"");
  const tree=(x,y,s,c,sh,sn,x2="")=>G(x,y,s,`<rect x="-6" y="-14" width="12" height="16" fill="#5b3a28"/>`+tier(-10,46,52,c,sh,sn)+tier(-42,36,46,c,sh,sn)+tier(-70,25,42,c,sh,sn)+x2);
  const star=(x,y,r,f)=>{let d="";for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,q=i%2?r*.45:r;d+=(i?"L":"M")+(x+q*Math.cos(a)).toFixed(1)+" "+(y+q*Math.sin(a)).toFixed(1)}return P(d+"Z",f)};
  const balls=(cs)=>[[-24,-16],[2,-20],[26,-14],[-14,-44],[14,-46],[-3,-62],[8,-78]].map(([x,y],i)=>C(x,y,4.2,cs[i%cs.length])+C(x-1.3,y-1.4,1.2,"#fff",'opacity=".8"')).join("");
  const gift=(x,y,s,c,r)=>G(x,y,s,`<rect x="-20" y="-28" width="40" height="28" rx="2" fill="${c}"/><rect x="6" y="-28" width="14" height="28" fill="#0002"/><rect x="-23" y="-36" width="46" height="10" rx="2" fill="${c}"/><rect x="-4" y="-36" width="8" height="36" fill="${r}"/>`+P("M0-36C-18-54-24-38 0-36C18-54 24-38 0-36Z",r));
  const house=(x,y,s,w,roof,win,sn)=>G(x,y,s,`<rect x="-30" y="-36" width="60" height="38" fill="${w}"/><rect x="12" y="-36" width="18" height="38" fill="#0002"/><rect x="14" y="-66" width="10" height="22" fill="${w}"/>`+P("M-38-34 0-68 38-34Z",roof)+P("M-40-33 0-71 40-33Q30-28 22-36Q12-42 0-54Q-14-40-24-35Q-32-28-40-33Z",sn)+`<rect x="-20" y="-26" width="13" height="14" rx="1.5" fill="${win}"/><rect x="7" y="-26" width="13" height="14" rx="1.5" fill="${win}"/><path d="M-13.500-26v14M13.500-26v14M-20-19h13M7-19h13" stroke="${w}" stroke-width="1.6"/>`);
  const snowman=(x,y,s,sc)=>G(x,y,s,C(0,-24,27,"#fff")+P("M10-49A27 27 0 0 1 4 2.600A34 34 0 0 0 10-49Z","#c9dcef")+C(0,-66,19,"#fff")+P("M7-83.500A19 19 0 0 1 3-47.300A25 25 0 0 0 7-83.500Z","#c9dcef")+L("M-26-32-48-52M-42-47l-9 1M26-32 48-50M42-45l8 3","#6b4630",3.5)+P("M-18-54Q0-44 18-54L19-46Q0-36-19-46Z",sc)+P("M8-46 20-44 22-22 11-22Z",sc)+C(-6,-70,2.4,"#222")+C(7,-70,2.4,"#222")+P("M0-66 17-62 0-60Z","#f2802e")+`<rect x="-19" y="-86" width="38" height="5" rx="2" fill="#2b2f3f"/><rect x="-12" y="-106" width="24" height="21" fill="#2b2f3f"/><rect x="-12" y="-92" width="24" height="5" fill="${sc}"/>`+C(0,-30,2.4,"#222")+C(0,-18,2.4,"#222"));
  const stars=(c,n=34)=>many(n,i=>C((i*197+31)%1200,(i*53+7)%104,1+i%3*.6,c,`opacity="${.45+i%4*.15}"`));
  const petal=(n,l,w,f)=>many(n,i=>`<path transform="rotate(${i*360/n})" d="M0 0C${-w} ${-l*.4} ${-w} ${-l} 0 ${-l}C${w} ${-l} ${w} ${-l*.4} 0 0Z" fill="${f}"/>`);
  const camellia=(x,y,s,c,d)=>G(x,y,s,P("M0 0C-30-6-44 10-50 24C-28 30-8 22 0 0ZM0 0C30-10 46 4 52 16C32 28 10 22 0 0Z","#2f6b45")+petal(5,30,17,c)+G(0,0,.62,petal(5,28,16,d),36)+many(8,i=>C(6*Math.cos(i*.785),6*Math.sin(i*.785),2.6,"#ffd45e"))+C(0,0,4,"#f2a81d"));
  const blossom=(x,y,s,c="#fff",d="#ff9dbb")=>G(x,y,s,petal(5,22,11,c)+petal(5,10,3,d)+C(0,0,3,"#ffd45e"));
  const burst=(x,y,r,c)=>G(x,y,1,many(14,i=>{const a=i*Math.PI/7,q=Math.cos(a),w=Math.sin(a);return L(`M${(q*r*.34).toFixed(1)} ${(w*r*.34).toFixed(1)}L${(q*r*.84).toFixed(1)} ${(w*r*.84).toFixed(1)}`,c,2.4)+C((q*r).toFixed(1),(w*r).toFixed(1),2.6,c)}));
  const maple=(f)=>P("M0-22 5-12 12-15 11-6 21-7 16 1 20 5 8 9 10 15 1 12V22H-1V12L-10 15-8 9-20 5-16 1-21-7-11-6-12-15-5-12Z",f);
  const ginkgo=(f)=>P("M0 14C-4 2-14-4-20-6C-14-18-6-17-1-14L0-4 1-14C6-17 14-18 20-6C14-4 4 2 0 14Z",f)+L("M0 12V24",f,2);
  const leafy=(x,y,s,c,d)=>G(x,y,s,`<rect x="-5" y="-40" width="10" height="42" fill="#6a4630"/>`+C(0,-66,34,c)+C(-24,-52,22,c)+C(24,-50,22,c)+P("M14-97A34 34 0 0 1 30-40A22 22 0 0 1 22-28Q40-60 14-97Z",d));
  const hanok=(x,y,s,snow=1)=>G(x,y,s,`<rect x="-92" y="-10" width="184" height="12" fill="#8d8a86"/><rect x="-78" y="-56" width="156" height="47" fill="#f4e8d2"/><rect x="26" y="-56" width="52" height="47" fill="#0001"/>`+[-78,-40,-4,32,70].map(a=>`<rect x="${a}" y="-58" width="8" height="49" fill="#8c3f28"/>`).join("")+[-67,-29,7,43].map(a=>`<rect x="${a}" y="-48" width="24" height="34" fill="#ffd98a"/><path d="M${a+8} -48v34M${a+16} -48v34M${a} -37h24M${a} -26h24" stroke="#a9573a" stroke-width="1.6"/>`).join("")+P("M-112-62C-84-62-70-78-62-100H62C70-78 84-62 112-62L106-52Q0-60-106-52Z","#39454c")+P("M30-100H62C70-78 84-62 112-62L106-52Q70-56 48-57Q44-82 30-100Z","#2b353b")+(snow?P("M-114-65C-86-64-74-80-66-106Q0-100 66-106C74-80 86-64 114-65C96-60 84-66 72-72Q58-62 44-74Q26-64 10-76Q-8-64-24-74Q-42-62-56-72Q-80-60-114-65Z","#fff")+P("M-66-106Q0-100 66-106L64-100Q0-95-64-100Z","#d5e4e6"):P("M-66-104Q0-98 66-104L64-99Q0-93-64-99Z","#56656d")+L("M-44-96-62-66M-22-95-30-61M0-94V-60M22-95 30-61M44-96 62-66","#56656d",2)));
  const butterfly=(x,y,s,c,r)=>G(x,y,s,P("M0 0C-6-16-24-18-22-6C-21 2-10 4 0 2C-10 6-16 16-8 18C-2 18 0 8 0 2Z",c)+P("M0 0C6-16 24-18 22-6C21 2 10 4 0 2C10 6 16 16 8 18C2 18 0 8 0 2Z",c)+L("M0-4V12","#5a4118",2.5),r);
  const forsythia=(x,y,s)=>G(x,y,s,L("M0 0C-10-40-40-60-70-54M0 0C-4-50-24-76-46-88M0 0C2-50 4-80 0-100M0 0C8-50 28-76 50-86M0 0C12-40 42-58 70-50","#8a6a35",3)+many(40,i=>{const a=i%5,t=.32+(i%8)/8*.7,X=[-70,-46,0,50,70][a]*t*t,Y=-[56,90,102,88,52][a]*(1-(1-t)*(1-t));return G(X.toFixed(1),(Y+(i%2?4:-4)).toFixed(1),.36,petal(4,20,8,i%3?"#ffcf2e":"#ffe06a"),i*31)}));
  const guitar=(x,y,s,r)=>G(x,y,s,P("M0 2C-26 2-34-18-26-34C-20-44-22-50-16-60C-10-68 10-68 16-60C22-50 20-44 26-34C34-18 26 2 0 2Z","#c86a2c")+P("M10-65C22-54 20-44 26-34C34-18 26 2 0 2C20-10 18-44 10-65Z","#a5511d")+C(0,-40,8.500,"#3d2a10")+`<rect x="-3.500" y="-132" width="7" height="92" fill="#6b3f1f"/><rect x="-7" y="-148" width="14" height="20" rx="3" fill="#4a2a14"/><rect x="-10" y="-17" width="20" height="5" rx="1" fill="#4a2a14"/>`,r);
  const basket=(x,y,s)=>G(x,y,s,L("M-22-26C-22-58 22-58 22-26","#8a5a2c",5)+P("M-30-28H30L24 0H-24Z","#c98a4a")+P("M8-28H30L24 0H4Z","#0002")+P("M-32-32H32V-24H-32Z","#e0a868")+P("M-26-32C-20-44 4-42 10-32Z","#fff"));
  const frog=(x,y,s)=>G(x,y,s,E(0,-12,22,14,"#7ed06a")+C(-10,-26,8,"#7ed06a")+C(10,-26,8,"#7ed06a")+C(-10,-27,4.500,"#fff")+C(10,-27,4.500,"#fff")+C(-10,-27,2.200,"#222")+C(10,-27,2.200,"#222")+L("M-9-13q9 7 18 0","#2f6b34",2.4)+E(-18,-2,10,4,"#63b551")+E(18,-2,10,4,"#63b551"));
  const lighthouse=(x,y,s)=>G(x,y,s,P("M-40 6C-30-10 30-12 44 6Z","#6b5a4a")+P("M-14-2-9-74H9L14-2Z","#fff")+P("M2-74H9L14-2H4Z","#d5e1e6")+P("M-12.500-24-11-44H11L12.500-24Z","#ff6b4a")+`<rect x="-13" y="-78" width="26" height="5" fill="#2b3f4a"/><rect x="-8" y="-92" width="16" height="14" fill="#ffd75e"/>`+P("M-11-92 0-104 11-92Z","#ff6b4a"));
  const gull=(x,y,s)=>G(x,y,s,L("M-14-4Q-7-12 0 0Q7-12 14-4","#fff",3));
  const tent=(x,y,s)=>G(x,y,s,P("M-64 0 0-74 64 0Z","#f3e3c6")+P("M0-74 64 0H22Z","#d6bd92")+P("M-20 0 0-46 22 0Z","#5a3424")+C(1,-9,9,"#ffcf6b",'opacity=".8"')+L("M0-74V-84","#6a4630",3));
  const fire=(x,y,s)=>G(x,y,s,C(0,-12,34,"#ffcf6b",'opacity=".25"')+P("M-10-4C-18-22 0-28 0-42C12-30 18-18 10-4Z","#ffb02e")+P("M-5-4C-8-14 1-18 1-26C8-18 9-10 5-4Z","#fff0a8")+L("M-16 1 16-7M-16-7 16 1","#4a2a1a",6));
  const bench=(x,y,s)=>G(x,y,s,`<rect x="-52" y="-42" width="104" height="8" rx="2" fill="#a4602c"/><rect x="-52" y="-31" width="104" height="8" rx="2" fill="#a4602c"/><rect x="-56" y="-19" width="112" height="8" rx="2" fill="#8a4c20"/><path d="M-42-42V2M42-42V2" stroke="#4a3420" stroke-width="5"/>`+`<rect x="8" y="-27" width="20" height="4" fill="#2f726e"/><rect x="6" y="-23" width="24" height="4" fill="#d6365c"/>`+P("M-28-33H-14L-16-19H-26Z","#fff")+P("M-14-31q8 0 1 9","none",'stroke="#fff" stroke-width="2"'));
  const snowBase=P("M0 176Q200 150 420 170T820 164T1200 160V201H0Z","#fff")+P("M0 186Q200 168 420 182T820 178T1200 176V201H0Z","#dfeaf2")+base;
  const bulbs=(cs,w)=>`<svg viewBox="0 0 1200 54" preserveAspectRatio="xMidYMin slice">`+many(6,k=>{const x=k*200;return L(`M${x} 4Q${x+100} 52 ${x+200} 4`,w,2)+many(5,i=>{const t=(i+.5)/5,X=x+200*t,Y=4+96*t*(1-t);return G(X.toFixed(1),(Y+3).toFixed(1),1,C(0,9,13,cs[(i+k*5)%cs.length],'opacity=".22"')+`<rect x="-2.500" y="-3" width="5" height="5" rx="1" fill="${w}"/>`+P("M-4.500 6C-5 1 5 1 4.500 6C5 11 1.500 15 0 16C-1.500 15-5 11-4.500 6Z",cs[(i+k*5)%cs.length])+C(-1.4,6,1.2,"#fff",'opacity=".8"'),(t-.5)*-24)})})+`</svg>`;
  // 붓 자국: n개를 w×h 안에 뿌리고, 소용돌이(vs: [x, y, 반지름, 세기])를 따라 휘게 그려요. pick(x, y, r) 이 색을 골라요 (없으면 안 그림). 늘 같은 그림이 나와요
  const brush=(n,x0,y0,w,h,vs,pick,len=26,sw=5)=>{
    let s=11; const r=()=>(s=s*16807%2147483647)/2147483647, by={};
    const dir=(x,y)=>{let a=1,b=.38*Math.cos(x/95+y/160);for(const [X,Y,R,k] of vs){const dx=x-X,dy=y-Y,d=Math.hypot(dx,dy)||1,q=k*Math.exp(-((d/R)**2))*3;a+=(-dy/d-dx/d*.18)*q;b+=(dx/d-dy/d*.18)*q}const l=Math.hypot(a,b)||1;return[a/l,b/l]};
    for(let i=0;i<n;i++){let x=x0+r()*w,y=y0+r()*h;const c=pick(x,y,r());if(!c)continue;const l=len*(.6+r()*.8)/3;let d=`M${x.toFixed(0)} ${y.toFixed(0)}`;for(let k=0;k<3;k++){const[a,b]=dir(x,y);x+=a*l;y+=b*l;d+=`L${x.toFixed(1)} ${y.toFixed(1)}`}const key=c+"|"+(sw*(.7+Math.floor(r()*3)*.3)).toFixed(1);by[key]=(by[key]||"")+d}
    return Object.entries(by).map(([k,d])=>{const[c,q]=k.split("|");return L(d,c,q)}).join("")};
  // 붓 자국으로 두른 별이나 달: r 부터 R 까지 동그랗게
  const glow=(x,y,r,R,cs,sw=4)=>{let o="",k=0;for(let q=r;q<R;q+=sw*1.25,k++){const n=Math.max(5,Math.round(q/5));for(let i=0;i<n;i++){const a=(i+k*.37)*2*Math.PI/n,b=a+2*Math.PI/n*.72,p=t=>`${(x+q*Math.cos(t)).toFixed(1)} ${(y+q*Math.sin(t)).toFixed(1)}`;o+=`<path d="M${p(a)}A${q.toFixed(1)} ${q.toFixed(1)} 0 0 1 ${p(b)}" fill="none" stroke="${cs[(i*7+k*3)%cs.length]}" stroke-width="${sw}" stroke-linecap="round" opacity="${(1-(q-r)/(R-r)*.75).toFixed(2)}"/>`}}return o};
  const moon=(x,y,s)=>G(x,y,s,C(0,0,62,"#f3e27a",'opacity=".28"')+glow(0,0,30,74,["#f7e463","#fff3a0","#e9cf4a","#a9c98a","#ffe978"],5)+C(0,0,30,"#f2a21c")+C(8,-3,21,"#ffe45c")+L("M8-19Q18-8 12 10M-22-10Q-26 6-14 20","#d9820f",3)+L("M12-14Q18-4 14 8","#fff3a0",3));
  const nstar=(x,y,s)=>G(x,y,s,glow(0,0,8,26,["#fff3a0","#f7e463","#a9c9e8","#e9d66a"],4)+C(0,0,7,"#fffbd6"));
  // 펼친 책
  const book=(x,y,s)=>G(x,y,s,P("M-86-34Q-44-50 0-30Q44-50 86-34V6Q44-8 0 8Q-44-8-86 6Z","#a9b9dc")+P("M-80-40Q-40-58 0-36V2Q-40-14-80 0Z","#fffdf4")+P("M80-40Q40-58 0-36V2Q40-14 80 0Z","#fff")+P("M0-36Q-14-44-26-46V-9Q-12-6 0 2Z","#dfe5f3")+[0,1,2,3].map(i=>L(`M-68 ${-37+i*8}Q-50 ${-43+i*8}-34 ${-41+i*8}M20 ${-40+i*8}Q44 ${-45+i*8} ${i===3?50:66} ${-37+i*8-(i===3?4:0)}`,"#8b9cc4",1.8)).join(""));
  const FALL = {
    눈: '<circle r="4" fill="#fff"/>',
    꽃잎: '<path d="M0-7C-6-3-5 5 0 7C5 5 6-3 0-7Z" fill="#ff8fb3"/>',
    비: '<path d="M0-9V9" stroke="#cfd9ff" stroke-width="2" stroke-linecap="round"/>',
    단풍: `<g transform="scale(.5)">${maple("#ffb347")}</g>`,
    은행: `<g transform="scale(.6)">${ginkgo("#fff3b8")}</g>`,
    반짝: '<circle r="2" fill="#ffe9a8"/>',
    잎: '<path d="M0-8C-7-2-4 6 0 8C4 6 7-2 0-8Z" fill="#a9dc8a"/>',
    개나리: `<g transform="scale(.32)">${petal(4,20,8,"#ffcf2e")}</g>`
  };

  const THEMES = {
    // 1월 눈사람과 빨간 목도리
    1: { icon: ["#10314d #b8152e #e0405a #14757a", () => L("M0-28V28M-24-14 24 14M24-14-24 14M-7-23 0-16 7-23M-7 23 0 16 7 23","#fff",5)],
      fall: "눈", color: {
      n1: "#b05400", n2: "#0e7472", stage: "#b3dbf4", hink: "#10314d", hsub: "#1f4865", hacc: "#a80f27", haccink: "#fff", hbtn: "#d3ecfa", hbtnink: "#10314d", hon: "#fff", honink: "#10314d",
      bg: "#dcf0fb", ink: "#10314d", mute: "#3f6079", pacc: "#b3132b",
      card: "#fff", cink: "#17344b", cmute: "#52697b", cline: "#d5e5ef", cacc: "#c41f37", caccink: "#fff", cbg: "#edf6fb", teal: "#14757a" },
      art: () => C(880,48,24,"#fff6cf")+C(880,48,36,"#fff6cf",'opacity=".4"')+E(330,42,60,12,"#e6f5fd")+E(370,32,36,14,"#e6f5fd")+hills("#cbe7f7","#e4f3fb")+many(8,i=>tree(60+i*160,164-(i%2)*9,.72,"#6fa9b8","#5791a3","#fff"))+snowBase+house(380,182,1.05,"#d9584f","#a83c37","#fff0b3","#fff")+snowman(610,188,1.02,"#c41f37")+tree(760,186,1.2,"#2f7f79","#24645f","#fff")+gift(530,192,.62,"#ffd15c","#c41f37")+base },
    // 2027년 1월에만: 창밖에 별이 빛나는 방 (이음 식구의 출판 축하). 다음 해 1월에는 위의 눈사람이 나와요
    "2027-01": { icon: ["#fffbe9 #ffdf57 #ffb02e #a5dcef", () => C(0,0,30,"#fff3a0",'opacity=".7"')+C(0,0,20,"#f2a21c")+C(6,-3,14,"#fffbd6")],
      color: {
      n1: "#9a5b00", n2: "#17706e", stage: "#b7caec", hink: "#14264f", hsub: "#2f4270", hacc: "#8f2f08", haccink: "#fff", hbtn: "#d8e3f7", hbtnink: "#14264f", hon: "#fff", honink: "#14264f",
      bg: "#fbf1dc", ink: "#2a2440", mute: "#625a70", pacc: "#8f2f08",
      card: "#fff", cink: "#1b2a50", cmute: "#5a6684", cline: "#ecdfc4", cacc: "#23479c", caccink: "#fff", cbg: "#fdf8ec", teal: "#14757a" },
      // 이음을 여는 첫 화면: 방의 창밖에 보이는 별밤을 화면 가득
      splash: { color: { stage: "#172a61", hink: "#fffbe9", hacc: "#ffdf57", n1: "#ffb27a", n2: "#a5dcef", haccink: "#14264f" },
        // 맨 위 이음 뒤에 까는 별밤 조각 (휴대폰 맨 윗줄)
        bar: () => `<svg viewBox="0 0 400 64" preserveAspectRatio="xMidYMid slice">${brush(150,-10,-6,420,76,[[150,30,46,1.2],[330,40,40,-1]],(x,y,r)=>["#1d3673","#22407f","#132453","#28498c","#1a3069"][Math.floor(r*5)],26,5)}${[[161,7,.26],[239,57,.24],[108,40,.36],[384,12,.34]].map(a=>nstar(...a)).join("")}</svg>`,
        // 컴퓨터 머리 위쪽에 까는 별밤 띠. 왼쪽은 이음 자리라 별을 두지 않아요
        band: () => `<svg viewBox="0 0 1200 176" preserveAspectRatio="xMinYMax slice">${brush(620,-20,-20,1240,210,[[760,84,84,1.6],[470,92,120,-1.1],[1010,60,70,1.1]],(x,y,r)=>["#1d3673","#22407f","#132453","#28498c","#1a3069"][Math.floor(r*5)],46,9)}${glow(760,84,7,46,["#dcebf7","#6f9fd0","#f4e88a","#3a64a8","#9cc3d8"],6)}${moon(470,88,.8)}${[[236,46,.7],[322,126,.55],[600,40,.7],[652,126,.6],[352,34,.45],[900,132,.6],[1130,120,.6]].map(a=>nstar(...a)).join("")}</svg>`,
        art: () => `<svg viewBox="0 0 800 800" preserveAspectRatio="xMidYMid slice"><rect x="-800" width="2400" height="800" fill="#172a61"/>`+brush(620,-20,-20,840,640,[[270,190,90,1.6],[420,390,170,.8],[640,480,100,-1.4],[120,470,90,1.2]],(x,y,r)=>["#1d3673","#22407f","#132453","#28498c","#1a3069"][Math.floor(r*5)],62,12)
          +brush(170,-20,500,840,130,[[590,585,54,-.5]],(x,y,r)=>{const d=Math.abs(y-572-24*Math.sin(x/95));return d<22?["#f4e88a","#cfe0a0","#9cc3d8","#6f9fd0"][Math.floor(r*4)]:d<44?["#4a78bd","#3a64a8"][Math.floor(r*2)]:0},46,9)
          +glow(272,196,8,58,["#dcebf7","#6f9fd0","#f4e88a","#3a64a8","#9cc3d8"],8)+moon(520,212,.92)
          +[[380,176,.95],[330,268,.6],[250,300,.8],[560,330,.7],[120,220,1.1],[180,360,.8],[680,240,1.1],[650,360,.8],[400,60,1],[290,80,.8],[520,90,.8]].map(a=>nstar(...a)).join("")
          +P("M0 646Q130 606 270 634T540 638T800 624V800H0Z","#1f3f86")+brush(90,0,630,800,80,[],(x,y,r)=>y>650?["#2f5aa8","#28498c","#16295e"][Math.floor(r*3)]:0,40,8)+P("M0 704Q200 676 420 698T800 688V800H0Z","#13224f")
          +[[90,.8],[180,1],[330,1],[388,.8],[452,1.05],[560,.9],[640,1.05],[720,.85]].map(([x,s],i)=>G(x,744+i%3*6,s,`<rect x="-24" y="-28" width="48" height="30" fill="${["#33589c","#274785","#3f67ab"][i%3]}"/>`+P("M-30-26 0-52 30-26Z",i%2?"#0d1a3f":"#5b4a86")+`<rect x="-15" y="-18" width="11" height="12" fill="#ffdf57"/><rect x="5" y="-18" width="11" height="12" fill="#ffb93d"/>`)).join("")
          +G(256,756,1.35,P("M-26 4C-40-30-18-52-22-84C-10-76-14-108-2-164C6-120 16-104 12-78C24-60 34-28 24 4Z","#0c2a2b")+L("M-14-4C-24-34-8-50-12-76M10-4C18-34 4-54 8-84","#2f6a4c",3.5))+P("M0 754Q300 742 800 752V800H0Z","#0f1c45")+"</svg>" },
      sky: () => `<svg viewBox="0 0 1200 800" preserveAspectRatio="xMidYMax slice">${brush(1300,-20,-20,1240,840,[],(x,y,r)=>["#bdcfef","#b1c5e9","#c1d2f0","#b4c7ea"][Math.floor(r*4)],40,9)}</svg>`,
      art: () => P("M0 150H1200V201H0Z","#c98f4e")+brush(260,0,154,1200,50,[],(x,y,r)=>["#d9a25f","#b87c3e","#e0b070","#a96f36"][Math.floor(r*4)],44,4)+`<rect y="144" width="1200" height="8" fill="#7f97c8"/>`
        +G(600,138,.86,`<g transform="translate(-600 -138)"><rect x="478" y="-14" width="244" height="146" rx="3" fill="#8a5a24"/><rect x="484" y="-8" width="232" height="134" fill="#c98a2e"/><clipPath id="winC"><rect width="212" height="114"/></clipPath><g transform="translate(494 2)" clip-path="url(#winC)"><rect width="212" height="114" fill="#1c3474"/>${brush(420,-10,-10,232,134,[[70,52,34,2.4],[118,64,22,-2]],(x,y,r)=>{const d=Math.abs(y-58-12*Math.sin(x/34));return d<15?["#f4e88a","#cfe0a0","#9cc3d8","#6f9fd0"][Math.floor(r*4)]:["#28498c","#3a64a8","#132453","#4a78bd"][Math.floor(r*4)]},15,3)}${glow(70,52,3,22,["#dcebf7","#6f9fd0","#f4e88a","#3a64a8"],3)}${moon(172,28,.5)}${nstar(24,20,.5)}${nstar(62,14,.4)}${nstar(104,24,.55)}${nstar(134,12,.36)}${P("M0 96Q50 78 100 92T212 86V114H0Z","#13224f")}${many(6,i=>`<rect x="${40+i*27}" y="${92+i%2*4}" width="5" height="6" fill="#ffdf57"/>`)}${P("M14 114C8 90 18 74 20 44C28 70 34 92 28 114Z","#0c2a2b")}</g><rect x="597" y="-8" width="6" height="134" fill="#c98a2e"/><rect x="484" y="54" width="232" height="5" fill="#c98a2e"/><rect x="468" y="126" width="264" height="12" rx="2" fill="#a9702a"/>`
        +G(552,127,.46,book(0,-4,1))+"</g>")
        // 침대
        +G(860,192,1,`<rect x="-92" y="-86" width="12" height="88" rx="2" fill="#c77d1e"/><rect x="-80" y="-78" width="26" height="60" fill="#e0a030"/>`+P("M-80-50Q-60-64-34-52L-30-40H-80Z","#fffbe9")+P("M-80-42H-30Q40-50 96-40V-14H-80Z","#c8401f")+P("M-30-42Q-22-30-30-14H-46Q-36-28-44-42Z","#f4d77a")+`<rect x="-84" y="-16" width="184" height="12" fill="#d8932a"/><rect x="92" y="-62" width="12" height="64" rx="2" fill="#c77d1e"/>`)
        // 노란 의자
        +G(420,186,.9,L("M-24 0V-88M20-4V-88M-24-80H20M-24-64H20M30 0V-36M-34 4V-34","#b87414",6)+P("M-38-40 24-40 34-32-30-32Z","#f0b93a")+L("M-34-16H30","#b87414",4))
        +guitar(350,187,.78,-10)
        // 해바라기 탁자
        +G(692,194,1,P("M-34-46H34L30-38H-30Z","#a9702a")+L("M-24-40-28 0M24-40 28 0","#8a5a24",6)+P("M-14-74H14Q18-58 11-46H-11Q-18-58-14-74Z","#f4d77a")+P("M-15-62H15L13-54H-13Z","#7f97c8")+L("M-4-74-16-100M2-74 2-108M6-74 20-96","#4f7a35",3.5)+[[-18,-104,.62],[2,-116,.7],[22,-101,.6]].map(([x,y,s])=>G(x,y,s,petal(12,22,6,"#f7b91f")+C(0,0,9,"#7a4310")+C(0,0,4.5,"#a9702a"))).join(""))
        +G(210,192,1,P("M-70-96H40V0H-70Z","#a9702a")+P("M-64-90H34V-52H-64ZM-64-46H34V-6H-64Z","#7f4f1f")+many(9,i=>`<rect x="${-62+i*10}" y="${-86+i%3*4}" width="8" height="${34-i%3*4}" fill="${["#23479c","#f0b93a","#a9b9dc","#c8401f"][i%4]}"/>`)+many(8,i=>`<rect x="${-60+i*11}" y="${-42+i%2*5}" width="9" height="${36-i%2*5}" fill="${["#c8401f","#a9b9dc","#23479c","#fffbe9","#f0b93a"][i%5]}"/>`))
        +base },
    // 2월 눈 속의 동백
    2: { icon: ["#2a1c4d #a8123a #d9486a #6b46b0", () => G(0,2,.8,petal(5,34,19,"#d62b50")+petal(5,20,10,"#ff8fa3")+C(0,0,7,"#ffd45e"))],
      fall: "눈", color: {
      n1: "#a35f00", n2: "#14757a", stage: "#cfc8f0", hink: "#2a2150", hsub: "#463c70", hacc: "#ab1238", haccink: "#fff", hbtn: "#e6e1fa", hbtnink: "#2a2150", hon: "#fff", honink: "#2a2150",
      bg: "#ece8fb", ink: "#2a2150", mute: "#5c5284", pacc: "#ab1238",
      card: "#fff", cink: "#2f2653", cmute: "#655c86", cline: "#dfd9f2", cacc: "#b81a40", caccink: "#fff", cbg: "#f5f2fd", teal: "#2b6e52" },
      art: () => hills("#ddd7f6","#ebe7fb")+many(7,i=>tree(50+i*185,162-(i%2)*8,.62,"#9d94cf","#867cbc","#fff"))+snowBase+L("M300 190C360 150 420 150 470 118M400 156C440 164 470 168 500 160M900 190C850 156 790 150 742 120M820 152C780 166 750 168 716 164","#6b4630",6)+camellia(470,112,1,"#d42a4c","#ec5470")+camellia(400,152,.8,"#d42a4c","#ec5470")+camellia(520,160,.95,"#c41f40","#e84a68")+camellia(738,116,1.05,"#d42a4c","#ec5470")+camellia(812,152,.85,"#c41f40","#e84a68")+camellia(690,166,.75,"#d42a4c","#ec5470")+[[620,184],[580,188],[655,190]].map(([x,y])=>E(x,y,8,4,"#d42a4c")).join("")+base },
    // 3월 개나리와 새싹
    3: { icon: ["#1f4a12 #2b6e14 #eaa400 #b86e00", () => G(0,2,1.5,petal(4,22,10,"#ffc21f")+C(0,0,4,"#f08a1d"))],
      fall: "개나리", color: {
      n1: "#c2410c", n2: "#14757a", stage: "#cfe8a9", hink: "#1f3d14", hsub: "#35542a", hacc: "#2f6b16", haccink: "#fff", hbtn: "#e6f4d0", hbtnink: "#1f3d14", hon: "#fff", honink: "#1f3d14",
      bg: "#f0f8e2", ink: "#1f3d14", mute: "#4d6540", pacc: "#2f6b16",
      card: "#fff", cink: "#24391b", cmute: "#5b6b52", cline: "#dfead0", cacc: "#35731a", caccink: "#fff", cbg: "#f4faea", teal: "#14757a" },
      art: () => hills("#b5d985","#98c763","#7fb548")+many(9,i=>G(270+i*82,184-(i%3)*7,.9+i%2*.3,L("M0 0C1-14-2-22 0-34","#3d7a1f",4)+P("M0-32C-22-34-30-46-30-56C-12-58 0-48 0-32Z","#5fa52e")+P("M0-28C20-28 30-40 31-50C12-54 1-44 0-28Z","#84c74c")))+forsythia(390,190,.8)+forsythia(800,190,.9)+butterfly(560,96,.8,"#fff",-14)+butterfly(690,78,.62,"#ffcf2e",18)+base },
    // 4월 벚꽃 길
    4: { icon: ["#4a1030 #bf1f5a #f0699a #bf1f5a", () => blossom(0,2,1.5,"#fff","#ff9dbb")],
      fall: "꽃잎", color: {
      n1: "#b35c00", n2: "#177a73", stage: "#ffcfde", hink: "#4b1a2d", hsub: "#6d3348", hacc: "#b3265a", haccink: "#fff", hbtn: "#ffe6ee", hbtnink: "#4b1a2d", hon: "#fff", honink: "#4b1a2d",
      bg: "#fff0f5", ink: "#4b1a2d", mute: "#7a4a5c", pacc: "#b3265a",
      card: "#fff", cink: "#45202e", cmute: "#7b5a66", cline: "#f5dce5", cacc: "#b8285d", caccink: "#fff", cbg: "#fff5f8", teal: "#14757a" },
      art: () => hills("#ffbdd2","#ffa9c4")+L("M1200 190C1000 150 880 130 690 60M930 138C880 100 860 80 850 40M0 190C160 150 300 120 480 70M250 134C300 100 320 80 330 44","#6b4238",9)+many(26,i=>{const r=i%2;return blossom(r?690+i*17:480-i*15,r?62+i*4-(i%3)*16:72+i*2.600-(i%4)*13,.9+i%3*.25,i%4?"#fff":"#ffe0ea")})+base },
    // 5월 초록 나무 소풍
    5: { icon: ["#ffffff #ffe07a #ff93a8 #b9ec8f", () => G(0,0,1,E(-14,-10,14,12,"#f0587c")+E(14,-10,14,12,"#f0587c")+E(-10,8,10,9,"#ffd45e")+E(10,8,10,9,"#ffd45e")+L("M0-22V22","#fff",5))],
      fall: "잎", color: {
      n1: "#ff9d7a", n2: "#7fe3d0", stage: "#196339", hink: "#f4fff2", hsub: "#cfe9d3", hacc: "#ffe07a", haccink: "#2b2400", hbtn: "#0f4f2c", hbtnink: "#f4fff2", hon: "#f4fff2", honink: "#1a4d31",
      bg: "#e7f5e4", ink: "#1a3b27", mute: "#4a6653", pacc: "#1c7040",
      card: "#fff", cink: "#1d3627", cmute: "#56695c", cline: "#d9e8d8", cacc: "#c73a68", caccink: "#fff", cbg: "#f1f9ef", teal: "#14757a" },
      art: () => hills("#2f9258","#4bae69","#7fcf82")+many(7,i=>leafy(230+i*125,186-(i%2)*10,.9+i%3*.15,i%2?"#8ddc7a":"#6cc76a",i%2?"#6cc25c":"#4fae52"))+P("M480 192 514 162H696L730 192Z","#f05a5a")+many(4,i=>P(`M${528+i*42} 162h20l${(i-1.500)*3+2} 30h-26Z`,"#fff",'opacity=".55"'))+basket(566,182,.8)+guitar(652,182,.62,64)+base },
    // 6월 수국과 장마
    6: { icon: ["#ffffff #ffd3f0 #c9b6ff #a9dcff", () => P("M0-30C-24 2-18 26 0 26C18 26 24 2 0-30Z","#8fc8ff")+L("M-8 6Q-6 16 2 17","#fff",4)],
      fall: "비", color: {
      n1: "#ffe07a", n2: "#8fe8dc", stage: "#3f56a6", hink: "#f3f5ff", hsub: "#d3dbfa", hacc: "#ffd9f0", haccink: "#3a1230", hbtn: "#2f438a", hbtnink: "#f3f5ff", hon: "#f3f5ff", honink: "#2c3d80",
      bg: "#e6eafb", ink: "#232f63", mute: "#505b88", pacc: "#4a3aa8",
      card: "#fff", cink: "#232d57", cmute: "#5b6386", cline: "#d8ddf2", cacc: "#5641b5", caccink: "#fff", cbg: "#f0f3fd", teal: "#14757a" },
      art: () => hills("#566dbd","#6d84cf")+[[330,150,1.1,"#9db4ff","#7a94ee"],[455,160,.95,"#d3a8f5","#b685e2"],[600,146,1.25,"#8fd0ff","#66b2ee"],[745,160,.95,"#f2b3dd","#dc8fc4"],[870,150,1.1,"#a9a4ff","#8a83ea"]].map(([x,y,s,c,d])=>G(x,y,s,P("M0 30C-50 20-60 0-64-8C-34-10-10 6 0 30ZM0 30C46 22 58 2 62-6C36-10 10 4 0 30Z","#2d7a58")+C(0,-6,34,d)+many(19,i=>{const a=i*2.4,r=7.2*Math.sqrt(i);return G((r*Math.cos(a)).toFixed(1),(-6+r*Math.sin(a)).toFixed(1),.42,petal(4,18,11,i%3?c:"#fff")+C(0,0,3,d),i*20)}))).join("")+frog(530,184,.8)+base },
    // 7월 여름 바다
    7: { icon: ["#ffffff #ffd75e #ff8a66 #a6ecf5", () => P("M-4-32V10H-30Z","#ff6b4a")+P("M4-24V10H24Z","#ffbf2e")+P("M-32 16H32L22 30H-22Z","#fff")],
      color: {
      n1: "#ff9d7a", n2: "#8cf0e0", stage: "#00678f", hink: "#f0fcff", hsub: "#c4e9f5", hacc: "#ffd75e", haccink: "#2b2000", hbtn: "#00506f", hbtnink: "#f0fcff", hon: "#f0fcff", honink: "#084a66",
      bg: "#dff5fb", ink: "#0a3c52", mute: "#416473", pacc: "#a83a08",
      card: "#fff", cink: "#0f3b4d", cmute: "#52707c", cline: "#cfe6ee", cacc: "#b9420b", caccink: "#fff", cbg: "#eefafd", teal: "#0b7285" },
      art: () => C(840,50,34,"#ffd75e")+C(840,50,48,"#ffd75e",'opacity=".25"')+P("M0 96Q50 84 100 96T200 96T300 96T400 96T500 96T600 96T700 96T800 96T900 96T1000 96T1100 96T1200 96V201H0Z","#2a9cc4")+G(520,116,1.2,P("M-40-6H44L30 14H-26Z","#fff")+P("M20-6H44L30 14H16Z","#c9dce4")+P("M2-12V-74C-24-56-32-30-34-12Z","#ff6b4a")+P("M8-12V-64C26-46 30-28 32-12Z","#fff")+L("M5-8V-76","#6a4630",3))+lighthouse(370,126,.85)+gull(620,34,1)+gull(664,48,.7)+P("M0 134Q60 118 120 134T240 134T360 134T480 134T600 134T720 134T840 134T960 134T1080 134T1200 134V201H0Z","#5cc3dd")+P("M0 164Q75 146 150 164T300 164T450 164T600 164T750 164T900 164T1050 164T1200 164V201H0Z","#a6e3ee")+base },
    // 8월 한여름 밤 불꽃
    8: { icon: ["#ffffff #ffa3c4 #ffd75e #8fe3f0", () => burst(0,0,30,"#ffd75e")],
      fall: "반짝", dark: true, color: {
      n1: "#ffd75e", n2: "#7fdcd0", stage: "#1d1547", hink: "#fff3fa", hsub: "#d8cdf0", hacc: "#ff9fc0", haccink: "#3a0a20", hbtn: "#33286b", hbtnink: "#fff3fa", hon: "#fff3fa", honink: "#281d5a",
      bg: "#281e58", ink: "#fff3fa", mute: "#cdc2ea", pacc: "#ff9fc0",
      card: "#372b73", cink: "#fff3fa", cmute: "#cdc2ea", cline: "#51459a", cacc: "#ff9fc0", caccink: "#3a0a20", cbg: "#2d2263", teal: "#7fdcd0" },
      art: () => stars("#fff",20)+burst(600,62,56,"#ff9fc0")+burst(380,72,42,"#ffd75e")+burst(810,70,46,"#8fe3ff")+burst(480,40,24,"#c9a6ff")+P("M0 150H70V128H130V144H210V118H260V140H330V126H380V146H470V132H520V150H640V130H690V144H770V120H820V142H900V128H960V148H1050V124H1110V146H1200V201H0Z","#120c30")+many(26,i=>`<rect x="${20+i*46}" y="${152+i%3*6}" width="5" height="6" fill="#ffd75e" opacity=".8"/>`)+P("M0 172H1200V201H0Z","#3b2f7a")+many(9,i=>L(`M${330+i*64} ${180+i%2*7}h34`,["#ff9fc0","#ffd75e","#8fe3ff"][i%3],2.5))+base },
    // 9월 한가위 보름달
    9: { icon: ["#fff6e0 #ffd98a #f5a3ca #e8c8ff", () => C(0,0,28,"#fffdf0")+C(-8,-6,5,"#f3dfa8")+C(9,8,7,"#f3dfa8")],
      color: {
      n1: "#ff9fc0", n2: "#8fe3d8", stage: "#66407f", hink: "#fdf7ff", hsub: "#e6d6f0", hacc: "#ffd98a", haccink: "#2a1c00", hbtn: "#7c5596", hbtnink: "#fdf7ff", hon: "#fdf7ff", honink: "#4c2c62",
      bg: "#f1eef9", ink: "#2a2c4c", mute: "#5a5c7c", pacc: "#a3246a",
      card: "#fff", cink: "#2c2d4a", cmute: "#62647f", cline: "#e0dcee", cacc: "#a8286f", caccink: "#fff", cbg: "#f7f5fc", teal: "#14757a" },
      art: () => C(790,62,46,"#ffeec2")+C(790,62,62,"#ffeec2",'opacity=".18"')+hills("#7a5494","#916eaa","#ab8ebf")+hanok(520,176,.74,0)+many(13,i=>{const x=250+i*58,h=52+i%4*14;return L(`M${x} 192Q${x+6} ${192-h/2} ${x} ${192-h}`,"#4f8a5a",3)+G(x,192-h,.8,petal(8,20,6,["#ff8fc0","#fff","#e0569a"][i%3])+C(0,0,5.5,"#ffd15c"),i*13)})+base },
    // 10월 단풍 캠핑
    10: { icon: ["#3d1408 #7d140d #fff0c4 #7d140d", () => G(0,2,1.45,maple("#a81c0e"))],
      fall: "단풍", color: {
      n1: "#fff3d6", n2: "#0b4f4a", stage: "#f08c4a", hink: "#3d1706", hsub: "#54250f", hacc: "#84140a", haccink: "#fff", hbtn: "#f8b583", hbtnink: "#3d1706", hon: "#fff7ee", honink: "#3d1706",
      bg: "#fdefe2", ink: "#4a1d0e", mute: "#7d5342", pacc: "#a8330d",
      card: "#fff", cink: "#45231a", cmute: "#7a5c50", cline: "#f0dccd", cacc: "#b03a10", caccink: "#fff", cbg: "#fff7f0", teal: "#14757a" },
      art: () => hills("#b8451d","#d4642a","#e88a3a")+many(8,i=>leafy(220+i*108,184-(i%2)*9,.85+i%3*.15,["#ff7a3c","#ffb347","#e8452a"][i%3],["#e25f28","#ef9630","#c4331c"][i%3]))+[[330,186],[470,190],[640,188],[780,191],[890,186]].map(([x,y],i)=>G(x,y,.45,maple(i%2?"#e8452a":"#ffd15c"),i*50)).join("")+tent(560,186,1)+fire(660,186,.8)+guitar(484,186,.55,-14)+base },
    // 11월 은행나무 벤치
    11: { icon: ["#3d2208 #743605 #fff6cf #743605", () => G(0,-2,1.45,ginkgo("#fff6cf"))],
      fall: "은행", color: {
      n1: "#b3261e", n2: "#0f6a66", stage: "#f5bd1f", hink: "#3b2800", hsub: "#573f07", hacc: "#7a2f00", haccink: "#fff", hbtn: "#ffd96b", hbtnink: "#3b2800", hon: "#fff", honink: "#3b2800",
      bg: "#fff5d4", ink: "#3b2a05", mute: "#6b5625", pacc: "#7a4a00",
      card: "#fff", cink: "#3b2c0e", cmute: "#6e6042", cline: "#efe3bd", cacc: "#80500a", caccink: "#fff", cbg: "#fffaea", teal: "#14757a" },
      art: () => hills("#ffd04a","#ffdd77")+many(7,i=>leafy(240+i*122,184-(i%2)*10,1+i%3*.13,i%2?"#ffe27a":"#e89c0c",i%2?"#f7cd4e":"#cf8505"))+many(12,i=>G(270+i*60,188-(i%3)*5,.45,ginkgo(i%2?"#e89c0c":"#fff3b8"),i*47))+bench(600,187,1)+guitar(690,187,.62,12)+base },
    // 12월 크리스마스
    12: { icon: ["#ffffff #ffd873 #5fcf95 #bff0d2", () => star(0,2,32,"#ffd873")],
      fall: "눈", lights: ["#ffd873","#7fe0a8","#fff6ea"], color: {
      n1: "#ff9d9d", n2: "#7fe0a8", stage: "#8f1424", hink: "#fff6ea", hsub: "#f7d0cc", hacc: "#ffd873", haccink: "#2e1b00", hbtn: "#ab2536", hbtnink: "#fff6ea", hon: "#fff6ea", honink: "#6b0f1b",
      bg: "#fdeeea", ink: "#451318", mute: "#7c4c4c", pacc: "#a5182a",
      card: "#fff", cink: "#3c1c1e", cmute: "#755657", cline: "#f1dcd6", cacc: "#1b6b47", caccink: "#fff", cbg: "#fff7f3", teal: "#1b6b47" },
      art: () => hills("#a62334","#bb3546")+many(8,i=>tree(60+i*158,166-(i%2)*8,.7,"#7a0f1e","#650b18","#ffe3df"))+snowBase+tree(600,188,1.42,"#1f8259","#14613f","",balls(["#ffd873","#ff5a5a","#fff6ea"])+star(0,-114,13,"#ffd873"))+gift(505,192,1,"#ffd873","#a5182a")+gift(692,192,1.1,"#fff6ea","#1b6b47")+gift(740,194,.7,"#1b6b47","#ffd873")+snowman(400,190,.85,"#1b6b47")+gift(830,192,.8,"#d43a4a","#fff6ea")+base }
  };

  // 며칠만 쓰는 테마: 한국 날짜 → THEMES 의 이름. 그날은 어느 달을 봐도 이 테마이고, 다음 날 0시에 저절로 돌아와요
  const DAYS = { "2026-12-24": 12, "2026-12-25": 12 };
  const kday = at => new Date(at + 9 * 36e5).toISOString().slice(0, 10), event = day => DAYS[day] || DAYS[day.slice(5)];
  // 그날 그 달에 쓸 테마 이름. 이벤트가 먼저, 그다음 해까지 적은 달, 그다음 달 번호
  const pick = (day, month) => event(day) || (THEMES[month] ? month : Number(month.slice(5)));
  // 이음 그림의 색(i1~i4)과 그 뒤 바탕, 옆 단추의 색. 첫 화면과 맨 위가 모두 이것만 써요
  const icon = t => { const c = { ...t.color, ...t.splash?.color }; return Object.fromEntries((t.icon?.[0].split(" ") || [c.hink, c.hacc, c.hacc, c.hacc]).map((v, i) => ["i" + (i + 1), v])); };
  const charm = t => t?.icon?.[1]() || "";
  const look = t => { const c = { ...t.color, ...t.splash?.color }; return { stage: c.stage, hink: c.hink, hacc: c.hacc, haccink: c.haccink || c.stage, ...icon(t) }; };

  const bar = document.querySelector("meta[name=theme-color]"), barColor = bar.content;
  let now = "", last;
  // month: "2027-01" 같은 글자, open: 그 달이 시작됐는지 (아니면 색만). 달이나 예약 상태가 바뀔 때만 다시 그려요
  window.setTheme = (month, open) => {
    last = [month, open];
    const day = kday(Date.now()), id = pick(day, month), t = THEMES[id], b = document.body;
    if (event(day)) open = true;
    const key = t ? id + (open ? "" : " 색만") + (window.PAD ? " 태블릿" : "") : "none";
    if (key === now) return;
    now = key;
    document.querySelectorAll("#sky, #art, #fall, #lights, #band, .barS").forEach(e => e.remove());
    [...b.style].filter(k => k.startsWith("--t-")).forEach(k => b.style.removeProperty(k));
    b.toggleAttribute("data-theme-on", !!t);
    b.toggleAttribute("data-theme-dark", !!t?.dark);
    const logo = t && look(t); // --t-l… 로 넣어요. 휴대폰 맨 윗줄은 이 바탕이라 상태 줄 색도 맞춰요
    bar.content = t ? (innerWidth < 720 || window.PAD ? logo : t.color).stage : barColor;
    document.getElementById("iX").innerHTML = charm(t);
    window.splashNow = t ? [logo, open && t.splash?.art ? t.splash.art() : "", charm(t)] : null; // 새로고침할 때 덮는 그림
    if (!t) return;
    window.splashSky?.(logo, open && t.splash?.art); // 첫 화면이 아직 떠 있으면, 적어 둔 것이 옛것이어도 지금 테마로
    for (const k in t.color) b.style.setProperty("--t-" + k, t.color[k]);
    for (const [k, v] of Object.entries({ ls: "stage", li: "hink", la: "hacc", lk: "haccink" })) b.style.setProperty("--t-" + k, logo[v]);
    for (const k in logo) if (/^i\d$/.test(k)) b.style.setProperty("--t-" + k, logo[k]);
    if (open && t.splash?.bar) document.querySelector(".acct").insertAdjacentHTML("afterbegin", `<div class="barS" aria-hidden="true">${t.splash.bar()}</div>`);
    if (t.splash?.color) document.querySelector("header").insertAdjacentHTML("afterbegin", `<div id="band" aria-hidden="true">${open && t.splash.band ? t.splash.band() : ""}</div>`);
    if (!open) return;
    const fall = t.fall ? `<div id="fall" aria-hidden="true">${many(innerWidth < 720 ? 16 : 30, i =>
      `<svg width="1" height="1" style="left:${(i * 61.8 + 7) % 100}%;top:${i * 37 % 92}%;opacity:${.35 + i % 4 * .12};--d:${15 + i * 7 % 12}s;--w:-${(i * 3.1).toFixed(1)}s;--x:${(i % 5 - 2) * 22}px"><g transform="scale(${.7 + i % 3 * .35})">${FALL[t.fall]}</g></svg>`)}</div>` : "";
    const lights = t.lights ? `<div id="lights" aria-hidden="true">${bulbs(t.lights, t.color.hbtnink)}</div>` : "";
    document.querySelector("header").insertAdjacentHTML("afterbegin",
      `${t.sky ? `<div id="sky" aria-hidden="true">${t.sky()}</div>` : ""}${fall}${lights}<div id="art" aria-hidden="true"><svg viewBox="0 0 1200 200" preserveAspectRatio="xMidYMax slice">${t.art()}</svg></div>`);
  };
  // 첫 화면(#splash)이 뜰 때는 이 파일을 아직 못 읽어서, 앞으로 100일 동안 쓸 색을 바뀌는 날짜별로 적어 둬요. home: 그 시각에 앱이 처음 보여 줄 달
  window.planSplash = home => {
    const plan = []; let was;
    for (let i = 0; i < 100; i++) {
      const at = Date.now() + i * 864e5, day = kday(at), m = home(Date.parse(day + "T00:00:00+09:00"));
      const id = pick(day, m), t = THEMES[id];
      if (id !== was) plan.push([day, t ? look(t) : {}, t?.splash?.art ? t.splash.art() : "", charm(t)]);
      was = id;
    }
    try { localStorage.setItem("om-splash", JSON.stringify(plan)); } catch (e) {}
  };
  // 이음을 켜 둔 채 자정이 지나거나, 뒤에 두었다가 다시 열어도 그날 테마로
  const again = () => { if (last) window.setTheme(...last); };
  setInterval(again, 30000);
  document.addEventListener("visibilitychange", again);
}
