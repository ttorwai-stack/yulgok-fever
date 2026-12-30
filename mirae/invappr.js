/* (12.30 사용자 "그거 두 개를 … 퉁쳐서 뭐 하나로 할까" → "오케이") 내부결재와 초빙 공문 결재를 '결재·공문' 체크 하나로.
   [초빙 공문 만들기]에서 파일을 만들면 그 공문의 강좌·강사·날짜를 묶음으로 적어 두고, 결재가 난 뒤 [결재 완료]를 한 번 누르면 그 강사들이 모두 체크됩니다.
   결재가 났는지는 업무관리시스템에만 있어 사람이 눌러야 합니다. 공문 없이 진행한 강사는 강좌마다 체크를 직접 누릅니다.
   - 저장: 일정 서버 '세부계획'의 `기수||공문묶음 번호` 한 칸 = 공문 하나 {t 제목, r 수신, at 만든 때, by, c:[[강좌, 강좌명, 강사, [공문에 든 날], [그 강사의 남은 날]]], ok:[때, 누른 사람]}
   - 강좌 체크(작업표시)에는 쓰지 않고 읽을 때 셈합니다. 그래서 [되돌리기]를 하면 직접 누른 체크나 다른 공문으로 된 체크는 그대로 남고 이 공문 몫만 풀립니다.
   - 같은 강사가 다음 달에도 강의하면 그 날짜의 공문까지 결재돼야 체크됩니다.
   - 공문을 다시 만들면 앞서 만든 것(결재 전)이 새 공문에 모두 들어 있을 때 새것으로 바꿉니다. 이미 결재된 내용과 같으면 새로 적지 않습니다. */
