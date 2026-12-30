/* (12.25) 서식 과제: 14기 과제 서식(180일 계획표·원격연수 결과 보고서·정책 현장 탐방 계획서/결과보고서)을
   [과제] 탭에서 바로 쓰고, A4 쪽으로 나눠 보이고, PDF로 저장(인쇄 → PDF로 저장)한다.
   과제 '방식' = '서식:<서식ID>|<첫 줄 제목>|<머리 정보>' (뒤 두 칸은 비우면 서식 기본값).
   제출 글(글 칸) = JSON {f, v, d:{칸:글}, g:[{칸:글}], ph:[{cap}]} · 사진은 제출 파일(10장까지)로 올라감.
   글 칸에 '[사진N]' 한 줄을 넣으면 그 자리에 N번째 사진이 들어감(📷 사진 단추). 임시 저장은 서버(apiHwDraftSave)에 남음. */
(()=>{
const $=s=>document.querySelector(s);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MAXPH=10;
const PHRE=/^\s*\[사진(\d+)\]\s*$/;
/* (12.25 사용자 "비율 무시하고 정해진 만큼 들어가 이상") 사진은 제 비율 그대로, 크기·자리는 사진마다 고름. 연달아 넣은 사진은 폭이 맞으면 나란히 */
const SZ={s:{n:'작게',w:32,h:60},m:{n:'보통',w:48,h:95},l:{n:'크게',w:72,h:140},f:{n:'가득',w:100,h:215}},AL={l:'왼쪽',c:'가운데',r:'오른쪽'};
const phOpt=x=>({cap:(x&&x.cap)||'',w:x&&SZ[x.w]?x.w:'m',al:x&&AL[x.al]?x.al:'c'});
/* ---------- 서식 정의(14기 제출본 그대로: 칸 이름·순서·머리 띠 색) ---------- */
const PLAN_DOC={head:{band:'#e3dcef',title:['‘변화를 만드는 180일’','(180일 간의 계획)'],meta:'center'},cap:'자기개발 계획서',sty:'plan',
  f:[{k:'a',l:'자기진단 및 현재 상태'},{k:'b',l:'나의 변화 설정(예: 6개월 후 나의 모습)'},{k:'c',l:'실행(학습) 계획(목표별)'},{k:'d',l:'실행 장애요인 및 극복방안 정리'}]};
const VPLAN_DOC={head:{band:'#cdeee2',title:['경기교육 정책 현장 탐방 계획서'],meta:'who'},sty:'visit',
  f:[{k:'topic',l:'탐방 주제'},{k:'goal',l:'탐방 목적'},{k:'place',l:'탐방 대상 기관 및 장소(선정 이유)'},{k:'expl',l:'주요 탐구 내용'},{k:'eff',l:'기대효과'}]};
const VRES_DOC={head:{band:'#cdeee2',title:['경기교육 정책 현장 탐방 결과보고서'],meta:'who'},sty:'visit',
  f:[{k:'topic',l:'탐방 주제'},{k:'when',l:'탐방 장소 및 일시'},{k:'main',l:'주요 내용 및 사례'},{k:'apply',l:'향후 현업 적용 방안'},{k:'feel',l:'의견 및 느낀점(연수생별)'}],
  photos:'현장 탐방 증빙자료(사진, 자료 등)'};
/* (12.25 사용자 "13기 서식이나 그 이전 것도 봐봐 · 표 모양은 따르지 말고 내용만") 지난 기수 서식의 항목만 옮김. 출처는 각 줄 끝 */
const D_=(band,title,meta,f,x)=>Object.assign({head:{band,title:[].concat(title),meta},sty:'visit',f},x||{});
const TP=(t,band,meta,extra)=>[D_(band,t+' 계획서',meta,[].concat(extra||[],[{k:'topic',l:'탐방 주제'},{k:'goal',l:'탐방 목적'},{k:'place',l:'탐방 대상 기관 및 장소(선정 이유)'},{k:'date',l:'탐방 일시',one:1},{k:'expl',l:'주요 탐구 내용'},{k:'eff',l:'기대효과'}])),
  D_(band,t+' 결과보고서',meta,[].concat(extra||[],[{k:'topic',l:'탐방 주제'},{k:'when',l:'탐방 장소 및 일시'},{k:'mem',l:'탐방 참여자'},{k:'main',l:'주요 내용 및 사례'},{k:'apply',l:'향후 현업 적용 방안'},{k:'feel',l:'의견 및 느낀점(연수생별)'}]),{photos:'현장 탐방 증빙자료(사진, 자료 등)'})];
const CULT=[D_('#f7e3ee','문화예술체육 활동 계획서','who',[{k:'bun',l:'분임',one:1},{k:'why',l:'선정 이유(목적 및 필요성)'},{k:'sched',l:'일정(계획)',h:'차수 · 날짜와 시간 · 장소 · 활동 내용을 한 줄씩'},{k:'mem',l:'대상자(분임명, 연수번호, 성명)'}]),
  D_('#f7e3ee','문화예술체육 활동 결과보고서','who',[{k:'bun',l:'분임',one:1},{k:'res',l:'결과 및 효과'}],{photos:'사진(2장 이상)'})];
const SELF=[D_('#e3dcef','자기개발 계획서','center',[{k:'goal',l:'목표'},{k:'sched',l:'일정(계획)',h:'구분 · 날짜와 시간 · 내용 · 장소를 한 줄씩'},{k:'act',l:'실행(계획)'}]),
  D_('#e3dcef','자기개발 결과서','center',[{k:'res',l:'결과'},{k:'use',l:'향후 활용 계획'}],{photos:'사진(첨부 가능)'})];
const CHG=[D_('#e6efd9','‘나의 변화를 기획하다’ 계획서','center',[{k:'goal',l:'목표(연수과정)'},{k:'chg',l:'나의 변화 목표(예: 6개월 후 나의 모습)'},{k:'plan',l:'실행(학습) 계획(목표별)'},{k:'eval',l:'평가 계획'},{k:'next',l:'향후 계획'}]),
  D_('#e6efd9','‘나의 변화를 기획하다’ 결과보고서','center',[{k:'res',l:'결과'},{k:'use',l:'향후 활용 계획'}],{photos:'사진(첨부 가능)'})];
const VOL=[D_('#dcefe3','사회봉사활동 계획서','who',[{k:'topic',l:'봉사 주제'},{k:'goal',l:'봉사 목적'},{k:'when',l:'봉사 일시 및 장소(선정 이유)'},{k:'what',l:'봉사 대상 및 내용'},{k:'eff',l:'기대효과'}],{photos:'공익활동 이해하기·공익활동 이야기 수강 결과(증빙자료)'}),
  D_('#dcefe3','봉사활동 결과서','who',[{k:'topic',l:'봉사 주제'},{k:'rwhen',l:'봉사 일시 및 장소'},{k:'rwhat',l:'봉사 내용'},{k:'feel',l:'종합 소감'}],{photos:'봉사 결과 사진 및 증빙자료'})];
const RM=TP('직무로드맵 현장 탐방','#d9eef0','who'),LD=TP('찾아가는 리더십 분임별 활동','#e4e2f5','who',[{k:'bun',l:'분임',one:1}]);
const FORMS={
  plan180:{name:'180일 계획표',file:'180일계획표',docs:[PLAN_DOC],grp:'14기'},
  remote:{name:'원격연수 결과 보고서',file:'원격연수결과',grp:'14기',docs:[{head:{band:'#cdeee2',title:['내안의 힘 인문학','원격연수 결과 보고서'],meta:'period'},sty:'remote',
    group:{name:'강좌',f:[{k:'t',l:'수강한 강좌명:',one:1},{k:'s',l:'1. 강의주제 요약(2~3줄)'},{k:'i',l:'2. 인상깊은 내용'},{k:'f',l:'3. 나의 생각과 느낀점'}]}}]},
  visitplan:{name:'정책 현장 탐방 계획서',file:'현장탐방계획서',docs:[VPLAN_DOC],grp:'14기'},
  visitres:{name:'정책 현장 탐방 결과보고서',file:'현장탐방결과보고서',docs:[VRES_DOC],grp:'14기'},
  visit:{name:'정책 현장 탐방 계획서+결과보고서',file:'경기교육정책',docs:[VPLAN_DOC,VRES_DOC],grp:'14기'},
  volplan:{name:'사회봉사활동 계획서',file:'봉사활동계획서',docs:[VOL[0]],grp:'14기'},                       /* 14기 행정연수부-3449 */
  volres:{name:'봉사활동 결과서',file:'봉사활동결과서',docs:[VOL[1]],grp:'14기'},                           /* 2025 하반기 -3632 자율기획봉사 결과서 */
  roadmap:{name:'직무로드맵 현장 탐방 계획서+결과보고서',file:'직무로드맵탐방',docs:RM,grp:'13기'},            /* 13기 -321 */
  leader:{name:'찾아가는 리더십 분임별 계획서+결과보고서',file:'찾아가는리더십',docs:LD,grp:'13기'},            /* 13기 -454 */
  change:{name:'나의 변화를 기획하다 계획서+결과보고서',file:'나의변화기획',docs:CHG,grp:'이전 기수'},          /* 2025 하반기 -1867 */
  growth:{name:'나의 성장일기',file:'성장일기',grp:'이전 기수',docs:[D_('#fde8d8','나의 [연수] 성장일기','center',[   /* 2023 -2556 */
    {k:'p1',l:'Part Ⅰ  한줄 키워드: 나에게 이번 미래인재 성장과정이란?',h:'예: 나를 온전히 마주한 시간'},{k:'p2',l:'Part Ⅱ  ~ING: 과정을 통해 변화한 점(역량의 변화, 내면의 변화 등)',h:'에세이·편지·보고서 등 형식 제한 없음'},
    {k:'p3',l:'Part Ⅲ  나에게, 그리고 나를 닮은(닮고 싶은) 너에게: 연수를 마무리하며 나와 동기들에게 전하고 싶은 말'},{k:'p4',l:'Part Ⅳ  To Do: 앞으로의 계획, 역량 활용 방안'}])]},
  local:{name:'지역연계 활동 결과보고서',file:'지역연계활동',grp:'이전 기수',docs:[D_('#dfe9f7','지역연계 활동 결과보고서','who',[   /* 2023 -2556 */
    {k:'bun',l:'분임',one:1},{k:'place',l:'방문 장소(정책 현장)'},{k:'who2',l:'만난 사람'},{k:'res',l:'방문 결과(보고, 듣고, 느낀 점)'},{k:'prop',l:'정책 제언'}])]},
  cult:{name:'문화예술체육 활동 계획서+결과보고서',file:'문화예술체육',docs:CULT,grp:'이전 기수'},             /* 2023 -1103 */
  selfdev:{name:'자기개발 계획서+결과서',file:'자기개발',docs:SELF,grp:'이전 기수'},                        /* 2023 -1103 */
  design:{name:'디자인씽킹 과제 기획서',file:'디자인씽킹기획서',grp:'이전 기수',docs:[D_('#fff0c9','디자인씽킹 과제 기획서','who',[   /* 2024 하반기 -2568 */
    {k:'name',l:'과제명',one:1},{k:'team',l:'팀원',one:1},{k:'bg',l:'Ⅰ. 배경 및 목적(선정 배경과 목적, 문제 해결 필요성, 관련 현황)'},{k:'cust',l:'Ⅱ. 목표 고객(페르소나, 불편함 Pain point, 요구 Needs)'},
    {k:'prob',l:'Ⅲ. 문제 정의(문제 해결의 범위, 개선 방향)'},{k:'idea',l:'Ⅳ. 주요 아이디어(아이디어명, 핵심 기능, 구성·실행계획·필요 자원, 프로토타입 스케치)'},{k:'eff',l:'Ⅴ. 기대 효과(정성·정량, 장·단기)'}])]},
  book:{name:'독후록',file:'독후록',grp:'이전 기수',docs:[D_('#efe6da','독후록','center',[   /* 2024 하반기 -1887 */
    {k:'title',l:'책 제목',one:1},{k:'period',l:'읽은 기간',one:1},{k:'author',l:'작가(옮긴이)',one:1},{k:'pub',l:'출판사',one:1},{k:'field',l:'독서 분야',one:1},
    {k:'sum',l:'책의 주제와 내용 간략 정리'},{k:'apply',l:'책을 내 삶에 적용한다면, 또는 읽고 느낀 점'},{k:'quote',l:'가장 인상 깊었던 구절(필사)'}])]}
};
const normDoc=d=>{d=d&&typeof d==='object'?d:{};const hd=d.head||{};const F=a=>(Array.isArray(a)?a:[]).filter(f=>f&&f.k&&f.l).map(f=>({k:String(f.k).slice(0,20),l:String(f.l).slice(0,200),h:f.h?String(f.h).slice(0,200):undefined,one:f.one?1:undefined}));
  const o={head:{band:/^#[0-9a-f]{6}$/i.test(hd.band||'')?hd.band:'#e3e7f0',title:(Array.isArray(hd.title)?hd.title:[String(hd.title||'')]).map(x=>String(x).slice(0,80)).slice(0,3),meta:['center','who','period'].includes(hd.meta)?hd.meta:'center'},sty:['plan','visit','remote'].includes(d.sty)?d.sty:'visit'};
  if(d.cap)o.cap=String(d.cap).slice(0,60);if(d.group&&typeof d.group==='object')o.group={name:String(d.group.name||'강좌').slice(0,20),f:F(d.group.f)};else o.f=F(d.f);if(d.photos)o.photos=String(d.photos).slice(0,80);return o};
/* 방식 = '서식:<id>|<첫 줄 제목>|<머리 정보>' + (과제마다 고친 서식이면) '#{"d":[문서…],"at":붙임 파일,"ph":사진 넣기 0|1}' */
const parseHow=how=>{how=String(how||'');const hi=how.indexOf('#'),hd=hi<0?how:how.slice(0,hi);const m=/^서식:([a-z0-9]+)(?:\|([^|]*))?(?:\|(.*))?$/.exec(hd);if(!m||!FORMS[m[1]])return null;
  let form=FORMS[m[1]],custom=null,at=null,ph=null;if(hi>=0){try{const o=JSON.parse(how.slice(hi+1));if(o&&Array.isArray(o.d)&&o.d.length){custom=o.d.map(normDoc);form=Object.assign({},form,{docs:custom})}
    if(o&&o.at&&typeof o.at==='object')at={l:String(o.at.l||'붙임 파일').slice(0,40),n:Math.min(5,Math.max(1,+o.at.n||1))};if(o&&(o.ph===0||o.ph===1))ph=o.ph}catch(e){}}
  return{id:m[1],form,t1:custom?'':(m[2]||'').trim(),info:(m[3]||'').trim(),custom,at,ph}};
/* (12.29 사용자 "사진 넣는 것도 관리자가 넣 뺏, 지금 과제는 필요 없어 헷갈려") 정한 게 없으면 원래 사진(증빙) 쪽이 있는 서식만 켬 */
const phOn=p=>p.ph!=null?!!p.ph:p.form.docs.some(d=>d.photos);
const isForm=how=>!!parseHow(how);
const howLabel=how=>{const p=parseHow(how);return p?'서식 · '+p.form.name+(phOn(p)?' + 사진':'')+(p.at?' + '+p.at.l+' 파일':''):how};
const parseData=t=>{try{const o=JSON.parse(t||'');return o&&o.f?o:null}catch(e){return null}};
const genTitle=g=>{const n=String(g||'').replace(/\D/g,'');return n?`제${n}기 6급 미래인재 성장과정`:'6급 미래인재 성장과정'};
const docsOf=p=>p.form.docs.map((d,i)=>i===0&&p.t1?Object.assign({},d,{head:Object.assign({},d.head,{title:[p.t1].concat(d.head.title.slice(1))})}):d);

/* ---------- A4 쪽 만들기 ---------- */
const CSS=`
.hwf-a4{width:210mm;height:297mm;background:#fff;color:#111;box-sizing:border-box;padding:22mm 19mm 18mm;font-family:"Pretendard Variable",Pretendard,"Malgun Gothic",sans-serif;font-size:11.5pt;line-height:1.62;overflow:hidden;position:relative;word-break:keep-all;overflow-wrap:anywhere}
.hwf-a4 *{box-sizing:border-box}
.hwf-hd{border-top:1.6pt solid #222;border-bottom:1.6pt solid #222;margin-bottom:5mm}
.hwf-hd .bd{padding:2.2mm 3mm 3mm;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.hwf-hd .org{font-size:9.5pt;font-weight:700}
.hwf-hd .tt{text-align:center;font-size:15.5pt;font-weight:800;line-height:1.35;margin:1.5mm 0 .5mm}
.hwf-hd .mt{border-top:.6pt solid #555;padding:2mm 3mm;font-size:10pt;font-weight:700;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.hwf-hd .mt.c{display:flex;justify-content:center;gap:16mm}
.hwf-hd .mt.p{display:flex;gap:10mm}
.hwf-cap{font-size:12.5pt;font-weight:800;border-bottom:.6pt solid #555;padding:0 0 1.5mm;margin:0 0 3mm}
.hwf-lb{font-weight:700;margin:3.2mm 0 1.4mm}
.hwf-ln{white-space:pre-wrap;min-height:1.62em}
.hwf-ln.h{padding-left:1.1em;text-indent:-1.1em}
.hwf-gap{height:1.2mm}
.hwf-ln.o{font-weight:700;margin:3.2mm 0 1.4mm;padding-left:0!important}
.s-plan .hwf-lb{font-size:10.5pt}.s-plan .hwf-ln{font-weight:700;font-size:11pt}
.s-visit .hwf-lb{font-size:12pt;margin-top:4.6mm}.s-visit .hwf-ln{padding-left:1.4em}.s-visit .hwf-ln.h{padding-left:2.5em;text-indent:-1.1em}
.s-remote .hwf-lb{font-weight:400;border-top:.6pt solid #444;padding-top:1.6mm;margin:3mm 0 4mm}
.s-remote .hwf-lb.t{border:0;padding:0;margin:0 0 1mm;font-weight:700;font-size:12pt}
.s-remote .hwf-ln.t{color:#1a3fd0;font-weight:700;font-size:12pt;padding-left:1.3em;padding-bottom:3mm}
.hwf-end{border-top:1.2pt solid #222;margin-top:3mm}
.hwf-ph{display:grid;grid-template-columns:1fr 1fr;gap:4mm;margin-top:2mm}
.hwf-ph{align-items:end}.hwf-ph figure{margin:0;text-align:center;font-size:9.5pt}.hwf-ph img{display:block;margin:0 auto;width:auto;height:auto;max-width:100%;max-height:85mm}
.hwf-ph figcaption{margin-top:1mm}
.hwf-im{display:flex;gap:3mm;align-items:flex-end;margin:2mm 0 3mm;font-size:9.5pt;font-weight:400;text-indent:0}.hwf-im.a-c{justify-content:center}.hwf-im.a-r{justify-content:flex-end}
.hwf-im figure{margin:0;text-align:center;flex:0 0 auto}.hwf-im img{display:block;margin:0 auto;width:auto;height:auto;max-width:100%}.hwf-im figcaption{margin-top:1mm;color:#444}
.hwf-lbr{display:flex;align-items:flex-end;gap:8px}.hwf-lbr label{flex:1}.hwf-lbr .mini{margin-bottom:4px;white-space:nowrap}
.hwf-phl .tg{font-size:.85rem;color:var(--mut,#667);margin-bottom:4px}
.hwf-pno{position:absolute;bottom:8mm;left:0;right:0;text-align:center;font-size:9pt;color:#777}
.hwf-meas{position:fixed;left:-10000px;top:0;visibility:hidden;pointer-events:none}
/* 쓰기 창 */
#sheet .page.hwf-wide{max-width:1320px}
.hwf-ed{margin-top:12px}.hwf-ed.pvoff .hwf-pv{display:none}.hwf-ed.pvon .hwf-in{display:none}
.hwf-in label{display:block;font-weight:700;margin:14px 0 4px}.hwf-in textarea.in{min-height:96px}.hwf-in input.in{width:100%}
.hwf-in .grp{border:1px solid var(--line);border-radius:10px;padding:4px 12px 12px;margin-top:12px}
.hwf-in .grp h4{display:flex;align-items:center;gap:8px;margin:10px 0 0}.hwf-in .grp h4 span{flex:1}
.hwf-in .dochd{margin:18px 0 0;font-size:1.02rem;border-bottom:2px solid var(--line);padding-bottom:4px}
.hwf-phl{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin-top:6px}
.hwf-phl>div{border:1px solid var(--line);border-radius:8px;padding:6px}.hwf-phl img{width:100%;height:96px;object-fit:contain;background:#f3f4f7;border-radius:5px;display:block}
.hwf-w{display:block;padding:14px 8px;text-align:center;color:#667;background:#f3f4f7;border-radius:5px;font-size:.92rem;text-indent:0}.hwf-w button{margin-top:6px}
.hwf-phl input{width:100%;margin-top:6px}.hwf-phl>div>button{margin-top:6px;width:100%}
.hwf-pv{background:#d9dce3;border-radius:10px;padding:12px}
.hwf-pv .pg{margin:0 auto 12px;box-shadow:0 1px 4px rgba(0,0,0,.25);overflow:hidden}
.hwf-pv .pg>.hwf-a4{transform-origin:0 0}
.hwf-bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:10px}.hwf-bar .sp{flex:1}.hwf-bar .b2.mini{font-size:.9rem;padding:6px 12px}
.hwf-back{display:inline-block;border:0;background:none;padding:4px 0;margin:0 0 4px;font:inherit;font-weight:700;color:var(--ink,#14213d);cursor:pointer}.hwf-back:hover{text-decoration:underline}
.hwf-foot{position:sticky;bottom:0;z-index:5;display:flex;gap:10px;align-items:center;justify-content:flex-end;background:var(--paper,#f3f4f7);border-top:1px solid var(--line,#dde1ea);padding:10px 0 calc(10px + env(safe-area-inset-bottom));margin-top:14px}
.hwf-foot .b2,.hwf-foot .btn{min-width:140px;min-height:46px;margin:0;font-size:1rem;width:auto}.hwf-foot #hwfDs{margin-right:auto}
.hwf-bar .btn{width:auto;min-height:44px;font-size:1rem;padding:8px 18px;margin:0}
@media (max-width:900px){.hwf-foot{gap:8px}.hwf-foot #hwfDs{display:none}.hwf-foot .b2,.hwf-foot .btn{flex:1;min-width:0}}
.hwf-note{font-size:.85rem;color:var(--muted)}.hwf-tip{margin:8px 0 0}
.hwf-desc{margin:8px 0 0;border:1px solid var(--line);border-radius:8px;padding:8px 12px;background:var(--card,#fff)}.hwf-desc summary{cursor:pointer;font-weight:700}.hwf-desc .desc{margin:8px 0 2px}
/* PC 서식 안 쓰기 */
.hwf-ed.pc .hwf-in{background:#d9dce3;border-radius:10px;padding:16px 0}
.hwf-paper{height:auto!important;min-height:297mm;overflow:visible!important;margin:0 auto 16px;box-shadow:0 1px 4px rgba(0,0,0,.25)}
.hwf-fe{position:relative;outline:none;white-space:pre-wrap;min-height:4.9em;border-radius:3px;margin:0 -4px;padding:0 4px;cursor:text}
.hwf-at{margin:10px 0;background:#fff;border:1px solid var(--line,#dde1ea);border-radius:10px;padding:12px 14px}.hwf-ath{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap}.hwf-atl{list-style:none;margin:8px 0;padding:0}.hwf-atl li{display:flex;gap:8px;align-items:center;padding:4px 0;border-bottom:1px solid #eef0f4}.hwf-atl .nm{flex:1;min-width:0;overflow-wrap:anywhere}
.hwf-fe.one{min-height:1.62em}.hwf-fe.il{display:inline-block;min-width:60mm;margin:0;padding:0 3px;font-weight:700}
.hwf-fe:hover{background:#f4f6fb}.hwf-fe:focus{background:#eef2fd;box-shadow:inset 0 0 0 1px #b9c6ee}
.hwf-fe.empty::before{content:attr(data-ph);color:#a3a9b8;font-weight:400;position:absolute;left:4px;top:0;pointer-events:none}
.hwf-fe>div{min-height:1.62em}.hwf-fe>div.h{padding-left:1.1em;text-indent:-1.1em}
.s-visit .hwf-fe:not(.one):not(.il){padding-left:calc(1.4em + 4px)}.s-visit .hwf-fe>div.h{padding-left:1.1em;text-indent:-1.1em}
.s-plan .hwf-fe>div{font-weight:700;font-size:11pt}
.s-remote .hwf-fe.one{color:#1a3fd0;font-weight:700;font-size:12pt;padding-left:calc(1.3em + 4px);margin-bottom:3mm}
.hwf-fig{position:relative;white-space:normal;margin:2mm 0 3mm;text-indent:0;cursor:pointer;user-select:none}.hwf-fig.il{display:inline-block;vertical-align:bottom}
.hwf-fig figure{margin:0;text-align:center;font-size:9.5pt}.hwf-fig img{display:block;margin:0 auto;width:auto;height:auto;max-width:100%}.hwf-fig figcaption{margin-top:1mm;color:#444}
.hwf-fig.sel figure{outline:2px solid #3b5bdb;outline-offset:2px}
.hwf-ftb{display:none;flex-wrap:wrap;gap:6px;align-items:center;position:absolute;left:50%;top:4px;transform:translateX(-50%);z-index:3;background:#14213d;color:#fff;border-radius:8px;padding:6px 8px;font:13px/1.2 Pretendard,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.3);width:max-content;max-width:180mm}
.hwf-fig.sel .hwf-ftb{display:flex}
.hwf-ftb .g{display:inline-flex;border:1px solid rgba(255,255,255,.35);border-radius:6px;overflow:hidden}
.hwf-ftb button{border:0;background:none;color:inherit;font:inherit;padding:4px 8px;cursor:pointer}.hwf-ftb .g button+button{border-left:1px solid rgba(255,255,255,.25)}
.hwf-ftb button.on{background:#f2cf5b;color:#14213d;font-weight:700}.hwf-ftb button.x{background:#c0392b;border-radius:6px}
.hwf-ftb input{font:inherit;padding:4px 6px;border-radius:5px;border:0;width:140px}
.hwf-ftb.m{display:flex;position:static;transform:none;width:auto;background:none;color:inherit;box-shadow:none;padding:6px 0 0;max-width:none;font-size:13px}.hwf-ftb.m .g{border-color:var(--line)}.hwf-ftb.m .g button+button{border-left-color:var(--line)}
.hwf-gp{border-top:1px dashed #c9cdd6;padding-top:2mm;margin-top:3mm}.hwf-gh{display:flex;align-items:center;gap:8px;font:12px Pretendard,sans-serif;color:#7a8090;margin-bottom:1mm}.hwf-gh span{flex:1}
.hwf-evl{display:grid;grid-template-columns:1fr 1fr;gap:4mm;margin:2mm 0}.hwf-ev{text-align:center;font-size:9.5pt}.hwf-ev img{display:block;margin:0 auto 1mm;max-width:100%;max-height:85mm}.hwf-ev input{width:70%;font:inherit;border:1px solid #d4d7de;border-radius:4px;padding:2px 4px;text-align:center}
.hwf-paper .b2{font-family:Pretendard,sans-serif}
@media (max-width:900px){.hwf-bar #hwfPb{display:none}.hwf-phl{grid-template-columns:minmax(0,1fr)}.hwf-phl>div{min-width:0}.hwf-phl img{height:150px}.hwf-ftb.m{gap:6px}.hwf-ftb.m button{padding:8px 12px;font-size:15px}}
#hwfPrint{display:none}
@media print{
  @page{size:A4;margin:0}
  html,body{background:#fff!important}
  body.hwf-printing>*:not(#hwfPrint){display:none!important}
  body.hwf-printing #hwfPrint{display:block}
  #hwfPrint .hwf-a4{break-after:page;page-break-after:always}
  #hwfPrint .hwf-a4:last-child{break-after:auto;page-break-after:auto}
}`;
const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);

function headEl(doc,meta,gen){
  const h=doc.head,d=document.createElement('div');d.className='hwf-hd';
  let mt='';
  if(h.meta==='center')mt=`<div class="mt c" style="background:${h.band}"><span>연수번호: ${E(meta.no)}</span><span>이름: ${E(meta.name)}</span></div>`;
  else if(h.meta==='period')mt=`<div class="mt p" style="background:${h.band}">${meta.info?`<span>${E(meta.info)}</span>`:''}<span>연수번호 : ${E(meta.no)}</span><span>이름 : ${E(meta.name)}</span></div>`;
  else mt=`<div class="mt" style="background:${h.band}">참석자(번호, 이름): ${E(meta.who)}</div>`;
  d.innerHTML=`<div class="bd" style="background:${h.band}"><div class="org">${E(genTitle(gen))}</div><div class="tt">${h.title.map(E).join('<br>')}</div></div>${mt}`;
  return d;
}
/* 글 칸 → 줄 블록들(빈 줄은 작은 간격, '- '·'• '·'○ ' 로 시작하면 내어쓰기) */
function lineBlocks(txt,extra,photos){
  const out=[];String(txt||'').replace(/\r/g,'').split('\n').forEach(s=>{
    if(!s.trim()){out.push({t:'gap'});return}
    const pm=PHRE.exec(s);if(pm&&photos){const x=photos[+pm[1]-1];if(x){{const L=out[out.length-1],w=SZ[phOpt(x).w].w;
      if(L&&L.t==='im'&&L.sum+w<=100){L.L.push(x);L.sum+=w}else out.push({t:'im',L:[x],sum:w})}return}}
    out.push({t:'ln',s,h:/^\s*[-•·○◦▪※]\s/.test(s),c:extra})});
  while(out.length&&out[out.length-1].t==='gap')out.pop();
  return out;
}
/* 서식+자료 → 쪽마다 들어갈 블록 목록(문서 단위) */
const refsOf=data=>{const R=new Set(),sc=v=>String(v||'').split('\n').forEach(s=>{const m=PHRE.exec(s);if(m)R.add(+m[1]-1)});
  Object.values(data.d||{}).forEach(sc);(data.g||[]).forEach(g=>Object.values(g||{}).forEach(sc));return R};
function buildDocs(p,data,photos){
  const D=data.d||{},G=data.g&&data.g.length?data.g:[{}],out=[];photos=photos||[];
  const refs=refsOf(data),rest=photos.filter((x,i)=>!refs.has(i)),docs=docsOf(p),hasPh=docs.some(d=>d.photos);
  docs.forEach((doc,di)=>{
    if(doc.group){G.forEach(g=>{const B=[];doc.group.f.forEach(f=>{
        if(f.one){B.push({t:'lb',s:f.l,c:'t',keep:1});B.push({t:'ln',s:(g[f.k]||'').trim()||' ',c:'t'});return}
        B.push({t:'lb',s:f.l,keep:1});lineBlocks(g[f.k],'',photos).forEach(x=>B.push(x));B.push({t:'gap'})});
      B.push({t:'end'});out.push({doc,B})});
      if(!hasPh&&di===docs.length-1&&rest.length)out.push({doc,B:[{t:'lb',s:'첨부 사진',keep:1},{t:'ph',L:rest},{t:'end'}]});return}
    const B=[];if(doc.cap)B.push({t:'cap',s:'❑ '+doc.cap});
    doc.f.forEach(f=>{if(f.one){B.push({t:'ln',s:'▢ '+f.l+'  '+String(D[f.k]||'').trim(),c:'o'});return}B.push({t:'lb',s:'▢ '+f.l,keep:1});lineBlocks(D[f.k],'',photos).forEach(x=>B.push(x));B.push({t:'gap'})});
    B.push({t:'end'});out.push({doc,B});
    if(doc.photos&&rest.length){out.push({doc,B:[{t:'lb',s:'▢ '+doc.photos,keep:1},{t:'ph',L:rest},{t:'end'}]})}
    else if(!hasPh&&di===docs.length-1&&rest.length)out.push({doc,B:[{t:'lb',s:'▢ 첨부 사진',keep:1},{t:'ph',L:rest},{t:'end'}]});
  });
  return out;
}
/* 아직 못 받은 사진은 말없이 빼지 않고 자리에 까닭을 적음(12.30) */
const imgEl=x=>{if(x.src){const im=document.createElement('img');im.src=x.src;return im}const d=document.createElement('div');d.className='hwf-w';d.textContent=x.wait?'사진 불러오는 중…':'사진을 불러오지 못했어요';return d};
function blockEl(b){
  const d=document.createElement('div');
  if(b.t==='gap'){d.className='hwf-gap';return d}
  if(b.t==='end'){d.className='hwf-end';return d}
  if(b.t==='cap'){d.className='hwf-cap';d.textContent=b.s;return d}
  if(b.t==='lb'){d.className='hwf-lb'+(b.c?' '+b.c:'');d.textContent=b.s;return d}
  if(b.t==='im'){d.className='hwf-im a-'+phOpt(b.L[0]).al;b.L.forEach(x=>{const z=SZ[phOpt(x).w],f=document.createElement('figure');f.style.width=(b.L.length>1?z.w-3:z.w)+'%';
    const im=imgEl(x);im.style.maxHeight=z.h+'mm';f.appendChild(im);if(x.cap){const c=document.createElement('figcaption');c.textContent=x.cap;f.appendChild(c)}d.appendChild(f)});return d}
  if(b.t==='ph'){d.className='hwf-ph';b.L.forEach(x=>{const f=document.createElement('figure');f.appendChild(imgEl(x));const c=document.createElement('figcaption');c.textContent=x.cap||'';f.appendChild(c);d.appendChild(f)});return d}
  d.className='hwf-ln'+(b.h?' h':'')+(b.c?' '+b.c:'');d.textContent=b.s;return d;
}
/* 블록을 A4 쪽에 차례로 붓고 넘치면 다음 쪽(머리 띠 되풀이). 긴 줄은 글자 단위로 잘라 넘김 */
function paginate(p,data,meta,photos){
  const meas=document.createElement('div');meas.className='hwf-meas';document.body.appendChild(meas);
  const pages=[];let page,body;
  const newPage=doc=>{page=document.createElement('div');page.className='hwf-a4 s-'+doc.sty;page.appendChild(headEl(doc,meta,meta.gen));
    body=document.createElement('div');page.appendChild(body);meas.appendChild(page);pages.push(page)};
  const over=()=>page.scrollHeight>page.clientHeight+1;
  buildDocs(p,data,photos).forEach(({doc,B})=>{
    newPage(doc);
    for(let i=0;i<B.length;i++){const b=B[i];
      if(b.t==='gap'&&!body.childNodes.length)continue;
      let el=blockEl(b);body.appendChild(el);
      if(b.keep&&B[i+1]&&B[i+1].t==='ln'){ /* 제목 칸은 다음 줄 첫 줄과 같이 */
        const nx=blockEl(Object.assign({},B[i+1],{s:B[i+1].s.slice(0,8)}));body.appendChild(nx);const o=over();body.removeChild(nx);
        if(o&&body.childNodes.length>1){body.removeChild(el);newPage(doc);body.appendChild(el)}continue}
      if(!over())continue;
      if(b.t==='gap'||b.t==='end'){body.removeChild(el);if(b.t==='end'){newPage(doc);body.appendChild(el)}continue}
      if(b.t!=='ln'||body.childNodes.length===1&&b.t!=='ln'){body.removeChild(el);newPage(doc);body.appendChild(blockEl(b));continue}
      /* 긴 줄 자르기 */
      let rest=b.s,first=true;
      while(true){
        el.textContent=rest;if(!over())break;
        let lo=0,hi=rest.length;while(lo<hi){const m=(lo+hi+1)>>1;el.textContent=rest.slice(0,m);if(over())hi=m-1;else lo=m}
        let cut=lo;const sp=rest.lastIndexOf(' ',cut);if(sp>cut-16&&sp>0)cut=sp;
        if(cut<=0){body.removeChild(el);newPage(doc);el=blockEl(Object.assign({},b,{s:rest,h:first?b.h:false}));body.appendChild(el);if(!over())break;continue}
        el.textContent=rest.slice(0,cut);rest=rest.slice(cut).replace(/^ /,'');first=false;
        newPage(doc);el=blockEl(Object.assign({},b,{s:rest,h:false}));
        if(b.h){el.className+=' h';el.style.textIndent='0'}
        body.appendChild(el);
      }
    }
  });
  pages.forEach((pg,i)=>{if(pages.length>1){const n=document.createElement('div');n.className='hwf-pno';n.textContent=`- ${i+1} -`;pg.appendChild(n)}});
  pages.forEach(pg=>meas.removeChild(pg));meas.remove();
  return pages;
}
/* 미리보기 칸에 쪽을 줄여서 */
function showPages(box,pages){
  box.innerHTML='';const W=box.clientWidth-24||600,PX=210*96/25.4,sc=Math.min(1,W/PX);
  pages.forEach(pg=>{const w=document.createElement('div');w.className='pg';w.style.width=PX*sc+'px';w.style.height=297*96/25.4*sc+'px';pg.style.transform=`scale(${sc})`;w.appendChild(pg);box.appendChild(w)});
}
/* 인쇄(→ PDF로 저장). 문서 제목 = 저장될 파일 이름
   (12.30) 아이폰·아이패드: 홈 화면 앱에서는 인쇄 창이 안 열리고, 사파리에서도 미리보기가 만들어지기 전에 쪽이 지워져 빈 종이가 나옴 → PDF 파일을 바로 만들어 '파일에 저장' 창으로 */
function printPages(pages,name){
  if(YSave.ios){YSave.pdf(pages,name||'과제').catch(e=>toast(e.message||'PDF를 만들지 못했어요. 잠시 뒤에 다시 해 주세요.',4000));return}
  let P=$('#hwfPrint');if(!P){P=document.createElement('div');P.id='hwfPrint';document.body.appendChild(P)}
  P.innerHTML='';pages.forEach(pg=>{const c=pg.cloneNode(true);c.style.transform='';P.appendChild(c)});
  const t0=document.title;if(name)document.title=name;document.body.classList.add('hwf-printing');
  const done=()=>{document.body.classList.remove('hwf-printing');document.title=t0;P.innerHTML='';window.removeEventListener('afterprint',done)};
  window.addEventListener('afterprint',done);
  const imgs=[...P.querySelectorAll('img')].map(im=>im.complete?0:new Promise(r=>{im.onload=im.onerror=r}));
  Promise.all(imgs).then(()=>setTimeout(()=>{window.print();setTimeout(()=>{if(!matchMedia('print').matches)done()},1500)},60));
}
const fileName=(p,meta)=>{const d=new Date(),ym=d.getFullYear()+String(d.getMonth()+1).padStart(2,'0');return [ym,String(meta.no||'').padStart(2,'0'),meta.name,p.form.file].filter(Boolean).join('_')};

/* ---------- 사진: 줄여서(긴 변 1600px JPEG) ---------- */
const shrink=f=>new Promise((res,rej)=>{const u=URL.createObjectURL(f),im=new Image();im.onload=()=>{const k=Math.min(1,1600/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',.82))};im.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('사진을 열 수 없어요: '+f.name))};im.src=u});
/* 서버에 있는 사진 받기: 세 장씩 같이, 안 되면 한 번 더. 그래도 안 되면 bad(빠진 것을 화면에 알림) */
async function fetchPhotos(hwId,L,each,alive){let i=0;const get=each?apiBg:api;/* 쓰기 창은 자리마다 '불러오는 중'이 보이므로 화면을 잠그지 않음 */L.forEach(x=>{x.wait=1;x.bad=0});
  await Promise.all([0,1,2].map(async()=>{while(i<L.length&&(!alive||alive())){const x=L[i++];
    for(let n=0;n<2&&!x.src;n++)try{const r=await get('apiHwImg',hwId,x.k);x.src='data:'+(r.mime||'image/jpeg')+';base64,'+r.b64}catch(e){if(!n)await new Promise(r=>setTimeout(r,700))}
    x.wait=0;x.bad=x.src?0:1;if(each)each(x)}}))}
async function loadPhotos(hwId,data,keys){
  const L=(data&&data.ph||[]).slice(0,MAXPH).map((c,i)=>Object.assign(phOpt(c),{src:'',k:keys&&keys[i]?keys[i]:i}));
  await fetchPhotos(hwId,L);return L;
}

/* ---------- 연수생: 쓰기 창 ---------- */
/* (12.30) 한 기기를 둘이 쓰면 앞사람이 쓰던 글이 보이던 것: 계정마다 따로 둠. 옛 이름으로 남은 것은 이어받고 지움 */
const draftOld=id=>'hwf_draft_'+id,draftKey=id=>draftOld(id)+'_'+(ME&&ME.email||'');
const draftDel=id=>{LSd.del(draftKey(id));LSd.del(draftOld(id))};
const LSd={get:k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del:k=>{try{localStorage.removeItem(k)}catch(e){}}};
async function open(h){
  const p=parseHow(h.how);if(!p)return false;const PHO=phOn(p); /* 사진 넣기 켠 과제인지 */
  const m=h.mine,sub=m&&parseData(m.text),dr=LSd.get(draftKey(h.id))||LSd.get(draftOld(h.id)),sd=h.draft&&parseData(h.draft.text)?h.draft:null;
  /* 가장 최근 것: 낸 글 / 서버 임시본 / 이 기기에 쓰던 것 */
  const C=[];if(sub)C.push({k:'s',at:m.at||'',data:sub});if(sd)C.push({k:'d',at:sd.at||'',data:parseData(sd.text)});if(dr&&dr.data)C.push({k:'l',at:dr.at||'',data:dr.data,phs:dr.phs});
  /* 서버는 제출하면 임시본을 지우므로 임시본이 있으면 낸 글보다 늘 새것 */
  const rk={l:0,d:1,s:2};C.sort((a,b)=>a.k==='s'&&b.k==='d'?1:a.k==='d'&&b.k==='s'?-1:a.at<b.at?1:a.at>b.at?-1:rk[a.k]-rk[b.k]);
  const best=C[0]||null;
  let data=best?JSON.parse(JSON.stringify(best.data)):{f:p.id,v:1,d:{},g:[{}],ph:[]};
  data.d=data.d||{};data.g=data.g&&data.g.length?data.g:[{}];
  /* 지금 사진이 어디 것과 같은지: 's' 낸 사진, 'd' 임시 저장한 사진, null 새로 바뀜 */
  let phSrc=!best?null:best.k==='l'?(best.phs||(sd&&sd.n?'d':sub?'s':null)):best.k;
  if(phSrc==='d'&&!(sd&&sd.n))phSrc=sub?'s':null;if(phSrc==='s'&&!sub)phSrc=null;
  const phCaps=(data.ph||[]).slice(),srcN=phSrc==='d'?Math.min(sd.n,phCaps.length):phSrc==='s'?(sub.ph||[]).length:0;
  const S=ME.st||{},meta={gen:S.gen||(typeof HOME!=='undefined'&&HOME&&HOME.gen)||h.gen,no:S.no||'○',name:S.name||'○○○',info:p.info};
  if(data.d.who==null)data.d.who=S.no?`${S.no}번 ${S.name}`:'';
  meta.who=data.d.who;
  /* (12.30) 앞서 올린 사진은 자리(설명·크기)부터 잡아 두고 뒤에서 받음 → 받는 동안 고치거나 닫거나 내도 사진이 빠지지 않음.
     k = 서버에서 받을 번호('d0' 임시본, 0 낸 것), 없으면 이 화면에서 새로 넣은 것 */
  let photos,lostPh=0,lostAt=0;const dPh=sd?(parseData(sd.text).ph||[]).length:0,okK=k=>typeof k==='string'?+k.slice(1)<dPh:typeof k==='number'&&!!sub&&k<(sub.ph||[]).length;
  const own=best&&best.k==='l'&&Array.isArray(dr.ks); /* 이 기기에 쓰던 것: 빼거나 순서가 바뀐 것까지 그대로 */
  if(own){photos=dr.ks.map((k,i)=>Object.assign(phOpt(phCaps[i]),{src:'',k:k==null?undefined:k}));phSrc=dr.phs==='d'&&sd||dr.phs==='s'&&sub?dr.phs:null}
  else photos=Array.from({length:srcN},(_,i)=>Object.assign(phOpt(phCaps[i]),{src:'',k:phSrc==='d'?'d'+i:i}));
  /* (12.25 사용자 "결과보고서 내고 업로드도 한 창에서") 붙임 파일: 사진 뒤에 같이 올라감. 서버 파일 = 사진들 + 붙임 파일들 */
  let atts=[];
  if(p.at&&phSrc){const src=phSrc==='d'?parseData(sd.text):sub,o=(src&&src.ph||[]).length;(src&&src.at||[]).forEach((a,j)=>atts.push({name:String(a.name||'파일'),mime:a.mime||'',key:phSrc==='d'?'d'+(o+j):o+j}))}
  if(p.at&&own&&!phSrc)(data.at||[]).forEach((a,j)=>{const k=(dr.as||[])[j];if(k==null||(typeof k==='string'?!sd||+k.slice(1)>=sd.n:!sub||k>=(m.files||[]).length))lostAt++;else atts.push({name:String(a.name||'파일'),mime:a.mime||'',key:k})});
  /* (12.25 사용자) PC = A4 서식 안에 바로 쓰기, 폰 = 항목별로 쓰고 A4로 미리 보기. 둘 다 같은 글·사진 자료 */
  const PC=matchMedia('(min-width:901px)').matches;
  const note=!best||best.k==='s'?'':best.k==='d'?`임시 저장한 내용(${best.at})을 불러왔어요.`:'이 기기에서 작성하던 내용을 불러왔어요.',lostN=own?photos.filter(x=>!okK(x.k)).length:0;
  const s=sheet(`<button type="button" class="hwf-back" id="close" data-esc>‹ 과제 목록</button><p class="org">과제 · ${E(p.form.name)}${h.cls&&/^\d{4}-\d\d-\d\d$/.test(h.cls)?` · ${+h.cls.slice(5,7)}. ${+h.cls.slice(8)}. 수업`:''}</p><h1>📝 ${E(h.title)}</h1><p class="dates" style="font-size:1.05rem">마감 ${E(dueTxt(h.due))}${m?` · ${m.late?'늦게 냄':'냄'} ${E(m.at)}`:''}</p>
   ${h.desc?`<details class="hwf-desc"${PC?'':' open'}><summary>과제 안내 보기</summary><p class="desc" style="white-space:pre-wrap">${typeof hwDescHTML==='function'?hwDescHTML(h.desc):E(h.desc)}</p></details>`:''}
   <div class="hwf-bar"><button class="b2 mini" id="hwfTg">미리보기</button>${PHO?'<button class="b2 mini" id="hwfPb">📷 사진 넣기</button>':''}<button class="b2 mini" id="hwfPdf">PDF로 저장</button><span class="hwf-note" id="hwfPn"></span></div>
   ${note?`<p class="hwf-note">${E(note)}${lostN||lostAt?` <b class="c-no">저장하지 않은 ${[lostN?`사진 ${lostN}장`:'',lostAt?`파일 ${lostAt}개`:''].filter(Boolean).join('과 ')}은 남아 있지 않아요. 다시 넣어 주세요.</b>`:''}</p>`:''}
   ${PC?`<p class="hwf-note hwf-tip">서식 안의 칸을 눌러 바로 작성해 주세요.${PHO?' 사진은 글을 쓰던 자리에 들어가고, 사진을 누르면 크기·자리를 바꿀 수 있어요. 사진 파일을 끌어다 놓거나 붙여 넣어도 돼요.':''}</p>`:''}
   ${p.at?`<div class="hwf-at" id="hwfAt"></div><input type="file" multiple id="hwfAi" accept="application/pdf,image/*,.hwp,.hwpx,.doc,.docx,.xlsx,.pptx" style="display:none">`:''}
   <div class="hwf-ed pvoff${PC?' pc':''}" id="hwfEd"><div class="hwf-in" id="hwfIn"></div><div class="hwf-pv" id="hwfPv"></div></div>
   <input type="file" accept="image/*" multiple id="hwfPi" style="display:none">
   <div class="hwf-foot"><span class="hwf-note" id="hwfDs">${sd?'임시 저장 '+E(sd.at.slice(5)):''}</span><button class="b2" id="hwfSv">임시 저장</button><button class="btn" id="hwfGo">${m?'고쳐서 다시 내기':'제출하기'}</button></div>`);
  s.querySelector('.page').classList.add('hwf-wide');
  const IN=s.querySelector('#hwfIn'),PV=s.querySelector('#hwfPv'),ED=s.querySelector('#hwfEd'),PI=s.querySelector('#hwfPi');
  const docs=docsOf(p),phLabel=(docs.find(d=>d.photos)||{}).photos;
  const getT=(k,gi)=>gi==null||gi===''?(data.d[k]||''):((data.g[+gi]||{})[k]||'');
  const setT=(k,gi,v)=>{if(gi==null||gi==='')data.d[k]=v;else data.g[+gi][k]=v};
  const allTexts=fn=>{Object.keys(data.d).forEach(k=>{if(k!=='who')data.d[k]=fn(data.d[k])});data.g.forEach(g=>Object.keys(g).forEach(k=>g[k]=fn(g[k])))};
  /* 사진을 빼면 글 속 [사진N] 번호도 맞춰 고침 */
  const renum=idx=>allTexts(v=>String(v||'').split('\n').filter(s=>{const m=PHRE.exec(s);return !(m&&+m[1]-1===idx)}).map(s=>{const m=PHRE.exec(s);return m&&+m[1]-1>idx?`[사진${+m[1]-1}]`:s}).join('\n'));
  for(let i=photos.length-1;i>=0;i--)if(!okK(photos[i].k)){photos.splice(i,1);renum(i);lostPh++} /* 저장하지 않아 남지 않은 사진은 자리도 지움 */
  /* 사진 줄 위·아래로 한 줄 옮기기 */
  const moveLine=(n,dir)=>{let done=false;allTexts(v=>{if(done)return v;const L=String(v||'').split('\n'),i=L.findIndex(s=>{const m=PHRE.exec(s);return m&&+m[1]===n});
    if(i<0)return v;done=true;const j=i+dir;if(j<0||j>=L.length)return v;[L[i],L[j]]=[L[j],L[i]];return L.join('\n')});return done};
  const whereOf=i=>{const refs=refsOf(data);return refs.has(i)?'글 사이':phLabel?'증빙자료 쪽':'첨부 사진 쪽'};
  const optBtns=(i,x)=>{const o=phOpt(x);return `<span class="g">${Object.keys(SZ).map(k=>`<button type="button" class="${o.w===k?'on':''}" data-fz="${k}" data-i="${i}">${SZ[k].n}</button>`).join('')}</span><span class="g">${Object.keys(AL).map(k=>`<button type="button" class="${o.al===k?'on':''}" data-fa="${k}" data-i="${i}">${AL[k]}</button>`).join('')}</span><span class="g"><button type="button" data-fm="-1" data-i="${i}" title="한 줄 위로">▲</button><button type="button" data-fm="1" data-i="${i}" title="한 줄 아래로">▼</button></span>`};
  let last=null,insAt=null,T=0,pages=[];const NOPH=PHO?'사진 파일만 넣을 수 있어요':'이 과제에는 사진을 넣지 않아요';
  const stamp=()=>typeof todayStr==='function'?todayStr()+' '+nowHM():'';
  const snap=()=>Object.assign({},data,{ph:photos.map(phOpt)},p.at?{at:atts.map(a=>({name:a.name,mime:a.mime}))}:{});
  const render=()=>{if(!document.body.contains(ED))return;data.ph=photos.map(phOpt);pages=paginate(p,data,meta,photos);if(ED.classList.contains('pvon'))showPages(PV,pages);s.querySelector('#hwfPn').textContent=ED.classList.contains('pvon')?`미리보기 A4 ${pages.length}쪽`:''};
  const changed=()=>{clearTimeout(T);T=setTimeout(()=>{LSd.set(draftKey(h.id),{at:stamp(),data:snap(),phs:phSrc,ks:photos.map(x=>x.k==null?null:x.k),as:atts.map(a=>a.key==null?null:a.key)});LSd.del(draftOld(h.id));if(!document.body.contains(ED))return;render();if(!PC)drawPhTags()},400)};

  /* 그림 자리: 받는 중이면 글로, 다 받으면 그 자리만 그림으로 바꿈(쓰던 글·커서는 그대로) */
  const imgH=(x,i,st)=>x.src?`<img data-pi="${i}" src="${x.src}"${st?` style="${st}"`:''} alt="">`:`<span class="hwf-w" data-pi="${i}"${st?` data-st="${st}"`:''}>${x.bad?'사진을 불러오지 못했어요 <button type="button" class="b2 mini" data-pr="1">다시 불러오기</button>':'사진 불러오는 중…'}</span>`;
  const phShow=x=>{const i=photos.indexOf(x);if(i>=0)IN.querySelectorAll(`[data-pi="${i}"]`).forEach(el=>{el.outerHTML=imgH(x,i,el.dataset.st||'')})};
  let phJob=null;const phLoad=()=>{const L=photos.filter(x=>!x.src&&x.k!=null);if(!L.length)return Promise.resolve();L.forEach(x=>{x.bad=0;phShow(x)});const j=fetchPhotos(h.id,L,phShow,()=>document.body.contains(ED)).then(()=>{if(phJob===j)phJob=null;if(document.body.contains(ED))render()});return phJob=j};
  IN.addEventListener('click',e=>{if(e.target.dataset&&e.target.dataset.pr){e.stopPropagation();if(!phJob)phLoad()}},true);
  /* 사진을 보내거나 인쇄하기 전: 다 받을 때까지 기다리고, 못 받은 것이 있으면 멈추고 까닭을 말함(그대로 하면 그 사진이 빠지므로) */
  const phAll=async(b,what)=>{if(photos.every(x=>x.src))return true;const t0=b.textContent;b.disabled=true;b.textContent='사진 불러오는 중…';
    try{if(phJob)await phJob;if(photos.some(x=>!x.src))await phLoad()}finally{b.disabled=false;b.textContent=t0}
    const n=photos.filter(x=>!x.src).length;if(n)toast(`앞서 올린 사진 ${n}장을 불러오지 못해 ${what} 않았어요. 이대로 하면 그 사진이 빠지니 잠시 뒤 다시 눌러 주세요.`,7000);return !n};

  /* ===== PC: A4 서식 안에 바로 쓰기 ===== */
  const figHTML=n=>{const x=photos[n-1];if(!x)return `<div>${E(`[사진${n}]`)}</div>`;const o=phOpt(x),z=SZ[o.w];
    return `<div class="hwf-fig" contenteditable="false" data-n="${n}"><figure style="width:${z.w}%">${imgH(x,n-1,`max-height:${z.h}mm`)}${x.cap?`<figcaption>${E(x.cap)}</figcaption>`:''}</figure><div class="hwf-ftb"><b>사진${n}</b>${optBtns(n-1,x)}<input data-fc="${n-1}" value="${E(x.cap)}" placeholder="사진 설명"><button type="button" class="x" data-fx="${n-1}">빼기</button></div></div>`};
  const hangRe=/^\s*[-•·○◦▪※]\s/;
  const linesHTML=t=>{const L=String(t||'').replace(/\r/g,'').split('\n');if(!L.join(''))return '<div><br></div>';
    return L.map(s=>{const m=PHRE.exec(s);return m?figHTML(+m[1]):`<div${hangRe.test(s)?' class="h"':''}>${s?E(s):'<br>'}</div>`}).join('')+(PHRE.test(L[L.length-1])?'<div><br></div>':'')};
  const ser=root=>{const out=[];let cur=null;const flush=()=>{if(cur!==null){out.push(cur);cur=null}};
    const walk=n=>{for(const c of n.childNodes){
      if(c.nodeType===3){cur=(cur||'')+c.data.replace(/\u200b/g,'')}
      else if(c.nodeName==='BR'){out.push(cur||'');cur=null}
      else if(c.classList&&c.classList.contains('hwf-fig')){flush();out.push(`[사진${c.dataset.n}]`)}
      else if(c.nodeType===1&&/^(DIV|P|LI|H\d)$/.test(c.nodeName)){flush();walk(c);flush()}
      else if(c.nodeType===1)walk(c)}};
    walk(root);flush();while(out.length&&out[out.length-1]==='')out.pop();return out.join('\n').replace(/\u00a0/g,' ')};
  /* 연달아 놓인 사진은 폭이 맞으면 나란히(인쇄와 같은 규칙) */
  const markFigs=fe=>{const K=[...fe.children];let i=0;
    while(i<K.length){if(!K[i].classList.contains('hwf-fig')){i++;continue}
      const G=[K[i]];let sum=SZ[phOpt(photos[+K[i].dataset.n-1]).w].w,j=i+1;
      while(j<K.length&&K[j].classList.contains('hwf-fig')){const w=SZ[phOpt(photos[+K[j].dataset.n-1]).w].w;if(sum+w>100)break;sum+=w;G.push(K[j]);j++}
      const al=phOpt(photos[+G[0].dataset.n-1]).al;
      G.forEach((g,gi)=>{const z=SZ[phOpt(photos[+g.dataset.n-1]).w];g.classList.toggle('il',G.length>1);
        const f=g.querySelector('figure');if(G.length>1){g.style.width=(z.w-3)+'%';f.style.width='100%';g.style.marginLeft=gi===0?(al==='c'?(100-sum)/2:al==='r'?100-sum:0)+'%':'3%'}
        else{g.style.width='';g.style.marginLeft='';f.style.width=z.w+'%';f.style.marginLeft=al==='l'?'0':'auto';f.style.marginRight=al==='r'?'0':'auto'}});
      i=j}};
  const feHTML=(k,gi,one,ph)=>`<div class="hwf-fe${one?' one':''}" contenteditable="true" spellcheck="false" data-k="${k}"${gi==null?'':` data-gi="${gi}"`} data-ph="${E(ph||'여기에 작성해 주세요')}">${one?(E(getT(k,gi))||''):linesHTML(getT(k,gi))}</div>`;
  const eviHTML=(lab)=>{const R=refsOf(data),L=photos.map((x,i)=>R.has(i)?'':`<div class="hwf-ev">${imgH(x,i)}<input data-fc="${i}" value="${E(x.cap)}" placeholder="사진 설명"><button type="button" class="b2 mini dang" data-fx="${i}">빼기</button></div>`).join('');
    return `<div class="hwf-lb">▢ ${E(lab)}</div><div class="hwf-evl">${L||'<p class="hwf-note">아직 없어요. 글에 넣지 않은 사진이 여기 모여요.</p>'}</div>${PHO?'<button type="button" class="b2 mini" data-evadd="1">＋ 사진 더하기</button>':''}`};
  function drawEd(){let H='';const shown={},R=refsOf(data),rest=photos.some((x,i)=>!R.has(i));
    docs.forEach((doc,di)=>{const hd=headEl(doc,meta,meta.gen);
      if(doc.head.meta==='who'){const mt=hd.querySelector('.mt');mt.innerHTML=`참석자(번호, 이름): <span class="hwf-fe one il" contenteditable="true" spellcheck="false" data-k="who" data-ph="예: 1번 홍길동, 5번 김○○">${E(data.d.who||'')}</span>`}
      H+=`<div class="hwf-a4 hwf-paper s-${doc.sty}">${hd.outerHTML}<div class="hwf-body">`;
      if(doc.cap)H+=`<div class="hwf-cap">❑ ${E(doc.cap)}</div>`;
      if(doc.group){data.g.forEach((g,i)=>{H+=`<div class="hwf-gp" data-gi="${i}"><div class="hwf-gh"><span>${E(doc.group.name)} ${i+1}</span>${data.g.length>1?`<button type="button" class="b2 mini dang" data-gdel="${i}">이 ${E(doc.group.name)} 빼기</button>`:''}</div>`;
          doc.group.f.forEach(f=>{H+=f.one?`<div class="hwf-lb t">${E(f.l)}</div>${feHTML(f.k,i,1,'강좌 이름')}`:`<div class="hwf-lb">${E(f.l)}</div>${feHTML(f.k,i)}`});H+=`</div>`});
        H+=`<button type="button" class="b2" id="hwfGadd">＋ ${E(doc.group.name)} 추가(새 쪽)</button>`}
      else doc.f.forEach(f=>{if(f.one&&!shown[f.k]){shown[f.k]=1;H+=`<div class="hwf-lb">▢ ${E(f.l)} <span class="hwf-fe one il" contenteditable="true" spellcheck="false" data-k="${f.k}" data-ph="${E(f.h||'여기에 작성해 주세요')}">${E(data.d[f.k]||'')}</span></div>`;return}
        H+=`<div class="hwf-lb">▢ ${E(f.l)}</div>`;if(shown[f.k]){H+=`<p class="hwf-note">위 계획서에 작성한 내용이 그대로 들어가요.</p>`;return}shown[f.k]=1;H+=feHTML(f.k,null,f.one,f.h)});
      if(doc.photos&&(PHO||rest))H+=eviHTML(doc.photos);else if(!phLabel&&di===docs.length-1&&rest)H+=eviHTML('첨부 사진');
      H+=`</div></div>`});
    IN.innerHTML=H;IN.querySelectorAll('.hwf-fe').forEach(fe=>{markFigs(fe);emptyMark(fe)});
  }
  const emptyMark=fe=>fe.classList.toggle('empty',!fe.textContent.trim()&&!fe.querySelector('.hwf-fig'));
  const hang=fe=>[...fe.children].forEach(c=>{if(c.nodeName==='DIV'&&!c.classList.contains('hwf-fig'))c.classList.toggle('h',hangRe.test(c.textContent))});
  const redrawFe=fe=>{const k=fe.dataset.k,gi=fe.dataset.gi;if(fe.classList.contains('one'))return;fe.innerHTML=linesHTML(getT(k,gi));markFigs(fe);emptyMark(fe)};
  const feOf=n=>[...IN.querySelectorAll('.hwf-fe')].find(fe=>fe.querySelector(`.hwf-fig[data-n="${n}"]`));
  const selFig=n=>{IN.querySelectorAll('.hwf-fig.sel').forEach(f=>f.classList.remove('sel'));const f=n&&IN.querySelector(`.hwf-fig[data-n="${n}"]`);if(f)f.classList.add('sel')};
  const feInput=(fe,e)=>{const k=fe.dataset.k,gi=fe.dataset.gi;const v=fe.classList.contains('one')?fe.textContent.replace(/\u00a0/g,' ').replace(/\n/g,' '):ser(fe);
    setT(k,gi,v);if(k==='who')meta.who=v;emptyMark(fe);if(!(e&&e.isComposing))hang(fe);changed()};
  if(PC){
    IN.addEventListener('input',e=>{const fe=e.target.closest&&e.target.closest('.hwf-fe');if(fe)feInput(fe,e);const c=e.target.dataset&&e.target.dataset.fc;if(c!=null)capSet(+c,e.target.value)});
    IN.addEventListener('compositionend',e=>{const fe=e.target.closest&&e.target.closest('.hwf-fe');if(fe)feInput(fe)});
    IN.addEventListener('keydown',e=>{const fe=e.target.closest&&e.target.closest('.hwf-fe.one');if(fe&&e.key==='Enter'){e.preventDefault()}});
    IN.addEventListener('paste',e=>{const fe=e.target.closest&&e.target.closest('.hwf-fe');if(!fe)return;e.preventDefault();
      let t=e.clipboardData.getData('text/plain')||'';const fs=[...(e.clipboardData.files||[])].filter(f=>/^image\//.test(f.type));
      if(fs.length&&!t.trim()){if(!PHO){toast(NOPH);return}if(!fe.classList.contains('one')){keepSel();addPhotos(fs,'caret')}return} /* 한글·워드 글은 그림도 같이 와서 글이 먼저 */
      if(fe.classList.contains('one'))t=t.replace(/\s*\n\s*/g,' ');document.execCommand('insertText',false,t)});
    IN.addEventListener('dragover',e=>{if(e.dataTransfer&&[...e.dataTransfer.types].includes('Files'))e.preventDefault()});
    IN.addEventListener('drop',e=>{const all=[...(e.dataTransfer&&e.dataTransfer.files||[])];if(!all.length)return;e.preventDefault(); /* 안 막으면 브라우저가 그 파일을 열어 작성 화면이 사라짐 */
      const fs=PHO?all.filter(f=>/^image\//.test(f.type)):[];if(!fs.length){if(p.at)addAtts(all);else toast(NOPH);return}
      const fe=e.target.closest&&e.target.closest('.hwf-fe:not(.one)');let r=document.caretRangeFromPoint?document.caretRangeFromPoint(e.clientX,e.clientY):null;
      if(fe&&r&&fe.contains(r.startContainer)){last={fe,r}}else if(!fe)last=null;addPhotos(fs,fe?'caret':'end')});
    IN.addEventListener('mousedown',e=>{if(e.target.closest('.hwf-ftb button'))e.preventDefault()});
    IN.addEventListener('click',e=>{const t=e.target;
      const fg=t.closest('.hwf-fig');if(fg&&!t.closest('.hwf-ftb')){selFig(fg.dataset.n);return}
      if(!fg&&!t.closest('.hwf-ftb'))selFig(null);
      if(t.dataset.fz||t.dataset.fa){const i=+t.dataset.i;if(t.dataset.fz)photos[i].w=t.dataset.fz;else photos[i].al=t.dataset.fa;const fe=feOf(i+1);if(fe){redrawFe(fe);selFig(i+1)}changed();return}
      if(t.dataset.fm){const n=+t.dataset.i+1;if(moveLine(n,+t.dataset.fm)){const fe=feOf(n);if(fe){redrawFe(fe);selFig(n)}changed()}return}
      if(t.dataset.fx!=null){const i=+t.dataset.fx;photos.splice(i,1);renum(i);phSrc=null;drawEd();changed();return}
      if(t.dataset.evadd){last=null;insAt='evi';PI.click();return}
      if(t.dataset.gdel!=null){if(!confirm(`${docs[0].group.name} ${+t.dataset.gdel+1}을(를) 뺄까요?`))return;data.g.splice(+t.dataset.gdel,1);drawEd();changed();return}
      if(t.id==='hwfGadd'){data.g.push({});drawEd();changed();const L=IN.querySelectorAll('.hwf-gp');L[L.length-1].querySelector('.hwf-fe').focus()}});
    document.addEventListener('selectionchange',function sc(){if(!document.body.contains(IN)){document.removeEventListener('selectionchange',sc);return}
      const S=getSelection();if(!S.rangeCount)return;const n=S.anchorNode,fe=n&&(n.nodeType===1?n:n.parentNode).closest&&(n.nodeType===1?n:n.parentNode).closest('.hwf-fe:not(.one)');
      if(fe&&IN.contains(fe))last={fe,r:S.getRangeAt(0).cloneRange()}});
  }
  const keepSel=()=>{const S=getSelection();if(S.rangeCount){const n=S.anchorNode,fe=n&&(n.nodeType===1?n:n.parentNode).closest('.hwf-fe:not(.one)');if(fe)last={fe,r:S.getRangeAt(0).cloneRange()}}};
  const capSet=(i,v)=>{if(!photos[i])return;photos[i].cap=v;const f=IN.querySelector(`.hwf-fig[data-n="${i+1}"] figure`);if(f){let c=f.querySelector('figcaption');if(v&&!c){c=document.createElement('figcaption');f.appendChild(c)}if(c){if(v)c.textContent=v;else c.remove()}}changed()};
  /* 사진 넣기: PC는 글 쓰던 자리(없으면 증빙/첫 칸 끝), 폰은 누른 칸의 커서 자리 */
  async function addPhotos(fs,mode){const add=[];
    for(const f of fs){if(photos.length>=MAXPH-atts.length){toast(atts.length?`사진과 파일을 합쳐 ${MAXPH}개까지예요`:`사진은 ${MAXPH}장까지예요`);break}
      try{photos.push({src:await shrink(f),cap:'',w:'m',al:'c'});phSrc=null;add.push(photos.length)}catch(err){toast(err.message)}}
    if(!add.length)return;const lines=add.map(n=>`[사진${n}]`);
    if(PC){
      if(mode!=='evi'&&last&&document.body.contains(last.fe)){const fe=last.fe,mk=document.createTextNode('\uE000');try{last.r.collapse(true);last.r.insertNode(mk)}catch(_){fe.appendChild(mk)}
        const L=ser(fe).split('\n'),i=Math.max(0,L.findIndex(s=>s.includes('\uE000'))),cur=(L[i]||'').replace('\uE000','');
        if(!cur.trim())L.splice(i,1,...lines);else{const before=(L[i]||'').split('\uE000')[0];if(!before.trim())L.splice(i,1,...lines,cur);else L.splice(i,1,cur,...lines)}
        setT(fe.dataset.k,fe.dataset.gi,L.join('\n').replace(/\n+$/,''));
        drawEd();const f=IN.querySelector(`.hwf-fig[data-n="${add[add.length-1]}"]`);if(f){f.scrollIntoView({block:'center'});const nx=f.nextElementSibling;
          if(nx&&!nx.classList.contains('hwf-fig')){const r=document.createRange();r.setStart(nx,0);r.collapse(true);const nfe=nx.closest('.hwf-fe');nfe.focus();const S=getSelection();S.removeAllRanges();S.addRange(r);last={fe:nfe,r:r.cloneRange()}}}selFig(add[0])}
      else if(mode==='evi'&&phLabel){drawEd()}
      else{const doc=docs.find(d=>!d.group)||docs[0],k=doc.group?doc.group.f.find(f=>!f.one).k:doc.f.filter(f=>!f.one).slice(-1)[0].k,gi=doc.group?data.g.length-1:null;
        setT(k,gi,(getT(k,gi)?getT(k,gi)+'\n':'')+lines.join('\n'));drawEd();selFig(add[0])}
    }else{
      if(insAt&&insAt.el){const el=insAt.el,v=el.value,pos=Math.min(insAt.pos,v.length),pre=v.slice(0,pos),post=v.slice(pos),a=lines.join('\n')+'\n';
        el.value=pre+(pre&&!pre.endsWith('\n')?'\n':'')+a+post.replace(/^\n/,'');el.dispatchEvent(new Event('input'))}
      drawPh()}
    changed()}
  PI.onchange=e=>{const fs=[...e.target.files];e.target.value='';const mode=insAt==='evi'?'evi':'caret';if(PC)insAt=null;addPhotos(fs,mode).then(()=>{if(!PC)insAt=null})};
  if(PHO)s.querySelector('#hwfPb').onclick=()=>{if(PC){insAt=last?null:(phLabel?'evi':null);PI.click();return}
    const a=document.activeElement;insAt=a&&a.tagName==='TEXTAREA'&&IN.contains(a)?{el:a,pos:a.selectionStart}:(last&&last.el?{el:last.el,pos:last.pos}:null);PI.click()};

  /* ===== 폰: 항목별 글 칸 + A4로 보기 ===== */
  const phBtn=k=>`<button class="b2 mini" data-ins="${k}" title="글 사이(커서 자리)에 사진 넣기">📷 사진</button>`;
  const ta=(k,l,v,ph,one)=>one?`<label>${E(l)}</label><input class="in" data-k="${k}" value="${E(v||'')}">`:`<div class="hwf-lbr"><label>${E(l)}</label>${PHO?phBtn(k):''}</div><textarea class="in" data-k="${k}" placeholder="${E(ph||'')}">${E(v||'')}</textarea>`;
  const drawIn=()=>{let H='';const shown={};
    if(docs.some(d=>d.head.meta==='who'))H+=`<label>참석자(번호, 이름)</label><input class="in" data-k="who" value="${E(data.d.who||'')}" placeholder="예: 1번 홍길동, 5번 김○○">`;
    docs.forEach(doc=>{if(docs.length>1)H+=`<h3 class="dochd">${E(doc.head.title.join(' '))}</h3>`;
      if(doc.group){data.g.forEach((g,i)=>{H+=`<div class="grp" data-gi="${i}"><h4><span>${E(doc.group.name)} ${i+1}</span>${data.g.length>1?`<button class="b2 mini dang" data-gdel="${i}">빼기</button>`:''}</h4>${doc.group.f.map(f=>ta(f.k,f.l,g[f.k],'',f.one)).join('')}</div>`});
        H+=`<button class="b2" id="hwfGadd" style="margin-top:10px">＋ ${E(doc.group.name)} 추가(새 쪽)</button>`;return}
      doc.f.forEach(f=>{if(shown[f.k]){H+=`<label>${E(f.l)}</label><p class="hwf-note">위 계획서에 작성한 내용이 그대로 들어가요.</p>`;return}shown[f.k]=1;H+=ta(f.k,f.l,data.d[f.k],f.h||(doc.sty==='visit'?'- 로 시작하면 줄마다 내어 써져요':''),f.one)});
    });
    H+=`<div id="hwfPw"><label>${E(phLabel||'넣은 사진')}${PHO?` <span class="hwf-note">(${MAXPH}장까지 · 📷 사진 단추를 누르면 커서 자리에 [사진N] 줄이 생기고 A4에 그 자리 사진이 들어가요)</span>`:''}</label><div class="hwf-phl" id="hwfPh"></div>${PHO&&phLabel?'<button class="b2" id="hwfPadd" style="margin-top:8px">＋ 증빙 사진 더하기</button>':''}</div>`;
    IN.innerHTML=H;drawPh();
    IN.querySelectorAll('[data-k]').forEach(el=>{el.addEventListener('input',()=>{const gi=el.closest('[data-gi]');if(gi)data.g[+gi.dataset.gi][el.dataset.k]=el.value;else data.d[el.dataset.k]=el.value;if(el.dataset.k==='who')meta.who=el.value;changed()});
      el.addEventListener('blur',()=>{last={el,pos:el.selectionStart}})});
    IN.querySelectorAll('[data-ins]').forEach(b=>{b.onmousedown=e=>e.preventDefault();b.onclick=()=>{
      const el=b.parentNode.nextElementSibling;const pos=document.activeElement===el?el.selectionStart:(last&&last.el===el?last.pos:el.value.length);
      insAt={el,pos};PI.click()}});
    IN.querySelectorAll('[data-gdel]').forEach(b=>b.onclick=()=>{if(!confirm(`${docs[0].group.name} ${+b.dataset.gdel+1}을(를) 뺄까요?`))return;data.g.splice(+b.dataset.gdel,1);drawIn();changed()});
    const ga=IN.querySelector('#hwfGadd');if(ga)ga.onclick=()=>{data.g.push({});drawIn();changed();const L=IN.querySelectorAll('.grp');L[L.length-1].querySelector('[data-k]').focus()};
    const pa=IN.querySelector('#hwfPadd');if(pa)pa.onclick=()=>{insAt=null;PI.click()};
  };
  function drawPh(){if(PC)return;const B=IN.querySelector('#hwfPh'),W=IN.querySelector('#hwfPw');if(!B)return;
    if(W)W.style.display=photos.length||PHO&&phLabel?'':'none';
    B.innerHTML=photos.map((x,i)=>`<div><p class="tg">[사진${i+1}] · ${whereOf(i)}</p>${imgH(x,i)}<input class="in" data-pc="${i}" value="${E(x.cap)}" placeholder="사진 설명"><div class="hwf-ftb m">${optBtns(i,x)}</div><button class="b2 mini dang" data-pd="${i}">빼기</button></div>`).join('');
    B.querySelectorAll('[data-pc]').forEach(el=>el.addEventListener('input',()=>{photos[+el.dataset.pc].cap=el.value;changed()}));
    B.querySelectorAll('[data-fz],[data-fa]').forEach(b=>b.onclick=()=>{const i=+b.dataset.i;if(b.dataset.fz)photos[i].w=b.dataset.fz;else photos[i].al=b.dataset.fa;drawPh();changed()});
    B.querySelectorAll('[data-fm]').forEach(b=>b.onclick=()=>{if(moveLine(+b.dataset.i+1,+b.dataset.fm)){drawIn();changed()}});
    B.querySelectorAll('[data-pd]').forEach(b=>b.onclick=()=>{const i=+b.dataset.pd;photos.splice(i,1);renum(i);phSrc=null;drawIn();changed()})}
  const drawPhTags=()=>{IN.querySelectorAll('#hwfPh .tg').forEach((t,i)=>t.textContent=`[사진${i+1}] · ${whereOf(i)}`)};

  (PC?drawEd:drawIn)();render();
  window.addEventListener('resize',function rz(){if(!document.body.contains(PV)){window.removeEventListener('resize',rz);return}if(ED.classList.contains('pvon'))showPages(PV,pages)});
  s.querySelector('#close').onclick=()=>{const n=photos.filter(x=>x.k==null).length,a=atts.filter(x=>x.key==null).length;
    if(ME.st&&(n||a)&&!confirm(`새로 넣은 ${[n?`사진 ${n}장`:'',a?`파일 ${a}개`:''].filter(Boolean).join('과 ')}은 [임시 저장]을 눌러야 남아요(글은 이 기기에 남아요).\n저장하지 않고 닫을까요?`))return;closeSheet()};
  s.querySelector('#hwfTg').onclick=e=>{const on=ED.classList.toggle('pvon');ED.classList.toggle('pvoff',!on);e.currentTarget.textContent=on?'계속 작성하기':'미리보기';if(!on)s.querySelector('#hwfPn').textContent='';
    const pb=s.querySelector('#hwfPb');if(pb)pb.style.display=on?'none':'';const tip=s.querySelector('.hwf-tip');if(tip)tip.style.display=on?'none':'';if(on){render();showPages(PV,pages)}};
  s.querySelector('#hwfPdf').onclick=async e=>{if(!await phAll(e.currentTarget,'PDF로 만들지'))return;render();printPages(pages,fileName(p,meta))};
  const phFiles=()=>photos.filter(x=>x.src).map((x,i)=>({name:`${p.form.file}_사진${i+1}.jpg`,mime:'image/jpeg',b64:x.src.split(',')[1]}));
  const AT=s.querySelector('#hwfAt'),AI=s.querySelector('#hwfAi');
  const drawAt=()=>{if(!AT)return;AT.innerHTML=`<div class="hwf-ath"><b>📎 ${E(p.at.l)}</b><span class="hwf-note">파일을 ${p.at.n}개까지 함께 올려요(PDF·이미지·한글 등, 한 파일 10MB까지). 서식과 같이 제출돼요.</span></div>
      <ul class="hwf-atl">${atts.map((a,i)=>`<li><span class="nm">${E(a.name)}</span><button type="button" class="b2 mini dang" data-ad="${i}">빼기</button></li>`).join('')||'<li class="hwf-note">아직 고른 파일이 없어요.</li>'}</ul>
      ${atts.length<p.at.n?`<button type="button" class="b2" id="hwfAb">📎 ${E(p.at.l)} 파일 고르기</button>`:''}`;
    const ab=AT.querySelector('#hwfAb');if(ab)ab.onclick=()=>AI.click();
    AT.querySelectorAll('[data-ad]').forEach(b=>b.onclick=()=>{atts.splice(+b.dataset.ad,1);phSrc=null;drawAt();changed()})};
  const readB64=f=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]||'');r.onerror=()=>rej(new Error('파일을 읽을 수 없어요: '+f.name));r.readAsDataURL(f)});
  async function addAtts(fs){
    for(const f of fs){if(atts.length>=p.at.n){toast(`${p.at.l} 파일은 ${p.at.n}개까지예요`);break}if(photos.length+atts.length>=MAXPH){toast(`사진과 파일을 합쳐 ${MAXPH}개까지예요`);break}
      if(f.size>10*1024*1024){toast(`${f.name}: 10MB가 넘어요`,3500);continue}
      try{atts.push({name:f.name,mime:f.type||'application/octet-stream',b64:await readB64(f)});phSrc=null}catch(err){toast(err.message,3500)}}
    drawAt();changed()}
  if(AI)AI.onchange=e=>{const fs=[...e.target.files];e.target.value='';addAtts(fs)};
  drawAt();
  /* 보낼 붙임 파일: 예전에 올린 것(key)은 서버에서 다시 받아 같이 보냄 */
  const atFiles=async()=>{const out=[];for(const a of atts){if(!a.b64&&a.key!=null){const r=await api('apiHwImg',h.id,a.key);a.b64=r.b64;a.mime=a.mime||r.mime}if(a.b64)out.push({name:a.name,mime:a.mime||'application/octet-stream',b64:a.b64})}return out};
  s.querySelector('#hwfSv').onclick=async e=>{
    if(!ME.st){toast('미리보기에서는 저장되지 않아요.',3000);return}
    const b=e.currentTarget;if(phSrc!=='d'&&!await phAll(b,'저장하지'))return;const out=snap();out.f=p.id;out.v=1;const txt=JSON.stringify(out);
    if(txt.length>45000){toast('글이 너무 길어요(4만 5천 자까지). 조금 줄여 주세요.',4500);return}
    b.disabled=true;const t0=b.textContent;b.textContent='저장 중…';
    try{const r=await api('apiHwDraftSave',h.id,txt,phSrc==='d'?null:phFiles().concat(await atFiles()));phSrc='d';photos.forEach((x,i)=>{x.k='d'+i});atts.forEach((a,j)=>{a.key='d'+(photos.length+j)});
      h.draft={text:txt,at:r.at,n:photos.length+atts.length};clearTimeout(T);draftDel(h.id);
      s.querySelector('#hwfDs').textContent='임시 저장 '+String(r.at).slice(5);toast('임시 저장했어요. 다음에 로그인해도 이어서 작성할 수 있어요.',3500);
      if(typeof renderHw==='function'&&typeof TAB!=='undefined'&&TAB==='hw')renderHw()}
    catch(err){toast(err.message,4000)}finally{b.disabled=false;b.textContent=t0}};
  s.querySelector('#hwfGo').onclick=async e=>{
    if(!ME.st){toast('미리보기에서는 제출되지 않아요. 작성·미리보기·PDF 저장은 해 볼 수 있어요.',4000);return}
    const b=e.currentTarget;if(phSrc!=='s'&&!await phAll(b,'내지'))return;const out=snap();out.f=p.id;out.v=1;
    const empty=[];docs.forEach(doc=>{if(doc.group)out.g.forEach((g,i)=>doc.group.f.forEach(f=>{if(!String(g[f.k]||'').trim())empty.push(f.l)}));else doc.f.forEach(f=>{if(!String(out.d[f.k]||'').trim())empty.push(f.l)})});
    if(empty.length&&!confirm(`비어 있는 칸이 ${empty.length}개 있어요(${empty.slice(0,3).join(', ')}${empty.length>3?' 등':''}). 그대로 낼까요?`))return;
    const txt=JSON.stringify(out);if(txt.length>45000){toast('글이 너무 길어요(4만 5천 자까지). 조금 줄여 주세요.',4500);return}
    b.disabled=true;b.textContent='보내는 중…';
    if(p.at&&!atts.length&&!confirm(`${p.at.l} 파일을 고르지 않았어요. 그대로 낼까요?`)){b.disabled=false;b.textContent=m?'고쳐서 다시 내기':'제출하기';return}
    try{const send=phSrc!=='s',files=send?phFiles().concat(await atFiles()):[];
      if(send&&!files.length&&sub&&((sub.ph||[]).length||(sub.at||[]).length)){out.ph=[];out.at=[]}
      const r=await api('apiSubmit',h.id,JSON.stringify(out),files);h.mine={text:r.text,files:r.files,at:r.at,late:r.late};h.draft=null;
      clearTimeout(T);draftDel(h.id);closeSheet();toast(r.late?'제출했어요(마감 뒤라 늦음으로 표시돼요)':'제출했어요',3500);
      if(typeof HOME!=='undefined'&&HOME&&HOME.hwTodo)HOME.hwTodo=HOME.hwTodo.filter(x=>x.id!==h.id);if(typeof renderHw==='function')renderHw()}
    catch(err){toast(err.message,4000);b.disabled=false;b.textContent=m?'고쳐서 다시 내기':'제출하기'}};
  await phLoad(); /* 앞서 올린 사진은 단추를 모두 건 뒤 뒤에서 받음 */
  return true;
}

/* ---------- 관리자: 낸 서식 A4로 보기·PDF·한꺼번에 인쇄 ---------- */
const keysOf=p=>(p.files||[]).map(f=>{const m=/\/d\/([^/]+)/.exec(f.url||'');return m?m[1]:''});
async function pagesFor(x,p,meta,seen){
  const pr=parseHow(x.how),data=parseData(p.text);if(!pr||!data)return [];
  const photos=await loadPhotos(x.id,data,keysOf(p));if(seen)seen.bad=(seen.bad||0)+photos.filter(q=>q.bad).length;
  return paginate(pr,data,Object.assign({gen:x.gen==='전체'?'':x.gen,info:pr.info,who:(data.d&&data.d.who)||`${p.no}번 ${p.name}`},meta),photos);
}
async function adminView(x,p){
  const pr=parseHow(x.how),meta={no:p.no,name:p.name};
  const s=sheet(`<p class="org">${E(x.title)}</p><h1>${E(p.no)} ${E(p.name)}</h1><p class="dates">${E(p.at)}${p.late?' · 늦음':''}</p>
   <div class="hwf-bar"><span class="hwf-note" id="hwfPn">불러오는 중…</span><span class="sp"></span><button class="b2" id="hwfPdf">PDF로 저장</button><button class="b2" id="close">닫기</button></div>
   <div class="hwf-pv" id="hwfPv" style="position:static;max-height:none;margin-top:12px"></div>`);
  s.querySelector('.page').classList.add('hwf-wide');s.querySelector('#close').onclick=closeSheet;
  const seen={},pages=await pagesFor(x,p,meta,seen);if(!document.body.contains(s.querySelector('#hwfPv')))return;const PV=s.querySelector('#hwfPv');
  if(!pages.length){PV.innerHTML='<p class="c-no" style="padding:20px">서식으로 낸 글이 아니에요.</p>';return}
  showPages(PV,pages);const N=s.querySelector('#hwfPn');N.textContent=`A4 ${pages.length}쪽`;
  if(seen.bad){N.innerHTML+=` · <b class="c-no">사진 ${seen.bad}장을 불러오지 못했어요</b> <button type="button" class="b2 mini" id="hwfRe">다시 불러오기</button>`;s.querySelector('#hwfRe').onclick=()=>adminView(x,p)}
  s.querySelector('#hwfPdf').onclick=()=>{if(seen.bad&&!confirm(`사진 ${seen.bad}장을 불러오지 못했어요. 빠진 채로 저장할까요?`))return;printPages(pages,fileName(pr,meta))};
}
async function adminPrintAll(x,R,btn){
  const L=R.list.filter(p=>p.at&&parseData(p.text));if(!L.length){toast('서식으로 낸 사람이 없어요');return}
  btn.disabled=true;const t=btn.textContent,seen={};let all=[];
  try{for(let i=0;i<L.length;i++){btn.textContent=`모으는 중… ${i+1}/${L.length}`;all=all.concat(await pagesFor(x,L[i],{no:L[i].no,name:L[i].name},seen))}
    if(!seen.bad||confirm(`사진 ${seen.bad}장을 불러오지 못했어요. 빠진 채로 인쇄할까요?\n(취소한 뒤 다시 누르면 처음부터 다시 모아요)`))printPages(all,x.title+'_전체')}finally{btn.disabled=false;btn.textContent=t}
}
/* ---------- 관리자: 과제마다 서식 다듬기(칸 이름 바꾸기·넣기·빼기·순서·사진 쪽) ----------
   (12.25 사용자 "기본 서식을 불러와 넣을 거 넣고 빼고 정리해서 과제 요청 글을 올리게") */
const formOpts=cur=>{const id=(parseHow(cur)||{}).id,G={};Object.keys(FORMS).forEach(k=>{const g=FORMS[k].grp||'기타';(G[g]=G[g]||[]).push(k)});
  return Object.keys(G).map(g=>`<optgroup label="${E(g)} 서식">${G[g].map(k=>`<option value="${k}" ${k===id?'selected':''}>${E(FORMS[k].name)}</option>`).join('')}</optgroup>`).join('')};
const cloneDocs=p=>JSON.parse(JSON.stringify(docsOf(p))).map(normDoc);
const edited=how=>{const p=parseHow(how);return !!(p&&p.custom)&&JSON.stringify(p.custom)!==JSON.stringify(cloneDocs({form:FORMS[p.id],t1:''}))};
const META={center:'연수번호 · 이름',who:'참석자(번호, 이름)',period:'연수기간 + 연수번호 · 이름'};
function specEditor(box,cur,onChange){
  let p=parseHow(cur)||parseHow('서식:plan180'),id=p.id,W=cloneDocs(p),info=p.info||'',at=p.at?Object.assign({},p.at):null,ph=phOn(p);
  const phDef=()=>W.some(d=>d.photos);
  const base=()=>JSON.stringify(cloneDocs({form:FORMS[id],t1:''}));
  const nk=()=>'x'+Math.random().toString(36).slice(2,7);
  const fl=(d)=>d.group?d.group.f:d.f;
  function draw(){
    box.innerHTML=`<div class="se-top"><label class="se-l">서식<select class="in" id="seForm">${formOpts('서식:'+id)}</select></label><button type="button" class="b2" id="seReset" title="고친 것을 모두 버리고 고른 서식 처음 모양으로">처음 서식대로</button><span class="hwf-note" id="seSt">${JSON.stringify(W)===base()?'고른 서식 그대로':'이 과제에 맞게 고친 서식'}</span></div>
    <div class="se-top se-at"><label class="se-ck" style="font-size:14px;font-weight:700"><input type="checkbox" id="sePh" ${ph?'checked':''}> 사진 넣기 <small class="hwf-note">(끄면 연수생 화면에 사진 단추가 안 보입니다)</small></label></div>
    <div class="se-top se-at"><label class="se-ck" style="font-size:14px;font-weight:700"><input type="checkbox" id="seAt" ${at?'checked':''}> 서식과 함께 파일도 받기 <small class="hwf-note">(이수증·발표 자료 등)</small></label>${at?`<label class="se-l">파일 이름<input class="in" id="seAtL" value="${E(at.l)}" placeholder="예: K-MOOC 이수증" style="width:200px"></label><label class="se-l">최대<select class="in" id="seAtN" style="min-width:0">${[1,2,3,4,5].map(n=>`<option ${n===at.n?'selected':''}>${n}</option>`).join('')}</select>개</label>`:''}</div>
    ${W.map((d,di)=>`<div class="hwf-a4 hwf-paper s-${d.sty} se-doc" data-di="${di}">
      <div class="hwf-hd"><div class="bd" style="background:${d.head.band}"><div class="org">${E(genTitle(''))}</div>
        <textarea class="se-tt" data-tt="${di}" rows="${Math.max(1,d.head.title.length)}" placeholder="서식 제목">${E(d.head.title.join('\n'))}</textarea></div>
        <div class="mt" style="background:${d.head.band}"><label class="se-m">머리 줄 <select data-hm="${di}">${Object.keys(META).map(k=>`<option value="${k}" ${d.head.meta===k?'selected':''}>${META[k]}</option>`).join('')}</select></label>
          ${d.head.meta==='period'?`<input class="se-info" data-info="1" value="${E(info)}" placeholder="예: 연수기간: 2027. 1. 5.">`:''}${W.length>1?`<button type="button" class="b2 mini dang" data-ddel="${di}">이 문서 빼기</button>`:''}</div></div>
      ${d.cap!=null?`<div class="hwf-cap se-row1">❑ <input class="se-lab" data-cap="${di}" value="${E(d.cap)}" placeholder="소제목"></div>`:''}
      ${d.group?`<div class="se-gp">연수생이 <input class="se-gn" data-gn="${di}" value="${E(d.group.name)}">마다 아래 칸을 새 쪽에 되풀이해 작성합니다.</div>`:''}
      <div class="se-fl" data-fl="${di}">${fl(d).map((f,fi)=>`<div class="se-f" data-di="${di}" data-fi="${fi}">
        <span class="se-h" title="끌어서 순서 바꾸기">⠿</span>
        <div class="se-b"><div class="se-r"><span class="se-bx">▢</span><input class="se-lab" data-l="${fi}" value="${E(f.l)}" placeholder="칸 이름(예: 탐방 주제)"></div>
          <div class="se-r se-sub"><input class="se-hint" data-hh="${fi}" value="${E(f.h||'')}" placeholder="도움말(연수생 칸에 흐리게 보임, 비워도 됨)"><label class="se-ck"><input type="checkbox" data-one="${fi}" ${f.one?'checked':''}> 한 줄 칸</label></div>
          ${f.one?'':'<div class="se-area">연수생이 작성하는 칸</div>'}</div>
        <div class="se-c"><button type="button" class="b2 mini" data-up="${fi}" title="위로" ${fi?'':'disabled'}>▲</button><button type="button" class="b2 mini" data-dn="${fi}" title="아래로" ${fi<fl(d).length-1?'':'disabled'}>▼</button><button type="button" class="b2 mini dang" data-fdel="${fi}">빼기</button></div></div>`).join('')}</div>
      <button type="button" class="b2 se-add" data-fadd="${di}">＋ 칸 더하기</button>
      ${ph?`<div class="se-ph"><label class="se-ck"><input type="checkbox" data-phon="${di}" ${d.photos?'checked':''}> 맨 끝에 사진(증빙) 쪽 넣기</label>${d.photos?`<input class="se-lab" data-phl="${di}" value="${E(d.photos)}" placeholder="사진 쪽 제목">`:''}</div>`:''}
    </div>`).join('')}`;
  }
  const ch=()=>{const st=box.querySelector('#seSt');if(st)st.textContent=JSON.stringify(W)===base()?'고른 서식 그대로':'이 과제에 맞게 고친 서식';onChange&&onChange()};
  const docOf=el=>W[+el.closest('[data-di]').dataset.di];
  box.addEventListener('input',e=>{const t=e.target,d=t.closest('[data-di]')?docOf(t):null;
    if(t.dataset.tt!=null){W[+t.dataset.tt].head.title=t.value.split('\n').map(x=>x.trim()).filter(Boolean).slice(0,3);if(!W[+t.dataset.tt].head.title.length)W[+t.dataset.tt].head.title=[''];t.rows=Math.max(1,t.value.split('\n').length)}
    else if(t.dataset.info)info=t.value.replace(/[|#]/g,' ');
    else if(t.dataset.cap!=null)W[+t.dataset.cap].cap=t.value;
    else if(t.dataset.gn!=null)W[+t.dataset.gn].group.name=t.value||'강좌';
    else if(t.dataset.l!=null)fl(d)[+t.dataset.l].l=t.value;
    else if(t.dataset.hh!=null){const f=fl(d)[+t.dataset.hh];if(t.value)f.h=t.value;else delete f.h}
    else if(t.dataset.phl!=null)W[+t.dataset.phl].photos=t.value||'사진';
    else if(t.id==='seAtL'&&at)at.l=t.value.trim()||'붙임 파일';
    else return;ch()});
  box.addEventListener('change',e=>{const t=e.target;
    if(t.id==='sePh'){ph=t.checked;draw();ch();return}
    if(t.id==='seAt'){at=t.checked?{l:'붙임 파일',n:1}:null;draw();ch();if(at){const x=box.querySelector('#seAtL');x.focus();x.select()}return}
    if(t.id==='seAtN'&&at){at.n=+t.value;ch();return}
    if(t.id==='seForm'){if(JSON.stringify(W)!==base()&&!confirm('고친 서식을 버리고 다른 서식으로 바꿀까요?')){t.value=id;return}id=t.value;W=cloneDocs({form:FORMS[id],t1:''});ph=phDef();draw();ch();return}
    if(t.dataset.hm!=null){W[+t.dataset.hm].head.meta=t.value;draw();ch();return}
    if(t.dataset.one!=null){const f=fl(docOf(t))[+t.dataset.one];if(t.checked)f.one=1;else delete f.one;draw();ch();return}
    if(t.dataset.phon!=null){const d=W[+t.dataset.phon];if(t.checked)d.photos=d.photos||'사진(증빙자료)';else delete d.photos;draw();ch()}});
  box.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;
    if(t.id==='seReset'){if(!confirm('이 과제에서 고친 칸을 모두 버리고 처음 서식대로 할까요?'))return;W=cloneDocs({form:FORMS[id],t1:''});draw();ch();return}
    if(t.dataset.ddel!=null){if(!confirm('이 문서를 뺄까요?'))return;W.splice(+t.dataset.ddel,1);draw();ch();return}
    if(t.dataset.fadd!=null){const d=W[+t.dataset.fadd];fl(d).push({k:nk(),l:''});draw();ch();const L=box.querySelectorAll(`[data-fl="${t.dataset.fadd}"] .se-lab`);L[L.length-1].focus();return}
    const d=t.closest('[data-di]')&&docOf(t);if(!d)return;const L=fl(d);
    if(t.dataset.fdel!=null){const f=L[+t.dataset.fdel];if(!confirm(`'${f.l||'이름 없는 칸'}' 칸을 뺄까요?`))return;L.splice(+t.dataset.fdel,1);draw();ch();return}
    const mv=(i,j)=>{if(j<0||j>=L.length)return;const [x]=L.splice(i,1);L.splice(j,0,x);draw();ch();const r=box.querySelectorAll(`[data-fl="${W.indexOf(d)}"] .se-f`)[j];if(r)r.querySelector('.se-lab').focus()};
    if(t.dataset.up!=null)mv(+t.dataset.up,+t.dataset.up-1);if(t.dataset.dn!=null)mv(+t.dataset.dn,+t.dataset.dn+1)});
  /* 끌어서 순서 바꾸기(같은 문서 안) */
  let drag=null;
  box.addEventListener('mousedown',e=>{const h=e.target.closest&&e.target.closest('.se-h');if(h)h.closest('.se-f').draggable=true});
  box.addEventListener('dragstart',e=>{const r=e.target.closest&&e.target.closest('.se-f');if(!r||!r.draggable)return;drag={di:+r.dataset.di,fi:+r.dataset.fi};r.classList.add('dg');e.dataTransfer.effectAllowed='move';try{e.dataTransfer.setData('text/plain','')}catch(_){}});
  box.addEventListener('dragover',e=>{const r=e.target.closest&&e.target.closest('.se-f');if(!drag||!r||+r.dataset.di!==drag.di)return;e.preventDefault();box.querySelectorAll('.se-f.ov').forEach(x=>x.classList.remove('ov'));r.classList.add('ov')});
  box.addEventListener('dragend',()=>{drag=null;box.querySelectorAll('.se-f[draggable]').forEach(x=>x.removeAttribute('draggable'));box.querySelectorAll('.se-f.dg,.se-f.ov').forEach(x=>x.classList.remove('dg','ov'))});
  box.addEventListener('drop',e=>{const r=e.target.closest&&e.target.closest('.se-f');if(!drag||!r||+r.dataset.di!==drag.di)return;e.preventDefault();const L=fl(W[drag.di]),j=+r.dataset.fi;const [x]=L.splice(drag.fi,1);L.splice(j,0,x);drag=null;draw();ch()});
  draw();
  return{value(){W.forEach(d=>fl(d).forEach(f=>{f.l=String(f.l||'').trim()}));const empty=W.some(d=>fl(d).some(f=>!f.l));if(empty)throw new Error('이름이 빈 칸이 있어요. 칸 이름을 넣거나 그 칸을 빼 주세요.');
      if(W.some(d=>!fl(d).length))throw new Error('칸이 하나도 없는 문서가 있어요.');
      const same=JSON.stringify(W)===base(),hd='서식:'+id+'|'+'|'+info.trim().slice(0,60);const o={d:W};if(at)o.at={l:(at.l||'붙임 파일').slice(0,40),n:at.n};if(ph!==phDef())o.ph=ph?1:0; /* 사진은 서식 기본과 다를 때만 적음 */
      const v=same&&!at&&o.ph==null?hd.replace(/\|+$/,''):hd+'#'+JSON.stringify(o);
      if(v.length>12000)throw new Error('서식이 너무 길어요. 칸이나 도움말을 줄여 주세요.');return v},
    name(){return FORMS[id].name},docs(){return W},at(){return at},photo(){return ph}};
}
const SE_CSS=`.se-top{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:0 auto 12px;max-width:210mm}.se-top .se-l{display:flex;align-items:center;gap:8px;font-weight:700}.se-top select{min-width:300px}
.se-doc .hwf-hd textarea.se-tt{display:block;width:100%;border:1px dashed transparent;background:transparent;text-align:center;font:800 15.5pt/1.35 inherit;font-family:inherit;resize:none;margin:1.5mm 0 .5mm;color:#111}
.se-doc .hwf-hd textarea.se-tt:hover,.se-doc .hwf-hd textarea.se-tt:focus{border-color:#8a94b5;background:rgba(255,255,255,.6);outline:none}
.se-doc .mt{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.se-m select{font:inherit;margin-left:6px}.se-info{font:inherit;padding:2px 6px;min-width:60mm}
.se-gp{font:13px Pretendard,sans-serif;color:#556;margin:0 0 3mm}.se-gn{width:70px;font:inherit;margin:0 4px}
.se-f{display:flex;gap:8px;align-items:flex-start;border:1px solid transparent;border-radius:6px;padding:4px 4px 6px;margin:0 -5px 2mm}.se-f:hover{border-color:#d4d8e3;background:#fafbfd}.se-f.dg{opacity:.4}.se-f.ov{border-color:#3b5bdb;box-shadow:0 -3px 0 #3b5bdb}
.se-h{cursor:grab;color:#9aa1b2;font-size:16px;padding-top:2px;user-select:none}.se-b{flex:1;min-width:0}.se-r{display:flex;align-items:center;gap:6px}.se-bx{font-weight:700}
.se-lab{flex:1;min-width:0;font:inherit;font-weight:700;border:1px solid transparent;border-radius:4px;padding:2px 4px;background:transparent;color:#111}.se-lab:hover,.se-lab:focus{border-color:#b9c3dc;background:#fff;outline:none}
.se-sub{margin:2px 0 0 1.2em;font:12.5px Pretendard,sans-serif}.se-hint{flex:1;font:inherit;border:1px solid #e1e4ec;border-radius:4px;padding:2px 6px;color:#555}.se-ck input{flex:none}.se-ck{display:inline-flex;align-items:center;gap:4px;white-space:nowrap;font:12.5px Pretendard,sans-serif;font-weight:400;color:#444}
.se-area{margin:3px 0 0 1.2em;height:12mm;border:1px dashed #d4d8e3;border-radius:4px;color:#a3a9b8;font:12px Pretendard,sans-serif;display:flex;align-items:center;justify-content:center}
.se-c{display:flex;gap:4px;flex:0 0 auto}.se-c .b2{min-width:0}.se-add{margin:1mm 0 3mm}.se-ph{display:flex;gap:10px;align-items:center;border-top:1px dashed #d4d8e3;padding-top:3mm;margin-top:2mm}.se-ph .se-lab{flex:1}
.se-doc{min-height:0!important;padding-bottom:12mm}.se-doc .b2{font-family:Pretendard,sans-serif}`;
{const st2=document.createElement('style');st2.textContent=SE_CSS;document.head.appendChild(st2)}
function adminHowOpts(cur){return ['파일·글','파일','글'].map(g=>`<option value="${g}" ${g===cur?'selected':''}>${g}</option>`).join('')}

window.HWF={FORMS,isForm,howLabel,phOn,edited,parseHow,parseData,open,paginate,adminView,adminPrintAll,adminHowOpts,specEditor,META};
})();
