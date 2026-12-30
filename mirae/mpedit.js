/* (12.29) 월별 세부운영계획 화면: 일정에서 저절로 채운 계획서를 결재 서식 모양 그대로 띄워 놓고 바로 고칩니다.
   왼쪽 = 결재 전에 볼 것(점검표), 오른쪽 = 계획서. 고친 글은 서버 '세부계획' 탭에 칸마다 저장되고(쉬면 저절로), 안 고친 칸은 일정을 따라 계속 바뀝니다.
   자동 채움과 합치기 = mpauto.js(MPA.compose), 한글 파일 = mplan.js(MPlan.build). 이 파일은 화면·저장·점검만 맡습니다.
   화면의 글 칸은 모두 .e[data-p="묶음:자리…"], 떠 있는 글의 원본은 S.E, 고치면 commit(묶음)이 저장할 값으로 바꿔 put 합니다. */
(function(){
const A=window.MIRAE,P=window.MPA,W=window.MPlan;if(!A||!P||!W)return;
const {esc,mins,dur,fmtH,linesOf}=A,{same,clone,uniq,sl,dw,dot}=P;
const H=v=>{v=Math.round(v*10)/10;return v?String(v):'0'},TPL='tpl/monthly.hwpx?v=3';
let S=null;const MEM={};
const NAME={목적:'연수 목적',근거:'추진 근거',중점:'중점 운영 현황',각주:'일정표 아래 ※ 글',팀:'팀 이름',작성:'작성 연월',보조:'보조 강사 현황',강사수:'강사구성 현황',명단:'강사 명단',등급:'강사 등급',교수요원:'교수요원 수',인원:'연수생 수',숙제:'챙길 것',과제없음:'과제 없는 강좌',확인:'확인 표시','칸:일정':'일정표 칸','칸:요목':'교수요목 칸'};
const kName=k=>{const n=k.split('|')[2];if(NAME[n])return NAME[n];const b=/^행사:(.*)$/.exec(n),x=b&&S.P&&S.P.B.find(q=>q.id===b[1]);return x?x.title+' 상자':n};
// ---------- 저장: 칸마다 {값, 판}. 쉬면 저절로, 못 보내면 이 PC에 보관 ----------
const cur=k=>k in S.ch?S.ch[k]:S.db[k]?S.db[k].v:null;
const bkey=()=>`mirae_mpe|${S.g}|${S.ym}`;
function keep(){try{Object.keys(S.ch).length?localStorage.setItem(bkey(),JSON.stringify(S.ch)):localStorage.removeItem(bkey())}catch(e){}}
function put(k,v,raw){if(v===undefined)v=null;const b=cur(k);if(same(b,v))return false;
  if(!raw){const t=Date.now(),l=S.un[S.un.length-1];if(!l||l.k!==k||l.f!==S.fp||t-l.t>1500)S.un.push({k,v:clone(b),f:S.fp,t});else l.t=t;if(S.un.length>300)S.un.shift();S.re=[]}
  S.ch[k]=clone(v);keep();say('고치는 중');clearTimeout(S.tS);S.tS=setTimeout(flush,1500);clearTimeout(S.tC);S.tC=setTimeout(()=>{if(S){calc();drawChecks();rosN()}},450);return true}
function undo(redo){const a=redo?S.re:S.un,b=redo?S.un:S.re,x=a.pop();if(!x){say(redo?'다시 할 것이 없습니다':'되돌릴 것이 없습니다');return}
  b.push({k:x.k,v:clone(cur(x.k)),f:x.f,t:0});put(x.k,x.v,true);calc();drawAll();if(x.f)focusP(x.f)}
function say(t,bad){const e=S&&S.el.querySelector('.mst');if(e){e.textContent=t||'';e.classList.toggle('bad',!!bad)}}
const ask=(fn,...args)=>A.post_({sess:A.SESS,fn,args},{ybg:true}).then(r=>typeof r==='string'?JSON.parse(r):r);
async function flush(force){if(!S)return true;const T=S;clearTimeout(T.tS);if(T.busy)return T.busy.then(()=>Object.keys(T.ch).length&&S===T?flush(force):true);
  const ks=Object.keys(T.ch).filter(k=>!T.clash[k]||force).slice(0,50);if(!ks.length){if(!Object.keys(T.clash).length)say(T.at?`저장됨 ${T.at}`:'');return !Object.keys(T.ch).length}
  const send={};ks.forEach(k=>send[k]={v:T.ch[k],n:T.db[k]?T.db[k].n:0});say('저장하는 중…');
  T.busy=ask('apiPlanSave',JSON.stringify(send),!!force).then(r=>{for(const k of ks){if(k in r.done){T.db[k]={v:send[k].v,by:A.ME&&A.ME.name||'',at:r.at,n:r.done[k]};if(same(T.ch[k],send[k].v))delete T.ch[k];delete T.clash[k]}else if(r.clash&&k in r.clash)T.clash[k]=r.clash[k]||{}}
      T.at=String(r.at||'').slice(11);T.fail=0;memo(T);if(S===T){keep();drawClash()}return true})
    .catch(e=>{T.fail=(T.fail||0)+1;if(S===T){say(`저장하지 못했습니다(${e&&e.message||'인터넷 연결'}). 고친 글은 이 PC에 보관했고, 잠시 뒤 다시 저장합니다`,true);clearTimeout(T.tS);T.tS=setTimeout(flush,Math.min(60,8*T.fail)*1000)}return false})
    .finally(()=>{T.busy=null});
  const ok=await T.busy;if(S!==T||!ok)return ok;const left=Object.keys(T.ch).filter(k=>!T.clash[k]);if(left.length)return flush();if(Object.keys(T.clash).length){say('먼저 고친 분이 있어 저장하지 못한 칸이 있습니다',true);return false}say(`저장됨 ${T.at}`);return true}
const memo=T=>{MEM.db=T.db;try{localStorage.setItem('mirae_mpe_db',JSON.stringify(T.db))}catch(e){}};
function drawClash(){const b=S.el.querySelector('.mcl'),ks=Object.keys(S.clash);b.innerHTML=ks.map(k=>{const c=S.clash[k];return `<div><b>${esc(c.by||'다른 분')}</b>님이 ${esc(String(c.at||'').slice(5))}에 <b>${esc(kName(k))}</b>을(를) 먼저 고쳤습니다. <button data-u="mine" data-k="${esc(k)}">내 글로 저장</button> <button data-u="their" data-k="${esc(k)}">그분 글로 바꾸기</button></div>`}).join('')}
// ---------- 자료 → 화면에 띄울 글 ----------
function calc(){S.P=P.compose(S.g,S.ym,cur,{HW:S.hw,rooms:S.rooms});S.sig=JSON.stringify([S.P.D,S.P.B.map(b=>[b.id,b.on,b.from,b.ask,b.was]),S.P.old])}
const txt=a=>(a||[]).join('\n'),arr=t=>String(t||'').split('\n').map(x=>x.replace(/\s+$/,''));
function model(){const {D,F,B,S:st}=S.P,E=S.E={};for(const g of ['목적','근거','각주'])E[g]=F[g].v.filter(Boolean);E.중점=clone(F.중점.v)||[];E.팀=F.팀.v;E.작성=F.작성.v;E.보조=clone(F.보조.v);E.강사수=clone(st.v);
  E.일정={};for(const d of D.days)for(const x of d.items||[])x.seg.forEach((s,j)=>E.일정[`${x.k}@${j}`]={v:clone(s),a:x.auto[j]});
  E.요목={};for(const x of D.lects)E.요목[x.id||x.title]={v:{y:clone(x.y),t1:clone(x.t1),t2:clone(x.t2)},a:x.auto,x};
  E.행사={};for(const b of B)E.행사[b.id]={b,t:b.box.title,rows:b.box.rows.map(r=>r[1].slice()),rl:b.box.rows.map(r=>r[0]),secs:clone(b.box.secs)}}
const clean=a=>a.map(x=>String(x).trim()).filter(Boolean);
// 고친 묶음을 저장할 값으로: 자동 글과 같아지면 비움(null)
function commit(g,id){const {P:Q,E}=S,F=Q.F;
  if(g==='목적'||g==='근거'||g==='각주'){const v=clean(E[g]);return put(F[g].k,same(v,F[g].auto.filter(Boolean))?null:{x:v,a:F[g].auto})}
  if(g==='중점'){const v=E.중점.map(f=>({t:f.t.trim(),s:clean(f.s)})).filter(f=>f.t||f.s.length);return put(F.중점.k,same(v,F.중점.auto)?null:{x:v,a:F.중점.auto})}
  if(g==='팀'||g==='작성'){const v=E[g].trim();return put(F[g].k,!v||v===F[g].auto?null:{x:v,a:F[g].auto})}
  if(g==='보조'){const v=E.보조.filter(x=>x.title||x.who);return put(F.보조.k,same(v,F.보조.auto)?null:{x:v,a:F.보조.auto})}
  if(g==='강사수')return put(Q.S.k,same(E.강사수,Q.S.auto)?null:{x:E.강사수.slice(),a:Q.S.auto});
  if(g==='일정'){const k=`${S.g}|${S.ym}|칸:일정`,m=clone((cur(k)||{}).x||{}),c=E.일정[id];if(same(c.v,c.a))delete m[id];else m[id]={x:c.v,a:c.a};return put(k,Object.keys(m).length?{x:m}:null)}
  if(g==='요목'){const k=`${S.g}|${S.ym}|칸:요목`,m=clone((cur(k)||{}).x||{}),c=E.요목[id],o=m[id]||{};for(const f of ['y','t1','t2']){const v=clean(c.v[f]);if(same(v,c.a[f]))delete o[f];else o[f]={x:v,a:c.a[f]}}if(Object.keys(o).length)m[id]=o;else delete m[id];return put(k,Object.keys(m).length?{x:m}:null)}
  if(g==='행사'){const c=E.행사[id],b=Q.B.find(q=>q.id===id)||c.b,a=b.auto,v={},o=(cur(b.k)||{}).x||(b.from==='prev'?b.v:{});if(o.x)v.x=1;if(o.on)v.on=1;if(o.all)v.all=o.all;if(o.f!=null)v.f=o.f;if(a.due)v.due=a.due;
    if(c.t.trim()&&c.t.trim()!==a.title)v.t=c.t.trim();c.rows.forEach((r,i)=>{const w=r.filter((x,j)=>x||j<r.length-1);if(!same(w,a.rows[i][1])){(v.r=v.r||{})[i]=w;(v.ra=v.ra||{})[i]=a.rows[i][1]}if(c.rl[i]!==a.rows[i][0])(v.rl=v.rl||{})[i]=c.rl[i]});
    const s=c.secs.filter(z=>z.h.trim()||(z.li||[]).some(Boolean)||z.t||z.moo).map(z=>z.li?{...z,li:z.li.filter(x=>x.replace(/^-\s*/,'').trim())}:z);if(!same(s,clone(a.secs))){v.s=s;v.sa=clone(a.secs)}
    return put(b.k,Object.keys(v).some(x=>x!=='due')?{x:v}:null)}}
// 상자 넣기·빼기·서식 고르기처럼 글이 아닌 것
function boxSet(id,fn){const b=S.P.B.find(q=>q.id===id);commit('행사',id);const v=clone((cur(b.k)||{}).x||{});if(b.from==='prev'&&!Object.keys(v).length&&S.E.행사[id])Object.assign(v,{t:b.v.t});fn(v);for(const k of Object.keys(v))if(v[k]===undefined||v[k]===null)delete v[k];put(b.k,Object.keys(v).some(x=>x!=='due')?{x:v}:null);redo()}
function redo(){calc();const y=S.pp.scrollTop;drawAll();S.pp.scrollTop=y}
// ---------- 계획서 그리기 ----------
const ed=(p,t,c,ph)=>`<div class="e${c?' '+c:''}" contenteditable="${S.on?'plaintext-only':'false'}" spellcheck="false" data-p="${esc(p)}"${ph?` data-ph="${esc(ph)}"`:''}>${esc(t)}</div>`;
const lineL=(g,a,mk,ph)=>(a.length?a:['']).map((x,i)=>`<div class="ln"><i>${mk}</i>${ed(g+':'+i,x,'',ph)}</div>`).join('');
const bar=(n,t)=>`<div class="mhb"><b>${n}</b><span>${t}</span></div>`,h2=t=>`<h2>${t}</h2>`,h3=(t,u)=>`<h3>❑ ${t}${u?`<small>${u}</small>`:''}</h3>`;
const tag=(from,k)=>from==='draft'||from==='prev'?`<span class="ui dft">${from==='prev'?'지난 기수 글로 채운 초안':'초안'} <button data-u="ok" data-k="${k}">이대로 쓰기</button></span>`:'';
const FX='<span class="ui fx">고침</span>',col=w=>{const s=w.reduce((a,b)=>a+b,0);return `<colgroup>${w.map(x=>`<col style="width:${(x/s*100).toFixed(2)}%">`).join('')}</colgroup>`};
const img=(n,c)=>S.im&&S.im[n]?`<img class="${c}" src="${S.im[n]}" alt="">`:'';
const SEC={
표지(){const D=S.P.D;return `<div class="cv0">${img('image1.png','')}</div><div class="cvt"><b>${D.year}년 제${D.g}기(${D.month}월)</b><p>6급 미래인재 성장과정<br>세부 운영계획</p></div><div class="cve">${img('image2.png','')}</div><div class="cvd">${ed('작성',S.E.작성,'c')}</div><div class="cvo">${img('image3.png','')}<p>경기도교육청율곡연수원<br><small>【행정연수부】</small></p></div>`},
목적:()=>h2('1. 연수 목적')+lineL('목적',S.E.목적,'❑','연수 목적'),
근거:()=>h2('2. 추진 근거'+tag(S.P.F.근거.from,'근거'))+lineL('근거',S.E.근거,'❑','문서 제목(부서-번호, 날짜)'),
중점(){const a=S.E.중점.length?S.E.중점:[{t:'',s:['']}],f=S.P.F.중점.from;return h2(`3. ${S.P.D.month}월 교과 중점 운영 현황`+tag(f,'중점'))+`<div class="${f==='draft'||f==='prev'?'dr':''}">`+a.map((x,i)=>`<div class="ln bd"><i>❑</i>${ed(`중점:${i}:t`,x.t,'','이 달의 초점')}</div>`+(x.s||[]).map((y,j)=>`<div class="ln in"><i>◦</i>${ed(`중점:${i}:s:${j}`,y,'','강좌와 내용')}</div>`).join('')).join('')+'</div>'},
표(){const D=S.P.D,M=D.months,c=M[M.length-1],v=c.byR,T=v.reduce((a,b)=>a+b,0)||1,p1=x=>(Math.round(x*10)/10).toFixed(1),nm=['공직가치','리더십','직무공통,심화','경기교육','정책연구','디지털역량','변혁적역량','행정'],gr={0:['공통역량',2],2:['직무역량',1],3:['미래역량',4],7:['행정',1]};
  const f=a=>a[0]?`${a[0]}일(${H(a[1])}h)`:'-',st=(x,last)=>{const w=x.staff||[],n=w.slice(0,7).reduce((a,b)=>a+(+b||0),0),e=i=>last?ed('강사수:'+i,w[i]?String(w[i]):'','c','-'):(w[i]?String(w[i]):'-');
    return `<tr><td rowspan="2">${x.label}</td><td>강사 수</td><td><b data-n="sum">${n||'-'}</b></td>${[0,1,2,3,4,5,6,7].map(i=>`<td>${e(i)}</td>`).join('')}</tr><tr><td>비율(%)</td><td>${n?100:'-'}</td>${[0,1,2,3,4,5,6].map(i=>`<td data-n="${last?'p'+i:''}">${w[i]?(w[i]/n*100).toFixed(1):'-'}</td>`).join('')}<td>-</td></tr>`};
  return h2('4. 교재 책자 제작(안)')+`<table class="t">${col([8,12,22,12])}<tr><th>배부월</th><th>교재명</th><th>공유방법</th><th>비고</th></tr><tr><td>${D.month}월</td><td>${D.month}월 교재</td><td class="l">◦ 매주 연수 전 공개<br>&nbsp;&nbsp;연수생 페이지 [자료]</td><td>종이없는 연수 운영</td></tr></table>`
  +h2(`5. ${D.month}월 연수 운영 방법 및 내용`)+h3('교과 편성 비율')+`<table class="t">${col([7733,9912,11622,11622,7958])}<tr><th>구분</th><th>세부영역</th><th>시간수(h)</th><th>비율(%)</th><th>비고</th></tr>${nm.map((n,i)=>`<tr>${gr[i]?`<td rowspan="${gr[i][1]}">${gr[i][0]}</td>`:''}<td>${n}</td><td>${H(v[i])}</td><td>${p1(v[i]/T*100)}</td>${i?'':'<td rowspan="9"></td>'}</tr>`).join('')}<tr class="b"><td colspan="2">소계</td><td>${H(c.total)}</td><td>${c.total?100:0}</td></tr></table>`
  +h3('역량군별 편성 현황','(단위: h)')+`<table class="t">${col([5297,...Array(10).fill(4347)])}<tr><th rowspan="2">구분</th><th colspan="2">공통역량</th><th colspan="2">직무역량</th><th colspan="4">미래역량</th><th rowspan="2">행정</th><th rowspan="2">계</th></tr><tr>${['공직<br>가치','리더십','직무<br>공통','직무<br>심화','경기<br>교육','정책<br>연구','디지털','변혁적'].map(x=>`<th class="s">${x}</th>`).join('')}</tr>${M.map(x=>`<tr><td>${x.label}</td>${x.byC.map(h=>`<td>${H(h)}</td>`).join('')}<td><b>${H(x.total)}</b></td></tr>`).join('')}</table>`
  +h3('연수 운영 형태')+`<table class="t">${col([7205,7685,7685,7685,9316,9186])}<tr><th rowspan="2">구분</th><th colspan="3">대면</th><th rowspan="2">비대면</th><th rowspan="2">계</th></tr><tr><th class="s">본원(숙박)</th><th class="s">본원</th><th class="s">외부</th></tr>${M.map(x=>`<tr><td>${x.label}</td><td>${f(x.form.숙박)}</td><td>${f(x.form.본원)}</td><td>${f(x.form.외부)}</td><td>${f(x.form.비대면)}</td><td><b>${x.days}일(${H(x.total)}h)</b></td></tr>`).join('')}</table>`
  +h3('수업 방법(h)','(단위: h)')+`<table class="t">${col([8222,...Array(7).fill(4966),5790])}<tr><th>구분</th>${['강의','강의<br>실습','토의<br>토론','현장<br>체험','자기<br>주도','워크숍','자치회','계'].map(x=>`<th class="s">${x}</th>`).join('')}</tr>${M.map(x=>`<tr><td>${x.label}</td>${x.meth.map(h=>`<td>${h?H(h):'-'}</td>`).join('')}<td><b>${H(x.meth.reduce((a,b)=>a+b,0))}</b></td></tr>`).join('')}</table>`
  +h3('강사구성 현황')+`<table class="t">${col([2717,4415,3775,4013,4296,4296,4296,4519,4802,4988,5459])}<tr><th rowspan="2">월</th><th rowspan="2">구분</th><th rowspan="2">합계</th><th colspan="4">외부 강사</th><th colspan="2">내부 강사</th><th rowspan="2" class="s">기타<br>(보조강사)</th><th rowspan="2" class="s">교수요원</th></tr><tr>${['특별Ⅰ','특별Ⅱ','일반Ⅰ','일반Ⅱ','일반Ⅰ','일반Ⅱ'].map(x=>`<th class="s">${x}</th>`).join('')}</tr>${M.map((x,i)=>st(x,i===M.length-1)).join('')}</table>
  <div class="ui row"><button data-u="grade">강사 등급 정하기${S.P.S.no?` (${S.P.S.no}명 남음)`:''}</button><button data-u="staff0"${S.P.S.from?'':' hidden'}>저절로 센 수로 바꾸기</button><span>등급을 정해 두면 강사 수를 저절로 셉니다. 숫자를 눌러 바로 고칠 수도 있습니다.</span></div>`},
일정(){const D=S.P.D,T=['09:00~09:50','10:00~10:50','11:00~11:50','12:00<br>~13:00','13:00~13:50','14:00~14:50','15:00~15:50','16:00~16:50'],cx=(x,g)=>{const j=x.seg[g]?g:0,k=`${x.k}@${j}`,c=S.E.일정[k];return `<div class="cx" data-d="${x.date}" data-i="${x.i}">${same(c.v,c.a)?'':FX}${ed(`일정:${k}:0`,c.v[0],'bd')}${ed(`일정:${k}:1`,c.v[1],'','강사')}</div>`};
  return h2(`1. ${D.month}월 연수 일정표`)+`<table class="tt">${col([2892,6006,6073,5759,2837,6197,5835,5466,5056,2972])}<tr><th rowspan="2">일자</th>${['1교시','2교시','3교시','점심','4교시','5교시','6교시','7교시','저녁'].map(x=>`<th>${x}</th>`).join('')}</tr><tr>${T.map(x=>`<th class="s">${x}</th>`).join('')}<th>운영</th></tr>`
  +D.days.map(d=>{const h=`<td class="d" data-d="${d.date}" title="일정에서 이 날 열기">${d.md}<br>(${d.wd})</td>`;if(d.hol)return `<tr class="hol">${h}<td colspan="8" class="l">${esc(d.hol)}</td><td></td></tr>`;const {cells,eve}=W.dayCells(d);
    return `<tr>${h}${cells.map(x=>x.xs?`<td colspan="${x.n}" class="l">${x.xs.map(([y,g])=>cx(y,g)).join('')}</td>`:`<td colspan="${x.n}" class="lu">${x.lunch||''}</td>`).join('')}<td class="md${d.mode?'':' no'}" data-d="${d.date}">${esc(d.mode||'빈칸')}${eve.map(y=>cx(y,0)).join('')}</td></tr>`}).join('')+'</table>'},
각주:()=>lineL('각주',S.E.각주,'※',''),
요목(){const D=S.P.D,L=D.lects,sp=(i,f)=>{if(i&&f(L[i])===f(L[i-1]))return 0;let n=1;while(i+n<L.length&&f(L[i+n])===f(L[i]))n++;return n};
  return h2(`2. ${D.month}월 연수과정 및 교수요목, 강사 현황`)+`<table class="tt y">${col([1721,1721,12600,9131,7240,6391,1900,1721,3300])}<tr><th>역량군</th><th>역량</th><th>강의명</th><th>교수요목</th><th>추천강사 1</th><th>추천강사 2</th><th>강의<br>일자</th><th>시수</th><th>강의<wbr>방법</th></tr>${L.map((x,i)=>{const id=x.id||x.title,c=S.E.요목[id],g=sp(i,z=>z.grp),f=sp(i,z=>z.grp+'|'+z.fname),n=x.fname.replace(/역량$/,'')||'',q=k=>`<div class="cx" data-l="${esc(id)}" data-d="${x.date}" data-i="${x.i}">${same(c.v[k],c.a[k])?'':FX}${ed(`요목:${id}:${k}`,txt(c.v[k]),'c',k==='y'?'교수요목':'강사')}</div>`,ms=uniq([...P.METHS,x.method]);
    return `<tr>${g?`<td rowspan="${g}" class="v"><span>${esc(x.grp||'없음')}</span></td>`:''}${f?`<td rowspan="${f}" class="v"><span>${esc(n||'없음')}</span></td>`:''}<td>${esc(x.title)}</td><td>${q('y')}</td>${c.v.t2.length||c.a.t2.length?`<td>${q('t1')}</td><td>${q('t2')}</td>`:`<td colspan="2">${q('t1')}</td>`}<td class="nr">${esc(x.dates)}</td><td class="nr">${H(x.hours)}</td>${S.on&&x.id&&!A.RO?`<td class="nr mtc${x.method?'':' no'}"><span>${esc(x.method||'고르기')}</span><select class="mtd${x.method?'':' no'}" data-m="${esc(x.id)}" aria-label="강의방법" title="고르면 강의 목록에 저장됩니다(두 기수 함께)"><option value="">고르기</option>${ms.map(m=>`<option${m===x.method?' selected':''}>${esc(m)}</option>`).join('')}</select></td>`:`<td class="nr">${esc(x.method)}</td>`}</tr>`}).join('')}</table><div class="ln"><i>※</i><div>기본 프로그램 방향에 맞추되 연수원 사정에 따라 탄력적으로 구성·조정</div></div>`},
보조(){const a=S.E.보조;return h2(`3. ${S.P.D.month}월 보조 강사 현황`)+`<table class="tt a">${col([6295,18834,9607,9608,5542])}<tr><th>날짜</th><th>강의명</th><th colspan="2">보조강사 현황</th><th>비고</th></tr>${a.length?a.map((x,i)=>`<tr><td>${ed(`보조:${i}:md`,x.md,'c','날짜')}</td><td>${ed(`보조:${i}:title`,x.title,'c','강의명')}</td><td>${ed(`보조:${i}:who`,x.who,'c','보조강사')}</td><td>${ed(`보조:${i}:n`,x.n,'c','인원')}</td><td><button class="ui del" data-u="adel" data-i="${i}" title="이 줄 빼기">✕</button></td></tr>`).join(''):'<tr><td>-</td><td>해당 없음</td><td></td><td></td><td></td></tr>'}</table><div class="ui row"><button data-u="aadd">보조강사 줄 더하기</button></div>`},
행사(){const B=S.P.B,on=B.filter(b=>b.on),off=B.filter(b=>!b.on);return on.map((b,i)=>`<section class="pg bx" data-s="행사:${esc(b.id)}">${boxH(b,i)}</section>`).join('')+`<section class="pg ui ad"><b>상자 더하기</b><select data-u="badd"><option value="">이 달 강좌에서 고르기</option>${off.map(b=>`<option value="${esc(b.id)}">${sl(b.first)} ${esc(b.title)}${b.v.x?' (뺀 상자)':''}</option>`).join('')}</select><span>밖으로 나가는 강좌, 입교식 같은 행사, 과제가 있는 강좌는 저절로 들어옵니다.</span><label>연수생 수 <input data-u="np" inputmode="numeric" size="3" maxlength="3" value="${esc(S.P.n)}">명</label></section>`}};
const sub=x=>/^-\s/.test(x);
function boxH(b,i){const c=S.E.행사[b.id],p='행사:'+b.id,F=b.box.forms||[],fv=(b.v||{}).f??b.auto.fid,opts=window.HWF&&window.HWF.FORMS?Object.entries(window.HWF.FORMS):[],dr=b.from==='draft'||b.from==='prev';
  const hw=b.auto.hw&&(S.hw||[]).find(h=>h.id===b.auto.hw);
  return `<div class="ui bt">${tag(b.from,'행사:'+b.id)}<span class="sp"></span><button data-u="bday" data-id="${esc(b.id)}">일정에서 열기</button>${hw?'':`<label>제출 서식 <select data-u="bform" data-id="${esc(b.id)}"><option value="">없음</option>${opts.map(([k,f])=>`<option value="${k}"${fv===k?' selected':''}>${esc(f.name)}</option>`).join('')}</select></label>`}${hw&&b.auto.forms.length?`<button data-u="bfx" data-id="${esc(b.id)}">${fv===0?'제출 서식 넣기':'제출 서식 빼기'}</button>`:''}${b.from?`<button data-u="b0" data-id="${esc(b.id)}">저절로 채운 글로</button>`:''}<button data-u="bx" data-id="${esc(b.id)}">상자 빼기</button></div>
  <div class="${dr?'dr':''}"><div class="bh"><span>${i+1}.</span>${ed(p+':t',c.t,'','제목')}</div><div class="bo"><div>${img('image4.png','')}<b>행정연수부</b></div><div>${ed('팀',S.E.팀,'c')}</div></div>
  <h4>▢ 연수개요</h4><table class="t o">${col([18,82])}${c.rows.map((r,j)=>`<tr><th>${ed(`${p}:rl:${j}`,c.rl[j],'c')}</th><td class="l">${j===1?`<div class="mk">${ed(`${p}:r:${j}`,txt(r),'','한 줄에 하나씩')}</div>`:ed(`${p}:r:${j}`,txt(r),'',j===3?'장소':'')}</td></tr>`).join('')}</table>
  ${c.secs.map((s,k)=>`<div class="sc"><h4>▢ ${ed(`${p}:s:${k}:h`,s.h,'','소제목')}<button class="ui del" data-u="sdel" data-id="${esc(b.id)}" data-i="${k}" title="이 묶음 빼기">✕</button></h4>${s.t?`<table class="t">${col([20,18,62])}<tr><th colspan="2">일 시</th><th>주 요 내 용</th></tr>${s.t.map((t,j)=>{let n=1;while(t[0]&&s.t[j+n]&&!s.t[j+n][0])n++;return `<tr>${t[0]||!j?`<td rowspan="${n}">${ed(`${p}:s:${k}:t:${j}:0`,txt(t[0]),'c','날짜')}</td>`:''}<td>${ed(`${p}:s:${k}:t:${j}:1`,t[1],'c','시간')}</td><td>${ed(`${p}:s:${k}:t:${j}:2`,[].concat(t[2]||'').join('\n'),'c','내용')}</td></tr>`}).join('')}</table>`:''}
    ${s.moo?`<table class="t">${col([33,48,19])}<tr><th>구분</th><th>강좌명</th><th>학습시간</th></tr>${s.moo.map((t,j)=>`<tr>${j?'':`<td rowspan="${s.moo.length+(s.sum?1:0)}">${s.logo?img('image5.png','km'):''}${ed(`${p}:s:${k}:site:0`,(s.site||[])[0]||'','c','누리집 이름')}${ed(`${p}:s:${k}:site:1`,(s.site||[])[1]||'','c','주소')}</td>`}<td class="l">${ed(`${p}:s:${k}:moo:${j}:0`,t[0],'','강좌명')}</td><td>${ed(`${p}:s:${k}:moo:${j}:1`,t[1],'c','시간')}</td></tr>`).join('')}${s.sum?`<tr class="b"><td>${ed(`${p}:s:${k}:sum:0`,s.sum[0],'c')}</td><td>${ed(`${p}:s:${k}:sum:1`,s.sum[1],'c')}</td></tr>`:''}</table>`:''}
    ${s.li?(s.li.length||!(s.t||s.moo)?(s.li.length?s.li:['']):[]).map((x,j)=>`<div class="ln ${sub(x)?'in':''}"><i>${sub(x)?'-':'○'}</i>${ed(`${p}:s:${k}:li:${j}`,x.replace(/^-\s*/,''),'','내용')}</div>`).join(''):''}</div>`).join('')}
  <div class="ui row"><button data-u="sadd" data-id="${esc(b.id)}">소제목 더하기</button></div></div>
  ${F.map(f=>{const n=Math.min(f.n||1,2);return `<p class="ft">[서식] ${esc(f.nm||c.t)} 과제(온라인 제출)</p><div class="fm"><div class="fh ${f.sty}">${f.head.map((x,j)=>x?`<p class="h${j}">${esc(x)}</p>`:'').join('')}<div class="mt3">${f.meta.map(x=>`<span>${esc(x)}</span>`).join('')}</div></div>${f.cap?`<p class="fc">❏ ${esc(f.cap)}</p>`:''}${Array.from({length:n},()=>f.f.map(([l,o],j)=>`<p class="ff${o?' o':''}">${o||!j||f.sty==='A'?'▢ ':''}${esc(l)}</p>`).join('')).join('')}${(f.n||1)>n?`<p class="ui">같은 칸이 모두 ${f.n}번 되풀이됩니다</p>`:''}</div>`}).join('')}${F.length?`<div class="ui row"><span>${hw?`연수생 페이지 [과제] ‘${esc(hw.t)}’의 서식입니다. 칸 이름은 과제에서 고치면 여기에도 반영됩니다.`:'기본 서식입니다. 연수생 페이지 [과제]에 올리면 그 과제의 서식으로 바뀝니다.'}</span></div>`:''}`}
function drawAll(){model();const pg=(s,x)=>`<section class="pg${x?' '+x:''}">${s.map(k=>k[0]==='<'?k:`<div data-s="${k}">${SEC[k]()}</div>`).join('')}</section>`;
  S.pp.innerHTML=pg(['표지'],'cv')+pg([bar('Ⅰ','연수 운영 계획'),'목적','근거','중점','표'])+pg([bar('Ⅱ','교육과정 및 연수 일정표'),'일정','각주'])+pg(['요목','보조'])+`<div class="b3">${bar('Ⅲ','현장연수 등 중점 사항')}</div><div data-s="행사">${SEC.행사()}</div>`;drawChecks()}
function drawSec(id){const e=S.pp.querySelector(`[data-s="${CSS.escape(id)}"]`);if(!e)return;const b=/^행사:(.*)$/.exec(id);if(b){const on=S.P.B.filter(x=>x.on),i=on.findIndex(x=>x.id===b[1]);if(i>=0)e.innerHTML=boxH(on[i],i)}else e.innerHTML=SEC[id]()}
// ---------- 글 칸 하나: 읽고 쓰기 ----------
const secOf=p=>{const q=p.split(':');return q[0]==='행사'?`행사:${q[1]}`:q[0]==='강사수'?'표':q[0]==='작성'?'표지':q[0]};
// 여러 줄을 한 줄씩 다루는 칸이면 {a:줄 배열, i, pf:줄 앞 기호}
function LP(p){const q=p.split(':'),E=S.E;if(/^(목적|근거|각주)$/.test(q[0])){if(!E[q[0]].length)E[q[0]].push('');return {a:E[q[0]],i:+q[1],pre:q[0]}}
  if(q[0]==='중점'){if(!E.중점.length)E.중점.push({t:'',s:['']});if(q[2]==='s')return {a:E.중점[q[1]].s,i:+q[3],pre:`중점:${q[1]}:s`,foc:+q[1]}}
  if(q[0]==='행사'&&q[2]==='s'&&q[4]==='li'){const s=E.행사[q[1]].secs[q[3]];if(!s.li.length)s.li.push('');return {a:s.li,i:+q[5],pre:`행사:${q[1]}:s:${q[3]}:li`,lv:1}}return null}
function setP(p,t){const q=p.split(':'),E=S.E,one=t.replace(/\s*\n\s*/g,' ');S.fp=p;const L=LP(p);
  if(L){L.a[L.i]=(L.lv&&sub(L.a[L.i]||'')?'- ':'')+one;commit(q[0],q[1])}
  else if(q[0]==='중점'){E.중점[q[1]].t=one;commit('중점')}
  else if(q[0]==='팀'||q[0]==='작성'){E[q[0]]=one;commit(q[0]);if(q[0]==='팀')S.pp.querySelectorAll('.e[data-p="팀"]').forEach(e=>{if(e!==document.activeElement)e.textContent=one})}
  else if(q[0]==='강사수'){E.강사수[q[1]]=Math.max(0,parseInt(one.replace(/\D/g,''),10)||0);commit('강사수');const v=E.강사수,n=v.slice(0,7).reduce((a,b)=>a+b,0),z=S.pp.querySelector('[data-n="sum"]:not([x])'),all=S.pp.querySelectorAll('[data-n="sum"]');if(all.length)all[all.length-1].textContent=n||'-';for(let i=0;i<7;i++){const c=S.pp.querySelector(`[data-n="p${i}"]`);if(c)c.textContent=v[i]?(v[i]/n*100).toFixed(1):'-'}}
  else if(q[0]==='보조'){E.보조[q[1]][q[2]]=one;commit('보조')}
  else if(q[0]==='일정'){const id=q.slice(1,-1).join(':');E.일정[id].v[q[q.length-1]]=one;commit('일정',id)}
  else if(q[0]==='요목'){E.요목[q[1]].v[q[2]]=arr(t);commit('요목',q[1])}
  else if(q[0]==='행사'){const c=E.행사[q[1]];if(q[2]==='t')c.t=one;else if(q[2]==='r')c.rows[q[3]]=arr(t);else if(q[2]==='rl')c.rl[q[3]]=one;else{const s=c.secs[q[3]];if(q[4]==='h')s.h=one;else if(q[4]==='t')s.t[q[5]][q[6]]=q[6]==='0'?arr(t):one;else if(q[4]==='moo')s.moo[q[5]][q[6]]=one;else if(q[4]==='sum')s.sum[q[5]]=one;else if(q[4]==='site'){s.site=s.site||['',''];s.site[q[5]]=one}}commit('행사',q[1])}}
const multi=p=>/^요목:|^행사:[^:]+:r:|:t:\d+:0$/.test(p);
const read=e=>e.innerText.replace(/\u00a0/g,' ').replace(/\n$/,'');
// ---------- 커서 ----------
function off(e){const s=getSelection();if(!s.rangeCount||!e.contains(s.anchorNode))return [0,0];const r=s.getRangeAt(0),q=document.createRange();q.selectNodeContents(e);q.setEnd(r.startContainer,r.startOffset);const a=q.toString().length;return [a,a+r.toString().length]}
function caret(e,n){e.focus({preventScroll:true});const s=getSelection(),r=document.createRange(),w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);let t,c=n==null?1e9:n;while(t=w.nextNode()){if(c<=t.length){r.setStart(t,c);r.collapse(true);s.removeAllRanges();s.addRange(r);return}c-=t.length}r.selectNodeContents(e);r.collapse(false);s.removeAllRanges();s.addRange(r)}
const elP=p=>[...S.pp.querySelectorAll('.e')].find(e=>e.dataset.p===p);
function seen(e){const r=e.getBoundingClientRect(),v=S.pp.getBoundingClientRect();if(r.top<v.top+60||r.bottom>v.bottom-60)e.scrollIntoView({block:'center'})}
function focusP(p,n){const e=elP(p);if(!e)return false;caret(e,n);seen(e);return true}
function step(e,d){const L=[...S.pp.querySelectorAll('.e')],n=L[L.indexOf(e)+d];if(n){caret(n);seen(n)}return !!n}
const cRect=e=>{const s=getSelection();if(!s.rangeCount)return e.getBoundingClientRect();const r=s.getRangeAt(0).cloneRange();r.collapse(true);const q=r.getClientRects();return q.length?q[0]:e.getBoundingClientRect()};
function updown(e,d){const c=cRect(e),b=e.getBoundingClientRect(),lh=parseFloat(getComputedStyle(e).lineHeight)||20;if(d<0?c.top-b.top>lh*.8:b.bottom-c.bottom>lh*.8)return false;
  let best=null,bd=1e9;for(const x of S.pp.querySelectorAll('.e')){if(x===e)continue;const q=x.getBoundingClientRect();if(!q.width)continue;const dy=d>0?q.top-b.bottom:b.top-q.bottom;if(dy<-6)continue;const dx=c.left<q.left?q.left-c.left:c.left>q.right?c.left-q.right:0,k=dy+dx*2;if(k<bd){bd=k;best=x}}
  if(!best)return false;seen(best);const q=best.getBoundingClientRect(),y=d>0?q.top+Math.min(lh,q.height)/2:q.bottom-Math.min(lh,q.height)/2,x=Math.min(Math.max(c.left,q.left+1),q.right-1),r=document.caretRangeFromPoint&&document.caretRangeFromPoint(x,y);best.focus({preventScroll:true});if(r&&best.contains(r.startContainer)){const s=getSelection();s.removeAllRanges();s.addRange(r)}else caret(best,d>0?0:null);return true}
// 줄 나누기·합치기(되돌리기에서 한 단계로 따로 셈)
const brk=p=>{const l=S.un[S.un.length-1];if(l)l.t=0;if(p)S.fp=p};
const solo=f=>(e,...a)=>{brk(e.dataset.p);const r=f(e,...a);if(S)brk();return r};
function enter0(e){const p=e.dataset.p,L=LP(p),q=p.split(':'),[a,b]=off(e),t=read(e);
  if(L){const cur0=L.a[L.i]||'',pf=L.lv&&sub(cur0)?'- ':'';
    if(L.foc!=null&&!t.trim()){L.a.splice(L.i,1);S.E.중점.splice(L.foc+1,0,{t:'',s:L.a.splice(L.i)});if(!S.E.중점[L.foc+1].s.length)S.E.중점[L.foc+1].s=[''];commit('중점');drawSec('중점');focusP(`중점:${L.foc+1}:t`,0);return}
    L.a.splice(L.i,1,pf+t.slice(0,a),pf+t.slice(b));commit(q[0],q[1]);drawSec(secOf(p));focusP(`${L.pre}:${L.i+1}`,0);return}
  if(q[0]==='중점'){S.E.중점[q[1]].t=t.slice(0,a);S.E.중점[q[1]].s.unshift(t.slice(b));commit('중점');drawSec('중점');focusP(`중점:${q[1]}:s:0`,0);return}
  const m=/^(행사:([^:]+):s:(\d+)):(t|moo):(\d+):([12])$/.exec(p);if(m&&m[6]===(m[4]==='t'?'2':'1')){const s=S.E.행사[m[2]].secs[m[3]];s[m[4]].splice(+m[5]+1,0,m[4]==='t'?[null,'','']:['','']);commit('행사',m[2]);drawSec('행사:'+m[2]);focusP(`${m[1]}:${m[4]}:${+m[5]+1}:${m[4]==='t'?1:0}`,0);return}
  if(!updown(e,1))step(e,1)}
function back0(e){const p=e.dataset.p,L=LP(p),q=p.split(':'),t=read(e);
  if(L){const c=L.a[L.i]||'';if(L.lv&&sub(c)){L.a[L.i]=t;commit(q[0],q[1]);drawSec(secOf(p));focusP(p,0);return true}
    if(L.i>0){const pr=L.a[L.i-1],v=pr.replace(/^-\s*/,'').length;L.a.splice(L.i-1,2,pr+t);commit(q[0],q[1]);drawSec(secOf(p));focusP(`${L.pre}:${L.i-1}`,L.lv?v:pr.length);return true}
    if(L.foc!=null){const f=S.E.중점[L.foc],n=f.t.length;f.t+=t;L.a.splice(0,1);commit('중점');drawSec('중점');focusP(`중점:${L.foc}:t`,n);return true}
    if(!t&&L.a.length>1){L.a.splice(0,1);commit(q[0],q[1]);drawSec(secOf(p));focusP(`${L.pre}:0`,0);return true}return true}
  if(q[0]==='중점'&&+q[1]>0){const f=S.E.중점.splice(+q[1],1)[0],g=S.E.중점[q[1]-1];if(t.trim())g.s.push(t);g.s.push(...f.s);commit('중점');drawSec('중점');focusP(`중점:${q[1]-1}:s:${g.s.length-f.s.length-(t.trim()?1:0)}`,0);return true}
  const m=/^(행사:([^:]+):s:(\d+)):(t|moo):(\d+):(\d)$/.exec(p);if(m&&!t){const s=S.E.행사[m[2]].secs[m[3]],r=s[m[4]],i=+m[5];if(r.length>1&&r[i].slice(m[4]==='t'?1:0).every(x=>!String(x||'').trim())&&!(r[i][0]&&m[4]==='t'&&r[i][0].some&&r[i][0].some(Boolean)&&r[i+1]&&!r[i+1][0])){r.splice(i,1);commit('행사',m[2]);drawSec('행사:'+m[2]);const j=Math.max(0,i-1);focusP(`${m[1]}:${m[4]}:${j}:${m[4]==='t'?2:1}`);return true}}
  return false}
function paste0(e,text){const p=e.dataset.p,L=LP(p),q=p.split(':'),strip=x=>x.replace(/^\s*(?:[□❑▢■○◦●•❍▪※·]|[-–—]\s)\s*/,'').trim(),ls=text.replace(/\r/g,'').split('\n').map(x=>x.trim()).filter(Boolean);
  if(L&&ls.length>1){const [a,b]=off(e),t=read(e),o=L.a[L.i]||'',mk=x=>L.lv&&/^[-–—]\s/.test(x)?'- '+strip(x):strip(x),v=ls.map(mk),pf=L.lv&&sub(o)?'- ':'';v[0]=pf+t.slice(0,a)+v[0].replace(/^-\s/,'');const n=v[v.length-1].length;v[v.length-1]+=t.slice(b);L.a.splice(L.i,1,...v);commit(q[0],q[1]);drawSec(secOf(p));const last=v[v.length-1];focusP(`${L.pre}:${L.i+v.length-1}`,n-(L.lv&&sub(last)?2:0));return}
  document.execCommand('insertText',false,multi(p)?text.replace(/\r/g,'').replace(/\n+$/,''):ls.map((x,i)=>i||!off(e)[0]?strip(x):x).join(' '))}
const enter=solo(enter0),back=solo(back0),pasteL=solo(paste0),delL=solo(e=>{const p=e.dataset.p,L=LP(p),q=p.split(':'),[a]=off(e);L.a.splice(L.i,2,L.a[L.i]+L.a[L.i+1].replace(/^-\s*/,''));commit(q[0],q[1]);drawSec(secOf(p));focusP(p,a)});
// ---------- 점검표 ----------
const hash=t=>{let h=5381;for(const c of t)h=(h*33^c.charCodeAt(0))>>>0;return h.toString(36)};
const some=(a,n=4)=>a.slice(0,n).join(', ')+(a.length>n?` 외 ${a.length-n}`:'');
/* 강좌마다 계획서에 지금 적혀 있는 강사 글: [{id, t:강좌, L, at:[{v:글, w:자리, d:날짜, p:칸}…]}]. 상자의 본문은 '홍길동 외 3명'처럼 이름을 줄인 글만 */
function castAt(){const {D,B}=S.P,o={},put1=(id,t,v,w,p,d)=>{if(!v||!String(v).trim())return;const r=o[id||t]=o[id||t]||{id:id||t,t,L:id?A.lecById(id,S.g):null,at:[]};if(r.L&&A.noInv(r.L)&&!P.ppl(v).more)return;r.at.push({v:String(v),w,p,d})},cutN=v=>[...String(v).matchAll(/([가-힣]{2,4})\s*외\s*\d+\s*[명인](?![가-힣]*\s*(?:참석|참관))/g)].some(m=>P.isNm(m[1])&&!P.JOB.test(m[1]));
  for(const d of D.days)for(const x of d.items||[])x.seg.forEach((z,j)=>{if(!j||z[1]!==x.seg[0][1])put1(x.id,x.t,z[1],'일정표',`일정:${x.k}@${j}:1`,d.md)});
  for(const x of D.lects){put1(x.id,x.title,txt(x.t1),'교수요목',`요목:${x.id||x.title}:t1`);put1(x.id,x.title,txt(x.t2),'추천강사 2',`요목:${x.id||x.title}:t2`)}
  D.assist.forEach((x,i)=>{const l=D.lects.find(z=>z.title===x.title);put1(l&&l.id,x.title,x.who,'보조강사 현황',`보조:${i}:who`)});
  for(const b of B)if(b.on){b.box.rows.forEach((r,i)=>{if(r[0].replace(/\s/g,'')==='강사'||cutN(txt(r[1])))put1(b.id,b.title,txt(r[1]),'상자',`행사:${b.id}:r:${i}`)});
    b.box.secs.forEach((z,k)=>(z.li||[]).forEach((l,j)=>{if(cutN(l))put1(b.id,b.title,l.replace(/^[^:]*:\s*/,''),'상자',`행사:${b.id}:s:${k}:li:${j}`)}))}
  return Object.values(o).filter(r=>r.at.length)}
const where=l=>{const d=uniq(l.filter(z=>z.d).map(z=>z.d));return [d.length?'일정표 '+some(d,5):'',...uniq(l.filter(z=>!z.d).map(z=>z.w))].filter(Boolean).join(', ')};
// 이름이 다 안 적힌 강좌에 채울 만한 글: 이 계획서의 다른 칸, 지난 기수 명단, 강의 목록 메모. {w:어디서, v:글}
function cand(id){const L=A.lecById(id,S.g);if(!L)return null;const r=P.casts(S.g,S.ym,S.P.X).find(x=>x.id===id);if(!r||!r.c.more)return null;const t=P.say(r.c,1),pg=P.prevG(S.g),pv=((cur(`${pg}||명단`)||{}).x||{})[id],here=(castAt().find(x=>x.id===id)||{at:[]}).at.find(z=>P.full(t,z.v)),m=P.memoCast(L,r.c);
  return here?{w:here.d?`${here.d} 일정표에 적은 이름`:`${here.w}에 적은 이름`,v:here.v.replace(/\n/g,' ')}:pv&&P.full(t,pv)?{w:`${pg}기 강사 명단`,v:pv.replace(/\n/g,' ')}:m?{w:'강의 목록 메모',v:m}:null}
function checks(){const {g,ym,P:Q}=S,{D,F,B,S:st}=Q,out=[],add=(id,lv,t,o)=>out.push({id,lv,t,s:'',...o}),c=D.months[D.months.length-1],crs=P.courses(g,ym),ds=P.days(g,ym);
  // 글
  if(!F.목적.v.filter(Boolean).length)add('목적',1,'연수 목적이 비어 있습니다',{p:'목적:0'});
  const bs=F.근거.v.filter(Boolean);if(!bs.length)add('근거',1,'추진 근거가 비어 있습니다',{p:'근거:0'});else if(F.근거.from==='prev')add('근거',1,'추진 근거가 지난 기수 글입니다',{s:'문서번호와 날짜를 이번 기수 문서로 바꿔 주세요.',p:'근거:0',ok:'근거'});
  bs.forEach((x,i)=>{if(!/\([^()]*-\s*\d+\s*,\s*\d{4}\.\s*\d{1,2}\.\s*\d{1,2}\.?\s*\)$/.test(x))add('근거'+i,1,'문서번호나 날짜가 빠진 근거',{s:x,p:'근거:'+i})});
  if(!F.중점.v.length)add('중점',1,'중점 운영 현황이 비어 있습니다',{p:'중점:0:t'});else if(F.중점.from==='')add('중점',2,'중점 운영 현황을 강좌 이름으로만 채웠습니다',{s:'이 달의 초점을 적어 주세요.',p:'중점:0:t'});else if(F.중점.from!=='mine')add('중점',2,'중점 운영 현황은 초안입니다',{s:'읽어 보고 고치거나 이대로 쓰기를 눌러 주세요.',p:'중점:0:t',ok:'중점'});
  // 시수 표에서 빠지는 것
  const nmOf=k=>{const L=A.lecById(k,g);return L?L.t:k};
  if(c.noMeth.length)add('방법',1,`수업 방법이 빈 강좌 ${c.noMeth.length}개`,{s:some(c.noMeth.map(nmOf))+'. 이 시간은 수업 방법 표에 안 들어갑니다.',m:c.noMeth[0]});
  if(c.noField.length)add('분야',1,`역량이 빈 강좌 ${c.noField.length}개`,{s:some(c.noField)+'. 편성 비율에서 빠집니다.',d:(ds.find(x=>x.ss.some(z=>z.s.t===c.noField[0]))||{}).date});
  if(c.noForm.length)add('방식',1,`운영 방식이 빈 날 ${c.noForm.length}일`,{s:some(c.noForm.map(dw),6)+'. 운영 형태 표에서 빠집니다.',d:c.noForm[0]});
  // 일과 시간(9~12시, 13~17시)에 수업이 없는 곳
  {const mn=v=>{const m=/^(\d+):(\d+)/.exec(v||'');return m?+m[1]*60+ +m[2]:0},hole=ds.filter(x=>x.ss.length).map(({date,ss})=>{const end=Math.min(1020,...ss.filter(x=>/수료식/.test(x.s.t)).map(x=>mn(x.s.en))),gap=(a,b)=>b-a-ss.reduce((t,{s})=>t+Math.max(0,Math.min(b,mn(s.en))-Math.max(a,mn(s.st))),0),am=gap(540,720)>=50,pm=gap(780,Math.max(780,end))>=50;return am||pm?[date,dw(date)+(am&&pm?'':am?' 오전':' 오후')]:null}).filter(Boolean);
    if(hole.length)add('빈시간',2,`수업이 없는 시간이 있는 날 ${hole.length}일`,{s:some(hole.map(x=>x[1]),8),d:hole[0][0]})}
  // 운영 방식과 실, 실 예약
  const bad=[],w={};for(const {date,d,ss} of ds){const R=uniq(ss.flatMap(x=>A.rmList(x.s)));if(R.length&&d.mode){const ext=R.some(r=>!A.ROOMS.includes(r)),rem=R.every(r=>/원격/.test(r)),k=P.form(d.mode);if(k==='외부'&&!ext||k==='비대면'&&!rem||(k==='본원'||k==='숙박')&&(rem||R.every(r=>!A.ROOMS.includes(r))))bad.push([date,`${dw(date)} ${d.mode}인데 ${R.join(', ')}`])}
    for(const x of ss){const m=A.rmWarn(x.s,date);if(m)(w[m]=w[m]||[]).push(date)}}
  if(bad.length)add('방식실',1,`운영 방식과 실이 안 맞는 날 ${bad.length}일`,{s:some(bad.map(x=>x[1]),6),d:bad[0][0]});
  for(const [m,l] of Object.entries(w)){const u=uniq(l);add('실'+m,m==='실 미정'?1:2,{'실 미정':'실을 안 정한 날','다른 예약 있음':'같은 시간에 다른 과정 예약이 있는 날','실 미예약':'실 예약이 없는 날','장소 확정 전':'바깥 장소를 확정하지 않은 날'}[m]+` ${u.length}일`,{s:some(u.map(sl),12),d:u[0]})}
  // 강사
  const no=uniq(D.days.flatMap(d=>(d.items||[]).filter(x=>x.seg.some(z=>!String(z[1]||'').trim())).map(x=>`${d.md} ${x.auto[0][0].replace(/^\[[^\]]*\]\s*/,'')}`)));if(no.length)add('강사',1,`강사가 빈 교시 ${no.length}개`,{s:some(no),p:(D.days.flatMap(d=>d.items||[]).map(x=>x.seg.findIndex(z=>!String(z[1]||'').trim())>=0&&`일정:${x.k}@${x.seg.findIndex(z=>!String(z[1]||'').trim())}:1`).find(Boolean))});
  if(A.INVOK){const wait=[],none=[],diff=[];let wd0='',nd0='',dd0='';for(const e of crs){const L=e.L;if(!L||A.noInv(L)||P.SKIP.test(linesOf(L.tc)[0]||''))continue;const all=A.invLive(g,e.id),rows=e.xs.flatMap(x=>A.invLive(g,e.id,x.date,x.s));
      if(!rows.length&&!all.some(x=>(x.ss||[]).some(q=>q.d.slice(0,7)===ym))){none.push(e.title);nd0=nd0||e.xs[0].date}for(const n of uniq(rows.filter(x=>x.roomSt==='proposed').map(x=>x.name))){wait.push(`${n}(${sl(e.xs[0].date)} ${e.title})`);wd0=wd0||e.xs[0].date}
      for(const x of all)for(const q of x.ss||[]){if(q.d.slice(0,7)!==ym)continue;const z=e.xs.filter(y=>y.date===q.d);if(!z.length)diff.push(`${x.name} ${dw(q.d)} 초빙인데 그날 ‘${e.title}’이 없음`);else if(q.s&&!z.some(y=>y.s.st===q.s&&y.s.en===q.e))diff.push(`${x.name} ${dw(q.d)} 초빙 ${q.s}~${q.e}, 일정 ${z.map(y=>y.s.st+'~'+y.s.en).join(', ')}`);else continue;dd0=dd0||q.d}}
    if(diff.length)add('초빙다름',1,`초빙한 날짜·시간과 일정이 다른 강사 ${diff.length}건`,{s:some(uniq(diff),6),d:dd0});if(wait.length)add('수락',2,`아직 수락하지 않은 강사 ${wait.length}명`,{s:some(wait,8),d:wd0});if(none.length)add('초빙전',2,`초빙을 시작하지 않은 강좌 ${none.length}개`,{s:some(none,8),d:nd0})}
  // 강사 이름: 계획서를 결재하면 강사 초빙도 승인된 것이라 전원의 이름이 있어야 함
  {const bare=[],sec=[];for(const r of castAt()){const cs=r.at.map(z=>({...z,c:P.ppl(z.v)})),bad=cs.filter(z=>z.c.more),of=w=>cs.filter(z=>z.w===w),nm=l=>uniq(l.flatMap(z=>P.names(z.c)));
      // 이름을 적은 강사들 사이에 직책만 적힌 분
      if(r.L){const l=[...of('일정표'),...of('교수요목')],no=uniq(l.flatMap(z=>z.c.a.filter(p=>!p.name&&!P.SKIP.test(p.t)).map(p=>p.t)));if(no.length&&nm(l).length)bare.push([`${r.t}(${no.join(', ')})`,r.id])}
      if(bad.length){const cnt=z=>P.men(z.c).length,k=Math.max(...bad.map(cnt)),m=Math.max(...bad.map(z=>cnt(z)+z.c.more))-k,q=cand(r.id);
        add('전원'+r.id,1,`‘${r.t}’ 강사 ${k?`${k+m}명 가운데 `:''}${m}명의 이름이 없습니다`,{s:`${uniq(bad.map(z=>z.v.replace(/\n/g,' '))).join(' / ')} (${where(bad)})${q?`. ${q.w}: ${q.v}`:''}`,p:bad[0].p,q,b:[...(q?[['이 이름으로 채우기','rosf',r.id]]:[]),...(r.L?[['강사 명단 적기','ros',r.id]]:[])],nc:1});continue}
      const d=of('일정표'),y=of('교수요목'),t2=of('추천강사 2');if(t2.length&&!nm(t2).length&&!P.SKIP.test(t2[0].v))sec.push([`${r.t}(${t2[0].v.replace(/\n/g,' ')})`,t2[0].p]);if(!r.L)continue;
      const a=nm(d),b0=nm(y),all=cs.filter(z=>!P.SKIP.test(z.v));if(!a.length&&!b0.length){if(all.length)bare.push([`${r.t}(${all[0].v.replace(/\n/g,' ')})`,r.id]);continue}
      {const pg=P.prevG(g),v0=((cur(`${pg}||명단`)||{}).x||{})[r.id],n0=v0?P.names(v0):[],n1=uniq([...a,...b0]);if(n0.length>n1.length&&!((cur(`${g}||명단`)||{}).x||{})[r.id])add('적음'+r.id,1,`‘${r.t}’ 강사가 지난 기수보다 적습니다`,{s:`${pg}기 ${n0.length}명(${n0.join(', ')}), ${g}기 ${n1.length}명(${n1.join(', ')}). 이번 기수 강사를 모두 적어 주세요.`,p:(y[0]||d[0]||cs[0]).p,b:[['강사 명단 적기','ros',r.id]]})}
      const o1=a.filter(n=>!b0.includes(n)&&!nm(t2).includes(n)),o2=b0.filter(n=>!a.includes(n));if(d.length&&y.length&&(o1.length||o2.length))add('이름'+r.id,1,`‘${r.t}’ 강사가 일정표와 교수요목에서 다릅니다`,{s:a.length&&b0.length?[o1.length?'일정표에만: '+o1.join(', '):'',o2.length?'교수요목에만: '+o2.join(', '):''].filter(Boolean).join(' / '):`일정표 ${uniq(d.map(z=>z.v)).join(', ')} / 교수요목 ${y[0].v.replace(/\n/g,' ')}`,p:y[0].p})}
    if(bare.length)add('기관강사',1,`강사 이름 없이 기관·직책만 적힌 강좌 ${bare.length}개`,{s:some(bare.map(x=>x[0]),8),u:'ros',v:bare[0][1]});
    if(sec.length)add('추천2',2,`추천강사 2에 기관 이름만 있는 강좌 ${sec.length}개`,{s:some(sec.map(x=>x[0]),8),p:sec[0][1]});
    D.assist.forEach((x,i)=>{const n=P.names(x.who||'').length,m=parseInt(x.n,10);if(n&&m&&n!==m)add('보조'+i,1,`‘${x.title}’ 보조강사 이름은 ${n}명, 인원은 ${m}명입니다`,{p:`보조:${i}:n`})})}
  if(!st.v.slice(0,7).some(Boolean))add('구성',1,'강사구성 현황이 비어 있습니다',{s:`강사 ${st.no}명의 등급을 정하면 저절로 채워집니다.`,u:'grade'});else if(!st.from&&st.no)add('등급',2,`등급을 정하지 않은 강사 ${st.no}명`,{s:'강사구성 현황의 수에서 빠져 있습니다.',u:'grade'});else if(st.old)add('구성변',2,'강사구성 현황을 적은 뒤로 강사가 바뀌었습니다',{s:`적은 수 합계 ${st.v.slice(0,7).reduce((a,b)=>a+(+b||0),0)}명, 지금 센 수 ${st.auto.slice(0,7).reduce((a,b)=>a+b,0)}명${st.no?`(등급 모름 ${st.no}명)`:''}`,u:'grade'});
  // Ⅲ 상자
  for(const b of B){const p='행사:'+b.id,x=b.box,t=x.title;if(b.was)add('전'+b.id,2,`‘${b.title}’ 상자가 없습니다`,{s:`지난 기수 계획에는 ‘${b.was}’ 상자가 있었습니다.`,b:[['상자 넣기','bon',b.id],['이번에는 없음','boff',b.id]],nc:1});
    else if(b.ask)add('묻'+b.id,2,`‘${b.title}’에 낼 과제가 있나요?`,{s:`${sl(b.first)} ${b.kind==='rem'?'원격 강좌':'연수생 주도 강좌'}입니다. 과제가 있으면 상자에 제출 서식과 기한이 들어가야 합니다.${P.memoOut(A.lecById(b.id,g))?' 강의 목록 메모: 제출 '+P.memoOut(A.lecById(b.id,g)):''}`,b:[b.kind==='rem'?['결과 보고서 넣기','bfr',b.id]:b.on?['서식 고르기','bff',b.id]:['상자 넣기','bon',b.id],['과제 없음','bno',b.id]],nc:1});if(!b.on)continue;
    const li=x.secs.flatMap((z,k)=>(z.li||[]).map((v,j)=>[v,`${p}:s:${k}:li:${j}`])),all=li.map(v=>v[0]).join('\n'),work=b.kind==='hw'||(x.forms||[]).length||/결과물/.test(txt(x.rows[0][1]));
    if(b.from==='draft'||b.from==='prev')add('초'+b.id,2,`‘${t}’ 상자는 초안입니다`,{p:p+':t',ok:p});if(!x.rows[1][1].some(Boolean))add('목'+b.id,1,`‘${t}’ 목적이 비어 있습니다`,{p:p+':r:1'});
    const pl=txt(x.rows[3][1]);if(!pl.trim())add('장'+b.id,1,`‘${t}’ 장소가 비어 있습니다`,{p:p+':r:3'});else if(/미정/.test(pl+t))add('장'+b.id,1,`‘${t}’ 장소가 미정입니다`,{s:pl,p:p+':r:3'});
    const em=x.secs.findIndex(z=>!(z.li||[]).some(Boolean)&&!z.t&&!z.moo);if(em>=0)add('빈'+b.id,1,`‘${t}’ ${x.secs[em].h}이(가) 비어 있습니다`,{p:`${p}:s:${em}:li:0`});
    if(b.kind==='cer'&&!/의전|지정석|소개/.test(all))add('의'+b.id,1,`‘${t}’에 의전 글이 없습니다`,{s:'원장 자리, 소개 순서와 호칭을 적어 주세요.',p:p+':t'});if((b.kind==='cer'||b.kind==='out')&&!/안전/.test(all))add('안'+b.id,1,`‘${t}’에 안전 관리 글이 없습니다`,{p:p+':t'});
    {const hole=[...x.rows.flatMap((r,i)=>r[1].map(v=>[v,`${p}:r:${i}`])),...li,...x.secs.flatMap((z,k)=>(z.t||[]).flatMap((r,j)=>[0,1,2].map(c=>[txt([].concat(r[c]||'')),`${p}:s:${k}:t:${j}:${c}`])))].find(v=>/채우기\)/.test(v[0]));if(hole)add('구멍'+b.id,1,`‘${t}’에 채울 곳이 있습니다`,{s:hole[0].replace(/^-\s*/,''),p:hole[1]})}
    const due=li.find(v=>/제출 기한/.test(v[0]));if(due&&/올리면 채워짐/.test(due[0]))add('기'+b.id,1,`‘${t}’ 제출 기한이 비어 있습니다`,{s:'연수생 페이지 [과제]에 올리면 기한과 서식이 저절로 채워집니다.',p:due[1]});else if(work&&!b.auto.hw)add('과'+b.id,2,`‘${t}’ 과제가 연수생 페이지에 아직 없습니다`,{s:'[과제]에 올리면 제출 기한과 서식이 저절로 맞춰집니다.',p:p+':t'});
    else if(due&&b.auto.due&&!due[0].includes(b.auto.due))add('기'+b.id,1,`‘${t}’ 제출 기한이 과제 마감과 다릅니다`,{s:`글: ${due[0].replace(/^-?\s*제출 기한:\s*/,'')} / 과제: ${b.auto.due}`,p:due[1]})}
  const used=new Set(B.map(b=>b.auto.hw));for(const h of S.hw||[])if(String(h.g)===String(g)&&String(h.due||'').slice(0,7)===ym&&!used.has(h.id))add('올'+h.id,2,`과제 ‘${h.t}’이 들어갈 상자를 못 찾았습니다`,{s:`마감 ${P.dueT(h.due)}. 과제가 있는 강좌를 상자 더하기에서 골라 주세요.`,p2:'.ad'});
  // 옛 말, 이 달에 없는 강좌
  const Tx=[['목적',F.목적.v],['중점',F.중점.v],['각주',F.각주.v],['일정',D.days],['요목',D.lects.map(x=>[x.y,x.t1,x.t2])],['행사',D.p3]].map(([k,v])=>[k,JSON.stringify(v)]);
  for(const [re,t] of [[/네이버|밴드\b|밴드에/,'네이버 밴드'],[/비욘드|beyond/i,'지난 기수 구호'],[/하이러닝/,'하이러닝']]){const x=Tx.find(v=>re.test(v[1]));if(x)add('말'+t,1,`지금은 안 쓰는 말이 있습니다: ${t}`,{s:NAME[x[0]]||{일정:'일정표',요목:'교수요목',행사:'현장연수 등 중점 사항'}[x[0]],p2:`[data-s="${x[0]}"]`})}
  for(const [k,v] of Tx){const o=uniq([...v.matchAll(/제?\s?(1\d)기(?!\s?(?:선배|이수|수료))/g)].map(m=>m[1])).filter(n=>n!==String(g));if(o.length&&k!=='일정'&&k!=='요목')add('기수'+k,2,`다른 기수 번호가 있습니다: ${o.join(', ')}기`,{p2:`[data-s="${k}"]`})}
  {const mo=A.MONTHS[g].map(m=>+m.slice(5));for(const [k,v] of Tx.filter(z=>z[0]==='중점'||z[0]==='행사')){const o=uniq([...v.matchAll(/(?:^|[^\d.]|\d{4}\. )((\d{1,2})\. \d{1,2}\.)/g)].filter(m=>+m[2]<13&&!mo.includes(+m[2])).map(m=>m[1]));if(o.length)add('날짜'+k,2,`이 기수 기간이 아닌 날짜가 있습니다: ${some(o)}`,{s:'지난 기수 날짜가 남은 것인지 봐 주세요.',p2:`[data-s="${k}"]`})}}
  if(F.중점.v.some(f=>/채우기\)/.test(JSON.stringify(f))))add('중점날짜',1,'중점 글에 날짜를 채울 곳이 있습니다',{p:'중점:0:t'});
  if(Q.n0&&B.some(b=>b.on))add('인원',1,'연수생 수를 확인해 주세요',{s:Q.n?`지난 기수 수(${Q.n}명)로 채워져 있습니다.`:'상자의 대상 칸이 비어 있습니다.',p2:'.ad input',b:Q.n?[[`그대로 ${esc(Q.n)}명`,'nk',Q.n]]:[],nc:1});
  {const mt=crs.map(e=>e.title),ft=F.중점.v.flatMap(f=>[f.t,...(f.s||[])]).join(' / '),o=uniq([...P.titles(g).filter(t=>ft.includes(t)&&!mt.some(z=>z.includes(t)||t.includes(z)&&ft.includes(z))),...(F.중점.gone||[])]);if(o.length)add('없는강좌',1,'중점 글에 이 달에 없는 강좌가 있습니다',{s:o.join(', '),p:'중점:0:t'})}
  if(A.INVOK)Q.old.forEach((o,i)=>{const f=v=>Array.isArray(v)?v.filter(Boolean).join(' / '):String(v||'');add('바'+o.w+o.k,2,'고친 뒤에 일정이 바뀐 칸이 있습니다',{s:`${o.t?o.t+' ':''}문서: ${f(o.x)} → 지금 일정: ${f(o.now)}`,p:o.w==='일정'?`일정:${o.k}:0`:o.w==='요목'?`요목:${o.k.split('@')[0]}:${o.k.split('@')[1]}`:`행사:${o.k.split('@')[0]}:r:${o.k.split('@')[1]}`,b:[['바뀐 일정 글로','o1',i],['그대로 두기','o0',i]],nc:1})});
  if(S.bd&&S.bd.length)add('기본',2,`기본계획과 달라진 날 ${S.bd.length}일`,{s:some(S.bd.map(dw),8),d:S.bd[0]});
  return out}
