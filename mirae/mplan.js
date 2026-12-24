/* (12.24) 미래인재 월별 세부(추진) 운영계획서 hwpx 만들기
   서식: 14기 11월 세부 추진 운영계획(행정연수부-3175)을 비운 tpl/monthly.hwpx
   일정표만 12기·13기 방식(1~7교시·점심·저녁(운영) 칸, 칸에 [분야] 강좌명 + 강사)으로 새로 짬.
   사람이 써야 하는 글(중점 운영 현황, 현장연수 목적·내용, 문서번호)은 빈칸으로 둠. */
(function(){
const HP='http://www.hancom.co.kr/hwpml/2011/paragraph';
// ---------- zip ----------
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const crc32=b=>{let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=CRC[(c^b[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0};
async function inflate(b){const ds=new DecompressionStream('deflate-raw');const s=new Blob([b]).stream().pipeThrough(ds);return new Uint8Array(await new Response(s).arrayBuffer())}
async function unzip(buf){const u=new Uint8Array(buf),v=new DataView(buf);let e=u.length-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw new Error('서식 파일이 깨졌습니다');
  const n=v.getUint16(e+10,true);let p=v.getUint32(e+16,true);const out=[];const dec=new TextDecoder();
  for(let i=0;i<n;i++){const m=v.getUint16(p+10,true),cs=v.getUint32(p+20,true),nl=v.getUint16(p+28,true),xl=v.getUint16(p+30,true),cl=v.getUint16(p+32,true),off=v.getUint32(p+42,true);
    const name=dec.decode(u.subarray(p+46,p+46+nl));const lnl=v.getUint16(off+26,true),lxl=v.getUint16(off+28,true),st=off+30+lnl+lxl,raw=u.subarray(st,st+cs);
    out.push({name,data:m===0?raw.slice():await inflate(raw)});p+=46+nl+xl+cl}
  return out}
function zip(files){const enc=new TextEncoder(),parts=[],cd=[];let off=0;const now=new Date(),dt=((now.getHours()<<11)|(now.getMinutes()<<5)|(now.getSeconds()>>1)),dd=(((now.getFullYear()-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate());
  for(const f of files){const nm=enc.encode(f.name),d=f.data,c=crc32(d),h=new DataView(new ArrayBuffer(30));
    h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(8,0,true);h.setUint16(10,dt,true);h.setUint16(12,dd,true);h.setUint32(14,c,true);h.setUint32(18,d.length,true);h.setUint32(22,d.length,true);h.setUint16(26,nm.length,true);h.setUint16(28,0,true);
    parts.push(new Uint8Array(h.buffer),nm,d);const z=new DataView(new ArrayBuffer(46));
    z.setUint32(0,0x02014b50,true);z.setUint16(4,20,true);z.setUint16(6,20,true);z.setUint16(8,0x0800,true);z.setUint16(10,0,true);z.setUint16(12,dt,true);z.setUint16(14,dd,true);z.setUint32(16,c,true);z.setUint32(20,d.length,true);z.setUint32(24,d.length,true);z.setUint16(28,nm.length,true);z.setUint32(42,off,true);
    cd.push(new Uint8Array(z.buffer),nm);off+=30+nm.length+d.length}
  const cdl=cd.reduce((a,x)=>a+x.length,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cdl,true);e.setUint32(16,off,true);
  return new Blob([...parts,...cd,new Uint8Array(e.buffer)],{type:'application/haansofthwpx'})}
// ---------- xml ----------
let DOC=null;
const kids=(el,tag)=>[...el.children].filter(x=>x.localName===tag);
const all=(el,tag)=>[...el.getElementsByTagNameNS(HP,tag)];
const one=(el,tag)=>el.getElementsByTagNameNS(HP,tag)[0]||null;
const byId=(tag,id)=>all(DOC.documentElement,tag).find(x=>x.getAttribute('id')===id);
const txtOf=el=>all(el,'t').map(x=>x.textContent).join('');
function setT(el,text){const ts=all(el,'t');if(!ts.length)return;ts[0].textContent=text;ts.slice(1).forEach(t=>t.textContent='')}
function cells(tbl){const m={};for(const tr of kids(tbl,'tr'))for(const tc of kids(tr,'tc')){const a=one(tc,'cellAddr');m[a.getAttribute('colAddr')+','+a.getAttribute('rowAddr')]=tc}return m}
// 칸에 여러 줄 넣기: lines=[text] 또는 [[text, charPrIDRef]]
function fill(tc,lines){const sl=one(tc,'subList'),ps=kids(sl,'p'),pp=ps[0],run=one(pp,'run'),base=run?run.getAttribute('charPrIDRef'):'0';
  ps.forEach(p=>sl.removeChild(p));
  for(const ln of (lines&&lines.length?lines:[''])){const [text,cid]=Array.isArray(ln)?ln:[ln,null];const np=pp.cloneNode(true);
    [...np.childNodes].forEach(c=>np.removeChild(c));const r=DOC.createElementNS(HP,'hp:run');r.setAttribute('charPrIDRef',cid||base);const t=DOC.createElementNS(HP,'hp:t');t.textContent=text==null?'':String(text);r.appendChild(t);np.appendChild(r);sl.appendChild(np)}}
function mkCell(proto,lines,col,row,w,h,cs,rs,header){const n=proto.cloneNode(true);fill(n,lines);
  const a=one(n,'cellAddr');a.setAttribute('colAddr',col);a.setAttribute('rowAddr',row);const s=one(n,'cellSpan');s.setAttribute('colSpan',cs||1);s.setAttribute('rowSpan',rs||1);
  const z=one(n,'cellSz');z.setAttribute('width',w);if(h)z.setAttribute('height',h);n.setAttribute('header',header?'1':'0');return n}
function newTr(tbl){const tr=DOC.createElementNS(HP,'hp:tr');tbl.appendChild(tr);return tr}
function finish(tbl,rows,height){tbl.setAttribute('rowCnt',rows);if(height){const sz=kids(tbl,'sz')[0];if(sz)sz.setAttribute('height',height)}}
// 본문 줄 견본(trs[from])을 n번 복제해 채움: fn(cellMap(col→tc), k)
function rowsFrom(tbl,head,per,n,fn){const trs=kids(tbl,'tr'),proto=trs.slice(head,head+per);trs.slice(head).forEach(t=>tbl.removeChild(t));
  for(let k=0;k<n;k++){const grp=proto.map(t=>t.cloneNode(true));grp.forEach((tr,j)=>{for(const tc of kids(tr,'tc'))one(tc,'cellAddr').setAttribute('rowAddr',head+k*per+j);tbl.appendChild(tr)});
    const m={};grp.forEach((tr,j)=>kids(tr,'tc').forEach(tc=>{m[one(tc,'cellAddr').getAttribute('colAddr')+(j?'_'+j:'')]=tc}));fn(m,k)}
  tbl.setAttribute('rowCnt',head+n*per)}
const H=v=>{v=Math.round(v*10)/10;return v?String(v):'0'};
const P1=v=>(Math.round(v*10)/10).toFixed(1);
// ---------- 만들기 ----------
async function build(D,tplUrl){
  const r=await fetch(tplUrl,{cache:'no-cache'});if(!r.ok)throw new Error('서식 파일을 받지 못했습니다');const files=await unzip(await r.arrayBuffer());
  const sec=files.find(f=>f.name==='Contents/section0.xml');DOC=new DOMParser().parseFromString(new TextDecoder().decode(sec.data),'application/xml');
  const root=DOC.documentElement,M=D.month,MM=M+'월';
  // 머리·제목·월 글자
  for(const t of all(root,'t')){let s=t.textContent;if(!s)continue;
    s=s.replace(/2026년 제14기\(11월\)/,`${D.year}년 제${D.g}기(${MM})`).replace(/^ ?2026\. 10\. ?$/,' '+D.made+' ').replace(/(^|[^0-9])11월/g,'$1'+MM);t.textContent=s}
  { // 추진 근거 2·3줄(문서번호는 담당자가 채움)
    const a=byId('p','9000025'),b=byId('p','9000026');if(a)setT(a,`  ❑ ${D.year}년 교육훈련계획 수립(행정연수부-     , ${D.year}.   .   .)`);if(b)setT(b,`  ❑ ${D.year}년 ${D.g}기 6급 미래인재 성장과정 운영계획 수립(행정연수부-     ,     .   .   .)`)}
  { // 중점 운영 현황: ❑ 1 + ◦ 2를 세 벌
    const a=byId('p','9000029'),b=byId('p','9000030');if(a&&b){const par=a.parentNode,ref=b.nextSibling,ins=x=>par.insertBefore(x.cloneNode(true),ref);ins(b);for(let k=0;k<2;k++){ins(a);ins(b);ins(b)}}}
  { // 교재
    const t=byId('tbl','9000046');if(t){const c=cells(t);if(c['0,1'])fill(c['0,1'],[MM]);if(c['1,1'])fill(c['1,1'],[MM+' 교재'])}}
  const cur=D.months[D.months.length-1];
  { // 교과 편성 비율(이번 달)
    const t=byId('tbl','9000052');if(t){const c=cells(t),v=cur.byR,T=v.reduce((a,b)=>a+b,0)||1;
      v.forEach((h,i)=>{fill(c['2,'+(i+1)],[H(h)]);fill(c['4,'+(i+1)],[P1(h/T*100)])});fill(c['2,9'],[H(cur.total)]);fill(c['4,9'],[cur.total?'100':'0'])}}
  { // 역량군별 편성 현황(기수 첫 달~이번 달)
    const t=byId('tbl','9000056');if(t)rowsFrom(t,2,1,D.months.length,(m,k)=>{const x=D.months[k];fill(m['0'],[x.label]);x.byC.forEach((h,i)=>fill(m[String(i+1)],[H(h)]));fill(m['10'],[H(x.total)])})}
  { // 연수 운영 형태
    const t=byId('tbl','9000059');if(t)rowsFrom(t,2,1,D.months.length,(m,k)=>{const x=D.months[k],f=a=>a[0]?`${a[0]}일(${H(a[1])}H)`:'-';fill(m['0'],[x.label]);fill(m['1'],[f(x.form.숙박)]);fill(m['2'],[f(x.form.본원)]);fill(m['3'],[f(x.form.외부)]);fill(m['4'],[f(x.form.비대면)]);fill(m['5'],[`${x.days}일(${H(x.total)}H)`])})}
  { // 수업 방법
    const t=byId('tbl','9000063');if(t)rowsFrom(t,1,1,D.months.length,(m,k)=>{const x=D.months[k];fill(m['0'],[x.label]);x.meth.forEach((h,i)=>fill(m[String(i+1)],[h?H(h):'-']));fill(m['8'],[H(x.meth.reduce((a,b)=>a+b,0))])})}
  { // 강사 구성 현황: 월 칸만 채우고 숫자는 담당자가(강사 구분 자료 없음)
    const t=byId('tbl','9000066');if(t)rowsFrom(t,2,2,D.months.length,(m,k)=>{fill(m['0'],[D.months[k].label]);fill(m['1'],['강사 수']);fill(m['1_1'],['비율(%)'])})}
  { // 연수 일정표(교시형)
    const t=byId('tbl','9000071');if(t)ttable(t,D)}
  { // 교수요목·강사 현황
    const t=byId('tbl','9000074');if(t)ytable(t,D)}
  { // 보조강사 현황
    const t=byId('tbl','9000077');if(t){const L=D.assist.length?D.assist:[{md:'',title:'',who:'',n:''}];
      const trs=kids(t,'tr'),hc=cells(t),pr=hc['0,1'],note=hc['4,1'];trs.slice(1).forEach(x=>t.removeChild(x));const W=[6295,18834,9607,9608,5542];
      L.forEach((x,k)=>{const tr=newTr(t),ri=k+1;tr.appendChild(mkCell(pr,[x.md],0,ri,W[0],0));tr.appendChild(mkCell(pr,[x.title],1,ri,W[1],0));tr.appendChild(mkCell(pr,[x.who],2,ri,W[2],0));tr.appendChild(mkCell(pr,[x.n],3,ri,W[3],0));
        if(k===0)tr.appendChild(mkCell(note||pr,[D.assist.length?'보조강사 명단 별도 안내':''],4,ri,W[4],0,1,L.length))});finish(t,L.length+1)}}
  { // Ⅲ 현장연수 등 중점 사항: 외부·현장 날마다 개요 묶음
    const st=byId('p','9000125');if(st){const par=st.parentNode,blk=[st];let x=st.nextElementSibling;while(x){blk.push(x);x=x.nextElementSibling}
      const L=D.p3.length?D.p3:[{title:'(과정명)',date:'',place:''}];let at=null;
      L.forEach((it,k)=>{const cl=blk.map(e=>e.cloneNode(true));cl.forEach(e=>{for(const t of all(e,'t'))if(t.textContent==='{{P3TITLE}}')t.textContent=`${k+1}. ${it.title}`;const tb=all(e,'tbl').find(z=>z.getAttribute('id')==='9000131');
        if(tb){const c=cells(tb);fill(c['1,0'],[' '+it.title]);fill(c['1,1'],['❍ ']);fill(c['1,2'],[' '+it.date]);fill(c['1,3'],[' '+it.place]);fill(c['1,4'],[' 연수생    명'])}par.appendChild(e)})});
      blk.forEach(e=>par.removeChild(e))}}
  all(root,'linesegarray').forEach(e=>e.parentNode.removeChild(e));
  // 표 id 표시 원래대로(한글이 다시 매김)
  const xml=new XMLSerializer().serializeToString(DOC);sec.data=new TextEncoder().encode(xml.startsWith('<?xml')?xml:'<?xml version="1.0" encoding="UTF-8" standalone="yes" ?>'+xml);
  const pv=files.find(f=>f.name==='Preview/PrvText.txt');if(pv)pv.data=new TextEncoder().encode(D.title);
  files.sort((a,b)=>a.name==='mimetype'?-1:b.name==='mimetype'?1:0);
  return zip(files)}
// 일정표: 일자 | 1~3교시 | 점심 | 4~7교시 | 저녁(운영)
const HRS=[9,10,11,12,13,14,15,16],HEAD=[['1교시','09:00~09:50'],['2교시','10:00~10:50'],['3교시','11:00~11:50'],['점심','12:00~13:00'],['4교시','13:00~13:50'],['5교시','14:00~14:50'],['6교시','15:00~15:50'],['7교시','16:00~16:50']];
function ttable(t,D){const c=cells(t),hp=c['0,0'],hp2=c['3,1']||hp,bp=c['3,2']||c['0,2'],dp=c['0,2']||bp,wp=c['3,3']||bp,wr=one(wp,'run'),who=wr?wr.getAttribute('charPrIDRef'):null;
  const tot=[...kids(t,'tr')[0].children].reduce((a,tc)=>a+(+one(tc,'cellSz').getAttribute('width')),0)||49376;
  const base=[2851,5921,5986,5677,3357,5548,5752,5388,4984,3498],bs=base.reduce((a,b)=>a+b,0),W=base.map(x=>Math.round(x*tot/bs));W[9]+=tot-W.reduce((a,b)=>a+b,0);
  kids(t,'tr').forEach(x=>t.removeChild(x));t.setAttribute('colCnt',10);
  const h1=1600,h2=2200,rh=3000,t1=newTr(t),t2=newTr(t);
  t1.appendChild(mkCell(hp,['일자'],0,0,W[0],h1+h2,1,2,true));
  HRS.forEach((h,i)=>{t1.appendChild(mkCell(hp,[HEAD[i][0]],i+1,0,W[i+1],h1,1,1,true));t2.appendChild(mkCell(hp2,[HEAD[i][1]],i+1,1,W[i+1],h2,1,1,true))});
  t1.appendChild(mkCell(hp,['저녁'],9,0,W[9],h1,1,1,true));t2.appendChild(mkCell(hp2,['운영'],9,1,W[9],h2,1,1,true));
  let ri=1,height=h1+h2;
  for(const d of D.days){ri++;height+=rh;const tr=newTr(t);tr.appendChild(mkCell(dp,[d.md,`(${d.wd})`],0,ri,W[0],rh));
    if(d.hol){tr.appendChild(mkCell(bp,[d.hol],1,ri,W.slice(1,9).reduce((a,b)=>a+b,0),rh,8));tr.appendChild(mkCell(bp,[''],9,ri,W[9],rh));continue}
    const occ={},items=[],eve=[];
    for(const x of d.items){const a=x.a,b=x.b;if(a==null||b==null)continue;if(a>=17*60){eve.push(x);continue}
      const cov=HRS.map((h,i)=>[h,i]).filter(([h])=>h!==12&&Math.min(b,h*60+60)-Math.max(a,h*60)>=30).map(([,i])=>i);
      if(!cov.length){const i=HRS.reduce((p,h,j)=>Math.abs(h*60-a)<Math.abs(HRS[p]*60-a)?j:p,0);if(HRS[i]!==12)cov.push(i)}
      // 이어진 칸끼리 묶음(점심에서 끊기면 오전·오후 따로)
      let run=[];const runs=[];cov.forEach(i=>{if(run.length&&i!==run[run.length-1]+1){runs.push(run);run=[]}run.push(i)});if(run.length)runs.push(run);
      for(const rn of runs){if(occ[rn[0]]!=null){items[occ[rn[0]]].xs.push(x);continue}const fr=rn.filter(i=>occ[i]==null);if(!fr.length)continue;fr.forEach(i=>occ[i]=items.length);items.push({cols:fr,xs:[x]})}}
    let ci=0;while(ci<HRS.length){
      if(occ[ci]!=null){const it=items[occ[ci]],n=it.cols.length,lines=[];for(const x of it.xs){lines.push([x.f?`[${x.f}] ${x.title}`:x.title,null]);if(x.inst)lines.push([x.inst,who])}
        tr.appendChild(mkCell(bp,lines,ci+1,ri,it.cols.reduce((a,i)=>a+W[i+1],0),rh,n));ci+=n}
      else if(HRS[ci]===12){tr.appendChild(mkCell(bp,[d.items.length?'점심':''],ci+1,ri,W[4],rh));ci++}
      else{let j=ci;while(j<HRS.length&&occ[j]==null&&HRS[j]!==12)j++;tr.appendChild(mkCell(bp,[''],ci+1,ri,W.slice(ci+1,j+1).reduce((a,b)=>a+b,0),rh,j-ci));ci=j}}
    const last=[[d.mode||'',null]];if(d.place)last.push([`(${d.place})`,who]);eve.forEach(x=>last.push([x.title,who]));tr.appendChild(mkCell(bp,last,9,ri,W[9],rh))}
  finish(t,ri+1,height);t.setAttribute('repeatHeader','1');t.setAttribute('pageBreak','CELL')}
// 교수요목: 역량군 | 역량 | 강의명 | 교수요목 | 추천강사1 | 추천강사2 | 강의일자 | 시수 | 강의방법 (역량군·역량은 같은 것끼리 합침)
function ytable(t,D){const c=cells(t),bp=c['2,1']||c['0,1'],gp=c['0,1']||bp;const W=[...kids(t,'tr')[0].children].map(tc=>+one(tc,'cellSz').getAttribute('width'));
  kids(t,'tr').slice(1).forEach(x=>t.removeChild(x));const L=D.lects;let ri=0;
  const gs={},fs={};L.forEach((x,i)=>{gs[x.grp]=(gs[x.grp]||0)+1;fs[x.grp+'|'+x.fname]=(fs[x.grp+'|'+x.fname]||0)+1});const seenG={},seenF={};
  for(const x of L){ri++;const tr=newTr(t);
    if(!seenG[x.grp]){seenG[x.grp]=1;tr.appendChild(mkCell(gp,[x.grp],0,ri,W[0],0,1,gs[x.grp]))}
    const fk=x.grp+'|'+x.fname;if(!seenF[fk]){seenF[fk]=1;tr.appendChild(mkCell(gp,[x.fname],1,ri,W[1],0,1,fs[fk]))}
    tr.appendChild(mkCell(bp,[x.title],2,ri,W[2],0));tr.appendChild(mkCell(bp,x.y.length?x.y:[''],3,ri,W[3],0));
    if(x.t2||!x.t1){tr.appendChild(mkCell(bp,[x.t1||''],4,ri,W[4],0));tr.appendChild(mkCell(bp,[x.t2||''],5,ri,W[5],0))}else tr.appendChild(mkCell(bp,[x.t1],4,ri,W[4]+W[5],0,2));
    tr.appendChild(mkCell(bp,[x.dates],6,ri,W[6],0));tr.appendChild(mkCell(bp,[H(x.hours)],7,ri,W[7],0));tr.appendChild(mkCell(bp,[x.method||''],8,ri,W[8],0))}
  if(!L.length){ri++;const tr=newTr(t);W.forEach((w,i)=>tr.appendChild(mkCell(bp,[''],i,ri,w,0)))}
  finish(t,ri+1)}
window.MPlan={build};
})();
