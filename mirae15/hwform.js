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
/* ---------- 서식 정의(14기 제출본 그대로: 칸 이름·순서·머리 띠 색) ---------- */
const PLAN_DOC={head:{band:'#e3dcef',title:['‘변화를 만드는 180일’','(180일 간의 계획)'],meta:'center'},cap:'자기개발 계획서',sty:'plan',
  f:[{k:'a',l:'자기진단 및 현재 상태'},{k:'b',l:'나의 변화 설정(예: 6개월 후 나의 모습)'},{k:'c',l:'실행(학습) 계획(목표별)'},{k:'d',l:'실행 장애요인 및 극복방안 정리'}]};
const VPLAN_DOC={head:{band:'#cdeee2',title:['경기교육 정책 현장 탐방 계획서'],meta:'who'},sty:'visit',
  f:[{k:'topic',l:'탐방 주제'},{k:'goal',l:'탐방 목적'},{k:'place',l:'탐방 대상 기관 및 장소(선정 이유)'},{k:'expl',l:'주요 탐구 내용'},{k:'eff',l:'기대효과'}]};
const VRES_DOC={head:{band:'#cdeee2',title:['경기교육 정책 현장 탐방 결과보고서'],meta:'who'},sty:'visit',
  f:[{k:'topic',l:'탐방 주제'},{k:'when',l:'탐방 장소 및 일시'},{k:'main',l:'주요 내용 및 사례'},{k:'apply',l:'향후 현업 적용 방안'},{k:'feel',l:'의견 및 느낀점(연수생별)'}],
  photos:'현장 탐방 증빙자료(사진, 자료 등)'};
