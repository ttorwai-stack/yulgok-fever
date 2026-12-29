/* (12.24, 12.29 새로 짬) 미래인재 월별 세부(추진) 운영계획서 hwpx 만들기
   서식 tpl/monthly.hwpx = 15기 1월 결재판에서 내용만 비운 것(표지 엠블럼, 쪽 나눔, 표 모양, 과제 양식 포함).
   만드는 자료 D는 mpauto.js(일정·강의 목록·초빙·과제에서 저절로)에 mpedit.js(담당자가 고친 글)를 더한 것.
   서식을 바꾸려면 한글에서 고친 뒤 {{ }} 자리와 표·문단 id(9000xxx)만 그대로 두면 됨. */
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
async function deflate(b){const cs=new CompressionStream('deflate-raw');return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(cs)).arrayBuffer())}
async function zip(files){const enc=new TextEncoder(),parts=[],cd=[];let off=0;const now=new Date(),dt=((now.getHours()<<11)|(now.getMinutes()<<5)|(now.getSeconds()>>1)),dd=(((now.getFullYear()-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate());
  for(const f of files){const nm=enc.encode(f.name),d=f.data,c=crc32(d),z8=/\.(xml|hpf|rdf|txt)$/i.test(f.name)&&typeof CompressionStream!=='undefined',o=z8?await deflate(d):d,mt=z8?8:0,h=new DataView(new ArrayBuffer(30));
    h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(8,mt,true);h.setUint16(10,dt,true);h.setUint16(12,dd,true);h.setUint32(14,c,true);h.setUint32(18,o.length,true);h.setUint32(22,d.length,true);h.setUint16(26,nm.length,true);h.setUint16(28,0,true);
    parts.push(new Uint8Array(h.buffer),nm,o);const z=new DataView(new ArrayBuffer(46));
    z.setUint32(0,0x02014b50,true);z.setUint16(4,20,true);z.setUint16(6,20,true);z.setUint16(8,0x0800,true);z.setUint16(10,mt,true);z.setUint16(12,dt,true);z.setUint16(14,dd,true);z.setUint32(16,c,true);z.setUint32(20,o.length,true);z.setUint32(24,d.length,true);z.setUint16(28,nm.length,true);z.setUint32(42,off,true);
    cd.push(new Uint8Array(z.buffer),nm);off+=30+nm.length+o.length}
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
const CH=2043,RH=2292;               // 교수요목·일정표 한 줄의 최소 높이(글이 길면 한글이 알아서 늘림. 합친 칸은 줄 수만큼)
// 문단 견본을 글 수만큼 복제: put(문단, 글)
function lines(proto,arr,put){if(!proto)return;const par=proto.parentNode;for(const x of arr){const n=proto.cloneNode(true);put(n,x);par.insertBefore(n,proto)}par.removeChild(proto)}
const runT=(p,i,text)=>{const r=kids(p,'run')[i];let t=kids(r,'t')[0];if(!t){t=DOC.createElementNS(HP,'hp:t');r.appendChild(t)}t.textContent=text};
// 한 줄 길이(글자 크기 = 1): 한글 1, 숫자·영문·빈칸 0.5. 장평 r, 자간 sp로 줄였을 때
const wid=(s,r,sp)=>[...s].reduce((a,c)=>a+(/[\u1100-\uFFFF]/.test(c)?1:.5)*r+sp,0);
const hgt=(tc,h)=>{one(tc,'cellSz').setAttribute('height',h)};
const addr=(tc,c,r)=>{const a=one(tc,'cellAddr');a.setAttribute('colAddr',c);a.setAttribute('rowAddr',r)};
const spanR=(tc,n)=>one(tc,'cellSpan').setAttribute('rowSpan',n);
const tcs=tr=>kids(tr,'tc');
// 표 높이를 줄 높이 합으로 다시 적음
function sumH(t){const H={};for(const tr of kids(t,'tr'))for(const tc of tcs(tr)){const r=+one(tc,'cellAddr').getAttribute('rowAddr'),s=+one(tc,'cellSpan').getAttribute('rowSpan'),h=+one(tc,'cellSz').getAttribute('height');if(s===1)H[r]=Math.max(H[r]||0,h)}
  finish(t,kids(t,'tr').length,Object.values(H).reduce((a,b)=>a+b,0))}
/* ---------- 쪽 맞추기 ----------
   한글처럼 줄을 나눠 높이를 셈(단위 HWPUNIT, 글자 폭은 어림)해 ① 각주 한 줄만 다음 쪽으로 넘어가면 표 줄 높이를 조금 줄이고
   ② 제목만 쪽 끝에 남거나 상자 끝 두어 줄만 넘어가면 제목부터 새 쪽에서 시작하거나 빈 줄을 좁힘 */
const PG=70018,TIGHT=PG-900,BW=49324; // TIGHT = 글꼴 차이로 조금 늘어나도 넘치지 않을 여유
let CPR={},PPR={};
function readHead(xml){const d=new DOMParser().parseFromString(xml,'application/xml'),ch=(e,n)=>[...e.children].find(x=>x.localName===n),G=n=>[...d.getElementsByTagNameNS('*',n)];CPR={};PPR={};
  for(const c of G('charPr')){const v=(n,z)=>{const e=ch(c,n);return e?+e.getAttribute('hangul'):z};CPR[c.getAttribute('id')]={h:+c.getAttribute('height'),r:v('ratio',100)/100,s:v('spacing',0)/100,k:[...c.attributes].filter(a=>a.name!=='id').map(a=>a.name+a.value).join()+[...c.children].filter(x=>x.localName!=='spacing').map(x=>x.localName+[...x.attributes].map(a=>a.value).join()).join()}}
  for(const p of G('paraPr')){const sw=ch(p,'switch')||p,cs=[...sw.children].find(x=>x.localName==='case')||sw,m=ch(cs,'margin'),l=ch(cs,'lineSpacing'),b=ch(p,'breakSetting'),g=n=>{const e=m&&ch(m,n);return e?+e.getAttribute('value')||0:0};
    PPR[p.getAttribute('id')]={i:g('intent'),l:g('left'),r:g('right'),a:g('prev'),z:g('next'),t:l?l.getAttribute('type'):'PERCENT',v:l?+l.getAttribute('value'):160,w:!!b&&b.getAttribute('breakNonLatinWord')==='KEEP_WORD'}}}
const cw=c=>/[\u1100-\uFFFF]/.test(c)?1:/[A-Z@%&~+=<>]/.test(c)?.66:/[ ·]/.test(c)?.5:/[.,:;'"()\[\]!|‘’]/.test(c)?.42:.55;
const natW=p=>kids(p,'run').reduce((a,r)=>{const c=CPR[r.getAttribute('charPrIDRef')]||{h:1000,r:1,s:0};return a+kids(r,'t').reduce((b,t)=>b+[...t.textContent].reduce((q,x)=>q+(cw(x)*c.r+c.s)*c.h,0),0)},0);
// 한 줄에 조금 넘치는 글은 자간을 좁혀 한 줄로(서식에 있는 -10·-12·-17% 모양만). 그래도 넘치면 두 줄
function snug(id,text,w){const C=CPR[id],n=[...text].length;if(!C)return null;const W=[...text].reduce((a,x)=>a+cw(x),0)*C.r,ok=s=>(W+s*n)*C.h<=w;if(ok(C.s))return null;
  return Object.keys(CPR).filter(i=>CPR[i].k===C.k&&CPR[i].s<C.s&&CPR[i].s>=-.18&&ok(CPR[i].s)).sort((a,b)=>CPR[b].s-CPR[a].s)[0]||null}
const gap2=(e,k,n)=>{const m=kids(e,k)[0];return m?+m.getAttribute(n)||0:0};
const objW=e=>+(kids(e,'sz')[0]||kids(e,'curSz')[0]).getAttribute('width')+gap2(e,'outMargin','left')+gap2(e,'outMargin','right');
const objH=e=>(e.localName==='tbl'?tblH(e).reduce((a,b)=>a+(b||0),0):+(kids(e,'sz')[0]||kids(e,'curSz')[0]).getAttribute('height'))+gap2(e,'outMargin','top')+gap2(e,'outMargin','bottom');
const inl=e=>{const q=kids(e,'pos')[0];return !!q&&q.getAttribute('treatAsChar')==='1'};
// 한 문단: n 줄 수, h 글 높이, ls 줄 사이, a·z 문단 위아래, obj 글자처럼 놓인 표·그림 높이. sq = 한 줄로 넣는 칸
function paraM(p,w,sq){const pp=PPR[p.getAttribute('paraPrIDRef')]||{i:0,l:0,r:0,a:0,z:0,t:'PERCENT',v:160},rs=kids(p,'run'),W=w-pp.l-pp.r,x0=Math.max(0,pp.i),x1=Math.max(0,-pp.i),toks=[],ob=[];let H=0,x=x0,n=1,i=0;
  for(const r of rs){const c=CPR[r.getAttribute('charPrIDRef')]||{h:1000,r:1,s:0};for(const e of r.children){if(e.localName==='t'){if(e.textContent)H=Math.max(H,c.h);for(const k of e.textContent)toks.push([k,(cw(k)*c.r+c.s)*c.h])}else if(/^(tbl|pic|rect)$/.test(e.localName)&&inl(e))ob.push([objW(e),objH(e)])}}
  if(!H)H=(CPR[rs[0]&&rs[0].getAttribute('charPrIDRef')]||{h:1000}).h;
  if(!sq)while(i<toks.length){let j=i,ww=0;if(toks[i][0]===' '){x+=toks[i][1];i++;continue}
    if(pp.w||/[!-~]/.test(toks[i][0]))while(j<toks.length&&toks[j][0]!==' ')ww+=toks[j++][1];else{ww=toks[i][1];j=i+1}
    const lim=W<6000&&!(pp.w&&toks.slice(i,j).every(k=>/[가-힣]/.test(k[0])))?W*1.12:W;if(x+ww>lim&&x>x0){n++;x=x1}if(ww>lim){for(;i<j;i++){if(x+toks[i][1]>lim){n++;x=x1}x+=toks[i][1]}}else{x+=ww;i=j}}
  const ls=pp.t==='FIXED'?pp.v-H:pp.t==='BETWEEN_LINES'?pp.v:H*(pp.v-100)/100;let obj=0,lw=0,lh=0;
  for(const [a,b] of ob){if(lw&&lw+a>W+300){obj+=lh+ls;lw=0;lh=0}lw+=a;lh=Math.max(lh,b)}return {n,h:H,ls,a:pp.a,z:pp.z,obj:obj+lh}}
function cellNeed(tc,t){const k=tc.getAttribute('hasMargin')==='1'?[tc,'cellMargin']:[t,'inMargin'],g=n=>gap2(k[0],k[1],n),w=+kids(tc,'cellSz')[0].getAttribute('width')-g('left')-g('right'),sl=kids(tc,'subList')[0],ps=kids(sl,'p'),sq=sl.getAttribute('lineWrap')==='SQUEEZE';
  return ps.reduce((h,p,i)=>{const m=paraM(p,w,sq);return h+(i?m.a:0)+m.n*(Math.max(m.h,m.obj)+m.ls)+(i<ps.length-1?m.z:-m.ls)},0)+g('top')+g('bottom')}
// 표 줄마다의 높이: 적힌 높이와 글 높이 중 큰 쪽. 세로로 합친 칸은 모자란 만큼 마지막 줄에
function tblH(t){const R=[],sp=[];for(const tr of kids(t,'tr'))for(const tc of kids(tr,'tc')){const r=+kids(tc,'cellAddr')[0].getAttribute('rowAddr'),s=+kids(tc,'cellSpan')[0].getAttribute('rowSpan'),q=Math.max(+kids(tc,'cellSz')[0].getAttribute('height'),cellNeed(tc,t));if(s===1)R[r]=Math.max(R[r]||0,q);else sp.push([r,s,q])}
  for(const [r,s,q] of sp){let v=0;for(let i=r;i<r+s;i++)v+=R[i]||0;if(q>v)R[r+s-1]=(R[r+s-1]||0)+q-v}return R}
const ptx=p=>kids(p,'run').flatMap(r=>kids(r,'t')).map(t=>t.textContent).join('').trim();
const blank=p=>!ptx(p)&&!kids(p,'run').some(r=>[...r.children].some(e=>e.localName!=='t'));
const isBrk=p=>p.getAttribute('pageBreak')==='1',brk=(p,on)=>p.setAttribute('pageBreak',on?'1':'0');
function adv(p){const m=paraM(p,BW),f=kids(p,'run').flatMap(r=>kids(r,'tbl')).filter(t=>!inl(t))[0],one1=m.h+m.ls;
  if(f){const h=objH(f);return ptx(p)?{h:Math.max(one1,+kids(f,'pos')[0].getAttribute('vertOffset')||0)+h,cut:0,n:1}:{h,cut:0,n:1}}
  return m.obj>m.h?{h:m.a+m.obj+m.ls+m.z,cut:m.ls+m.z,n:1}:{h:m.a+m.n*one1+m.z,cut:m.ls+m.z,n:m.n,one:one1}}
// 문단들을 차례로 놓아 봄: 문단마다 [시작 쪽, 끝 쪽, 시작 높이], 마지막 높이
function flow(L,y,PG=70018){let pg=0;y=y||0;const at=L.map((p,i)=>{const a=adv(p);if(i&&isBrk(p)){pg++;y=0}
    if(y&&y+a.h-a.cut>PG){if(a.n>1&&y+a.one<=PG){const k=Math.max(1,Math.floor((PG-y+a.cut)/a.one)),s=[pg,++pg,y];y=(a.n-k)*a.one;return s}pg++;y=0}
    const s=[pg,pg,y];y+=a.h;while(y-a.cut>PG+1){y-=PG;s[1]=++pg}return s});return {at,y,pg}}
const holder=t=>{let p=t;while(p&&p.parentNode!==DOC.documentElement)p=p.parentNode;return p};
function setRows(t,from,h){for(const tr of kids(t,'tr').slice(from))for(const tc of tcs(tr))hgt(tc,h*+kids(tc,'cellSpan')[0].getAttribute('rowSpan'))}
// 제목과 표(또는 첫 두 줄)가 갈라지면 제목부터 새 쪽
function keep(L,y){for(let g=0;g<12;g++){const f=flow(L,y);let hit=-1;
    for(let i=0;i<L.length;i++){if(!one(L[i],'tbl')||isBrk(L[i]))continue;let j=i;while(j>0&&i-j<4&&!isBrk(L[j])&&!one(L[j-1],'tbl')&&(j===i||!ptx(L[j])||/^\(단위/.test(ptx(L[j]))))j--;if(j===i||!ptx(L[j])||isBrk(L[j]))continue;if(j>0&&f.at[i][0]>f.at[j-1][0]&&(f.at[j][2]>0||f.at[j][0]>f.at[j-1][1])){hit=j;break}}
    if(hit<0)return f;brk(L[hit],1)}return flow(L,y)}
function fitPages(){const R=()=>kids(DOC.documentElement,'p'),del=p=>p.parentNode.removeChild(p),at=t=>R().indexOf(holder(t)),tt=byId('tbl','9000071'),yt=byId('tbl','9000074'),as=byId('tbl','9000077');
  const upto=i=>{const L=R();let j=i+1;while(j<L.length&&!isBrk(L[j]))j++;return j},from=i=>{const L=R();while(i>0&&!isBrk(L[i]))i--;return i};
  // 새 쪽 바로 앞의 빈 줄은 지움(빈 쪽이 생기는 것을 막음)
  const trim=()=>{const L=R();for(let i=1;i<L.length;i++)if(isBrk(L[i]))for(let j=i-1;j>0&&blank(L[j])&&!isBrk(L[j]);j--)del(L[j])};
  // Ⅰ: 제목과 표가 갈라지지 않게
  {const L=R(),a=L.findIndex(isBrk),b=from(at(tt));if(a>=0&&b>a)keep(L.slice(a,b))}
  // Ⅱ-1 일정표와 각주를 한 쪽에
  {const a=from(at(tt)),b=upto(at(tt));for(const h of [RH,2200,2100,2000,1900,1800]){setRows(tt,2,h);sumH(tt);if(flow(R().slice(a,b),0,TIGHT).pg===0)break}}
  // Ⅱ-2 교수요목(각주까지)을 한 쪽에. 보조강사 표까지 들어가면 Ⅲ은 새 쪽, 아니면 보조강사부터 새 쪽
  const L=R(),a=from(at(yt)),k=at(as),i3=L.findIndex((p,i)=>i>k&&one(p,'tbl'));let all1=false,own=false;
  for(const h of [CH,1950,1850,1750]){setRows(yt,1,h);if(flow(L.slice(a,k+1),0,TIGHT).pg===0){all1=true;break}}
  if(!all1)for(const h of [CH,1950,1850,1750]){setRows(yt,1,h);if(flow(L.slice(a,k),0,TIGHT).pg===0){own=true;break}}
  if(!all1&&!own)setRows(yt,1,CH);sumH(yt);if(!all1)brk(L[k],1);
  if(i3>0){const e=upto(i3),z=L.slice(i3,e),y=flow(L.slice(k,i3)).y;let ok=!all1;if(ok){const f=flow(z,y),n=z.filter(p=>one(p,'tbl')).length;ok=n<5||f.at[z.map((p,i)=>one(p,'tbl')?i:-1).filter(i=>i>=0)[4]][1]===0}brk(L[i3],ok?0:1)}
  // Ⅲ: 상자마다. 끝 몇 줄만 넘치면 빈 줄을 좁히고, 그래도 넘치면 소제목 묶음째 새 쪽
  trim();let i=at(as);if(!isBrk(R()[i]))i=upto(i);
  while(i<R().length){let e=upto(i),S=R().slice(i,e);const f=flow(S);
    if(f.pg>0){const G=S.filter(p=>blank(p)&&adv(p).h>1700),old=G.map(p=>kids(p,'run')[0].getAttribute('charPrIDRef')),sm=Object.keys(CPR).filter(x=>CPR[x].h===700)[0];if(sm)G.forEach(p=>kids(p,'run').forEach(r=>r.setAttribute('charPrIDRef',sm)));
      if(flow(S).pg>0){G.forEach((p,j)=>kids(p,'run').forEach(r=>r.setAttribute('charPrIDRef',old[j])));
        const hs=S.filter((p,j)=>j&&p.getAttribute('data-h')); // 소제목 문단(쪽을 나누면 앞의 빈 줄이 지워져 차례가 바뀌므로 문단으로 찾음)
        for(let t=0;t<hs.length;t++){const a0=S.indexOf(hs[t]);if(a0<0)continue;const g=flow(S),nx=hs[t+1]?S.indexOf(hs[t+1]):-1;let q=(nx>0?nx:S.length)-1;while(q>a0&&blank(S[q]))q--;if(g.at[a0][0]<g.at[q][1]&&g.at[a0][2]>0&&!isBrk(S[a0])){brk(S[a0],1);trim();S=R().slice(i,e=upto(i))}}}}
    i=e}
  trim();all(DOC.documentElement,'p').forEach(p=>p.removeAttribute('data-h'))}
async function build(D,tplUrl){
  const r=await fetch(tplUrl,{cache:'no-cache'});if(!r.ok)throw new Error('서식 파일을 받지 못했습니다');const files=await unzip(await r.arrayBuffer());
  const sec=files.find(f=>f.name==='Contents/section0.xml');DOC=new DOMParser().parseFromString(new TextDecoder().decode(sec.data),'application/xml');readHead(new TextDecoder().decode(files.find(f=>f.name==='Contents/header.xml').data));
  const root=DOC.documentElement;
  for(const t of all(root,'t')){const s=t.textContent;if(s.includes('{{'))t.textContent=s.replace('{{기수월}}',`${D.year}년 제${D.g}기(${D.month}월)`).replace('{{작성}}',D.made).replace('{{M}}',D.month).replace('{{팀}}',D.team||'')}
  // Ⅰ 글: 목적, 추진 근거, 중점 운영 현황
  lines(byId('p','9000019'),D.goal||[],(p,x)=>runT(p,1,' '+x));
  {const pr=['9000025','9000026','9000027','9000028'].map(i=>byId('p',i)),LV=[[1,-.04],[.95,-.12],[.9,-.16]],par=pr[0].parentNode; // 근거: 한 줄에 들어가는 가장 넉넉한 견본
    for(const x of D.basis||[]){let k=LV.findIndex(([a,b])=>wid(x,a,b)<=33.2);if(k<0)k=3;const n=pr[k].cloneNode(true);runT(n,1,x);par.insertBefore(n,pr[0])}pr.forEach(p=>par.removeChild(p))}
  {const a=byId('p','9000029'),b=byId('p','9000030'),par=a.parentNode;for(const f of D.focus||[]){const n=a.cloneNode(true);runT(n,0,'  ❑ '+f.t);par.insertBefore(n,a);for(const x of f.s||[]){const m=b.cloneNode(true);runT(m,0,'    ◦ '+x);par.insertBefore(m,a)}}par.removeChild(a);par.removeChild(b)}
  const cur=D.months[D.months.length-1];
  { // 교과 편성 비율(이번 달)
    const c=cells(byId('tbl','9000052')),v=cur.byR,T=v.reduce((a,b)=>a+b,0)||1;
    v.forEach((h,i)=>{fill(c['2,'+(i+1)],[H(h)]);fill(c['3,'+(i+1)],[P1(h/T*100)])});fill(c['2,9'],[H(cur.total)]);fill(c['3,9'],[cur.total?'100':'0'])}
  // 역량군별·운영 형태·수업 방법·강사구성(기수 첫 달부터 이번 달까지 한 줄씩)
  rowsFrom(byId('tbl','9000056'),2,1,D.months.length,(m,k)=>{const x=D.months[k];fill(m['0'],[x.label]);x.byC.forEach((h,i)=>fill(m[String(i+1)],[H(h)]));fill(m['10'],[H(x.total)])});
  rowsFrom(byId('tbl','9000059'),2,1,D.months.length,(m,k)=>{const x=D.months[k],f=a=>a[0]?`${a[0]}일(${H(a[1])}h)`:'-';fill(m['0'],[x.label]);fill(m['1'],[f(x.form.숙박)]);fill(m['2'],[f(x.form.본원)]);fill(m['3'],[f(x.form.외부)]);fill(m['4'],[f(x.form.비대면)]);fill(m['5'],[`${x.days}일(${H(x.total)}h)`])});
  rowsFrom(byId('tbl','9000063'),1,1,D.months.length,(m,k)=>{const x=D.months[k];fill(m['0'],[x.label]);x.meth.forEach((h,i)=>fill(m[String(i+1)],[h?H(h):'-']));fill(m['8'],[H(x.meth.reduce((a,b)=>a+b,0))])});
  rowsFrom(byId('tbl','9000066'),2,2,D.months.length,(m,k)=>{const x=D.months[k],v=x.staff;fill(m['0'],[x.label]);if(!v)return;
    // 특별Ⅰ·특별Ⅱ·외부 일반Ⅰ·일반Ⅱ·내부 일반Ⅰ·일반Ⅱ·보조 = 합계, 교수요원은 따로
    const C=[3,4,5,7,9,11,13],T=C.reduce((a,c,i)=>a+(+v[i]||0),0);fill(m['2'],[T?String(T):'-']);fill(m['2_1'],[T?'100':'-']);
    C.forEach((c,i)=>{const n=+v[i]||0;fill(m[c],[n?String(n):'-']);fill(m[c+'_1'],[n?(n/T*100).toFixed(1):'-'])});fill(m['15'],[+v[7]?String(+v[7]):'-']);fill(m['15_1'],['-'])});
  for(const i of ['9000056','9000059','9000063','9000066'])sumH(byId('tbl',i));
  ttable(byId('tbl','9000071'),D);
  {const a=byId('p','9000076'),b=byId('p','9000078'),par=a.parentNode;(D.notes||[]).forEach(x=>{const n=(wid(x,1,0)>46?b:a).cloneNode(true);runT(n,0,'※ '+x);par.insertBefore(n,a)});par.removeChild(a);par.removeChild(b)}
  ytable(byId('tbl','9000074'),D);
  { // 보조강사 현황
    const t=byId('tbl','9000077'),L=D.assist.length?D.assist:[{md:'-',title:'해당 없음',who:'',n:''}],c=cells(t),pr=[0,1,2,3,4].map(i=>c[i+',1']),h=2193;kids(t,'tr').slice(1).forEach(x=>t.removeChild(x));
    const w=pr.map(x=>one(x,'cellSz').getAttribute('width'));
    L.forEach((x,k)=>{const tr=newTr(t);[x.md,x.title,x.who,x.n].forEach((v,i)=>tr.appendChild(mkCell(pr[i],[v],i,k+1,w[i],h)));if(!k)tr.appendChild(mkCell(pr[4],[D.assist.length?'보조강사 명단 별도 안내':''],4,1,w[4],h*L.length,1,L.length))});sumH(t)}
  boxes(D);
  for(const tc of all(root,'tc')){const sl=kids(tc,'subList')[0];if(sl.getAttribute('lineWrap')!=='SQUEEZE')continue;const w=+kids(tc,'cellSz')[0].getAttribute('width')-566;if(kids(sl,'p').some(p=>natW(p)>w*1.18))sl.setAttribute('lineWrap','BREAK')} // 한 줄로 뭉개질 만큼 긴 글은 줄을 나눔
  let warn='';try{fitPages()}catch(e){warn=String(e&&e.message||e);console.warn('쪽 맞추기를 끝까지 못 함',e);all(root,'p').forEach(p=>p.removeAttribute('data-h'))} // 쪽 맞추기가 안 되어도 파일은 나와야 함
  all(root,'linesegarray').forEach(e=>e.parentNode.removeChild(e));
  const xml=new XMLSerializer().serializeToString(DOC);sec.data=new TextEncoder().encode(xml.startsWith('<?xml')?xml:'<?xml version="1.0" encoding="UTF-8" standalone="yes" ?>'+xml);
  const pv=files.find(f=>f.name==='Preview/PrvText.txt');if(pv)pv.data=new TextEncoder().encode(D.title);
  files.sort((a,b)=>a.name==='mimetype'?-1:b.name==='mimetype'?1:0);
  const out=zip(files);out.warn=warn;return out}
/* ---------- Ⅲ 현장연수 등 중점 사항 ----------
   상자 하나 = {title, rows:[[이름,[줄…]]…5줄], secs:[…], forms:[…]}, 둘째부터 새 쪽.
   secs: {h:소제목, li:[줄…]} · {h, t:[[날짜 줄들|null, 시간, 내용]…]} · {h, moo:[[강좌,시간]…], site:[…], logo:1, li:[…]}. 줄이 '- '로 시작하면 한 단계 안쪽
   forms(제출 양식): {sty:'A'|'B', head:[…3], meta:[…3], cap, f:[[칸 이름, 한 줄이면 1]…], n:되풀이 수, own:1이면 새 쪽} */
function boxes(D){
  const hd=[0,1,2,3,4,5].map(i=>byId('p',String(9000125+i))),P={};[['out','9000139'],['gap','9000140'],['h2','9000141'],['li','9000142'],['sch','9000143'],['moo','9000144'],['fa','9000145'],['fb','9000146']].forEach(([k,i])=>P[k]=byId('p',i));
  const par=hd[0].parentNode,add=e=>{par.insertBefore(e,hd[0]);return e},cp=k=>P[k].cloneNode(true),tbl=e=>all(e,'tbl')[0];
  const gap=()=>add(cp('gap')),h2=(t,pb)=>{const n=cp('h2');runT(n,1,' '+t);n.setAttribute('data-h','1');if(pb)n.setAttribute('pageBreak','1');add(n)},li=x=>{const n=cp('li');runT(n,0,/^-\s/.test(x)?'    '+x:'  ○ '+x);add(n)};
  (D.p3||[]).forEach((it,k)=>{
    hd.forEach((e,i)=>{const n=e.cloneNode(true);if(!i&&k)n.setAttribute('pageBreak','1');for(const t of all(n,'t'))if(t.textContent==='{{행사}}')t.textContent=`${k+1}. ${it.title}`;add(n)});
    const F=it.forms||[],tight=F.length||(it.secs||[]).some(x=>x.t||x.moo),h1=tight?2550:2897,h3=tight?3900:4457;
    {const n=cp('out'),t=tbl(n),c=cells(t);(it.rows||[]).slice(0,5).forEach(([nm,ls],r)=>{const L=ls&&ls.length?ls:[''],h=L.length===1?h1:h3+(L.length-2)*1560,g=/목\s*적/.test(nm);fill(c['0,'+r],[nm]);fill(c['1,'+r],L.map(v=>g?(v?'❍ '+v:''):' '+v));hgt(c['0,'+r],h);hgt(c['1,'+r],h)});sumH(t);add(n)}
    (it.secs||[]).forEach(s=>{const pb=!!s.pb;if(!pb)gap();h2(s.h,pb);
      if(s.t){const n=cp('sch'),t=tbl(n),tr=kids(t,'tr'),pr=tr.slice(1);pr.forEach(x=>t.removeChild(x));let top=null,cnt=0;
        s.t.forEach(([d,tm,tx],i)=>{const lastR=i===s.t.length-1,first=!!d||!i,q=(first?(lastR?pr[2]:pr[0]):(lastR?pr[1]:pr[1])).cloneNode(true),c=tcs(q);
          if(first){top=c[0];cnt=1;fill(top,d&&d.length?d:['']);addr(top,0,i+1);spanR(top,1)}else{cnt++;spanR(top,cnt)}
          const [a,b]=c.slice(-2);fill(a,[tm||'']);addr(a,1,i+1);fill(b,Array.isArray(tx)?tx:[tx||'']);addr(b,2,i+1);
          if(lastR&&!first){const z=tcs(pr[2]);a.setAttribute('borderFillIDRef',z[1].getAttribute('borderFillIDRef'));b.setAttribute('borderFillIDRef',z[2].getAttribute('borderFillIDRef'));top.setAttribute('borderFillIDRef',z[0].getAttribute('borderFillIDRef'))}
          const h=Math.max(s.t.length>8?1950:2200,(Array.isArray(tx)?tx.length:1)*1600,first&&d&&d.length>1&&(lastR||s.t[i+1]&&s.t[i+1][0])?2750:0);[a,b].forEach(z=>hgt(z,h));hgt(top,first?h:+one(top,'cellSz').getAttribute('height')+h);t.appendChild(q)});
        sumH(t);add(n)}
      if(s.moo){const n=cp('moo'),t=tbl(n),tr=kids(t,'tr'),[p1,p2,p3]=tr.slice(1);[p1,p2,p3].forEach(x=>t.removeChild(x));
        const sums=s.sum?[s.sum]:[],R=[...s.moo.map(x=>[x,0]),...sums.map(x=>[x,1])],N=R.length;
        R.forEach(([x,isSum],i)=>{const q=(i===0?p1:isSum?p3:p2).cloneNode(true),c=tcs(q),[a,b]=c.slice(-2);
          if(!i){const z=c[0],ps=kids(one(z,'subList'),'p');spanR(z,N);hgt(z,2050*N);addr(z,0,1);runT(ps[1],0,(s.site||[])[0]||'');runT(ps[2],0,(s.site||[])[1]||'');if(!s.logo)one(z,'subList').removeChild(ps[0])}
          fill(a,[(isSum?'':' ')+x[0]]);fill(b,[x[1]||'']);addr(a,1,i+1);addr(b,2,i+1);[a,b].forEach(z=>hgt(z,2050));t.appendChild(q)});
        sumH(t);add(n);if((s.li||[]).length)gap()}
      (s.li||[]).forEach(li)});
    F.forEach((f,i)=>{const own=f.own||i>0,n=formT(P,f,own);if(own)n.setAttribute('pageBreak','1');else gap();add(n)})});
  if(!(D.p3||[]).length){const n=cp('li');runT(n,0,'  ○ 해당 사항 없음');add(n)}
  [...hd,...Object.values(P)].forEach(e=>par.removeChild(e))}
// 제출 양식 표. A = 칸이 큰 한 쪽 서식(계획서 등), B = 같은 묶음을 n번 되풀이하는 서식(강좌별 보고서)
function formT(P,f,own){const n=P[f.sty==='B'?'fb':'fa'].cloneNode(true),t=all(n,'tbl')[0],tr=kids(t,'tr'),c0=tcs(tr[0])[0],ps=kids(one(c0,'subList'),'p'),hd=f.head||[];
  [0,1,2].forEach(i=>{if(hd[i])runT(ps[i],0,hd[i]);else ps[i].parentNode.removeChild(ps[i])});
  tcs(tr[1]).forEach((c,i)=>fill(c,[(f.meta||['','연수번호: ','이름: '])[i]||'']));let r=2,room;
  if(f.sty==='B'){const [a,b,c,d,e,z]=tr.slice(2),L=f.f||[],N=Math.max(1,f.n||1),h0=2300,big=Math.min(14000,Math.floor((58750/N-h0*L.filter(x=>x[1]).length)/Math.max(1,L.filter(x=>!x[1]).length)));tr.slice(2).forEach(x=>t.removeChild(x));
    for(let k=0;k<N;k++)L.forEach(([l,o],j)=>{const lastG=k===N-1,q=(j===0?(lastG?d:a):j===L.length-1?(lastG?z:c):(lastG?e:b)).cloneNode(true),y=tcs(q)[0];fill(y,[(o||j===0?'▢ ':'')+l+(o?' ':'')]);addr(y,0,r++);hgt(y,o?h0:Math.max(2300,big));t.appendChild(q)})}
  else{const [cap,a,b,z]=tr.slice(2),L=f.f||[];room=(own?55000:39600)+(f.cap?0:3300);[a,b,z].forEach(x=>t.removeChild(x));
    if(f.cap){const q=all(cap,'t').filter(x=>x.textContent.trim());q.forEach((x,i)=>x.textContent=i?'':` ${f.cap} `);r=3}else t.removeChild(cap);
    const o1=L.filter(x=>x[1]).length,big=Math.floor((room-o1*2700)/Math.max(1,L.length-o1));
    L.forEach(([l,o],i)=>{const q=(i===0?a:i===L.length-1?z:b).cloneNode(true),y=tcs(q)[0];fill(y,['▢ '+l]);addr(y,0,r++);hgt(y,o?2700:Math.max(2700,big));t.appendChild(q)})}
  sumH(t);return n}
// 일정표: 일자 | 1~3교시 | 점심 | 4~7교시 | 저녁(운영). 머리 두 줄은 서식 그대로, 견본 세 줄(쉬는 날·수업 날·맨 아래 줄)을 복제
const HRS=[9,10,11,12,13,14,15,16];
// 하루의 교시 칸: [{ci,n,xs:[[교시, 몇 번째 토막]…]}|{ci,n,lunch}|{ci,n,empty}] — 화면도 같이 씀. 점심을 건너는 교시는 두 토막(교시의 seg[0], seg[1])
function dayCells(d){const occ={},items=[],eve=[];
  for(const x of d.items){const a=x.a,b=x.b;if(a==null||b==null)continue;if(a>=17*60){eve.push(x);continue}
    const cov=HRS.map((h,i)=>[h,i]).filter(([h])=>h!==12&&Math.min(b,h*60+60)-Math.max(a,h*60)>=30).map(([,i])=>i);
    if(!cov.length){const i=HRS.reduce((p,h,j)=>Math.abs(h*60-a)<Math.abs(HRS[p]*60-a)?j:p,0);if(HRS[i]!==12)cov.push(i)}
    // 이어진 칸끼리 묶음(점심에서 끊기면 오전·오후 따로)
    let run=[];const runs=[];cov.forEach(i=>{if(run.length&&i!==run[run.length-1]+1){runs.push(run);run=[]}run.push(i)});if(run.length)runs.push(run);
    runs.forEach((rn,g)=>{const o=occ[rn[0]];if(o!=null){items[o].xs.push([x,g]);for(const i of rn.slice(1)){if(occ[i]!=null)break;occ[i]=o;items[o].cols.push(i)}return}const fr=rn.filter(i=>occ[i]==null);if(!fr.length)return;fr.forEach(i=>occ[i]=items.length);items.push({cols:fr,xs:[[x,g]]})})}
  const out=[];let ci=0;while(ci<HRS.length){
    if(occ[ci]!=null){const it=items[occ[ci]],n=it.cols.length;out.push({ci,n,xs:it.xs});ci+=n}
    else if(HRS[ci]===12){out.push({ci,n:1,lunch:d.items.length?'점심':''});ci++}
    else{let j=ci;while(j<HRS.length&&occ[j]==null&&HRS[j]!==12)j++;out.push({ci,n:j-ci,empty:true});ci=j}}
  return {cells:out,eve}}
const segT=(x,g)=>(x.seg&&(x.seg[g]||x.seg[0]))||['',''];
function ttable(t,D){const c=cells(t),W=[0,1,2,3,4,5,6,7,8,9].map(i=>+one(c[i+',0'],'cellSz').getAttribute('width')),sum=(a,b)=>W.slice(a,b).reduce((x,y)=>x+y,0);
  const hd=c['0,2'],hn=c['1,2'],hl=c['9,2'],dp=c['0,3'],bp=c['1,3'],lp=c['4,3'],op=c['9,3'],Z={d:c['0,4'],b:c['1,4'],l:c['4,4'],n:c['8,4'],o:c['9,4']};
  const rc=(x,i)=>kids(kids(one(x,'subList'),'p')[i],'run')[0].getAttribute('charPrIDRef'),who=rc(bp,1),ttl=rc(bp,0),nar=[rc(Z.n,0),rc(Z.n,1)];
  kids(t,'tr').slice(2).forEach(x=>t.removeChild(x));let ri=1;const N=D.days.length;
  D.days.forEach((d,k)=>{ri++;const tr=newTr(t),z=k===N-1,put=(p,ln,col,w,cs)=>{const x=mkCell(p,ln,col,ri,w,RH,cs);tr.appendChild(x);return x};
    if(d.hol){put(z?Z.d:hd,[d.md,`(${d.wd})`],0,W[0]);put(z?Z.b:hn,[d.hol],1,sum(1,9),8);put(z?Z.o:hl,[''],9,W[9]);return}
    put(z?Z.d:dp,[d.md,`(${d.wd})`],0,W[0]);const {cells:L,eve}=dayCells(d);
    for(const x of L){const w=sum(x.ci+1,x.ci+1+x.n);if(x.xs){const ln=[],one1=x.n===1&&w<5600;for(const [y,g] of x.xs){const [a,b]=segT(y,g);ln.push([a,one1?nar[0]:snug(ttl,a,w-566)]);if(b)ln.push([b,one1?nar[1]:who])}put(z?Z.b:bp,ln,x.ci+1,w,x.n)}else if(x.lunch!=null)put(z?Z.l:lp,[x.lunch||''],x.ci+1,w,x.n);else put(z?Z.b:bp,[''],x.ci+1,w,x.n)}
    put(z?Z.o:op,[[d.mode||'',null],...eve.flatMap(x=>{const [a,b]=segT(x,0);return [[a,who],...(b?[[b,who]]:[])]})],9,W[9])});
  sumH(t)}
// 교수요목: 역량군 | 역량 | 강의명 | 교수요목 | 추천강사1 | 추천강사2 | 강의일자 | 시수 | 강의방법 (역량군·역량은 같은 것끼리 합침)
function ytable(t,D){const c=cells(t),W=[0,1,2,3,4,5,6,7,8].map(i=>+one(c[i+',0'],'cellSz').getAttribute('width')),pr=W.map((w,i)=>c[i+',1']),pz=W.map((w,i)=>c[i+',2']);
  kids(t,'tr').slice(1).forEach(x=>t.removeChild(x));const L=D.lects,N=L.length;let ri=0;
  const gs={},fs={};L.forEach(x=>{gs[x.grp]=(gs[x.grp]||0)+1;fs[x.grp+'|'+x.fname]=(fs[x.grp+'|'+x.fname]||0)+1});const seenG={},seenF={};
  const ls=v=>Array.isArray(v)?(v.length?v:['']):[v||''];
  const put=(tr,i,v,cs,rs)=>tr.appendChild(mkCell((ri+(rs||1)-1>=N?pz:pr)[i],ls(v),i,ri,W.slice(i,i+(cs||1)).reduce((a,b)=>a+b,0),CH*(rs||1),cs,rs));
  for(const x of L){ri++;const tr=newTr(t);
    if(!seenG[x.grp]){seenG[x.grp]=1;put(tr,0,x.grp,1,gs[x.grp])}
    const fk=x.grp+'|'+x.fname;if(!seenF[fk]){seenF[fk]=1;put(tr,1,x.fname,1,fs[fk])}
    put(tr,2,x.title);put(tr,3,x.y);const t2=ls(x.t2).join('');
    if(t2||!ls(x.t1).join('')){put(tr,4,x.t1);put(tr,5,x.t2)}else put(tr,4,x.t1,2);
    put(tr,6,x.dates);put(tr,7,H(x.hours));const mt=String(x.method||'').split(/\s+/),mc=put(tr,8,mt);if(mt.length>1&&mc)kids(mc,'subList')[0].setAttribute('lineWrap','SQUEEZE')}
  if(!N){ri++;const tr=newTr(t);W.forEach((w,i)=>tr.appendChild(mkCell(pz[i],[''],i,1,w,CH)))}
  sumH(t)}
// 서식에 든 그림(표지 엠블럼, 로고 등)을 화면에서 쓰게 꺼냄
async function images(u){const r=await fetch(u,{cache:'force-cache'});if(!r.ok)throw new Error('서식 파일을 받지 못했습니다');const o={};for(const f of await unzip(await r.arrayBuffer()))if(/^BinData\//.test(f.name))o[f.name.slice(8)]=URL.createObjectURL(new Blob([f.data],{type:'image/png'}));return o}
window.MPlan={images,build,dayCells,segT,HRS};
})();