// 기본계획(확정본)과 이 달 일정을 날마다 견줌: 강좌와 시각이 다른 날
async function baseDiff(){const T=S;try{if(!A.SNAPS.length)await A.snapList();const b=A.snapBase();if(!b)return;const r=await A.snapGet(b.id),o=(r.data&&(r.data.days||(r.data.data||{}).days))||r.days||{},key=d=>d?(d.hol||'')+'|'+(d.s||[]).map(s=>`${s.st}~${s.en} ${s.t}`).sort().join(' / '):'';if(S!==T)return;
  T.bd=P.days(T.g,T.ym).filter(({date,d})=>o[date]&&key(o[date])!==key(d)).map(x=>x.date);drawChecks()}catch(e){}}
const ckK=()=>`${S.g}|${S.ym}|확인`,hmK=()=>`${S.g}|${S.ym}|챙김`;
function drawChecks(){const L=S.L=checks(),cf=(cur(ckK())||{}).x||{},sg=x=>hash(x.t+x.s),op=L.filter(x=>x.nc||cf[x.id]!==sg(x)),ok=L.filter(x=>!op.includes(x)),n1=op.filter(x=>x.lv===1),n2=op.filter(x=>x.lv===2);
  const li=x=>`<li data-c="${esc(x.id)}"><button class="go" data-u="go">${esc(x.t)}</button>${x.s?`<p>${esc(x.s)}</p>`:''}<div>${(x.b||[]).map(([t,u,v])=>`<button data-u="${u}" data-v="${esc(v)}">${t}</button>`).join('')}${x.u==='ros'?`<button data-u="ros" data-v="${esc(x.v)}">강사 명단 적기</button>`:''}${x.d?'<button data-u="cd">일정에서 열기</button>':''}${x.ok?`<button data-u="ok" data-k="${esc(x.ok)}">이대로 쓰기</button>`:''}${x.nc||x.ok?'':'<button data-u="cf">확인했음</button>'}</div></li>`;
  const hm=((cur('공통||숙제')||{}).x||[]).map((h,i)=>({...h,i})).filter(h=>!h.ym||h.ym===S.ym),dn=(cur(hmK())||{}).x||{},mc=A.MCOK&&A.mcOf(S.g,S.ym),y=S.lp.scrollTop,ae=document.activeElement,typing=ae&&ae.classList.contains('hmi')?ae.value:null,fold=S.lp.querySelector('details'),fo=fold&&fold.open;
  S.lp.innerHTML=`${n1.length?`<h5>고칠 것 <b>${n1.length}</b></h5><ul class="c1">${n1.map(li).join('')}</ul>`:''}${n2.length?`<h5>살펴볼 것 <b>${n2.length}</b></h5><ul>${n2.map(li).join('')}</ul>`:''}${op.length?'':'<p class="all">고칠 것과 살펴볼 것을 모두 마쳤습니다.</p>'}${ok.length?`<details${fo?' open':''}><summary>확인한 것 ${ok.length}</summary><ul>${ok.map(x=>`<li data-c="${esc(x.id)}"><button class="go" data-u="go">${esc(x.t)}</button><div><button data-u="cf">다시 보기</button></div></li>`).join('')}</ul></details>`:''}
  <h5>이 달에 챙길 것</h5><div class="hm">${hm.map(h=>`<label><input type="checkbox" data-u="hm" data-v="${hash(h.t)}"${dn[hash(h.t)]?' checked':''}><span>${esc(h.t)}</span><button data-u="hx" data-v="${h.i}" title="목록에서 빼기">✕</button></label>`).join('')}<div class="ha"><input class="hmi" placeholder="챙길 것 적기" maxlength="120"><select class="hms"><option value="1">이 달만</option><option value="">매달</option></select><button data-u="ha">더하기</button></div></div>
  <h5>마무리</h5><ol class="fin"><li>한글 파일을 받아 결재 문서에 붙입니다. <button data-u="dl">한글 파일 받기</button></li><li>결재 본문을 복사해 붙입니다. <button data-u="lt">결재 본문</button></li><li>${mc?`일정을 확정했습니다(${esc(String(mc.at||'').slice(5,10).replace('-','. ')+'.')}).`:'결재가 끝나면 이 달 일정을 확정합니다. <button data-u="mc">이 달 일정 확정</button>'}</li></ol>`;
  S.lp.scrollTop=y;if(typing!=null){const i=S.lp.querySelector('.hmi');i.value=typing;i.focus()}
  const s0=S.pp.querySelector('[data-u="staff0"]');if(s0)s0.hidden=!S.P.S.from;const h=S.el.querySelector('.mn');h.textContent=n1.length?`고칠 것 ${n1.length}개`:n2.length?`살펴볼 것 ${n2.length}개`:'점검 마침';h.className='mn'+(n1.length?' bad':n2.length?'':' ok')}
