// 복무 대시보드 화면(확장 달력 화면·폰 대시보드 공용). DutyView.mount(데이터, {onReload}) 
(function(){
var D=null, OPT={};
var WD = ['일','월','화','수','목','금','토'];
var calMonth = null, selDate = null, STALE=' · PC 나이스에서 일일근무상황조회 [조회]를 눌러 주세요';

function esc(s){return String(s||'').replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
var KINDS=[['k-trip','출장',/출장/],['k-leave','연가',/연가|학습/],['k-sick','병가',/병/],['k-care','육아·돌봄',/육아|돌봄|특별|출산|모성/],
  ['k-out','지각·조퇴·외출',/지각|조퇴|외출/],['k-edu','교육',/교육|연수|파견/],['k-etc','기타',/./]];
function cls(t){t=String(t||'');for(var i=0;i<KINDS.length;i++)if(KINDS[i][2].test(t))return KINDS[i][0];return 'k-etc';}
function summary(rows){var c={};rows.forEach(function(r){var k=cls(r.type);c[k]=(c[k]||0)+1;});
  return '<div class="ks">'+KINDS.filter(function(k){return c[k[0]];}).map(function(k){return '<span class="'+k[0]+'"><span class="dot"></span>'+k[1]+'<b>'+c[k[0]]+'</b></span>';}).join('')+'</div>';}
function parse(d){var p=d.split('-');return new Date(+p[0],+p[1]-1,+p[2]);}
function fmt(d){return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);}
function label(ymd){var d=parse(ymd);return (d.getMonth()+1)+'.'+d.getDate()+' ('+WD[d.getDay()]+')';}
function byDate(){var m={};D.rows.forEach(function(r){(m[r.date]=m[r.date]||[]).push(r);});
  Object.keys(m).forEach(function(k){m[k].sort(function(a,b){return a.name.localeCompare(b.name,'ko')||a.type.localeCompare(b.type,'ko');});});return m;}
function rowHtml(r){
  return '<div class="row '+cls(r.type)+'"><div class="nm">'+esc(r.name)+'</div><div class="bd">'+
    '<div class="l1"><span class="ty"><span class="dot"></span>'+esc(r.type||'복무')+'</span>'+(r.period?'<span class="pd">'+esc(pd(r.period))+'</span>':'')+'</div>'+
    (r.dest?'<div class="ds">'+esc(r.dest)+'</div>':'')+'</div></div>';}
function pd(p){var m=String(p||'').match(/(\d{4})-(\d{2})-(\d{2}) (\d{2}:\d{2}) ~ (\d{4})-(\d{2})-(\d{2}) (\d{2}:\d{2})/);
  if(!m)return p;var a=(+m[2])+'.'+(+m[3]),b=(+m[6])+'.'+(+m[7]);
  function h(t){var x=t.split(':');return (+x[0])+(x[1]==='00'?'시':':'+x[1]);}
  var s0=m[4]==='09:00',e0=m[8]==='18:00';
  if(a===b)return (s0&&e0)?a+' 종일':a+' '+h(m[4])+'~'+h(m[8]);
  return a+(s0?'':' '+h(m[4]))+'~'+b+(e0?'':' '+h(m[8]));}
function list(rows){return rows&&rows.length?'<div class="list">'+rows.map(rowHtml).join('')+'</div>':'<div class="empty">승인완료 복무 없음</div>';}

function renderSync(){
  var el=document.getElementById('sync');
  if(!D.lastSync){el.textContent='아직 받은 자료 없음 · PC 나이스에서 일일근무상황조회 [조회]를 눌러 주세요';el.className='stale';return;}
  var mins=Math.round((parse(D.now.slice(0,10)).getTime()+toMin(D.now)*60000-(parse(D.lastSync.slice(0,10)).getTime()+toMin(D.lastSync)*60000))/60000);
  var ago=mins<1?'방금':mins<60?mins+'분 전':mins<1440?Math.floor(mins/60)+'시간 전':Math.floor(mins/1440)+'일 전';
  el.textContent='나이스 기준 '+D.lastSync.slice(5).replace('-','.')+' ('+ago+')';
  el.className=mins>180?'stale':'';
  if(mins>180)el.textContent+=STALE;}
function toMin(s){var t=s.slice(11).split(':');return (+t[0])*60+(+t[1]);}

function render(){
  renderSync();
  var m=byDate(), t=D.today, ks=Object.keys(m);if(ks.indexOf(t)<0)ks.push(t);ks.sort();
  var h='';
  ks.forEach(function(k){var rs=m[k]||[],isT=k===t,past=k<t;
    h+='<div class="dayblk'+(past?' past':'')+'" data-d="'+k+'"'+(isT?' id="todayblk"':'')+'>'+
      '<div class="day'+(isT?' td':'')+'"><b>'+label(k)+(isT?' <em>오늘</em>':'')+'</b><span>'+(rs.length?rs.length+'명':'')+'</span></div>'+
      (isT&&rs.length?'<div class="sum">'+summary(rs)+'</div>':'')+list(rs)+'</div>';});
  document.getElementById('list').innerHTML=h;
  if(!calMonth)calMonth=t.slice(0,7);
  renderCal(m);}
function wide(){return window.matchMedia('(min-width:1000px)').matches;}
function pane(){return wide()?document.getElementById('list'):null;}
var LOCK=0;
function scrollToDate(d,smooth){
  var bs=document.querySelectorAll('#list .dayblk'),el=null;
  for(var i=0;i<bs.length;i++){if(bs[i].getAttribute('data-d')>=d){el=bs[i];break;}}
  if(!el&&bs.length)el=bs[bs.length-1];if(!el)return;
  LOCK=Date.now()+900;var p=pane();
  if(p)p.scrollTo({top:p.scrollTop+el.getBoundingClientRect().top-p.getBoundingClientRect().top-2,behavior:smooth?'smooth':'auto'});
  else window.scrollTo({top:el.getBoundingClientRect().top+window.scrollY-hh()-6,behavior:smooth?'smooth':'auto'});}
function mark(d){selDate=d;
  if(d.slice(0,7)!==calMonth){calMonth=d.slice(0,7);renderCal();return;}
  Array.prototype.forEach.call(document.querySelectorAll('#grid .cell[data-d]'),function(c){c.classList.toggle('sel',c.getAttribute('data-d')===d);});}
function flash(el){el.classList.add('sc');clearTimeout(el._sc);el._sc=setTimeout(function(){el.classList.remove('sc');},700);}
var RAF=0;
function onScroll(){flash(document.getElementById('list'));if(!wide()||Date.now()<LOCK||RAF)return;RAF=requestAnimationFrame(function(){RAF=0;
  var p=pane();if(!p)return;var top=p.getBoundingClientRect().top+8,bs=p.querySelectorAll('.dayblk');
  for(var i=0;i<bs.length;i++){if(bs[i].getBoundingClientRect().bottom>top){var d=bs[i].getAttribute('data-d');if(d!==selDate)mark(d);break;}}});}
function setHH(){document.documentElement.style.setProperty('--hh',hh()+'px');}
function hh(){var x=document.querySelector('header.dv-h');return x?x.offsetHeight:0;}
function goToday(smooth){
  var on=document.querySelector('.sec.on');
  if(wide()){mark(D.today);scrollToDate(D.today,smooth);return;}
  if(on&&on.id==='cal'){calMonth=D.today.slice(0,7);selDate=D.today;renderCal();window.scrollTo({top:0,behavior:smooth?'smooth':'auto'});return;}
  scrollToDate(D.today,smooth);}

function months(){var s={};s[D.today.slice(0,7)]=1;D.rows.forEach(function(r){s[r.date.slice(0,7)]=1;});return Object.keys(s).sort();}
function renderCal(m){
  m=m||byDate();
  var ms=months(), i=ms.indexOf(calMonth);
  document.getElementById('prev').disabled=i<=0;
  document.getElementById('next').disabled=i>=ms.length-1;
  var y=+calMonth.slice(0,4), mo=+calMonth.slice(5,7);
  document.getElementById('mtitle').textContent=y+'년 '+mo+'월';
  var first=new Date(y,mo-1,1);
  var wk=Math.ceil((first.getDay()+new Date(y,mo,0).getDate())/7);
  var NMAX=wide()?Math.max(3,Math.floor(((window.innerHeight-hh()-150)/wk-36)/22)):3;
  first=new Date(y,mo-1,1), days=new Date(y,mo,0).getDate(), h='';
  WD.forEach(function(w){h+='<div class="wd">'+w+'</div>';});
  for(var b=0;b<first.getDay();b++)h+='<div class="cell out"></div>';var tail=(7-(first.getDay()+days)%7)%7;
  for(var dd=1;dd<=days;dd++){
    var k=calMonth+'-'+('0'+dd).slice(-2), rs=m[k]||[], wd=new Date(y,mo-1,dd).getDay();
    var c='cell'+(wd===0?' sun':wd===6?' sat':'')+(k===D.today?' today':'')+(k===selDate?' sel':'');
    h+='<div class="'+c+'" data-d="'+k+'"><span class="n">'+dd+'</span>'+
      rs.slice(0,rs.length>NMAX?NMAX-1:NMAX).map(function(r){return '<span class="nl '+cls(r.type)+'"><span class="dot"></span>'+esc(r.name)+'</span>';}).join('')+(rs.length>NMAX?'<span class="more">외 '+(rs.length-NMAX+1)+'명</span>':'')+'</div>';}
  for(var e=0;e<tail;e++)h+='<div class="cell out"></div>';
  var g=document.getElementById('grid');g.innerHTML=h;
  Array.prototype.forEach.call(g.querySelectorAll('.cell[data-d]'),function(el){el.onclick=function(){var d=el.getAttribute('data-d');if(wide()){mark(d);scrollToDate(d,true);}else{selDate=d;renderCal();}};});
  var p=document.getElementById('pick');
  if(selDate&&selDate.slice(0,7)===calMonth){p.innerHTML='<div class="day">'+label(selDate)+'<span>'+((m[selDate]||[]).length)+'명</span></div>'+list(m[selDate]);}
  else p.innerHTML='<div class="day"><span>날짜를 누르면 명단이 보여요</span></div>';}

var BODY="<header class=\"dv-h\">\n  <div class=\"top\">\n    <h1>누구<b>어디</b><span id=\"sync\"></span></h1>\n    <button id=\"theme\" class=\"ib\" title=\"화면 모드\"></button><button id=\"reload\" class=\"ib\" title=\"새로고침\"><svg viewBox=\"0 0 24 24\"><path d=\"M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7\"/></svg></button>\n  </div>\n  <nav>\n    <button data-s=\"list\" class=\"on\">일자별</button>\n    <button data-s=\"cal\">달력</button>\n    <button id=\"gotoday\" class=\"go\">오늘로</button>\n  </nav>\n</header>\n<main>\n  <section id=\"list\" class=\"sec on\"></section>\n  <section id=\"cal\" class=\"sec\">\n    <div class=\"mhead\"><button id=\"prev\">‹</button><b id=\"mtitle\"></b><button id=\"next\">›</button></div>\n    <div class=\"grid\" id=\"grid\"></div>\n    <div id=\"pick\"></div>\n  </section>\n</main>\n<footer>Prompted by kidsreturn_79</footer>\n";
var TH=['system','light','dark'],THI={system:'<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>',light:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',dark:'<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>'},THN={system:'시스템 따라감',light:'라이트',dark:'다크'};
function theme(set){var t;try{t=localStorage.getItem('duty_theme')||'system';}catch(e){t='system';}
  if(set){t=TH[(TH.indexOf(t)+1)%3];try{localStorage.setItem('duty_theme',t);}catch(e){}}
  if(t==='system')document.documentElement.removeAttribute('data-theme');else document.documentElement.setAttribute('data-theme',t);
  var b=document.getElementById('theme');if(b){b.innerHTML=THI[t];b.title='화면 모드: '+THN[t];}}
theme();
function wire(){
  document.getElementById('theme').onclick=function(){theme(true);};theme();
  document.getElementById('prev').onclick=function(){var ms=months(),i=ms.indexOf(calMonth);if(i>0){calMonth=ms[i-1];renderCal();}};
  document.getElementById('next').onclick=function(){var ms=months(),i=ms.indexOf(calMonth);if(i<ms.length-1){calMonth=ms[i+1];renderCal();}};
  document.getElementById('gotoday').onclick=function(){goToday(true);};
  document.getElementById('list').addEventListener('scroll',onScroll,{passive:true});
  if(!window.__ndpSc){window.__ndpSc=1;window.addEventListener('scroll',function(){flash(document.documentElement);},{passive:true});}
  setHH();window.addEventListener('resize',function(){setHH();renderCal();});
  Array.prototype.forEach.call(document.querySelectorAll('nav button[data-s]'),function(b){b.onclick=function(){
    Array.prototype.forEach.call(document.querySelectorAll('nav button[data-s]'),function(x){x.classList.toggle('on',x===b);});
    Array.prototype.forEach.call(document.querySelectorAll('.sec'),function(s){s.classList.toggle('on',s.id===b.getAttribute('data-s'));});
    if(!wide()){if(b.getAttribute('data-s')==='cal')window.scrollTo(0,0);else scrollToDate(selDate||D.today,false);}};});
  var rb=document.getElementById('reload');
  if(!OPT.onReload){rb.style.display='none';return;}
  rb.onclick=function(){rb.disabled=true;
    Promise.resolve(OPT.onReload()).then(function(x){if(x){D=x;render();}}).catch(function(e){if(OPT.onError)OPT.onError(e);})
      .then(function(){rb.disabled=false;});};
}
window.DutyView={
  mount:function(root,data,opt){OPT=opt||{};D=data;root.innerHTML=BODY;if(OPT.staleText)STALE=OPT.staleText;wire();render();setTimeout(function(){setHH();goToday(false);},30);},
  update:function(data){D=data;render();}
};
})();