const FORMS={
  plan180:{name:'180일 계획표',file:'180일계획표',docs:[PLAN_DOC]},
  remote:{name:'원격연수 결과 보고서',file:'원격연수결과',docs:[{head:{band:'#cdeee2',title:['내안의 힘 인문학','원격연수 결과 보고서'],meta:'period'},sty:'remote',
    group:{name:'강좌',f:[{k:'t',l:'수강한 강좌명:',one:1},{k:'s',l:'1. 강의주제 요약(2~3줄)'},{k:'i',l:'2. 인상깊은 내용'},{k:'f',l:'3. 나의 생각과 느낀점'}]}}]},
  visitplan:{name:'정책 현장 탐방 계획서',file:'현장탐방계획서',docs:[VPLAN_DOC]},
  visitres:{name:'정책 현장 탐방 결과보고서',file:'현장탐방결과보고서',docs:[VRES_DOC]},
  visit:{name:'정책 현장 탐방 계획서+결과보고서',file:'경기교육정책',docs:[VPLAN_DOC,VRES_DOC]}
};
const parseHow=how=>{const m=/^서식:([a-z0-9]+)(?:\|([^|]*))?(?:\|(.*))?$/.exec(String(how||''));if(!m||!FORMS[m[1]])return null;return{id:m[1],form:FORMS[m[1]],t1:(m[2]||'').trim(),info:(m[3]||'').trim()}};
const isForm=how=>!!parseHow(how);
const howLabel=how=>{const p=parseHow(how);return p?'서식 · '+p.form.name:how};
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
.s-plan .hwf-lb{font-size:10.5pt}.s-plan .hwf-ln{font-weight:700;font-size:11pt}
.s-visit .hwf-lb{font-size:12pt;margin-top:4.6mm}.s-visit .hwf-ln{padding-left:1.4em}.s-visit .hwf-ln.h{padding-left:2.5em;text-indent:-1.1em}
.s-remote .hwf-lb{font-weight:400;border-top:.6pt solid #444;padding-top:1.6mm;margin:3mm 0 4mm}
.s-remote .hwf-lb.t{border:0;padding:0;margin:0 0 1mm;font-weight:700;font-size:12pt}
.s-remote .hwf-ln.t{color:#1a3fd0;font-weight:700;font-size:12pt;padding-left:1.3em;padding-bottom:3mm}
.hwf-end{border-top:1.2pt solid #222;margin-top:3mm}
.hwf-ph{display:grid;grid-template-columns:1fr 1fr;gap:4mm;margin-top:2mm}
.hwf-ph figure{margin:0;text-align:center;font-size:9.5pt}.hwf-ph img{width:100%;height:58mm;object-fit:contain;background:#f3f3f3;display:block}
.hwf-ph figcaption{margin-top:1mm}
.hwf-im{margin:2mm 0 3mm;text-align:center;font-size:9.5pt;font-weight:400}.hwf-im img{display:block;margin:0 auto;height:72mm;max-width:100%;object-fit:contain}.hwf-im .cp{margin-top:1mm;color:#444}
.hwf-lbr{display:flex;align-items:flex-end;gap:8px}.hwf-lbr label{flex:1}.hwf-lbr .mini{margin-bottom:4px;white-space:nowrap}
.hwf-phl .tg{font-size:.85rem;color:var(--mut,#667);margin-bottom:4px}
.hwf-pno{position:absolute;bottom:8mm;left:0;right:0;text-align:center;font-size:9pt;color:#777}
.hwf-meas{position:fixed;left:-10000px;top:0;visibility:hidden;pointer-events:none}
/* 쓰기 창 */
#sheet .page.hwf-wide{max-width:1320px}
.hwf-ed{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:22px;align-items:start;margin-top:12px}
.hwf-in label{display:block;font-weight:700;margin:14px 0 4px}.hwf-in textarea.in{min-height:96px}.hwf-in input.in{width:100%}
.hwf-in .grp{border:1px solid var(--line);border-radius:10px;padding:4px 12px 12px;margin-top:12px}
.hwf-in .grp h4{display:flex;align-items:center;gap:8px;margin:10px 0 0}.hwf-in .grp h4 span{flex:1}
.hwf-in .dochd{margin:18px 0 0;font-size:1.02rem;border-bottom:2px solid var(--line);padding-bottom:4px}
.hwf-phl{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin-top:6px}
.hwf-phl div{border:1px solid var(--line);border-radius:8px;padding:6px}.hwf-phl img{width:100%;height:96px;object-fit:cover;border-radius:5px;display:block}
.hwf-phl input{width:100%;margin-top:6px}.hwf-phl button{margin-top:6px;width:100%}
.hwf-pv{position:sticky;top:10px;max-height:calc(100vh - 40px);overflow:auto;background:#d9dce3;border-radius:10px;padding:12px}
.hwf-pv .pg{margin:0 auto 12px;box-shadow:0 1px 4px rgba(0,0,0,.25);overflow:hidden}
.hwf-pv .pg>.hwf-a4{transform-origin:0 0}
.hwf-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:10px}.hwf-bar .sp{flex:1}
.hwf-bar .btn{width:auto;min-height:44px;font-size:1rem;padding:8px 18px;margin:0}
.hwf-note{font-size:.85rem;color:var(--muted)}
.hwf-tg{display:none}
@media (max-width:900px){.hwf-ed{grid-template-columns:minmax(0,1fr)}.hwf-pv{position:static;max-height:none}.hwf-ed.pvoff .hwf-pv{display:none}.hwf-ed.pvon .hwf-in{display:none}.hwf-tg{display:inline-flex}}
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
    const pm=PHRE.exec(s);if(pm&&photos){const x=photos[+pm[1]-1];if(x){if(x.src)out.push({t:'im',x});return}}
    out.push({t:'ln',s,h:/^\s*[-•·○◦▪※]\s/.test(s),c:extra})});
  while(out.length&&out[out.length-1].t==='gap')out.pop();
  return out;
}
/* 서식+자료 → 쪽마다 들어갈 블록 목록(문서 단위) */
const refsOf=data=>{const R=new Set(),sc=v=>String(v||'').split('\n').forEach(s=>{const m=PHRE.exec(s);if(m)R.add(+m[1]-1)});
  Object.values(data.d||{}).forEach(sc);(data.g||[]).forEach(g=>Object.values(g||{}).forEach(sc));return R};
function buildDocs(p,data,photos){
  const D=data.d||{},G=data.g&&data.g.length?data.g:[{}],out=[];photos=photos||[];
  const refs=refsOf(data),rest=photos.filter((x,i)=>x.src&&!refs.has(i)),docs=docsOf(p),hasPh=docs.some(d=>d.photos);
  docs.forEach((doc,di)=>{
    if(doc.group){G.forEach(g=>{const B=[];doc.group.f.forEach(f=>{
        if(f.one){B.push({t:'lb',s:f.l,c:'t',keep:1});B.push({t:'ln',s:(g[f.k]||'').trim()||' ',c:'t'});return}
        B.push({t:'lb',s:f.l,keep:1});lineBlocks(g[f.k],'',photos).forEach(x=>B.push(x));B.push({t:'gap'})});
      B.push({t:'end'});out.push({doc,B})});
      if(!hasPh&&di===docs.length-1&&rest.length)out.push({doc,B:[{t:'lb',s:'첨부 사진',keep:1},{t:'ph',L:rest},{t:'end'}]});return}
    const B=[];if(doc.cap)B.push({t:'cap',s:'❑ '+doc.cap});
    doc.f.forEach(f=>{B.push({t:'lb',s:'▢ '+f.l,keep:1});lineBlocks(D[f.k],'',photos).forEach(x=>B.push(x));B.push({t:'gap'})});
    B.push({t:'end'});out.push({doc,B});
    if(doc.photos&&rest.length){out.push({doc,B:[{t:'lb',s:'▢ '+doc.photos,keep:1},{t:'ph',L:rest},{t:'end'}]})}
    else if(!hasPh&&di===docs.length-1&&rest.length)out.push({doc,B:[{t:'lb',s:'▢ 첨부 사진',keep:1},{t:'ph',L:rest},{t:'end'}]});
  });
  return out;
}
function blockEl(b){
  const d=document.createElement('div');
  if(b.t==='gap'){d.className='hwf-gap';return d}
  if(b.t==='end'){d.className='hwf-end';return d}
  if(b.t==='cap'){d.className='hwf-cap';d.textContent=b.s;return d}
  if(b.t==='lb'){d.className='hwf-lb'+(b.c?' '+b.c:'');d.textContent=b.s;return d}
  if(b.t==='im'){d.className='hwf-im';const im=document.createElement('img');im.src=b.x.src;d.appendChild(im);if(b.x.cap){const c=document.createElement('div');c.className='cp';c.textContent=b.x.cap;d.appendChild(c)}return d}
  if(b.t==='ph'){d.className='hwf-ph';b.L.forEach(x=>{const f=document.createElement('figure');const im=document.createElement('img');im.src=x.src;f.appendChild(im);const c=document.createElement('figcaption');c.textContent=x.cap||'';f.appendChild(c);d.appendChild(f)});return d}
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
/* 인쇄(→ PDF로 저장). 문서 제목 = 저장될 파일 이름 */
function printPages(pages,name){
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
async function loadPhotos(hwId,data,keys){
  const ph=data&&data.ph||[];if(!ph.length)return [];
  const out=[];for(let i=0;i<ph.length&&i<MAXPH;i++){try{const r=await api('apiHwImg',hwId,keys&&keys[i]?keys[i]:i);out.push({src:'data:'+(r.mime||'image/jpeg')+';base64,'+r.b64,cap:ph[i].cap||''})}catch(e){out.push({src:'',cap:ph[i].cap||''})}}
  return out;
}

/* ---------- 연수생: 쓰기 창 ---------- */
const draftKey=id=>'hwf_draft_'+id;
const LSd={get:k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del:k=>{try{localStorage.removeItem(k)}catch(e){}}};
async function open(h){
  const p=parseHow(h.how);if(!p)return false;
  const m=h.mine,sub=m&&parseData(m.text),dr=LSd.get(draftKey(h.id)),sd=h.draft&&parseData(h.draft.text)?h.draft:null;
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
  const phCaps=(data.ph||[]).slice(),srcN=phSrc==='d'?sd.n:phSrc==='s'?(sub.ph||[]).length:0;
  const S=ME.st||{},meta={gen:S.gen||(typeof HOME!=='undefined'&&HOME&&HOME.gen)||h.gen,no:S.no||'○',name:S.name||'○○○',info:p.info};
  if(data.d.who==null)data.d.who=S.no?`${S.no}번 ${S.name}`:'';
  meta.who=data.d.who;
  let photos=[];
  const note=!best||best.k==='s'?'':best.k==='d'?`임시 저장한 내용(${best.at})을 불러왔어요.`:'이 기기에서 쓰던 내용을 불러왔어요.';
  const s=sheet(`<p class="org">과제 · ${E(p.form.name)}</p><h1>📝 ${E(h.title)}</h1><p class="dates" style="font-size:1.05rem">마감 ${E(dueTxt(h.due))}${m?` · ${m.late?'늦게 냄':'냄'} ${E(m.at)}`:''}</p>
   ${h.desc?`<p class="desc" style="white-space:pre-wrap">${E(h.desc)}</p>`:''}
   <div class="hwf-bar"><button class="b2 hwf-tg" id="hwfTg">A4로 보기</button><span class="hwf-note" id="hwfPn"></span><span class="sp"></span><span class="hwf-note" id="hwfDs">${sd?'임시 저장 '+E(sd.at.slice(5)):''}</span><button class="b2" id="hwfPdf">PDF로 저장</button><button class="b2" id="hwfSv">임시 저장</button><button class="btn" id="hwfGo">${m?'고쳐서 다시 내기':'제출하기'}</button><button class="b2" id="close">닫기</button></div>
   ${note?`<p class="hwf-note">${E(note)}</p>`:''}
   <div class="hwf-ed pvoff" id="hwfEd"><div class="hwf-in" id="hwfIn"></div><div class="hwf-pv" id="hwfPv"></div></div>
   <input type="file" accept="image/*" multiple id="hwfPi" style="display:none">`);
  s.querySelector('.page').classList.add('hwf-wide');
  const IN=s.querySelector('#hwfIn'),PV=s.querySelector('#hwfPv'),ED=s.querySelector('#hwfEd'),PI=s.querySelector('#hwfPi');
  const phBtn=k=>`<button class="b2 mini" data-ins="${k}" title="글 사이(커서 자리)에 사진 넣기">📷 사진</button>`;
  const ta=(k,l,v,ph,one)=>one?`<label>${E(l)}</label><input class="in" data-k="${k}" value="${E(v||'')}">`:`<div class="hwf-lbr"><label>${E(l)}</label>${phBtn(k)}</div><textarea class="in" data-k="${k}" placeholder="${E(ph||'')}">${E(v||'')}</textarea>`;
  const docs=docsOf(p),phLabel=(docs.find(d=>d.photos)||{}).photos;
  const drawIn=()=>{let H='';const shown={};
    if(docs.some(d=>d.head.meta==='who'))H+=`<label>참석자(번호, 이름)</label><input class="in" data-k="who" value="${E(data.d.who||'')}" placeholder="예: 1번 홍길동, 5번 김○○">`;
    docs.forEach(doc=>{if(docs.length>1)H+=`<h3 class="dochd">${E(doc.head.title.join(' '))}</h3>`;
      if(doc.group){data.g.forEach((g,i)=>{H+=`<div class="grp" data-gi="${i}"><h4><span>${E(doc.group.name)} ${i+1}</span>${data.g.length>1?`<button class="b2 mini dang" data-gdel="${i}">빼기</button>`:''}</h4>${doc.group.f.map(f=>ta(f.k,f.l,g[f.k],'',f.one)).join('')}</div>`});
        H+=`<button class="b2" id="hwfGadd" style="margin-top:10px">＋ ${E(doc.group.name)} 더 쓰기(새 쪽)</button>`;return}
      doc.f.forEach(f=>{if(shown[f.k]){H+=`<label>${E(f.l)}</label><p class="hwf-note">위 계획서에 쓴 내용이 그대로 들어가요.</p>`;return}shown[f.k]=1;H+=ta(f.k,f.l,data.d[f.k],doc.sty==='visit'?'- 로 시작하면 줄마다 내어 써져요':'')});
    });
    H+=`<div id="hwfPw"><label>${E(phLabel||'넣은 사진')} <span class="hwf-note">(${MAXPH}장까지 · 📷 사진 단추로 글 사이에 넣으면 [사진N] 줄 자리에 들어가요${phLabel?', 글에 안 넣은 사진은 증빙자료 쪽에':''})</span></label><div class="hwf-phl" id="hwfPh"></div>${phLabel?'<button class="b2" id="hwfPadd" style="margin-top:8px">＋ 증빙 사진 더하기</button>':''}</div>`;
    IN.innerHTML=H;drawPh();
    IN.querySelectorAll('[data-k]').forEach(el=>{el.addEventListener('input',()=>{const gi=el.closest('[data-gi]');if(gi)data.g[+gi.dataset.gi][el.dataset.k]=el.value;else data.d[el.dataset.k]=el.value;if(el.dataset.k==='who')meta.who=el.value;changed()});
      el.addEventListener('blur',()=>{last={el,pos:el.selectionStart}})});
    IN.querySelectorAll('[data-ins]').forEach(b=>{b.onmousedown=e=>e.preventDefault();b.onclick=()=>{
      const el=b.parentNode.nextElementSibling;const pos=document.activeElement===el?el.selectionStart:(last&&last.el===el?last.pos:el.value.length);
      insAt={el,pos};PI.click()}});
    IN.querySelectorAll('[data-gdel]').forEach(b=>b.onclick=()=>{if(!confirm(`${p.form.docs[0].group.name} ${+b.dataset.gdel+1}을(를) 뺄까요?`))return;data.g.splice(+b.dataset.gdel,1);drawIn();changed()});
    const ga=IN.querySelector('#hwfGadd');if(ga)ga.onclick=()=>{data.g.push({});drawIn();changed();const L=IN.querySelectorAll('.grp');L[L.length-1].querySelector('[data-k]').focus()};
    const pa=IN.querySelector('#hwfPadd');if(pa)pa.onclick=()=>{insAt=null;PI.click()};
  };
  let last=null,insAt=null;
  PI.onchange=async e=>{const fs=[...e.target.files];e.target.value='';const tgt=insAt;insAt=null;let add='';
    for(const f of fs){if(photos.length>=MAXPH){toast(`사진은 ${MAXPH}장까지예요`);break}
      try{photos.push({src:await shrink(f),cap:''});phSrc=null;add+=`[사진${photos.length}]\n`}catch(err){toast(err.message)}}
    if(tgt&&add){const el=tgt.el,v=el.value,pos=Math.min(tgt.pos,v.length),pre=v.slice(0,pos),post=v.slice(pos);
      el.value=pre+(pre&&!pre.endsWith('\n')?'\n':'')+add+post.replace(/^\n/,'');
      el.dispatchEvent(new Event('input'));el.focus();const np=(pre&&!pre.endsWith('\n')?pre.length+1:pre.length)+add.length;try{el.setSelectionRange(np,np)}catch(_){}}
    drawPh();changed()};
  /* 사진을 빼면 글 속 [사진N] 번호도 맞춰 고침 */
  const renum=idx=>{const fx=v=>String(v||'').split('\n').filter(s=>{const m=PHRE.exec(s);return !(m&&+m[1]-1===idx)}).map(s=>{const m=PHRE.exec(s);return m&&+m[1]-1>idx?`[사진${+m[1]-1}]`:s}).join('\n');
    Object.keys(data.d).forEach(k=>data.d[k]=fx(data.d[k]));data.g.forEach(g=>Object.keys(g).forEach(k=>g[k]=fx(g[k])))};
  function drawPh(){const B=IN.querySelector('#hwfPh'),W=IN.querySelector('#hwfPw');if(!B)return;
    if(W)W.style.display=photos.length||phLabel?'':'none';const refs=refsOf(data);
    B.innerHTML=photos.map((x,i)=>`<div><p class="tg">[사진${i+1}] · ${refs.has(i)?'글 사이에 들어감':phLabel?'증빙자료 쪽':'첨부 사진 쪽'}</p>${x.src?`<img src="${x.src}" alt="">`:'<p class="hwf-note">사진을 못 불러왔어요</p>'}<input class="in" data-pc="${i}" value="${E(x.cap)}" placeholder="사진 설명"><button class="b2 mini dang" data-pd="${i}">빼기</button></div>`).join('');
    B.querySelectorAll('[data-pc]').forEach(el=>el.addEventListener('input',()=>{photos[+el.dataset.pc].cap=el.value;changed()}));
    B.querySelectorAll('[data-pd]').forEach(b=>b.onclick=()=>{const i=+b.dataset.pd;photos.splice(i,1);renum(i);phSrc=null;drawIn();changed()})}
  let T=0,pages=[];
  const render=()=>{data.ph=photos.map(x=>({cap:x.cap}));pages=paginate(p,data,meta,photos);showPages(PV,pages);s.querySelector('#hwfPn').textContent=`A4 ${pages.length}쪽`};
  const stamp=()=>typeof todayStr==='function'?todayStr()+' '+nowHM():'';
  const changed=()=>{clearTimeout(T);T=setTimeout(()=>{render();drawPhTags();LSd.set(draftKey(h.id),{at:stamp(),data:snap(),phs:phSrc})},350)};
  const drawPhTags=()=>{const refs=refsOf(data);IN.querySelectorAll('#hwfPh .tg').forEach((t,i)=>t.textContent=`[사진${i+1}] · ${refs.has(i)?'글 사이에 들어감':phLabel?'증빙자료 쪽':'첨부 사진 쪽'}`)};
  const snap=()=>Object.assign({},data,{ph:photos.map(x=>({cap:x.cap}))});
  drawIn();render();
  if(srcN){s.querySelector('#hwfPn').textContent='사진 불러오는 중…';
    const ph=Array.from({length:srcN},(_,i)=>({cap:(phCaps[i]||{}).cap||''}));
    photos=await loadPhotos(h.id,{ph},phSrc==='d'?ph.map((_,i)=>'d'+i):null);drawPh();render()}
  window.addEventListener('resize',function rz(){if(!document.body.contains(PV)){window.removeEventListener('resize',rz);return}showPages(PV,pages)});
  s.querySelector('#close').onclick=closeSheet;
  s.querySelector('#hwfTg').onclick=e=>{const on=ED.classList.toggle('pvon');ED.classList.toggle('pvoff',!on);e.currentTarget.textContent=on?'다시 쓰기':'A4로 보기';if(on)showPages(PV,pages)};
  s.querySelector('#hwfPdf').onclick=()=>{render();printPages(pages,fileName(p,meta))};
  const phFiles=()=>photos.filter(x=>x.src).map((x,i)=>({name:`${p.form.file}_사진${i+1}.jpg`,mime:'image/jpeg',b64:x.src.split(',')[1]}));
  s.querySelector('#hwfSv').onclick=async e=>{
    if(!ME.st){toast('미리보기에서는 저장되지 않아요.',3000);return}
    const b=e.currentTarget,out=snap();out.f=p.id;out.v=1;const txt=JSON.stringify(out);
    if(txt.length>45000){toast('글이 너무 길어요(4만 5천 자까지). 조금 줄여 주세요.',4500);return}
    b.disabled=true;const t0=b.textContent;b.textContent='저장 중…';
    try{const r=await api('apiHwDraftSave',h.id,txt,phSrc==='d'?null:phFiles());phSrc='d';
      h.draft={text:txt,at:r.at,n:photos.filter(x=>x.src).length};LSd.del(draftKey(h.id));
      s.querySelector('#hwfDs').textContent='임시 저장 '+String(r.at).slice(5);toast('임시 저장했어요. 다음에 로그인해도 여기서 이어 쓸 수 있어요.',3500);
      if(typeof renderHw==='function'&&typeof TAB!=='undefined'&&TAB==='hw')renderHw()}
    catch(err){toast(err.message,4000)}finally{b.disabled=false;b.textContent=t0}};
  s.querySelector('#hwfGo').onclick=async e=>{
    if(!ME.st){toast('미리보기에서는 제출되지 않아요. 쓰기·A4 보기·PDF 저장은 해 볼 수 있어요.',4000);return}
    const b=e.currentTarget,out=snap();out.f=p.id;out.v=1;
    const empty=[];docs.forEach(doc=>{if(doc.group)out.g.forEach((g,i)=>doc.group.f.forEach(f=>{if(!String(g[f.k]||'').trim())empty.push(f.l)}));else doc.f.forEach(f=>{if(!String(out.d[f.k]||'').trim())empty.push(f.l)})});
    if(empty.length&&!confirm(`비어 있는 칸이 ${empty.length}개 있어요(${empty.slice(0,3).join(', ')}${empty.length>3?' 등':''}). 그대로 낼까요?`))return;
    const txt=JSON.stringify(out);if(txt.length>45000){toast('글이 너무 길어요(4만 5천 자까지). 조금 줄여 주세요.',4500);return}
    b.disabled=true;b.textContent='보내는 중…';
    try{const send=phSrc!=='s',files=send?phFiles():[];
      if(send&&!files.length&&sub&&sub.ph&&sub.ph.length)out.ph=[];
      const r=await api('apiSubmit',h.id,JSON.stringify(out),files);h.mine={text:r.text,files:r.files,at:r.at,late:r.late};h.draft=null;
      LSd.del(draftKey(h.id));closeSheet();toast(r.late?'제출했어요(마감 뒤라 늦음으로 표시돼요)':'제출했어요',3500);
      if(typeof HOME!=='undefined'&&HOME&&HOME.hwTodo)HOME.hwTodo=HOME.hwTodo.filter(x=>x.id!==h.id);if(typeof renderHw==='function')renderHw()}
    catch(err){toast(err.message,4000);b.disabled=false;b.textContent=m?'고쳐서 다시 내기':'제출하기'}};
  return true;
}

/* ---------- 관리자: 낸 서식 A4로 보기·PDF·한꺼번에 인쇄 ---------- */
const keysOf=p=>(p.files||[]).map(f=>{const m=/\/d\/([^/]+)/.exec(f.url||'');return m?m[1]:''});
async function pagesFor(x,p,meta){
  const pr=parseHow(x.how),data=parseData(p.text);if(!pr||!data)return [];
  const photos=await loadPhotos(x.id,data,keysOf(p));
  return paginate(pr,data,Object.assign({gen:x.gen==='전체'?'':x.gen,info:pr.info,who:(data.d&&data.d.who)||`${p.no}번 ${p.name}`},meta),photos);
}
async function adminView(x,p){
  const pr=parseHow(x.how),meta={no:p.no,name:p.name};
  const s=sheet(`<p class="org">${E(x.title)}</p><h1>${E(p.no)} ${E(p.name)}</h1><p class="dates">${E(p.at)}${p.late?' · 늦음':''}</p>
   <div class="hwf-bar"><span class="hwf-note" id="hwfPn">불러오는 중…</span><span class="sp"></span><button class="b2" id="hwfPdf">PDF로 저장</button><button class="b2" id="close">닫기</button></div>
   <div class="hwf-pv" id="hwfPv" style="position:static;max-height:none;margin-top:12px"></div>`);
  s.querySelector('.page').classList.add('hwf-wide');s.querySelector('#close').onclick=closeSheet;
  const pages=await pagesFor(x,p,meta);const PV=s.querySelector('#hwfPv');
  if(!pages.length){PV.innerHTML='<p class="c-no" style="padding:20px">서식으로 낸 글이 아니에요.</p>';return}
  showPages(PV,pages);s.querySelector('#hwfPn').textContent=`A4 ${pages.length}쪽`;
  s.querySelector('#hwfPdf').onclick=()=>printPages(pages,fileName(pr,meta));
}
async function adminPrintAll(x,R,btn){
  const L=R.list.filter(p=>p.at&&parseData(p.text));if(!L.length){toast('서식으로 낸 사람이 없어요');return}
  btn.disabled=true;const t=btn.textContent;let all=[];
  try{for(let i=0;i<L.length;i++){btn.textContent=`모으는 중… ${i+1}/${L.length}`;all=all.concat(await pagesFor(x,L[i],{no:L[i].no,name:L[i].name}))}
    printPages(all,x.title+'_전체')}finally{btn.disabled=false;btn.textContent=t}
}
/* 관리자 과제 만들기 칸: 방식 고르기에 서식 넣고, 서식이면 제목·머리 정보 칸 보이기 */
function adminHowOpts(cur){const p=parseHow(cur);return ['파일·글','파일','글'].map(g=>`<option value="${g}" ${g===cur?'selected':''}>${g}</option>`).join('')+Object.keys(FORMS).map(k=>`<option value="서식:${k}" ${p&&p.id===k?'selected':''}>서식 · ${E(FORMS[k].name)}</option>`).join('')}
function adminHowExtra(cur){const p=parseHow(cur)||{};
  return `<div id="hwfX" style="${p.id?'':'display:none'};margin:0 0 8px"><input class="in" id="hwfT1" style="width:100%;margin-bottom:6px" value="${E(p.t1||'')}" placeholder="서식 첫 줄 제목(비우면 14기 서식 그대로)"><input class="in" id="hwfInfo" style="width:100%" value="${E(p.info||'')}" placeholder="머리 정보(원격연수만: 예 연수기간: 2027. 1. 8.~1. 9.[8H])"><p class="small muted" style="margin-top:4px">연수생이 [과제]에서 칸에 바로 쓰고 A4로 보며 PDF로 저장할 수 있어요.</p></div>`}
function adminBind(root){const sel=root.querySelector('#hHow'),X=root.querySelector('#hwfX');if(!sel||!X)return;
  const upd=()=>{const id=(parseHow(sel.value)||{}).id;X.style.display=id?'':'none';const info=root.querySelector('#hwfInfo');info.style.display=id==='remote'?'':'none';
    const t1=root.querySelector('#hwfT1');t1.placeholder=id?`서식 첫 줄 제목(비우면 '${docsOf({form:FORMS[id],t1:''})[0].head.title[0]}')`:''};
  sel.addEventListener('change',upd);upd()}
function adminHowValue(root){const v=root.querySelector('#hHow').value;if(!/^서식:/.test(v))return v;
  const t1=(root.querySelector('#hwfT1').value||'').replace(/\|/g,' ').trim().slice(0,60),info=(root.querySelector('#hwfInfo').value||'').replace(/\|/g,' ').trim().slice(0,60);
  return v+(t1||info?'|'+t1+(info?'|'+info:''):'')}

window.HWF={FORMS,isForm,howLabel,parseHow,parseData,open,paginate,adminView,adminPrintAll,adminHowOpts,adminHowExtra,adminBind,adminHowValue};
})();