function go(x){const e=x.p?elP(x.p):x.m?S.pp.querySelector(`[data-m="${CSS.escape(x.m)}"]`):x.p2?S.pp.querySelector(x.p2):x.d?S.pp.querySelector(`.tt [data-d="${x.d}"]`):null;if(!e)return;e.scrollIntoView({block:'center',behavior:'smooth'});const f=e.closest('.bh,.ln,td,.sc')||e;f.classList.remove('fl');void f.offsetWidth;f.classList.add('fl');if(e.classList.contains('e'))caret(e);else if(e.focus)e.focus({preventScroll:true})}
// ---------- 작은 창: 강사 등급, 결재 본문 ----------
function pop(h,c){const o=S.el.querySelector('.mpo');o.innerHTML=`<div class="mpw ${c||''}" role="dialog">${h}</div>`;o.hidden=false;const f=o.querySelector('select,input,button');if(f)f.focus()}
function popX(){const o=S.el.querySelector('.mpo');if(o.hidden)return false;const g=o.querySelector('.gr');o.hidden=true;o.innerHTML='';if(g)redo();return true}
function gradeH(){const od=S.gO=S.gO||S.P.S.ps.slice().sort((a,b)=>(a.g?1:0)-(b.g?1:0)).map(p=>p.name),ix=p=>{const i=od.indexOf(p.name);return i<0?999:i},ps=S.P.S.ps.slice().sort((a,b)=>ix(a)-ix(b)),memo=(cur('공통||등급')||{}).x||{},v=S.P.S.auto,opt=(a,x)=>a.map(([k,t])=>`<option value="${k}"${k===x?' selected':''}>${t}</option>`).join('');
  return `<table class="u"><tr><th>강사</th><th>소속</th><th>${S.P.D.month}월 강좌</th><th>인원</th><th>구분</th><th>등급</th></tr>${ps.map(p=>`<tr data-n="${esc(p.name)}"><td><b>${esc(p.name.split(' ').pop())}</b></td><td>${esc(p.org)}</td><td>${esc(p.ts.join(', '))}</td><td class="r">${p.n}명</td><td><select data-u="gio">${opt([['외부','외부'],['내부','내부']],p.io)}</select></td><td><select data-u="gg" class="${p.g?'':'no'}">${opt([['','고르기'],...P.GRD.filter(x=>p.io!=='내부'||!/특별/.test(x)||x===p.g).map(x=>[x,x]),['빼기','세지 않음']],p.g==='진행'?'빼기':p.g)}</select>${p.src==='포털'&&!(memo[p.name]||{}).g?'<small>초빙에서</small>':''}</td></tr>`).join('')}</table><p class="gs">외부 특별Ⅰ ${v[0]} · 특별Ⅱ ${v[1]} · 일반Ⅰ ${v[2]} · 일반Ⅱ ${v[3]}　내부 일반Ⅰ ${v[4]} · 일반Ⅱ ${v[5]}　보조 ${v[6]}　교수요원 <input data-u="gp" inputmode="numeric" value="${v[7]}" size="2">　${S.P.S.no?`<b class="bad">등급 모름 ${S.P.S.no}명</b>`:'<b>모두 정했습니다</b>'}</p>`}