(function(){
const A=()=>window.MIRAE,KEY=/^(\d+)\|\|공문묶음 (.+)$/,z=n=>String(n).padStart(2,'0');
let DB=null,FRESH=false,PEND=[],Q=Promise.resolve(),IX=null,LAST=null,ERR='';
try{DB=JSON.parse(localStorage.getItem('mirae_doc')||'null')}catch(e){}
const now=()=>{const d=new Date();return `${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}`},js=r=>typeof r==='string'?JSON.parse(r):r;
const same=(a,b)=>{a=String(a||'');b=String(b||'');return a===b||!!a&&!!b&&(a.endsWith(' '+b)||b.endsWith(' '+a))};
const draw=()=>{IX=null;const a=A();if(a&&a.ckDraw)a.ckDraw()};
const keep=()=>{try{localStorage.setItem('mirae_doc',JSON.stringify(DB))}catch(e){}};
// 지금 보이는 묶음 = 서버 것 + 아직 보내는 중인 것
function all(g){const o={};for(const k in DB||{})o[k]=DB[k].v;PEND.forEach(j=>Object.assign(o,j.ch));
  return Object.keys(o).map(k=>{const m=KEY.exec(k);return m&&m[1]===String(g)&&o[k]&&Array.isArray(o[k].c)?{k,v:o[k]}:null}).filter(Boolean).sort((a,b)=>a.v.at<b.v.at?1:a.v.at>b.v.at?-1:0)}
function ix(g){IX=IX||{};if(IX[g])return IX[g];const m=new Map();for(const {v} of all(g))if(v.ok)for(const c of v.c){if(!m.has(c[0]))m.set(c[0],[]);m.get(c[0]).push(c)}return IX[g]=m} // 새로 만든 공문이 앞
/* 이 강좌에서 강사 n의 공문이 결재됐나: 없으면 null, 있으면 아직 공문이 안 나간 날(left) */
const of=(g,id)=>{const L=ix(g).get(id);return L?n=>{const a=L.filter(c=>same(c[2],n));if(!a.length)return null;const h=new Set(a.flatMap(c=>c[3]));return {have:h,left:(a[0][4]||[]).filter(d=>!h.has(d))}}:null};
const lineOn=(g,c)=>{const f=of(g,c[0]),r=f&&f(c[2]);return !!r&&c[3].every(d=>r.have.has(d))};
const wait=g=>all(g).filter(b=>!b.v.ok&&!b.v.c.every(c=>lineOn(g,c))); // 다른 공문으로 이미 모두 결재된 것은 기다리지 않음

const load=()=>Q=Q.then(async()=>{if(A().PUB||A().RO)return;try{const r=js(await A().post_({sess:A().SESS,fn:'apiPlanGet',args:[]},{ybg:true}))||{},o={};for(const k in r)if(KEY.test(k))o[k]={v:r[k].v,n:r[k].n};
  const ch=JSON.stringify(o)!==JSON.stringify(DB);DB=o;FRESH=true;keep();if(ch)draw()}catch(e){if(!FRESH)ERR='만든 공문 묶음을 불러오지 못했습니다'}});
function save(ch){const j={ch};ERR='';PEND.push(j);draw();
  const p=Q.then(async()=>{let er='';try{const send={};for(const k in ch)send[k]={v:ch[k],n:DB&&DB[k]?DB[k].n:0};
      const r=js(await A().post_({sess:A().SESS,fn:'apiPlanSave',args:[JSON.stringify(send),false]},{ybg:true}));DB=DB||{};
      for(const k in ch)if(r.clash&&k in r.clash){er='다른 사람이 먼저 바꾼 공문이 있어 그 내용으로 다시 보여 드립니다';if(r.clash[k])DB[k]={v:r.clash[k].v,n:r.clash[k].n};else delete DB[k]}else DB[k]={v:ch[k],n:r.done[k]};keep()}
    catch(e){er='저장하지 못해 되돌렸습니다: '+(e&&e.message||'서버에 연결하지 못했습니다')}
    PEND.splice(PEND.indexOf(j),1);if(er){ERR=er;LAST=null}draw();if(er)throw new Error(er)});
  Q=p.catch(()=>{});return p}

/* 파일을 만든 공문을 적어 둠. list = [{t,r,c}] */
async function add(g,list){list=list.map(b=>({...b,c:b.c.filter(c=>c[0]&&!/^t:/.test(c[0])&&c[2])})).filter(b=>b.c.length);if(!list.length||A().RO||A().PUB)return 0;
  if(!FRESH)await load();if(!FRESH)throw new Error('만든 공문 묶음을 불러오지 못했습니다');await Q;const ch={},old=all(g).filter(b=>!b.v.ok),me=A().ME&&A().ME.name||'';let n=0;
  for(const b of list){if(b.c.every(c=>lineOn(g,c)))continue;n++;
    const in_=o=>o.v.c.every(c=>b.c.some(d=>d[0]===c[0]&&same(d[2],c[2])&&c[3].every(x=>d[3].includes(x)))),hit=old.filter(o=>!(o.k in ch)&&in_(o));
    const k=hit.length?hit[0].k:`${g}||공문묶음 ${Date.now().toString(36)}${Math.random().toString(36).slice(2,6)}`;hit.forEach(o=>ch[o.k]=null);ch[k]={t:b.t,r:b.r,at:now(),by:me,c:b.c,ok:null}}
  const ks=Object.keys(ch);for(let i=0;i<ks.length;i+=50)await save(Object.fromEntries(ks.slice(i,i+50).map(k=>[k,ch[k]])));return n}
function mark(ks,on){const m=new Map(all(A().G).map(b=>[b.k,b.v])),ch={},un={};ks.forEach(k=>{const v=m.get(k);if(!v)return;un[k]=v;ch[k]={...v,ok:on?[now(),A().ME&&A().ME.name||'']:null}});go(ch,un,on?`공문 ${ks.length}건을 결재 완료로 했습니다`:'결재 완료를 되돌렸습니다')}
function drop(k){const b=all(A().G).find(b=>b.k===k);if(b)go({[k]:null},{[k]:b.v},'공문을 목록에서 뺐습니다')}
function go(ch,un,t){if(!Object.keys(ch).length)return;LAST={t,un};save(ch).catch(()=>{})}

// ---------- [초빙 현황] 위 ----------
function row(b,g){const {esc}=A(),v=b.v,p=[...new Set(v.c.map(c=>c[2]))],d=v.c.flatMap(c=>c[3]).sort(),md=s=>`${+s.slice(5,7)}/${+s.slice(8,10)}`,sp=PEND.some(j=>b.k in j.ch),tip=v.c.map(c=>`${c[1]} ${c[2]} (${c[3].map(md).join(', ')})`).join('\n');
  return `<div class="ihr" title="${esc(tip)}"><b>${esc(v.t)}</b><span>${esc(v.r==='수신자 참조'?'':v.r)}</span><span>${esc(p.slice(0,3).join(', '))}${p.length>3?` 외 ${p.length-3}명`:''}</span><span class="sub">강의 ${md(d[0])}${d[d.length-1]!==d[0]?'~'+md(d[d.length-1]):''} · ${v.ok?`${md(v.ok[0])} ${esc(v.ok[1])} 결재 완료`:`${md(v.at)} ${esc(v.by)} 만듦`}</span><span class="ihb">${sp?'<span class="sub">저장 중…</span>':v.ok?`<button class="btn sm" data-da="undo" data-k="${esc(b.k)}">되돌리기</button>`:`<button class="btn sm" data-da="drop" data-k="${esc(b.k)}" title="기안하지 않을 공문이면 이 목록에서만 뺍니다">빼기</button><button class="btn sm pri" data-da="ok" data-k="${esc(b.k)}" title="이 공문의 강사 ${p.length}명이 '결재·공문'에 모두 체크됩니다">결재 완료</button>`}</span></div>`}
function paint(){const e=document.querySelector('#invDocs');if(!e)return;const a=A();if(!a||a.RO||a.PUB){e.hidden=true;return}const g=a.G,w=wait(g),ok=all(g).filter(b=>b.v.ok),op=e.querySelector('details'),o=op&&op.open;
  e.innerHTML=(ERR?`<div style="color:var(--bad)">${a.esc(ERR)}</div>`:'')+(w.length?`<div class="ihr"><span style="font-weight:600">결재 기다리는 공문 ${w.length}건</span><span class="sub">결재가 나면 [결재 완료]를 한 번 누르세요. 그 공문의 강사가 모두 체크됩니다</span>${w.length>1?'<span class="ihb"><button class="btn sm" data-da="all">모두 결재 완료</button></span>':''}</div>`+w.map(b=>row(b,g)).join(''):'')
    +(LAST?`<div class="ihr"><span role="status">${a.esc(LAST.t)}</span><button class="btn sm" data-da="last">취소</button></div>`:'')+(ok.length?`<details${o?' open':''}><summary class="sub" style="cursor:pointer">결재된 공문 ${ok.length}건</summary>${ok.map(b=>row(b,g)).join('')}</details>`:'');e.hidden=!e.innerHTML}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#invDocs [data-da]');if(!b)return;const {da,k}=b.dataset;
  if(da==='ok')mark([k],true);else if(da==='undo')mark([k],false);else if(da==='drop')drop(k);else if(da==='all')mark(wait(A().G).map(x=>x.k).slice(0,60),true);else if(da==='last'&&LAST){const u=LAST.un;LAST=null;save(u).catch(()=>{})}});
window.IVA={of,load,add,paint,wait,all,lineOn,busy:()=>PEND.length>0,clear:()=>{LAST=null;ERR=''}};
})();
