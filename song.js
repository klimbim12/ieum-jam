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
남자는 배 여자는 항구|심수봉|ZdW2MewY-c4
나 그대에게 모두 드리리|이장희|PoMwQNIn1R0
담다디|이상은|AkFUq2WmzJs
언젠가는|이상은|g6LJ7VZfkWY
옥경이|태진아|usF09o5aVmQ
갈무리|나훈아|DazXPPiu228
무시로|나훈아|xJq7ESTh0cI
밤이면 밤마다|인순이|RvfiuLlSJEI
칠갑산|주병선|8o_j-k0tVMM
토요일은 밤이 좋아|김종찬|ssGeVUrpt4c
보랏빛 향기|강수지|kgiDTlYpkJA
상상 속의 너|노이즈|2RsstO_Gbu4
하얀 겨울|미스터 투|ql7WfNJ5ks0
난 단지 나일 뿐|미스터 투|ibNBbCoNm2U
흥보가 기가 막혀|육각수|7NpY5NRE-GM
사랑을 할 거야|녹색지대|CYwbHk55WPo
준비 없는 이별|녹색지대|fpOtIzUevFE
내 눈물 모아|서지원|QpoA_Kjz-Jw
안 되나요|휘성|B_RhRi3sWYY
술이야|바이브|b7y9aHpQmY0
그 남자 그 여자|바이브|Sv0FU_2I8eo
사랑인걸|모세|L1q2-mGHg9A
미친 사랑의 노래|씨야|tnjV-wOYok8
유혹의 소나타|아이비|Q_plceCKQX8
사랑앓이|FT아일랜드|6OiomMsjeMU
진달래꽃|마야|2LtziAY9VoY
죽어도 못 보내|2AM|IF4oaPVq_Ro
그 남자|현빈|Olm9pxyshJU
이름이 뭐예요?|포미닛|q09_rYp_WAk
위아래|EXID|hfXZ6ydgZyo
한여름 밤의 꿀|산이,레이나|nkfMN-jaycA
24시간이 모자라|선미|2UmDrsMlXXg
말하는 대로|처진 달팽이|N77IUZvYoVY
그중에 그대를 만나|이선희|IAyMtl9FRHI
피 땀 눈물|방탄소년단|hmE9f-TEutc
에잇|아이유|TgOu00Mf3kI
롤린|브레이브걸스|MthLgPs7oU4
위잉위잉|혁오|MWGackmoV0w
와리가리|혁오|ECMc1SB60E0
행복을 주는 사람|해바라기|mXnzUi_wke0
모두가 사랑이에요|해바라기|h8C5Df_ErGY
일편단심 민들레야|조용필|_nCHrcqiE6M
모두 다 사랑하리|송골매|AZYNJjwtLjI
못다 핀 꽃 한 송이|김수철|w4KM0s095Do
매일 그대와|들국화|JSJ2bJPTuvU
아주 오래된 연인들|공일오비,015B|Uh0AtTa39hY
잠 못 드는 밤 비는 내리고|김건모|VUdY66t8oYk
가시나무|시인과 촌장|pr_44fA1_6c
찬찬찬|편승엽|SYmJRdTkbDM
세상은 요지경|신신애|yKRWUGOF9ZM
타타타|김국환|XTk5msMO960
오리 날다|체리필터|JC14BQKeZQc
내 귀에 캔디|백지영|rMG1YtxHLB8
내 남자 친구에게|핑클|sEWWvHKG8_s
영원한 사랑|핑클|CRR9Wsqf8Ls
바꿔|이정현|78ULUYsN1hc
페스티벌|엄정화|aymUZ29UeLQ
날아라 병아리|N.EX.T|NRftk2XUF7I
해에게서 소년에게|N.EX.T|kLHjuFXfS7s
울고 싶지 않아|세븐틴|97cx53Tpp6g
바람이 불어오는 곳|김광석|V20kfzhjVw8
니가 왜 거기서 나와|영탁|88a2RgUjRKk
별빛 같은 나의 사랑아|임영웅|2fqrnAxfVfU
내 나이가 어때서|오승근|CWUtbS5ygeM
첫인상|김건모|So2Td9MFSO8
우리들의 블루스|임영웅|horFR5HoxZ0
거리에서|성시경|qx4xDFP2WDU
봄비|이은하|wl7hJr6kwto
여러분|윤복희|_i8PtOaw9gQ
여고 시절|이수미|vjcGbA11FQ8
사랑하는 마음|김세환|9wlMFi0CBkw
사랑해|라나에로스포|BA-KHxGgtNE
열애|윤시내|dbJaMTMry5o
창밖의 여자|조용필|CYB2XfsLdH0
고추잠자리|조용필|NANqy4A_AXQ
젊은 그대|김수철|oX3r3P9Ut_8
홀로 된다는 것|변진섭|Scl7JjcWTiU
리듬 속의 그 춤을|김완선|idA8BddSWjI
불놀이야|옥슨80|tIl6RI22HSQ
꿈의 대화|이범용,한명훈|ls0d5S-8b0E
그대 그리고 나|소리새|8M3Y-xhFjDU
나는 너 좋아|조용필|pvmirrprkV8
허공|조용필|PiXF35tSZd8
알고 싶어요|이선희|eHjnDl24D-4
널 그리며|박남정|-pm8lN9kWPU
사랑의 불시착|박남정|ETCfQmhrwkg
사랑은 연필로 쓰세요|전영록|iWQVVn38r58
해후|최성수|az7qKv-7OqM
멍에|김수희|ZaYxwt-xljs
사랑의 미로|최진희|I19DFOtfefc
사랑으로|해바라기|bpqnZcl7l2U
아! 대한민국|정수라|hXBkyaOVgck
환희|정수라|vRMjv2U70i8
난 너에게|정수라|rLXpzJYqFNE
바람이려오|이용|p6-yWT7PE2o
바위섬|김원중|uGMkxRs4-Jw
바다에 누워|높은음자리|X-XNRcPqZKA
젊음의 노트|유미리|RziDWLkfNRo
참새와 허수아비|조정희|jxL4kpHURps
삼포로 가는 길|강은철|m7ivaOYJJbw
신사동 그 사람|주현미|EUTqyHE58aA
봉선화 연정|현철|NCaMFHWsjC0
희나리|구창모|8JKRif3k_l4
사랑하기에|이정석|lkLnLz4uj5Y
바람아 멈추어다오|이지연|aLSqeQIX710
누구 없소|한영애|-UwQ91tAafE
하얀 목련|양희은|A7JiSyXVDz0
옛 시인의 노래|한경애|-vJcGvKiyzs
연인들의 이야기|임수정|nBXG8M5I_QE
인생은 미완성|이진관|s9GvwmMeiRo
촛불잔치|이재성|lX1jcWZtRLo
어머니와 고등어|김창완|8uU5rzs6Epg
나는 행복한 사람|이문세|KhHBLzDoZbo
비 오는 날의 수채화|강인원,권인하,김현식|_yuaya67K5s
어떤 이의 꿈|봄여름가을겨울|XW9s0zUuHj0
안녕이라고 말하지 마|이승철|GxjSDA8oqfg
춘천 가는 기차|김현철|D_VyvKWZIbA
수요일엔 빨간 장미를|다섯손가락|AAMSVhMdARo
내 사랑 내 곁에|김현식|fnEsPUT3jWI
하여가|서태지와 아이들|L-AxO7EPU8c
교실 이데아|서태지와 아이들|VJF-ZCGZsLQ
발해를 꿈꾸며|서태지와 아이들|7kr1IXHMUrc
핑계|김건모|GjeFFbBv-aI
나를 돌아봐|듀스|MJ2OpSZPy7s
왼손잡이|패닉|sZf6s2MFfvI
애상|쿨|0g-_cDxZzMg
애모|김수희|XjMrDDnVWwE
사랑의 트위스트|설운도|qqpC25z4n8E
차표 한 장|송대관|tZeT3vYCClI
낭만에 대하여|최백호|znHnfR0wdXU
남자라는 이유로|조항조|k2xnMwyIWLU
사랑일 뿐야|김민우|2sXNIOqXQ-s
입영열차 안에서|김민우|KZjWaoDlqAk
그 후로 오랫동안|신승훈|EenBQL_vF0c
오랜 이별 뒤에|신승훈|lE73rnZDCKM
환상 속의 그대|서태지와 아이들|KGcwGoXfUDk
신인류의 사랑|015B|FdSB73u0KFc
너 없는 동안|김원준|FNKt1cjZyOo
난 멈추지 않는다|잼|k70b8L6INzM
사는 게 뭔지|이무송|EitpUAVKtA0
착한 사랑|김민종|F6HLA4PIEZM
걸어서 하늘까지|장현철|2LV4yclgVHs
방황|이승철|KnWA7nIoNdM
겨울비|김종서|BvcTk9Q3XxQ
너에게 원한 건|노이즈|PXQL75xqoaA
마지막 승부|김민교|UjD5aciJ1Bg
비창|이상우|1Imf_unhoW4
난 널 사랑해|신효범|KqfgCaQNP3s
사랑할수록|부활|xRB584r1zCM
사랑과 우정 사이|피노키오|JrKcyLZFIbE
달의 몰락|김현철|u3wSWXS_hwU
일과 이분의 일|투투|9jGnozOVOS8
넌 언제나|모노|pIjqBVxHyOc
날 떠나지 마|박진영|3TyFJ_D7Uq8
나 어릴 적 꿈|터보|XciqZdHHM04
겨울 이야기|DJ DOC|2ME2nkChpYg
여름 이야기|DJ DOC|tvLpUlRWCI0
말하자면|김성재|MvVeVpEiTVU
슬픈 언약식|김정민|5fTAp4ril1s
마지막 약속|김정민|TcgTSOb1vaY
환생|윤종신|078viZe3bGg
행복|H.O.T.|EKJi2BUqNsU
전사의 후예|H.O.T.|PRWx7svyJeg
애송이의 사랑|양파|hBcBMCF7sqk
그때 또다시|임창정|FlGOHMsh5SA
결혼해 줘|임창정|D43-3Um44a8
뿌요뿌요|유피|QQPNE_dcE0A
가질 수 없는 너|뱅크|1V9r25Bj-b0
그녀와의 이별|김현정|QKlFbsOzZo0
헤어진 다음 날|이현우|NcgO4FMLTaE
사람이 꽃보다 아름다워|안치환|MQ_GVehsojo
내 사람|SG워너비|BCa5sF4QSRA
화장을 고치고|왁스|gM3EXdqzkGc
한 남자|김종국|p1Yy2xcVhc4
사랑했나 봐|윤도현|YSUCH6OfDNg
사랑합니다|팀|6UqyvfsXEok
라라라|SG워너비|hPoRgIzXm5o
세 글자|엠투엠|LL1qwk3E8rY
내 여자라니까|이승기|az2P1AP-zjw
가슴아 그만해|엠씨더맥스|uPj9xza-6Cs
까만 안경|이루|eEt5E3NJn-c
사랑의 인사|씨야|1UWT-JEtCUE
보통날|god|EiBsfvqGiT0
아시나요|조성모|gF-ZUDve6jY
땡벌|강진|_HMdj960T84
애인 있어요|이은미|BkDwgzQkXlg
금요일에 만나요|아이유|EiVmQZwJhsA
내가 제일 잘 나가|2NE1|j7_lSP8Vc3o
좋니|윤종신|b1kQvZhQ6_M
야생화|박효신|OxgiiyLp5pk
예뻤어|데이식스|BS7tz2rAOSA
삐삐|아이유|nM0xDI5R50E
끝사랑|김범수|yNpGB_0qAHY
못해|포맨|TbiQ1HZqs4Q
있다 없으니까|씨스타19|JtVhwsACgTw
바람기억|나얼|f5ShDNOqq1E
선물|멜로망스|qYYJqWsBb1U
내일은 없어|트러블메이커|_Xx4ywAIHnk
어디에도|엠씨더맥스|va5rf20Un24
시간을 달려서|여자친구|0VKcLPdY9lI
봄이 좋냐??|10CM|sjtjSfgCIwA
널 사랑하지 않아|어반자카파|MfYPKZl7W1w
마지막처럼|블랙핑크|Amq-qlqbjYA
좋다고 말해|볼빨간사춘기|y5MAgMVwfFs
나만, 봄|볼빨간사춘기|AsXxuIdpkWM
너였다면|정승환|EjHAgoN2KtU
비도 오고 그래서|헤이즈|afxLaQiLu-o
그날처럼|장덕철|v6_GwXU1lkg
아낙네|송민호|NY8VGNft-Zc
멍청이|화사|ScSn235gQx0
옥탑방|엔플라잉|VpaUh_BGqE0
어땠을까|싸이|E0Eb1g5G9l4
나 이런 사람이야|DJ DOC|DNXqOfwz74E
너의 모든 순간|성시경|Dbxzh078jr4
고맙소|조항조|gxlYYkKTcU8
산다는 건|홍진영|N0JDMdvTsns
고민중독|QWER|phsDrsw-tzc
아무노래|지코|UuV2BmJ1p_I
다시 여기 바닷가|싹쓰리|JAy88PDxMIM
사랑하게 될 줄 알았어|전미도|rOCymN-Rwiw
봄여름가을겨울|빅뱅|eN5mG_yMDiM
소나기|이클립스|fBB4MaBybyg
에피소드|이무진|KYsvIixDogw
헤어지자 말해요|박재정|gtXH94f9UcM
모래 알갱이|임영웅|uOqbnuYDjfg
너에게 닿기를|10CM|d8EBL6b1L4c
빨간 맛|레드벨벳|WyiIGEHQP8o
풍선|다섯손가락|3c_KvcIvecc
우산|에픽하이|NIPtyAKxlRs
슈퍼맨|노라조|eAJDzLaAX2I
촛불하나|god|MUaxCa8t7LM
늑대와 미녀|EXO|gAal8xHfV0c
냉면|명카드라이브|-r5pITJp5nU
불장난|BLACKPINK|9pdj4iJD08s
불타오르네|방탄소년단|ALj5MKjy2BU
섬마을 선생님|이미자|uEsXf9SzO_8
물 만난 물고기|AKMU|YMgFEl5h8nI
낙하|AKMU|EtiPbWzUY9o
사계|거북이|jiKNZFTOCZw
안개|정훈희|MNCxFRhVm2E
테스형!|나훈아|MRrXRlVd0P0
내 마음의 보석상자|해바라기|7jJYaLU-Pr4
문어의 꿈|안예은|LBmB3DGxnNk
꿈|조용필|0jUR_UyF27g
편지|어니언스|HsJkWrubtJ0
하얀 나비|김정호|7x3YHzZO6-M
덩크슛|이승환|RBJ3dvUael0
유리구슬|여자친구|vKMeRMAVaDw
휘파람|BLACKPINK|dISNgvVpWlo
손오공|세븐틴|-GQg25oP0S4
폰서트|10cm|2_jROXUxL0U
마지막 콘서트|이승철|NSexDBBG-Ws
수고했어, 오늘도|옥상달빛|75gfLeusik8
빛|H.O.T.|HPPtxSi9B7w
늑대와 양|H.O.T.|w5vmH6O0GbY
길|god|OFlxQZNWNMU
하늘색 풍선|god|DLZJGmXaCN8
이별공식|R.ef|GpIhJ15retk
피아노|조성모|0bKFp7J4osU
이브의 경고|박미경|FAvy0ZwR5Go
재즈 카페|신해철|qRtgglIu5KY
겨울바다|푸른하늘|HVb1DV6dwSA
태양을 피하는 방법|비|N5TLS9iRzIY
나쁜 남자|비|Lfgg_AVzyIg
사이다|노라조|O6BJiije6m4
샤워|노라조|FaHAi8bMBjw
저 별|헤이즈|XUR8QByF2As
벌써 12시|청하|L15ZZX9n56M
사이렌|선미|TNWMZIf7eSg
취향저격|아이콘,iKON|ZS6vfv4sszg
사랑의 이름표|현철|nmNJ2U3lNmU
빗물|송골매|6a_wdrSROHY
연|라이너스|OO2zMNrC4Xc
단발머리|조용필|_5_WcQJZ1X4
다리꼬지마|악동뮤지션|kduqHeNhyos
새들처럼|변진섭|JU0VGkPJm-E
좋아 좋아|일기예보|-mZwFdTvAjo
바람의 노래|조용필|IR6vVgvxmWQ
사랑의 썰물|임지훈|_nHg3WeUYpQ
푸르른 날|송창식|S8gLioiQa7U
너 그리고 나|여자친구|Se8bbsUFjC8
귀를 기울이면|여자친구|lnXXfYA91Y8
사뿐사뿐|AOA|BLuF8NCv1Mk
이별 이야기|이문세|kxywIG3Y5JU
긴 하루|이승철|yOofdbBvRcU
소리쳐|이승철|15g5T3xMtEc
서쪽 하늘|이승철|R05FtOb5Hz8
난 괜찮아|진주|SnwSe90al6E
밤이 깊었네|크라잉넛|iPcTkt_ykrE
고백|델리스파이스|Wlps3G2RYIU
행복하지 말아요|엠씨더맥스|hh4UplQnN1Y
니가 참 좋아|쥬얼리|qINcbNDxIeM
제발|이소라|hbqd5zHNH9w
너를 위해|임재범|CkfT8UZPJ3Y
비상|임재범|SsDwAS88CZ8
살짝 설렜어|오마이걸|iDjQSdN_ig8
다섯 번째 계절|오마이걸|udGwca1HBM4
싫다 싫어|현철|v_NenHiCqXQ
님 그림자|노사연|9YUhcUeM_qY
하숙생|최희준|SAlfT9JkF2I
연극이 끝난 후|샤프|s3uPXokhpnA
깊은 밤을 날아서|이문세|yDRUVZu0Q4A
가로수 그늘 아래 서면|이문세|u-EvarivsjA
나에게로 떠나는 여행|버즈|Nh96aezvL38
나는 문제없어|황규영|i_an_Iztzes
어제 오늘 그리고|조용필|dZRWybAQSYM
그 겨울의 찻집|조용필|TrdNx657V4c
늙은 군인의 노래|양희은|5-1U4ymWzTk
내 낡은 서랍 속의 바다|패닉|Es0unz9HTi4
행복의 나라로|한대수|YMKXzIp2RQs
돌아가는 삼각지|배호|oNQ885w3NMA
안개 낀 장충단 공원|배호|tH7NXHuMn4o
세상에 뿌려진 사랑만큼|이승환|GGDVk8-buRw
기억의 빈자리|나얼|0wlXaHmmOVc
너에게로 또다시|변진섭|yVu-ZNImJhk
난 아직 모르잖아요|이문세|fcUU_4xk1Xs
사랑이 지나가면|이문세|kg6hzKfBXLY
비와 당신의 이야기|부활|hI5G0SzTma8
아틀란티스 소녀|보아|N-4Cd0G7hPA
사랑해 그리고 기억해|god|W5vOWaLBn_Y
다시 사랑한다 말할까|김동률|gKVeXCV4Agw
키 작은 하늘|장혜진|y3wfLjgqzgw
오늘 같은 밤이면|박정운|iKN3HTIuOx0
안녕이란 말 대신|비|kg_PzUt___E
겸손은 힘들어|리쌍|moxWZXFlkjo
우리 사랑하지 말아요|빅뱅|9jTo6hTZmiQ
내 마음 별과 같이|현철|5_a9NEAGIJU
가을을 남기고 간 사랑|패티김|ju0SDaZcO4U
밤에 떠난 여인|하남석|gv3tMjspYxo
노래방에서|장범준|BUzI-awsi1s
하입 보이|뉴진스|11cta61wi0g
핫핑크|EXID|8NaeaLW8CLY
덩그러니|이수영|d11FWTHBhMQ
쓰담쓰담|10CM|S2gLIL9JJvM
잡초|나훈아|vgIh_CjEBAQ
너의 뒤에서|박진영|mV2EnFMpizM
웨딩케익|트윈폴리오|N1g8lNLCQSc
인디언 인형처럼|나미|LhgnOklISdE
그녀에게 전해주오|소방차|8mZ2nmRN7RQ
보고 싶은 얼굴|민해경|oyzALlQKZZ4
너의 의미|산울림|Jm7iSKi8BDs
사랑했어요|김현식|7JLPWjTjC9I
희야|부활|YOWxOlHzyzU
정신 차려|김수철|uoN3knYgMUQ
당신만이|이치현과 벗님들|fw84G3P9ndE
사랑은 창밖에 빗물 같아요|양수경|-0fQAmhhp3s
거울도 안 보는 여자|태진아|z1ejnJ4UdxA
미안 미안해|태진아|Nd9oYVyv4L8
자옥아|박상철|SlUbMKY5EgY
황진이|박상철|aHOFF9oQvnU
곤드레만드레|박현빈|0ovW5xccrmc
샤방샤방|박현빈|4XrMvAQCHmY
사랑의 밧줄|김용임|n_6mWN4Ug88
엄지 척|홍진영|R1UpuE393bM
찐이야|영탁|PvHBqUcmN3w
날 울리지 마|신승훈|PRCW0Yx-49k
서울의 달|김건모|fMeQlwZ5MMo
네모의 꿈|화이트|ThJBQAEC9UQ
별이 진다네|여행스케치|5IiE3YtG40U
귀로|박선주|YjMLcm8dMn0
사랑은 유리 같은 것|원준희|QjjAIkU21_Q
하나의 사랑|박상민|QnPibeL9uMU
멀어져 간 사람아|박상민|xBPWSmE9aKI
다짐|조성모|5PDeSWmgT7k
오락실|한스밴드|Fx6mRpFQ5g0
비밀의 화원|이상은|-WYq4vAf3RU
좋을 텐데|성시경|mQ6elJ6hcXw
허그|동방신기|xQ635vE2RQI
로꾸거|슈퍼주니어-T|K2CNJiAq_cY
핫이슈|포미닛|kb4iKfnW2Yo
보핍보핍|티아라|XmXIrcUFGfA
레이니즘|비|IVBW7sI8IhY
부럽지가 않어|장기하|3G6tMBkt2ho
꽃송이가|버스커 버스커|HRadddyS5jg
이럴 거면 그러지 말지|백아연|ZfW1Tu86z00
배드 걸 굿 걸|미쓰에이|8TeeJvcBdLA
우아하게|트와이스|0rtV5esQT6I
나랑 같이 걸을래|적재|rTbdLtpq30A
이 바보야|정승환|ZDhnGA66Eoo
사랑해도 될까요|유리상자|jQ6mRcWlYLc
대화가 필요해|자두|oOLywBqtQgg
왜 하늘은|이지훈|Aw2e6vHylwo
내 안의 그대|서영은|tQCSCeAqkDM
기억 속으로|이은미|T5G3e8VLv1k
그랬나 봐|김형중|mSGppEd4AeE
장미|사월과 오월|Tt8jeKnnfQc
썸 탈꺼야|볼빨간사춘기|hZmoMyFXDoI
비가 오는 날엔|비스트|NY47mqz4yCg
산소 같은 너|샤이니|7_pyar0I3Rc
니가 사는 그 집|박진영|E2BCCqPFvjs
가을비 우산 속|최헌|iQZ60_JAzRk
님은 먼 곳에|김추자|XTJdiTBPzOc
가슴 아프게|남진|Qrj7rIhBEwA
빈잔|남진|l1YmTXdEl3w
상록수|양희은|9lkrrRaiAjA
한계령|양희은|x8LZ_iTzJIM
바보처럼 살았군요|김도향|r0RD6XlgZn4
사랑이야|송창식|KYgAnLJ5qwk
한번쯤|송창식|WhuvXmYB8jI
추억 속의 재회|조용필|3-J9EZpD3O8
바운스|조용필|n_RysdqskAY
인연|이선희|SZrjNYqxi30
파랑새|이문세|KS9TuPApu9U
숙녀에게|변진섭|Cs8Qf2Hw_vw
나 홀로 뜰 앞에서|김완선|itOVEO9NY1o
나만의 것|김완선|AYv_a6m3dZ4
기쁜 우리 사랑은|최성수|pDoy0y7b66A
남남|최성수|fflCDDpqv48
찻잔|노고지리|6KIp7d6Tx8A
사랑한 후에|전인권|I467s8PmiHM
첫눈이 온다구요|이정석|5i9W_23-HHg
그 아픔까지 사랑한 거야|조정현|9h_eazOriNM
슬픈 바다|조정현|bXATZs_IjTQ
하룻밤의 꿈|이상우|kZzEHThnvqo
네버 엔딩 스토리|부활|wfW_5tFF9V0
오늘도 난|이승철|jbbf1y0qY3k
말리꽃|이승철|Zx0bD-MyJpQ
그 사람|이승철|4Q1vvjT5tW4
그런 사람 또 없습니다|이승철|SK3LFFfWKNY
듣고 있나요|이승철|ndkQoXm1XiA
겨울비는 내리고|김범룡|1SN6DJs_dRA
짝사랑|주현미|o4erwr3uOQA
잠깐만|주현미|e5TpBFD1qZI
또 만났네요|주현미|Un12n7_ysWE
사랑은 아무나 하나|태진아|AS_-EpKw3hs
유행가|송대관|AlW0fKWsrzE
무조건|박상철|ThhkhuMNwAc
자기야|박주희|k00xlOn2qkY
안동역에서|진성|sybc4tRbxI0
수은등|김연자|CenJyOcBqnQ
바램|노사연|9PHIzu8lQsU
막걸리 한 잔|강진|Wx0mFKCRDhY
사랑이 떠나가네|김건모|yhoyRK-EvHY
텅 빈 거리에서|015B|kpfq4u2K1AI
오르막길|윤종신|oRnWJA-Hmzo
인형의 기사|N.EX.T|t-oPxIwlUSM
도시인|N.EX.T|JwXwr4qHv5U
일상으로의 초대|신해철|3Vs25NtikCM
민물장어의 꿈|신해철|M6dr6tlAy7A
컴백홈|서태지와 아이들|7AScll0TrRI
필승|서태지와 아이들|g9JapbJsvZo
너에게|서태지와 아이들|cxIAiAUyvXo
소격동|서태지|j3lJVcuDgZU
운명|쿨|BmB6Ua0Fdis
회상|터보|8sZ-W-bVVoA
트위스트 킹|터보|c29vfDLMhaU
돌아와|클론|zzyn64T0vEg
머피의 법칙|DJ DOC|AA34O3jcW7c
미녀와 야수|DJ DOC|euyGtZQhKQI
어머님이 누구니|박진영|kUGQ7Tz4os0
몰라|엄정화|DGGIXE8kZag
포이즌|엄정화|SOTV9wfow6Q
혼자 한 사랑|김현정|HL1nYeuij2I
처음 느낌 그대로|이소라|r2Gb4g4VnEk
신청곡|이소라|ij0SQZcqnPU
어느새|장필순|OPKEMC1y9ew
오랜만에|김현철|hJXaQY8HfjM
브라보 마이 라이프|봄여름가을겨울|C7Zj8NAqngc
시청 앞 지하철역에서|동물원|yidSEhI9czc
혜화동|동물원|wx0inVds_Yw
널 사랑하겠어|동물원|wh2f2-6Uc2c
사랑했지만|김광석|Rc4G2CiJG3Y
먼지가 되어|김광석|Ul1_p73NsaI
그날들|김광석|UN088ASfMVw
흐린 가을 하늘에 편지를 써|김광석|QZQ_mGl0nOI
내가 만일|안치환|SmjjW0n9F_w
향기로운 추억|박학기|Mdq71oUsWCk
내가 아는 한 가지|이덕진|3puGeh3uy6Y
시작되는 연인들을 위해|이원진|_q_NdWpAQJc
이별의 그늘|윤상|uJe7dIqLVIs
가려진 시간 사이로|윤상|9zs5uRAk5_0
이별 아닌 이별|이범학|TF4uCjTk4Eg
흩어진 나날들|강수지|1Hvo7i7V5-E
세월이 가면|최호섭|0k0f5Z0aytY
블루 레인|핑클|xgawlDI6Ftw
너를 사랑해|S.E.S.|X90ErP7l36M
열맞춰|H.O.T.|sIWADz0Ua_s
아이야|H.O.T.|oCow1ceC08E
관찰|god|dOk11lwEvP0
니가 필요해|god|1bRVN4mUBNg
니가 있어야 할 곳|god|FC_BPizBfhE
미운 오리 새끼|god|Z-oMqP8_Lsk
해결사|신화|Qcp47ImNGYw
우연|베이비복스|R2xMW5Nzvb8
순정|코요태|MHCBoNhQmCk
실연|코요태|1VdPvAqVrow
성인식|박지윤|Ceb499goxCM
하늘색 꿈|박지윤|ld1JrpCSQrU
잊지 말아요|백지영|cHbtAu-Fvtg
휠릴리|이수영|o0L2UefPJZY
해줄 수 없는 일|박효신|KWOIC4eU7io
동경|박효신|KxLkpc4AYoY
하루|김범수|-THW-6Cjh5M
친구라도 될 걸 그랬어|거미|1-e_NXZbjcw
사랑하자|SG워너비|Jkf8TrvtjTk
모놀로그|버즈|ayuz2mrGwuk
잠시만 안녕|엠씨더맥스|97V6jpjwfDQ
주문|동방신기|HtJS32n6LNQ
미인아|슈퍼주니어|tSOSxwEWFA4
판타스틱 베이비|빅뱅|AAbokV76tkU
루저|빅뱅|1CTced9CMMk
에라 모르겠다|빅뱅|iIPH8LFYFRk
쏘 핫|원더걸스|lmun5PO54VE
노바디|원더걸스|QZBn1e9pr2Q
라이언 하트|소녀시대|nVCubhQ454c
론리|2NE1|5n4V3lGEyG4
그리워해요|2NE1|AG0jlKdB1s0
박수쳐|2NE1|ZTw-UM5Jy4E
롤리폴리|티아라|3Xolk2cFzlo
러비더비|티아라|CJ0djllyqwY
니까짓 게|씨스타|DQ1hvB_L30o
거울아 거울아|포미닛|1fOG_wcV_oU
어쩌다|브라운 아이드 걸스|uD3Onv4N828
기대해|걸스데이|t8YXut6_56c
달링|걸스데이|QB4dQcxgJPY
노노노|에이핑크|hspqQuuuGIw
미스터 츄|에이핑크|K5H-GvnNz2Y
얼굴 찌푸리지 말아요|하이라이트|1kcwvcbO8MI
누난 너무 예뻐|샤이니|VTASffPQGhY
링딩동|샤이니|roughtzsCDI
루시퍼|샤이니|Dww9UjJ4Dt8
우리집|2PM|u2pFB1dCSo4
이 노래|2AM|6eWE-z_SgrQ
잘못했어|2AM|Yo0zsqa06ZE
바래|FT아일랜드|R0Far5Y9ZCs
이 사랑|다비치|XyzaMpAVm3s
텔레파시|윤하|kJuiYk_r7j0
기다리다|윤하|_6C5-abCx6g
오르트구름|윤하|TqFLIZG_aXA
출첵|다이나믹 듀오|4R3i8n9K83M
젠틀맨|싸이|ASO_zypdnsQ
예술이야|싸이|1cKc1rkZwf8
뉴 페이스|싸이|OwJPPaEyqhI
텐미닛|이효리|6qJEOhpLZ3U
배드 걸스|이효리|kLyfHxNDeVM
이럴 거면|아이비|nbEDBwrHVIk
나의 사춘기에게|볼빨간사춘기|yH2avtBbG6Y
사람들이 움직이는 게|악동뮤지션|sbc2yBheAbo
다이노소어|악동뮤지션|8Oz7DG76ibY
어려운 여자|장범준|9hpCrJq5nEE
잠이 오질 않네요|장범준|JR-wv5fOJEY
이러지 마 제발|케이윌|PdUiCJnRptk
촌스럽게 왜 이래|케이윌|alZ9hvgfIk4
말해! 뭐해?|케이윌|SdHQkkRc-hc
보여줄게|에일리|MCEcWcIww5k
노래가 늘었어|에일리|gaiYK4mBAJw
하늘바라기|정은지|nzDO6tAB6ng
무릎|아이유|9vzI2qc4lSY
이런 엔딩|아이유|Rh5ok0ljrzA
블루밍|아이유|D1PvIWdJ8xo
그대라는 시|태연|BaKQ3HiVl5w
다른 남자 말고 너|미쓰에이|zO9RzrhYR-I
헤픈 우연|헤이즈|W04CmBwDFCc
열대야|여자친구|VMiYLPP4QCg
치얼 업|트와이스|c7rCyll5AeY
낙낙|트와이스|8A2t_tAjMz8
러시안 룰렛|레드벨벳|QslJYDX3o8s
덤덤|레드벨벳|XGdbaEDVWp0
피카부|레드벨벳|6uJf2IT2Zh8
사이코|레드벨벳|uR8Mrt1IpXg
음오아예|마마무|pFuJAIMQjHk
데칼코마니|마마무|u8ukVmSf2ik
나로 말할 것 같으면|마마무|hTMlLDAclTI
고고베베|마마무|Cp56JdkmE9s
뿜뿜|모모랜드|JQGRg8XBnB4
라타타|(여자)아이들|9mQk7Evt6Vs
톰보이|(여자)아이들|xFSnVT1b0II
퀸카|(여자)아이들|y6_8mA-H5Ic
달라달라|있지|pNfTK39k55U
워너비|있지|fE2h3lGlOsk
일레븐|아이브|--FmExEAsM8
러브 다이브|아이브|Y8JFxS1HlDo
애프터 라이크|아이브|F0B7HDiY-10
키치|아이브|pG6iaOMV46I
어텐션|뉴진스|js1CtxSY38I
디토|뉴진스|V37TaRdVUQY
슈퍼 샤이|뉴진스|ArmDp-zijuc
넥스트 레벨|에스파|4TWR90KJl84
새비지|에스파|WPdWvnAAurg
스파이시|에스파|Os_heh8vPfs
슈퍼노바|에스파|phuiiNCxRMg
위플래시|에스파|jWQx2f-CErU
안티프래자일|르세라핌|pyf8cbqyfPs
테디베어|스테이씨|MZGnQ4CDfzw
라비앙로즈|아이즈원|WZwr2a_lFWY
비올레타|아이즈원|6eEZ7DJMzuk
환상동화|아이즈원|nnVjsos40qk
에너제틱|워너원|EVaV7AwqBWg
부메랑|워너원|pmMjkMtpnTc
봄바람|워너원|FD2mik4V5EE
상남자|방탄소년단|m8MfJg68oCs
쩔어|방탄소년단|BVwAVbKYYeM
다이너마이트|방탄소년단|gdZLi9oWNZg
버터|방탄소년단|WMweEpGlu_U
호르몬 전쟁|방탄소년단|XQmpVHUi-0A
예쁘다|세븐틴|J5juKw-mnGw
박수|세븐틴|CyzEtbG-sxY
고맙다|세븐틴|gZItyr1SNjU
어쩌나|세븐틴|_5PELxP8Udg
중독|엑소|TI0DGvqKZTI
코코밥|엑소|IdssuxDdqKk
영웅|엔시티 127|2OvyA2__Eas
소리꾼|스트레이 키즈|EaswWiwMVs8
가을밤에 든 생각|잔나비|pBSyRQYYhMI
외딴섬 로맨틱|잔나비|vrDjwvi-f94
매일 듣는 노래|황치열|rOolTCyMZiA
가수가 된 이유|신용재|RWwXnAA0RdU
사랑은 향기를 남기고|테이|TohwW05kZPk
중독된 사랑|조장혁|fa4AH91B3a0
다시 태어나도|김돈규|ZcvmC0yIGYo
신부에게|유리상자|VE5FQWsLBEM
내 삶의 반|한경일|lx3HpXMtE74
사랑의 바보|더넛츠|bKY4nqHsl6w
눈을 보고 말해요|V.O.S|sdPcIYQQSyA
붙잡고도|노을|Cac_N6VcKBA
전부 너였다|노을|vSKqZ5gnbsE
빙고|거북이|CDCoYszbCMg
마지막 사랑|박기영|0G7_K3aEp4E
사미인곡|서문탁|sNw3iWKjT-4
어제처럼|제이|r90AU9BOnX0
원하고 원망하죠|애즈원|Pj4ktP1rFVI
꿈에|박정현|1KYKtopyTF4
편지할게요|박정현|NzT6SGLdHkQ
혼자가 아닌 나|서영은|LMczQxgrgCI
그녀가 웃잖아|김형중|Iqe7U6ze-GI
이제서야|김동률|aQHCmYKIkmY
감사|김동률|WvJb1PtpHB4
사랑한다는 말|김동률|fY08euV7raY
아무리 생각해도 난 너를|스윗소로우|p-WFPISaAtA
출국|하림|eP4FECEinBU
아마도 그건|최용준|rT1NZHYXBdU
너를 사랑하고도|전유나|D1MSSJpiR5M
너를 처음 만난 그때|박준하|HFmjaFO7V9M
사랑이 저만치 가네|김종찬|nmHeF8A2XgA
잃어버린 우산|우순실|jrcHqzLHExU
그댄 봄비를 무척 좋아하나요|배따라기|crBVVxNkLhc
그대에게|무한궤도|SVxiqGiLMCM
이젠 안녕|015B|HaNBWxk6xik
처음엔 사랑이란 게|버스커 버스커|KEk98JAPt80
정말로 사랑한다면|버스커 버스커|6SKunZTZzXc
챔피언|싸이|yqPIEab9-wY
파도|UN|vghS3zLmeOw
일어나|김광석|EcuHePH1XQ4
안녕|신해철|Daf3N38peIU
새|싸이|2pB0zurYJAc
연예인|싸이|XaBc2St5zFU
나팔바지|싸이|tF27TNC_4pc
낙원|싸이|iaDgfQ0sIYY
내 마음 깊은 곳의 너|신해철|nCYh2PH1l1w
출발|김동률|Sm8b4e5Sch8
취중진담|전람회|j1J3ZUd1Nqo
홀씨|아이유|mFbILexYSQg
황홀한 고백|윤수일|LEamOM0sQkg
기타로 오토바이를 타자|산울림|YQvZoAzmyOg
시간아 멈춰라|다비치|PcryoN4s3Sk
사랑과 전쟁|다비치|jXCnyc6L96k
추격자|인피니트|wgmSImDoJNg
남자가 사랑할 때|인피니트|2C-dsCaFJzE
내꺼하자|인피니트|UKGwMly1HkE
우리 지금 만나|리쌍|p08JFzkinKM
광대|리쌍|ib-o3OZfqy4
행복했던 날들이었다|데이식스|1nk5O__ALI8
녹아내려요|데이식스,DAY6|yss4rIrHl6o
사랑은 은하수 다방에서|10cm|IERfT-mrjos
다시 만난 세계|소녀시대|0k2Zzkw_-0I
밤 끝없는 밤|AKMU|F9VV_Rt_nhQ
시간과 낙엽|악동뮤지션|dbpepFegS6Y
빈차|에픽하이|pTD9Jysi3_g
오늘부터 1일|케이윌|9KVVPxexz1c
가슴이 뛴다|케이윌|KFSzMegd7hs
비밀정원|오마이걸|Lznx5A7fNto
불꽃놀이|오마이걸|RrvdjyIL0fA
짧은 치마|AOA|T0WC8yYHxoI
여자 대통령|걸스데이|xF3MC8PWgJE
한번만 안아줘|걸스데이|yebXjZA60OQ
달이 차오른다, 가자|장기하와 얼굴들|wG2lDphHVR8
풍문으로 들었소|장기하와 얼굴들|KcjjTWn8AVQ
싸구려 커피|장기하와 얼굴들|bL-ueHzY2yM
희재|성시경|-pPDEayEY4M
내게 오는 길|성시경|xnH9T6WWznc
눈물참기|QWER|pifz9JH1Re8
내 이름 맑음|QWER|AlirzLFEHUI
내 사랑 울보|전영록|THHWyFjijy8
종이학|전영록|m_2KXrLGOt0
저녁놀|전영록|WSTiQDAiVv4
나도야 간다|김수철|VRvUOC_twg4
모여라|송골매|yNONqt7QwlI
너의 결혼식|윤종신|gjMXygAN6Ro
오래전 그날|윤종신|UV2egmvSC3Y
아름다운 밤이야|비스트|V5yPM4AzUI4
픽션|비스트|ZAzWT8mRoR0
매직 카펫 라이드|자우림|cvpU-7BO0JE
미안해 널 미워해|자우림|mKRuFYik2YM
미쳤어|손담비|F-T13qqxSlc
김밥|자두|evzpzQeAivw
나만 바라봐|태양|HekMm--rbBI
삐딱하게|지드래곤|RKhsHGfrFmY
비밀번호 486|윤하|r5MM2iI8-58
이유 같지 않은 이유|박미경|qNkkbA-FX2E
크게 라디오를 켜고|시나위|wcq1nZtzUw0
샴푸의 요정|빛과 소금|5KyDUDNBnCA
타잔|윤도현|bq1XF57F6Mw
들었다 놨다|데이브레이크|Pgug64Qmb4U
앵콜요청금지|브로콜리 너마저|a9MIRA7nt30
순애보|유리상자|UZz1Ph9Id0c
내가 저지른 사랑|임창정|IBzz4vord9U
처음 그 느낌처럼|신승훈|2R89AMHOboQ
어떻게 사랑이 그래요|이승환|W1HtwWMxTWk
추억 만들기|김현식|8Dr4p8HlirY
서울의 찬가|패티김|-cXTbVHcI6Q
이별|패티김|FVw5grCWfPA
동백 아가씨|이미자|l1I61-JTelM
소금인형|안치환|HtjthW_oVX0
밤차|이은하|e8Nab5V7k6g
잃어버린 30년|설운도|oVNpjW2cH-0
그대 모습은 장미|민해경|BrN4NX4JH0U
이별여행|원미연|vTiHgdKLAgo
모두 잠든 후에|김원준|36nLMEWYCOg
포기하지 마|성진우|1XBh5pFQCnw
아름다운 구속|김종서|BERKy9fy3A4
대답 없는 너|김종서|o0J2qPjpzxI
가나다라|송창식|AtWazGIQCgk
세계로 가는 기차|들국화|xohLHEerZ0A
밤하늘의 별을|경서|NuTNPV72rFo
아주 나이스|세븐틴|J-wFp43XOrA
사랑스러워|김종국|rPzajhAKAa0
되돌리다|이승기|8tQD8gkaigE
삭제|이승기|BbyCVUzB7qw
보름달|선미|8BBF3vRY85M
시든 꽃에 물을 주듯|HYNN|OtGuivruqlg
오래된 노래|스탠딩 에그|bW3XExLBf7A
별 보러 가자|적재|JLT8qOdpDPM
슬퍼지려 하기 전에|쿨|JdeeJaHETfg
슈퍼맨의 비애|DJ DOC|te-Dp4gfv5k
너에게 난 나에게 넌|자전거 탄 풍경|SZkkZLSCv44
작은 새|어니언스|rDDlvMp-Xl0
노란 샤쓰의 사나이|한명숙|Gw6EIlcmZjY
나비효과|신승훈|6lxeKwJ5GzI
눈물샤워|배치기|OZmy01O6UIo
영계백숙|애프터 쉐이빙|5NZtZyuQNO8
한잔해|박군|3N5g9BgM1To
여름비|여자친구|k7npTim4Xj4
범 내려온다|이날치|RcrwSWw3bH8
참새의 하루|송창식|9zpChjiZUvM
유자차|브로콜리너마저|0mltlHQ5bCA
여보세요|뉴이스트|9GdT1R2K6FE
비에 젖은 터미널|주현미|eTXJJ5mzL98
눈물의 부르스|주현미|dCvQgHG30GA
잠도 오지 않는 밤에|이승철|3z6zOCA3BCk
겨울을 걷는다|윤딴딴|D1X2NBnQKlY
촛불|조용필|-bUVihzdcsU
어제 내린 비|윤형주|ICQfN3DBHLE
소우주|방탄소년단|qTFPke4CIW4
청바지|세븐틴|Mt9SBZam4X4
종소리|러블리즈|NNCE2IZXGbY
비밀이야|우주소녀|_uJxJ7tSi1w
우리의 꿈|코요태|ZoeEuH8Kaj4
백전무패|클릭비|xT8LcS-NTBk
슬픔활용법|김범수|VmV3y5HrAkI
얼음들|악동뮤지션|sUCIzn0mRHc
싸운날|볼빨간사춘기|1ri7I32Auhg
나는 아픈 건 딱 질색이니까|(여자)아이들|4VBhJGzHcyc
12시 30분|비스트|8hWDAf3EGEo
천둥|FT아일랜드|_DIympjN8dA
남자의 첫사랑은 무덤까지 간다|FT아일랜드|wnSPT2enNhU
빗속에서|이문세|TrHazIgmuks
미지의 세계|조용필|Ntz4W3EJhqE
가을이 오면|이문세|wCJKpciyWgA
여름아 부탁해|인디고|-Un2J8eCwCI
사진을 보다가|바이브|cYdhmgFoCJo
사랑은 맛있다|휘성|nL8dfpEsIDY
술 한잔 해요|지아|R9gLvKpDvvg
코끝에 겨울|어반자카파|r6k1v40oneY
립스틱 짙게 바르고|임주리|GrY0Paydvdc
결혼을 할 거라면|쿨|tiJJiKQv16U
그녀의 웃음소리뿐|이문세|iH_X3E1qOKs
하늘만 허락한 사랑|엄정화|ZzHQsXWwEMY
난 행복해|이소라|XwYfa51CnqI
금지된 사랑|김경호|zkFyJ-KYFzY
감기|이기찬|R7U1pr26P1k
기억상실|거미|OITvIzqCYPA
사랑사랑 누가 말했나|남궁옥분|o662cxVL_Q8
사랑을 위하여|김종환|9d9_BF0RUe0
울고 싶어라|이남이|TmYi3r7SqyQ
끝이 없는 길|박인희|boKCmGLADTQ
모닥불|박인희|VSCOTA08e34
길가에 앉아서|김세환|pLWOv5tk1qs
사랑은 나비인가 봐|현철|HSyon6fxhaA
거짓말 거짓말 거짓말|이적|2TK0eL50EkA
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