function grade(){S.gO=null;pop(`<h4>강사 등급<button data-u="px" title="닫기">✕</button></h4><p class="sb">한 번 정하면 다음 달부터는 저절로 셉니다. 초빙에서 등급을 넣은 강사는 그 값을 가져옵니다.</p><div class="grb">${gradeH()}</div>`,'gr')}
/* 강사 명단: 강좌마다 강사 전원. 한 번 적으면 이 기수의 모든 달 일정표·교수요목·보조강사·강사 수·상자에 함께 들어감('{기수}||명단' = {x:{강좌 ID: 글}}) */
const rosK=()=>`${S.g}||명단`,rosV=()=>(cur(rosK())||{}).x||{};
function setRos(id,t){const v={...rosV()};t=String(t||'').trim();if(t)v[id]=t;else delete v[id];return put(rosK(),Object.keys(v).length?{x:v}:null)}
const rosB=r=>P.say(r.c0,1),rosC=c=>{const n=P.men(c).length;return c.more?`<b class="bad">${n?`${n+c.more}명 중 `:''}${c.more}명 모름</b>`:n?n+'명':'<b class="bad">이름 없음</b>'};
function rosH(){const R=P.casts(S.g,S.ym,S.P.X),v=rosV(),od=S.rO=S.rO||R.slice().sort((a,b)=>{const f=r=>r.c.more?0:P.men(r.c).length?2:1;return f(a)-f(b)}).map(r=>r.id);R.sort((a,b)=>od.indexOf(a.id)-od.indexOf(b.id));
  return `<table class="u ros"><tr><th>강좌</th><th>${S.P.D.month}월 날짜</th><th>강사 전원</th><th>인원</th></tr>${R.map(r=>{const b=rosB(r),q=cand(r.id);return `<tr data-n="${esc(r.id)}"><td><b>${esc(r.t)}</b></td><td>${esc(some(r.ds.map(sl),6))}</td><td><textarea data-u="rosi" rows="1" spellcheck="false" aria-label="${esc(r.t)} 강사 전원">${esc(v[r.id]||b)}</textarea>${v[r.id]&&v[r.id]!==b?`<small>강의 목록·초빙: ${esc(b||'없음')} <button data-u="ros0">이 글로</button></small>`:q?`<small>${esc(q.w)}: ${esc(q.v)} <button data-u="rosf">이 이름으로</button></small>`:''}</td><td class="r">${rosC(r.c)}</td></tr>`}).join('')}</table>`}
function ros(id){S.rO=null;pop(`<h4>강사 명단<button data-u="px" title="닫기">✕</button></h4><p class="sb">‘소속 이름, 소속 이름’으로 한 분도 빠짐없이 적습니다. 앞사람과 소속이 같으면 이름만, 보조강사는 이름 뒤에 (보조). 여기 적은 이름은 ${S.g}기의 모든 달 일정표, 교수요목, 강사 수에 함께 들어갑니다.</p><div class="grb">${rosH()}</div>`,'gr');const t=[...S.el.querySelectorAll('.ros textarea')],e=t.find(x=>x.closest('tr').dataset.n===id)||t[0];if(e){e.focus();e.setSelectionRange(e.value.length,e.value.length);e.scrollIntoView({block:'center'})}}
// 글을 치는 동안에는 인원만 다시 셈
function rosN(){const b=S&&S.el.querySelector('.mpo .ros');if(!b)return;const R=P.casts(S.g,S.ym,S.P.X);b.querySelectorAll('tr[data-n]').forEach(t=>{const r=R.find(x=>x.id===t.dataset.n);if(r)t.lastElementChild.innerHTML=rosC(r.c)})}
function rosR(id){calc();drawChecks();const b=S.el.querySelector('.mpo .grb');if(!b)return;const y=b.scrollTop;b.innerHTML=rosH();b.scrollTop=y;const t=[...b.querySelectorAll('tr[data-n]')].find(x=>x.dataset.n===id);if(t)t.querySelector('textarea').focus()}
async function letter(){const T=S;if(!T.on&&!await hold(ready(T),'저장된 글을 불러오는 중'))return;const L=P.letter(S.P.D);pop(`<h4>결재 본문<button data-u="px" title="닫기">✕</button></h4><label>제목<input class="lt1" value="${esc(L.title)}"></label><button data-u="c1">제목 복사</button><label>본문<textarea class="lt2" rows="9">${esc(L.body)}</textarea></label><button data-u="c2" class="pri">본문 복사</button><span class="cpd"></span>`,'lt')}
async function copy(t,m){try{await navigator.clipboard.writeText(t)}catch(e){const a=document.createElement('textarea');a.value=t;S.el.appendChild(a);a.select();document.execCommand('copy');a.remove()}const c=S.el.querySelector('.cpd');if(c)c.textContent=m}
async function download(b){const T=S;let m,bad=false;if(b)b.disabled=true;say('일정과 저장된 글, 강사 초빙 자료를 확인하는 중…');
  const f=fresh(T),no=await (!T.on||[T.dt,MEM.ht,A.INVAT,MEM.rt].some(late)?hold(f,'계획서 자료를 확인하는 중'):f);if(S!==T)return;
  if(!T.on){if(b)b.disabled=false;say('저장된 글을 불러오지 못해 한글 파일을 만들지 않았습니다. 잠시 뒤 다시 눌러 주세요',true);return}
  say('한글 파일을 만드는 중…');try{refresh();const D=S.P.D,nn=S.L.filter(x=>/^전원/.test(x.id)).length,bl=await W.build(D,TPL),nm=`${D.year} 제${D.g}기 ${D.month}월 세부 추진 운영계획(안).hwpx`;if(!/down|share/.test(await YSave.file(bl,nm)))throw new Error('저장을 그만두었습니다');m=`내려받기 폴더에 저장했습니다: ${nm}${no.length?`. 다만 새로 받지 못한 자료(${no.join(', ')})가 있어 덜 채워졌을 수 있습니다. 잠시 뒤 다시 받아 주세요`:''}${bl.warn?' (쪽 넘김을 다 맞추지 못했으니 한글에서 살펴봐 주세요)':''}${nn?`. 강사 이름이 다 안 적힌 강좌가 ${nn}개 있습니다`:''}`;bad=!!(nn||no.length)}catch(e){m=`한글 파일을 만들지 못했습니다(${e&&e.message||e})`;bad=true}
  if(b)b.disabled=false;if(S!==T)return;say(m,bad);if(Object.keys(T.ch).length&&await flush()&&S===T)say(m,bad)}
// 수업 방법: 강의 목록에 저장(강의 목록은 두 기수가 같이 쓰므로 함께). 그사이 다른 사람이 고친 것이 있으면 먼저 새로 받음
async function setMeth(id,m){const g=S.g,g2=A.otherG(g);say('수업 방법을 저장하는 중…');try{const v=await A.api('apiVer');if(v&&v!==A.ver)await A.reload()}catch(e){}
  const a=A.lecById(id,g);if(!a)return;const L=A.lec[g].map(x=>x.id===id?{...x,m}:{...x}),L2=A.lecShare(g,L),p1=A.lecPatch(g,L),p2=A.lecPatch(g2,L2),J=o=>Object.keys(o).length?JSON.stringify(o):'',who=A.ME&&(A.ME.name||A.ME.email)||'';
  const ok=await A.call('apiSaveMany',[['apiSaveLectures',[g,JSON.stringify(L),J(p1),`수업 방법: ${a.t} → ${m||'빈칸'}`,who]],['apiSaveLectures',[g2,JSON.stringify(L2),J(p2),`${g}기 목록과 같게 맞춤`,who]]],`‘${a.t}’ 수업 방법을 저장했습니다`);
  if(S){say(ok?`‘${a.t}’ 수업 방법을 강의 목록에 저장했습니다`:'수업 방법을 저장하지 못했습니다',!ok);if(!ok)S.sig='';sync()}}
// ---------- 누르기·고르기·치기 ----------
const okKeep=k=>{const m=/^행사:(.*)$/.exec(k);if(m){const b=S.P.B.find(x=>x.id===m[1]);commit('행사',m[1]);const v=cur(b.k);put(b.k,v&&v.x?{x:v.x}:{x:{on:1}});redo();return}
  const f=S.P.F[k];commit(k);const v=cur(f.k);put(f.k,{x:v&&v.x!=null?v.x:clone(f.v),a:v&&v.a||f.auto});redo()};
const ACT={
  back:()=>close(),done:()=>close(),dl:b=>download(b),lt:()=>letter(),px:()=>popX(),grade:()=>grade(),
  ros:b=>ros(b.dataset.v),ros0:b=>{const id=b.closest('tr').dataset.n;setRos(id,'');rosR(id)},rosf:b=>{const tr=b.closest('tr[data-n]'),id=tr?tr.dataset.n:b.dataset.v,q=cand(id);if(q)setRos(id,q.v);if(tr)rosR(id);else redo()},
  go(b){const x=S.L.find(z=>z.id===b.closest('li').dataset.c);if(x){if(x.u==='grade')grade();else if(x.u==='ros')ros(x.v);else go(x)}},
  cd(b){const x=S.L.find(z=>z.id===b.closest('li').dataset.c);if(x)day(x.d)},
  cf(b){const id=b.closest('li').dataset.c,x=S.L.find(z=>z.id===id),v=clone((cur(ckK())||{}).x||{}),h=hash(x.t+x.s);if(v[id]===h)delete v[id];else v[id]=h;put(ckK(),{x:v});drawChecks()},
  ok:b=>okKeep(b.dataset.k),
  bon:b=>{boxSet(b.dataset.v,v=>{delete v.x;v.on=1});focusP(`행사:${b.dataset.v}:t`)},boff:b=>boxSet(b.dataset.v,v=>{delete v.on;v.x=1}),bno:b=>{put('공통||과제없음',{x:{...(cur('공통||과제없음')||{}).x,[b.dataset.v]:1}});redo()},
  nk:b=>setN(b.dataset.v),
  bfr:b=>{boxSet(b.dataset.v,v=>{v.f='remote'});focusP(`행사:${b.dataset.v}:t`)},bff:b=>{const s=S.pp.querySelector(`select[data-u="bform"][data-id="${CSS.escape(b.dataset.v)}"]`);if(s){s.scrollIntoView({block:'center',behavior:'smooth'});s.focus({preventScroll:true});s.classList.remove('fl');void s.offsetWidth;s.classList.add('fl')}},bx:b=>boxSet(b.dataset.id,v=>{delete v.on;v.x=1}),
  bfx:b=>boxSet(b.dataset.id,v=>{v.f=v.f===0?undefined:0}),b0:b=>{const x=S.P.B.find(q=>q.id===b.dataset.id),o=(cur(x.k)||{}).x||{};put(x.k,o.on?{x:{on:1}}:x.from==='prev'?{x:{on:1}}:null);redo()},
  bday:b=>{const x=S.P.B.find(q=>q.id===b.dataset.id),z=P.courses(S.g,S.ym).find(c=>c.id===x.id);if(z)day(z.xs[0].date,z.xs[0].i)},
  sadd:b=>{const id=b.dataset.id,c=S.E.행사[id];c.secs.push({h:'행정사항',li:['']});commitRaw(id);drawSec('행사:'+id);focusP(`행사:${id}:s:${c.secs.length-1}:h`)},
  sdel:b=>{const id=b.dataset.id;S.E.행사[id].secs.splice(+b.dataset.i,1);commit('행사',id);drawSec('행사:'+id)},
  aadd:()=>{S.E.보조.push({md:'',title:'',who:'',n:''});drawSec('보조');focusP(`보조:${S.E.보조.length-1}:md`)},adel:b=>{S.E.보조.splice(+b.dataset.i,1);commit('보조');drawSec('보조')},
  staff0:()=>{put(S.P.S.k,null);redo()},
  cday:b=>day(b.dataset.d,+b.dataset.i),c0:b=>{const c=b.closest('.cx'),e=c.querySelector('.e'),q=e.dataset.p.split(':');if(q[0]==='일정'){const id=q.slice(1,-1).join(':'),z=S.E.일정[id];z.v=clone(z.a);commit('일정',id)}else{const z=S.E.요목[q[1]];z.v[q[2]]=clone(z.a[q[2]]);commit('요목',q[1])}drawSec(q[0])},
  o1:b=>old(b.dataset.v,1),o0:b=>old(b.dataset.v,0),
  hx:b=>{const v=clone((cur('공통||숙제')||{}).x||[]);v.splice(+b.dataset.v,1);put('공통||숙제',{x:v});drawChecks()},ha:()=>homeAdd(),
  mc:()=>{const ym=S.ym;close().then(()=>{const b=document.querySelector(`#tl [data-mcf="${ym}"]`);if(b)b.click()})},
  c1:()=>copy(S.el.querySelector('.lt1').value,'제목을 복사했습니다'),c2:()=>copy(S.el.querySelector('.lt2').value,'본문을 복사했습니다'),
  mine:b=>{const k=b.dataset.k;S.db[k]=S.clash[k].n?S.clash[k]:S.db[k];delete S.clash[k];drawClash();flush()},their:b=>{const k=b.dataset.k;S.db[k]=S.clash[k];delete S.clash[k];delete S.ch[k];keep();drawClash();redo();flush()}};
const commitRaw=id=>{const c=S.E.행사[id],b=S.P.B.find(q=>q.id===id),v=clone((cur(b.k)||{}).x||{});v.s=clone(c.secs);v.sa=clone(b.auto.secs);put(b.k,{x:v})};
function old(i,use){const o=S.P.old[+i];if(!o)return;const [id,f]=o.k.split('@');if(o.w==='행사'){const b=S.P.B.find(x=>x.id===id),v=clone(cur(b.k));if(use){delete v.x.r[f];delete v.x.ra[f]}else v.x.ra[f]=o.now;put(b.k,v)}
  else{const k=`${S.g}|${S.ym}|칸:${o.w}`,v=clone(cur(k));if(o.w==='일정'){if(use)delete v.x[o.k];else v.x[o.k].a=o.now}else{if(use)delete v.x[id][f];else v.x[id][f].a=o.now}put(k,v)}redo()}
const setN=v=>{v=String(v||'').replace(/\D/g,'').replace(/^0+/,'');put(`${S.g}||인원`,v?{x:+v}:null);redo()};
function homeAdd(){const i=S.lp.querySelector('.hmi'),t=i.value.trim();if(!t){i.focus();return}const v=clone((cur('공통||숙제')||{}).x||[]);v.push({t,ym:S.lp.querySelector('.hms').value?S.ym:''});i.value='';put('공통||숙제',{x:v});drawChecks();S.lp.querySelector('.hmi').focus()}
function onChange(e){const t=e.target,u=t.dataset.u;if(t.dataset.m!=null&&t.classList.contains('mtd')){t.previousElementSibling.textContent=t.value||'고르기';t.closest('td').classList.toggle('no',!t.value);setMeth(t.dataset.m,t.value);return}
  if(u==='ym'){const v=t.value;flush().then(()=>open(v));return}
  if(u==='badd'){if(t.value){const id=t.value;boxSet(id,v=>{delete v.x;v.on=1});focusP(`행사:${id}:t`)}return}
  if(u==='bform'){const L=A.lecById(t.dataset.id,S.g),b=S.P.B.find(q=>q.id===t.dataset.id);boxSet(t.dataset.id,v=>{v.f=t.value||(P.memoOut(L)||b&&b.auto.forms.length?0:undefined);v.on=1});return}
  if(u==='hm'){const v=clone((cur(hmK())||{}).x||{});if(t.checked)v[t.dataset.v]=1;else delete v[t.dataset.v];put(hmK(),{x:v});return}
  if(u==='gg'||u==='gio'){const n=t.closest('tr').dataset.n,m=clone((cur('공통||등급')||{}).x||{}),o=m[n]||{};o[u==='gg'?'g':'io']=t.value;if(!o.g)delete o.g;if(!Object.keys(o).length)delete m[n];else m[n]=o;put('공통||등급',{x:m});calc();const b=S.el.querySelector('.grb'),y=b.scrollTop;b.innerHTML=gradeH();b.scrollTop=y;const r=[...b.querySelectorAll('tr[data-n]')].find(x=>x.dataset.n===n),s=r&&r.querySelector(`[data-u="${u}"]`);if(s)s.focus();return}
  if(u==='np'){setN(t.value);return}
  if(u==='gp'){put('공통||교수요원',{x:Math.max(0,parseInt(t.value,10)||0)});calc();S.el.querySelector('.grb').innerHTML=gradeH()}}
// 고친 칸 표시: 글을 치는 동안에는 다시 그리지 않고 표시만 바꿈
function mark(e){const s=e.closest('[data-s]');if(s){s.querySelectorAll('.dft').forEach(x=>x.remove());s.querySelectorAll('.dr').forEach(x=>x.classList.remove('dr'))}
  const c=e.closest('.cx');if(!c)return;const q=e.dataset.p.split(':'),z=q[0]==='일정'?S.E.일정[q.slice(1,-1).join(':')]:null,ch=z?!same(z.v,z.a):!same(clean(S.E.요목[q[1]].v[q[2]]),S.E.요목[q[1]].a[q[2]]);const f=c.querySelector('.fx');if(ch&&!f)c.insertAdjacentHTML('afterbegin',FX);else if(!ch&&f)f.remove();const b=c.querySelector('[data-u="c0"]');if(b)b.hidden=!ch}
function mini(e){S.pp.querySelectorAll('.mmb').forEach(x=>x.remove());const c=e&&e.closest('.cx');if(!c||!S.on)return;const b=document.createElement('div');b.className='ui mmb';const q=e.dataset.p.split(':'),it=q[0]==='일정'&&q[q.length-1]==='1'?S.P.D.days.flatMap(d=>d.items||[]).find(x=>x.k===q.slice(1,-1).join(':').replace(/@\d$/,'')):null,id=it?it.id:q[0]==='요목'&&q[2]==='t1'?q[1]:'',L=id&&A.lecById(id,S.g);b.innerHTML=`<span>이 문서에서만 고쳐집니다</span>${L&&!A.noInv(L)?`<button data-u="ros" data-v="${esc(id)}" title="강사 전원을 적으면 이 기수의 모든 칸에 함께 들어갑니다">강사 명단</button>`:''}<button data-u="cday" data-d="${c.dataset.d}" data-i="${c.dataset.i}">일정에서 고치기</button><button data-u="c0"${c.querySelector('.fx')?'':' hidden'}>원래대로</button>`;b.addEventListener('mousedown',x=>x.preventDefault());c.appendChild(b)}
// 교시 창을 위에 띄움: 커서도 이 화면에서 빼야 Esc·Enter가 교시 창으로 감(전에는 Esc에 교시 창 대신 계획서가 닫혔음)
function day(d,i){const a=document.activeElement;if(a&&S.el.contains(a))a.blur();A.openDay(d,i)}
function bind(el){
  el.addEventListener('click',e=>{const b=e.target.closest('[data-u]');if(b&&b.tagName==='BUTTON'){const f=ACT[b.dataset.u];if(f){e.preventDefault();f(b)}return}
    if(e.target.classList.contains('mpo')){popX();return}const d=e.target.closest('td.d,td.md');if(d&&!e.target.closest('.e,button'))day(d.dataset.d);
    const l=e.target.closest('.ln');if(l&&!e.target.closest('.e')){const x=l.querySelector('.e');if(x)caret(x)}});
  el.addEventListener('change',onChange);
  el.addEventListener('input',e=>{const t=e.target;if(t.dataset&&t.dataset.u==='rosi'){const id=t.closest('tr').dataset.n,r=P.casts(S.g,S.ym,S.P.X).find(x=>x.id===id);setRos(id,r&&t.value.trim()===rosB(r)?'':t.value);return}if(!t.classList||!t.classList.contains('e'))return;setP(t.dataset.p,read(t));mark(t)});
  el.addEventListener('beforeinput',e=>{const t=e.target;if(!t.classList||!t.classList.contains('e'))return;if(e.inputType==='historyUndo'||e.inputType==='historyRedo'){e.preventDefault();return}
    if(e.inputType==='insertParagraph'||e.inputType==='insertLineBreak'){if(multi(t.dataset.p)){e.preventDefault();document.execCommand('insertText',false,'\n');return}e.preventDefault();enter(t)}});
  el.addEventListener('paste',e=>{const t=e.target.closest&&e.target.closest('.e');if(!t)return;e.preventDefault();pasteL(t,e.clipboardData.getData('text/plain'))});
  el.addEventListener('focusin',e=>{const t=e.target;if(t.classList&&t.classList.contains('e'))mini(t);else if(!t.closest('.mmb'))mini(null)});
  el.addEventListener('focusout',()=>setTimeout(()=>{if(S&&S.stale){const a=document.activeElement;if(!(a&&a.classList.contains('e')))refresh()}},60));
  el.addEventListener('keydown',e=>{if(!top())return;e.stopPropagation();keys(e)})}
function keys(e){const t=e.target,ime=e.isComposing||e.keyCode===229,E1=t.classList&&t.classList.contains('e'),k=e.key;if(ime)return;const C=e.ctrlKey||e.metaKey;
  if(k==='Escape'){e.preventDefault();if(popX())return;if(E1||/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName)){t.blur();mini(null);S.el.focus();return}close();return}
  if(C&&/^s$/i.test(k)){e.preventDefault();flush();return}
  if(C&&(/^z$/i.test(k)||/^y$/i.test(k))&&!/^(INPUT|TEXTAREA)$/.test(t.tagName)){e.preventDefault();undo(/^y$/i.test(k)||e.shiftKey);return}
  if(t.classList&&t.classList.contains('hmi')&&k==='Enter'){e.preventDefault();homeAdd();return}
  if(t.dataset&&t.dataset.u==='rosi'&&(k==='ArrowUp'||k==='ArrowDown')&&!C&&!e.shiftKey){const a=t.selectionStart;setTimeout(()=>{if(document.activeElement!==t||t.selectionStart!==a)return;const l=[...S.el.querySelectorAll('.ros textarea')],n=l[l.indexOf(t)+(k==='ArrowUp'?-1:1)];if(n){n.focus();n.scrollIntoView({block:'nearest'})}},0);return}
  if(!E1)return;
  if(k==='Tab'){if(step(t,e.shiftKey?-1:1))e.preventDefault();return}
  if(k==='ArrowUp'||k==='ArrowDown'){if(!C&&!e.shiftKey&&!e.altKey&&updown(t,k==='ArrowUp'?-1:1))e.preventDefault();return}
  if(k==='Backspace'&&!C){const [a,b]=off(t);if(!a&&!b&&back(t))e.preventDefault();return}
  if(k==='Delete'&&!C){const L=LP(t.dataset.p),[a,b]=off(t),x=read(t);if(L&&a===b&&a===x.length&&L.i<L.a.length-1){e.preventDefault();delL(t)}}}
// 이 화면이 맨 위에 있을 때는 일정 화면의 단축키(되돌리기, 지우기, 복사, Esc)가 먹지 않게
const top=()=>S&&S.el&&S.el.isConnected&&!A.edit&&!document.querySelector('dialog[open]')&&!document.getElementById('ledm-ov');
window.addEventListener('keydown',e=>{if(!top()||S.el.contains(e.target))return;e.stopImmediatePropagation();keys(e)},true);
window.addEventListener('pagehide',()=>{if(S&&Object.keys(S.ch).length&&!S.busy)try{const s={};Object.keys(S.ch).slice(0,40).forEach(k=>s[k]={v:S.ch[k],n:S.db[k]?S.db[k].n:0});A.post_({sess:A.SESS,fn:'apiPlanSave',args:[JSON.stringify(s),false]},{ybg:true,keepalive:true}).catch(()=>{})}catch(e){}});
// ---------- 열기·닫기·맞추기 ----------
function css(){if(document.getElementById('mpeCss'))return;const s=document.createElement('style');s.id='mpeCss';s.textContent=CSS_;document.head.appendChild(s)}
async function open(ym){css();if(S)S.el.remove();const g=Object.keys(A.MONTHS).find(k=>A.MONTHS[k].includes(ym))||A.G,el=document.createElement('div');el.id='mpe';el.tabIndex=-1;
  if(!MEM.db)try{MEM.db=JSON.parse(localStorage.getItem('mirae_mpe_db')||'null')}catch(e){}
  S={g,ym,el,db:MEM.db||{},hw:MEM.hw||[],rooms:MEM.rooms||null,ch:{},clash:{},un:[],re:[],fp:'',on:false,im:MEM.im||null};
  el.innerHTML=`<div class="mtp"><button data-u="back" title="저장하고 일정으로 (Esc)">‹ 일정으로</button><h3>제${g}기 <select data-u="ym">${A.MONTHS[g].map(m=>`<option value="${m}"${m===ym?' selected':''}>${+m.slice(5)}월</option>`).join('')}</select> 세부운영계획</h3><span class="mn"></span><span class="mst" role="status">불러오는 중…</span><span class="sp"></span><button data-u="lt">결재 본문</button><button data-u="dl">한글 파일 받기</button><button data-u="done" class="pri">저장하고 닫기</button></div><div class="mcl"></div><div class="mb"><aside class="lp"></aside><div class="pp"></div></div><div class="mpo" hidden></div>`;
  document.body.appendChild(el);document.documentElement.style.overflow='hidden';S.pp=el.querySelector('.pp');S.lp=el.querySelector('.lp');bind(el);el.focus({preventScroll:true});calc();drawAll();const T=S;T.load=load(T);
  if(!MEM.im)W.images(TPL).then(im=>{MEM.im=im;if(S){S.im=im;const a=document.activeElement;if(!(a&&a.classList.contains('e'))){const y=S.pp.scrollTop;drawAll();S.pp.scrollTop=y}}}).catch(()=>{});
  Promise.all([portal(),T.load]).then(()=>{if(S===T&&T.on&&(late(A.INVAT)||late(MEM.rt)))say('강사 초빙 자료를 받지 못해 강사 이름이나 소속이 빠져 보일 수 있습니다. [한글 파일 받기]를 누르면 다시 받습니다',true)});
  await T.load}
// 저장된 글과 과제(일정 서버). 다 받아야 고칠 수 있음
async function load(T){T.bad=0;const [d,h]=await Promise.allSettled([ask('apiPlanGet'),ask('apiPlanHw')]);if(S!==T)return;
  if(h.status==='fulfilled'){MEM.hw=S.hw=h.value||[];MEM.ht=Date.now()}
  if(d.status!=='fulfilled'){say(`저장된 글을 불러오지 못했습니다(${d.reason&&d.reason.message||'인터넷 연결'}). 잠시 뒤 다시 여세요`,true);T.bad=1;calc();drawAll();return}
  S.db=d.value||{};S.dt=Date.now();memo(S);let back0=null;try{back0=JSON.parse(localStorage.getItem(bkey())||'null')}catch(e){}
  if(back0&&Object.keys(back0).length){S.ch=back0;for(const k of Object.keys(back0))if(S.db[k]&&same(S.db[k].v,back0[k]))delete S.ch[k]}
  S.on=true;calc();{const y=S.pp.scrollTop;drawAll();S.pp.scrollTop=y}
  if(Object.keys(S.ch).length){say('지난번에 저장하지 못한 글을 되살려 저장합니다');flush()}else say(h.status==='fulfilled'?'':'연수생 [과제]를 불러오지 못해 과제 상자의 서식과 기한이 빠질 수 있습니다',h.status!=='fulfilled');
  baseDiff()}
// ---------- 자료가 다 왔는지 ----------
// 덜 온 채로 한글 파일을 만들면 저장해 둔 글이나 강사 이름·소속이 빠진 계획서가 결재로 올라감(12.30) → 만들기 전에 fresh()로 기다리고, 3분 넘은 것은 다시 받음
const late=t=>!t||Date.now()-t>18e4,hold=(p,l)=>window.YBusy&&YBusy.track?YBusy.track(p,l):p;
// 초빙 상태(누가 어느 강의에) → 초빙 방(소속·등급). 같은 서버라 함께 부르면 더 느려서 차례로
function portal(){return MEM.pq||(MEM.pq=(async()=>{if(late(A.INVAT))await A.invLoad();if(!late(MEM.rt))return;const r=await A.pcallBg('adm_rooms'),o={};(Array.isArray(r)?r:Object.values(r||{})).forEach(x=>{if(x&&x.id)o[x.id]=x});MEM.rooms=o;MEM.rt=Date.now();if(S){S.rooms=o;sync()}})().catch(()=>{}).finally(()=>{MEM.pq=null}))}
const lim=p=>Promise.race([p,new Promise(r=>setTimeout(r,25e3))]); // 서버가 답이 없어도 25초 넘게 붙잡지 않음
const ready=async T=>{if(!T.on){if(T.bad)T.load=load(T);await lim(T.load)}return S===T&&T.on}; // 저장된 글까지 왔는지(전에 못 받았으면 다시 받음)
// 못 받은 것의 이름을 돌려줌. 저장된 글은 그사이 다른 분이 고친 칸만 바꾸고, 내가 고치는 중인 칸은 그대로 둠(저장할 때 겹침을 알려 줌)
async function fresh(T){if(!await ready(T))return [];const t0=Date.now(),lt=t=>!t||t0-t>18e4;let sc=0;
  await lim(Promise.all([lt(T.dt)&&ask('apiPlanGet').then(d=>{for(const k in d)if(!(k in T.ch)&&(!T.db[k]||d[k].n>T.db[k].n))T.db[k]=d[k];T.dt=Date.now();memo(T)}),
    lt(MEM.ht)&&ask('apiPlanHw').then(h=>{MEM.hw=T.hw=h||[];MEM.ht=Date.now()}),portal(),
    A.post_({sess:A.SESS,fn:'apiVer',args:[]},{ybg:true}).then(async v=>{if(!v||v===A.ver||await A.reload()!==false)sc=1})].map(p=>Promise.resolve(p).catch(()=>{}))));
  return uniq([...[[T.dt,'저장된 글'],[MEM.ht,'연수생 과제'],[A.INVAT,'강사 초빙 자료'],[MEM.rt,'강사 초빙 자료']].filter(x=>lt(x[0])).map(x=>x[1]),...(sc?[]:['일정'])])}
async function close(){if(!S)return;const T=S;popX();const a=document.activeElement;if(a&&T.el.contains(a))a.blur();const p=flush(),ok=await Promise.race([p,new Promise(r=>setTimeout(()=>r('slow'),6000))]);if(S!==T)return;
  T.el.remove();S=null;document.documentElement.style.overflow='';A.setSt(ok===true?`${+T.ym.slice(5)}월 세부운영계획을 저장했습니다`:'세부운영계획 일부를 아직 저장하지 못했습니다. 이 PC에 보관했으니 다시 열면 이어서 저장합니다',ok!==true)}
function sync(){if(!S||!S.pp)return;const a=document.activeElement;if(a&&a.classList&&a.classList.contains('e')&&S.el.contains(a)||!S.el.querySelector('.mpo').hidden){S.stale=1;return}refresh()}
function refresh(){if(!S)return;S.stale=0;const o=S.sig;calc();if(S.sig===o){drawChecks();return}const y=S.pp.scrollTop;drawAll();S.pp.scrollTop=y}
const CSS_=`#mpe{position:fixed;inset:var(--ybh,0px) 0 0 0;z-index:9;background:color-mix(in srgb,var(--ink) 14%,var(--bg));display:flex;flex-direction:column;outline:0;font-size:14px}
#mpe button,#mpe select{border:1px solid var(--line);background:var(--panel);color:var(--ink);border-radius:6px;padding:4px 10px;cursor:pointer;font:inherit;font-size:13px}
#mpe button:hover,#mpe select:hover{border-color:var(--acc)}#mpe button:disabled{opacity:.5}#mpe .pri{background:var(--acc);color:var(--accInk);border-color:var(--acc)}
#mpe .mtp{display:flex;align-items:center;gap:10px;padding:9px 16px;background:var(--panel);border-bottom:1px solid var(--line)}#mpe .mtp h3{margin:0;font-size:16px;font-weight:700}#mpe .mtp h3 select{font-size:16px;font-weight:700;padding:2px 6px}
#mpe .mtp>button{padding:6px 13px}#mpe .sp{flex:1}#mpe .mn{color:var(--sub);font-size:13px}#mpe .mn.bad{color:var(--bad);font-weight:600}#mpe .mn.ok{color:#15803d}#mpe .mst{color:var(--sub);font-size:13px}#mpe .mst.bad{color:var(--bad)}
#mpe .mcl div{background:#fff3cd;color:#5b4300;padding:7px 16px;font-size:13.5px;border-bottom:1px solid #ecd48a}
#mpe .mb{flex:1;display:grid;grid-template-columns:350px minmax(0,1fr);min-height:0}
#mpe .lp{overflow:auto;background:var(--panel);border-right:1px solid var(--line);padding:6px 16px 40px}#mpe .lp h5{margin:16px 0 4px;font-size:13.5px}#mpe .lp h5 b{color:var(--bad)}#mpe .lp ul{list-style:none;margin:0;padding:0}#mpe .lp li{padding:8px 0;border-top:1px solid var(--grid)}
#mpe .lp .go{border:0;background:none;padding:0;text-align:left;font-size:13.5px;font-weight:600;line-height:1.45}#mpe .lp .go:hover{text-decoration:underline}#mpe .lp .c1 .go{color:var(--bad)}#mpe .lp li p{margin:2px 0 0;color:var(--sub);font-size:12.5px;line-height:1.5;word-break:keep-all;overflow-wrap:anywhere}
#mpe .lp li div{display:flex;flex-wrap:wrap;gap:5px;margin-top:5px}#mpe .lp li div:empty{display:none}#mpe .lp li div button{font-size:12px;padding:2px 8px}#mpe .lp .all{color:#15803d;font-weight:600}#mpe .lp details{margin-top:12px;color:var(--sub);font-size:13px}#mpe .lp details .go{font-weight:400;color:var(--sub)}
#mpe .hm label{display:flex;gap:7px;align-items:flex-start;padding:5px 0;font-size:13px;line-height:1.45}#mpe .hm label span{flex:1;word-break:keep-all}#mpe .hm label button{border:0;background:none;color:var(--sub);padding:0 3px;font-size:11px}#mpe .hm input:checked+span{color:var(--sub);text-decoration:line-through}
#mpe .ha{display:flex;gap:5px;margin-top:4px}#mpe .ha input{flex:1;min-width:0;border:1px solid var(--line);border-radius:6px;background:var(--bg);padding:4px 8px;font-size:13px}#mpe .ha select{padding:3px 4px;font-size:12px}
#mpe .fin{margin:4px 0 0;padding-left:18px;font-size:13px;line-height:1.5}#mpe .fin li{border:0;padding:4px 0}#mpe .fin button{font-size:12px;padding:2px 8px;margin-left:3px}
#mpe .pp{overflow:auto;padding:22px 24px 120px;position:relative}
#mpe .pg{background:#fff;color:#111;color-scheme:light;max-width:1060px;margin:0 auto 20px;padding:56px 62px;box-shadow:0 1px 3px rgba(0,0,0,.18);font:17px/1.75 "휴먼명조","함초롬바탕","HCR Batang","Batang",serif;word-break:keep-all;overflow-wrap:anywhere;position:relative}
#mpe .pg h2,#mpe .pg h3,#mpe .pg h4,#mpe .mhb,#mpe .bh,#mpe .cv{font-family:"HY헤드라인M","HYHeadLine-Medium","Pretendard Variable","Malgun Gothic",sans-serif}
#mpe .mhb{display:flex;align-items:center;gap:14px;border-top:1px solid #cfd6e4;border-bottom:1px solid #cfd6e4;margin-bottom:22px;font-size:21px;font-weight:700}#mpe .mhb b{background:#315f97;color:#fff;width:46px;text-align:center;line-height:42px}
#mpe .b3{max-width:1060px;margin:0 auto 12px;background:#fff;color:#111;padding:24px 62px 2px;box-shadow:0 1px 3px rgba(0,0,0,.18)}
#mpe h2{font-size:20px;margin:30px 0 8px;font-weight:700}#mpe [data-s]:first-child>h2:first-child,#mpe .mhb+[data-s]>h2{margin-top:0}#mpe h3{font-size:17px;margin:20px 0 5px}#mpe h3 small{float:right;font:13px/2 "Malgun Gothic",sans-serif}#mpe h4{font-size:18px;margin:22px 0 7px;display:flex;align-items:baseline;gap:5px}#mpe h4 .e{min-width:120px}
#mpe .ln{display:flex;gap:8px;padding:1px 0 1px 12px}#mpe .ln i{font-style:normal;width:16px;text-align:center;flex:none}#mpe .ln.in{padding-left:36px}#mpe .ln.bd,#mpe .bd{font-weight:700}#mpe .ln .e{flex:1}
#mpe .e{outline:0;border-radius:3px;min-height:1.4em;white-space:pre-wrap;cursor:text;padding:0 4px;margin:0 -4px}#mpe .e.c{text-align:center}#mpe .e[contenteditable="plaintext-only"]:hover{background:#eef4ff}#mpe .e:focus{background:#fff;box-shadow:0 0 0 2px #5b8def}#mpe .e:empty::before{content:attr(data-ph);color:#c0392b;opacity:.65;font-weight:400}
#mpe .dr .e{background:#fff8dc}#mpe .dr .e:focus{background:#fff}#mpe .fl{animation:mpefl 1.6s}@keyframes mpefl{0%,60%{background:#ffe9a8}}
#mpe table.t,#mpe table.tt{width:100%;border-collapse:collapse;table-layout:fixed;margin:4px 0 10px}#mpe table.t{border-top:2px solid #222;border-bottom:2px solid #222;font-size:15px;line-height:1.5}#mpe .t th,#mpe .t td{border:1px solid #9aa3b5;padding:5px 7px;text-align:center}#mpe .t tr>*:first-child{border-left:0}#mpe .t th{background:#dfe6f7;font-weight:700}#mpe .t .s{font-size:13px;line-height:1.3}#mpe .t .b td{font-weight:700}#mpe td.l{text-align:left!important}
#mpe .tt{font:12.5px/1.4 "Malgun Gothic","Pretendard Variable",sans-serif;border:2px solid #222}#mpe .tt th{background:#2e75b6;color:#fff;border:1px solid #7fa9d3;padding:4px 2px;font-size:12px}#mpe .tt td{border:1px solid #a9b0bd;padding:4px 5px;text-align:center;background:#fef5f0}#mpe .tt th.s{font-size:10.5px;letter-spacing:-.5px;font-weight:600}
#mpe .tt td.d,#mpe .tt td.md,#mpe .tt td.lu{background:#fff;font-weight:700;padding:3px 1px}#mpe .tt td.d,#mpe .tt td.md{cursor:pointer}#mpe .tt td.d:hover,#mpe .tt td.md:hover{background:#eef4ff}#mpe .tt td.lu{font-weight:400}#mpe .tt td.no{color:#c0392b}#mpe .tt .hol td{background:#fbeeee}
#mpe .cx{position:relative}#mpe .cx+.cx{border-top:1px dotted #b9a;margin-top:3px;padding-top:3px}#mpe .cx .e{min-height:1.3em}#mpe .ui.fx{float:right;margin:1px -3px 0 4px;font-size:10.5px;line-height:14px;color:#1d4ed8;background:#fff;border:1px solid #b9cdf7;border-radius:3px;padding:0 3px;pointer-events:none}#mpe .y .cx{display:flex;flex-direction:column}#mpe .y .fx{order:1;align-self:center;margin:2px 0 0}
#mpe .y th{background:#3057b9;border-color:#8ea4dc}#mpe .y td{background:#fff}#mpe .y .v{padding:2px;font-weight:600}#mpe .y .v span{writing-mode:vertical-rl;letter-spacing:2px}#mpe .a th{background:#3057b9}#mpe .a td{background:#fff;position:relative}
#mpe .y th{padding:4px 0}#mpe .y .nr{padding:4px 1px}#mpe .y .mtc{position:relative}#mpe .y .mtc:hover{background:#eef4ff}#mpe .y .mtc:focus-within{box-shadow:inset 0 0 0 2px #5b8def}#mpe .y .mtc.no{color:#c0392b;font-weight:700}#mpe .y .mtc select{position:absolute;inset:0;width:100%;height:100%;opacity:0;padding:0;font-size:12.5px}
#mpe .ui{font:12.5px/1.5 "Pretendard Variable","Malgun Gothic",sans-serif;color:#5b6476;letter-spacing:0;font-weight:400}#mpe .pg button,#mpe .pg .ui select{background:#fff;color:#1b2333;border-color:#cfd5e1;font-size:12px;padding:2px 8px}#mpe .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:6px 0}
#mpe .dft{display:inline-flex;align-items:center;gap:6px;margin-left:10px;color:#8a5a00;font-size:12.5px;vertical-align:middle}#mpe .del{border:0!important;background:none!important;color:#a3aab8!important;padding:0 4px!important;visibility:hidden}#mpe h4:hover .del,#mpe tr:hover .del{visibility:visible}
#mpe .mmb{position:absolute;left:0;bottom:calc(100% + 5px);z-index:3;background:#1b2333!important;color:#fff!important;border-radius:6px;padding:4px 6px 4px 10px;display:flex;gap:6px;align-items:center;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,.3);font-size:12px!important}#mpe .mmb button{background:#fff;border:0}#mpe [hidden]{display:none!important}
#mpe .bt{display:flex;gap:7px;align-items:center;margin:-36px 0 18px}#mpe .bt .dft{margin:0}#mpe .bh{display:flex;justify-content:center;gap:8px;font-size:25px;font-weight:700;background:#f0f0f0;border-top:5px solid #783e94;border-bottom:5px solid #1f4ea8;padding:11px 16px;line-height:1.4}#mpe .bh .e{min-width:60px;text-align:center}
#mpe .bo{width:190px;margin:10px 0 0 auto;font:14px/1.5 "Malgun Gothic",sans-serif;font-weight:700;border:1px solid #d5dbe8;text-align:center}#mpe .bo div:first-child{background:#f2f2f2;display:flex;gap:10px;align-items:center;justify-content:center;padding:2px}#mpe .bo div:last-child{background:#dfe6f7}#mpe .bo img{height:22px}#mpe .o th .e{white-space:pre}#mpe .o td{padding:6px 12px}
#mpe .mk .e{line-height:1.65}#mpe .km{display:block;height:34px;margin:4px auto}#mpe .ft{margin:28px 0 14px;font-size:14px}#mpe .fm{border-top:2px solid #333;border-bottom:1px solid #333;margin:0 0 6px;font-size:15px}#mpe .fh{padding:7px 10px;text-align:center;font-weight:700}#mpe .fh.A{background:#ebdef1}#mpe .fh.B{background:#cdf2e4}#mpe .fh p{margin:0}#mpe .fh .h0{text-align:left;font-size:13.5px}#mpe .fh .h1,#mpe .fh .h2{font-size:18px}#mpe .mt3{display:flex;justify-content:space-around;border-top:1px solid #9aa3b5;margin-top:5px;padding-top:4px;font-size:14px}#mpe .fc{margin:0;padding:6px 8px;border-bottom:1px solid #9aa3b5;font-weight:700}#mpe .ff{margin:0;padding:6px 8px 34px;border-bottom:1px solid #d3d8e2}#mpe .ff.o{padding-bottom:6px}#mpe .ff:last-of-type{border:0}#mpe .fm p.ui{padding:4px 8px;margin:0}
#mpe .ad{padding:16px 62px;display:flex;gap:10px;align-items:center;font-size:13px!important}#mpe .ad select{max-width:340px;padding:4px 8px!important;font-size:13px!important}
#mpe .cv{text-align:center;padding-top:70px;padding-bottom:70px}#mpe .cv0{text-align:left}#mpe .cv0 img{height:24px}#mpe .cvt{border-top:6px solid #783e94;border-bottom:6px solid #1f4ea8;background:#f0f0f0;padding:8px 14px 16px;text-align:left;font-size:20px}#mpe .cvt p{margin:0;text-align:center;font-size:33px;line-height:1.35;font-weight:700}#mpe .cve img{width:64%;margin:104px 0 96px}#mpe .cvd{font-size:28px;font-weight:700;width:260px;margin:0 auto 46px}#mpe .cvo{display:flex;gap:16px;justify-content:center;align-items:center;font-size:26px;font-weight:700;line-height:1.35}#mpe .cvo p{margin:0}#mpe .cvo img{height:74px}#mpe .cvo small{font-size:23px}
#mpe .mpo{position:absolute;inset:0;background:rgba(10,16,30,.45);display:flex;align-items:center;justify-content:center;z-index:5}#mpe .mpw{background:var(--panel);width:min(640px,94%);max-height:88%;overflow:auto;padding:18px 22px;border:1px solid var(--line);border-radius:8px;display:flex;flex-direction:column}#mpe .mpw.gr{width:min(1120px,96%)}#mpe .mpw h4{margin:0 0 8px;font-size:17px;display:flex;justify-content:space-between}#mpe .mpw h4 button{border:0;background:none}#mpe .sb{margin:0 0 8px;color:var(--sub);font-size:13px;line-height:1.55;word-break:keep-all}
#mpe .grb{overflow:auto;min-height:0}#mpe .u{border-collapse:collapse;width:100%;font-size:13px}#mpe .u th{position:sticky;top:0;background:var(--panel);text-align:left;color:var(--sub);font-weight:600}#mpe .u th,#mpe .u td{padding:5px 8px;border-bottom:1px solid var(--grid)}#mpe .u .r{text-align:right;white-space:nowrap}#mpe .u select.no{border-color:var(--bad);color:var(--bad)}#mpe .u small{color:var(--sub);margin-left:6px}#mpe .ros td{vertical-align:top}#mpe .ros td:nth-child(1){width:27%;word-break:keep-all}#mpe .ros td:nth-child(2){width:13%;color:var(--sub)}#mpe .ros td:last-child{width:11%}#mpe .ros .bad{color:var(--bad)}#mpe .ros textarea{display:block;width:100%;field-sizing:content;min-height:30px;resize:vertical;border:1px solid var(--line);border-radius:6px;background:var(--bg);color:var(--ink);font:inherit;font-size:14px;line-height:1.5;padding:4px 8px}#mpe .ros textarea:focus{outline:2px solid var(--acc);outline-offset:-1px}#mpe .ros small{display:block;margin:4px 0 0;line-height:1.5}#mpe .ros small button{font-size:12px;padding:1px 7px;margin-left:4px}#mpe .gs{position:sticky;bottom:0;background:var(--panel);margin:0;padding:10px 4px 2px;font-size:13.5px;border-top:1px solid var(--line)}#mpe .gs input{width:42px;border:1px solid var(--line);border-radius:5px;background:var(--bg);padding:2px 5px;text-align:right}#mpe .gs .bad{color:var(--bad)}
#mpe .lt label{display:block;font-size:13px;color:var(--sub);margin:8px 0 4px}#mpe .lt input,#mpe .lt textarea{display:block;width:100%;margin-top:3px;border:1px solid var(--line);border-radius:6px;background:var(--bg);color:var(--ink);padding:8px 10px;font-size:14px;line-height:1.6}#mpe .lt>button{align-self:flex-start}#mpe .cpd{color:#15803d;font-size:13px;margin-top:6px;min-height:20px}
@media (max-width:1250px){#mpe .mb{grid-template-columns:280px minmax(0,1fr)}#mpe .pg{padding:44px 34px}}`;
window.MPE={open,close,sync,get state(){return S}};
})();
