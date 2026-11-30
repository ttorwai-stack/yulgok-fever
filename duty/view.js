// 복무 대시보드 화면(확장 달력 화면·폰 대시보드 공용). DutyView.mount(데이터, {onReload}) 
(function(){
var D=null, OPT={};
var WD = ['일','월','화','수','목','금','토'];
var calMonth = null, selDate = null, STALE=' · PC 나이스가 꺼져 있으면 갱신이 멈춰요';

function esc(s){return String(s||'').replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
var KINDS=[['t-blue','출장',/출장/],['t-green','연가',/연가|학습/],['t-red','병가',/병/],['t-purple','육아·돌봄·특별',/육아|돌봄|특별|출산|모성/],
  ['t-orange','지각·조퇴·외출',/지각|조퇴|외출/],['t-teal','교육·연수',/교육|연수|파견/],['t-gray','기타',/./]];
function cls(t){t=String(t||'');for(var i=0;i<KINDS.length;i++)if(KINDS[i][2].test(t))return KINDS[i][0];return 't-gray';}
function legend(rows){var seen={};rows.forEach(function(r){seen[cls(r.type)]=1;});
  var h=KINDS.filter(function(k){return seen[k[0]];}).map(function(k){return '<span class="'+k[0]+'">'+k[1]+'</span>';}).join('');
  return h?'<div class="legend">'+h+'</div>':'';}
function parse(d){var p=d.split('-');return new Date(+p[0],+p[1]-1,+p[2]);}
function fmt(d){return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);}
function label(ymd){var d=parse(ymd);return (d.getMonth()+1)+'.'+d.getDate()+' ('+WD[d.getDay()]+')';}
function byDate(){var m={};D.rows.forEach(function(r){(m[r.date]=m[r.date]||[]).push(r);});
  Object.keys(m).forEach(function(k){m[k].sort(function(a,b){return a.name.localeCompare(b.name,'ko')||a.type.localeCompare(b.type,'ko');});});return m;}
function rowHtml(r){
  return '<div class="row '+cls(r.type)+'"><div class="nm">'+esc(r.name)+'</div><div class="inf">'+
    '<span class="ty">'+esc(r.type||'복무')+'</span>'+
    (r.period?'<div class="pd">'+esc(pd(r.period))+'</div>':'')+
    (r.dest?'<div class="ds">📍 '+esc(r.dest)+'</div>':'')+'</div></div>';}
function pd(p){var m=String(p||'').match(/(\d{4})-(\d{2})-(\d{2}) (\d{2}:\d{2}) ~ (\d{4})-(\d{2})-(\d{2}) (\d{2}:\d{2})/);
  if(!m)return p;var a=(+m[2])+'.'+(+m[3]),b=(+m[6])+'.'+(+m[7]);
  if(a===b)return (m[4]==='09:00'&&m[8]==='18:00')?a+' 종일':a+' '+m[4]+'~'+m[8];
  return a+' '+m[4]+' ~ '+b+' '+m[8];}
function list(rows){return rows&&rows.length?rows.map(rowHtml).join(''):'<div class="empty">승인완료 복무 없음</div>';}

function renderSync(){
  var el=document.getElementById('sync');
  if(!D.lastSync){el.textContent='아직 받은 자료 없음 · PC에서 나이스에 로그인해 두세요';el.className='stale';return;}
  var mins=Math.round((parse(D.now.slice(0,10)).getTime()+toMin(D.now)*60000-(parse(D.lastSync.slice(0,10)).getTime()+toMin(D.lastSync)*60000))/60000);
  var ago=mins<1?'방금':mins<60?mins+'분 전':mins<1440?Math.floor(mins/60)+'시간 전':Math.floor(mins/1440)+'일 전';
  el.textContent='나이스 기준 '+D.lastSync.slice(5).replace('-','.')+' ('+ago+')';
  el.className=mins>180?'stale':'';
  if(mins>180)el.textContent+=STALE;}
function toMin(s){var t=s.slice(11).split(':');return (+t[0])*60+(+t[1]);}

function render(){
  renderSync();
  var m=byDate(), t=D.today, td=m[t]||[];
  document.getElementById('today').innerHTML=legend(D.rows)+'<div class="day">'+label(t)+' 오늘<span></span></div>'+
    '<div class="big"><b>'+td.length+'</b>건</div>'+list(td);
  var h='', d=parse(t), any=false;
  for(var i=1;i<=14;i++){var x=new Date(d);x.setDate(d.getDate()+i);var k=fmt(x);
    if(m[k]&&m[k].length){any=true;h+='<div class="day">'+label(k)+'<span>'+m[k].length+'건</span></div>'+m[k].map(rowHtml).join('');}}
  document.getElementById('soon').innerHTML=any?h:'<div class="empty" style="margin-top:14px">앞으로 2주 동안 승인완료 복무 없음</div>';
  if(!calMonth)calMonth=t.slice(0,7);
  renderCal(m);}

function months(){var s={};s[D.today.slice(0,7)]=1;D.rows.forEach(function(r){s[r.date.slice(0,7)]=1;});return Object.keys(s).sort();}
function renderCal(m){
  m=m||byDate();
  var ms=months(), i=ms.indexOf(calMonth);
  document.getElementById('prev').disabled=i<=0;
  document.getElementById('next').disabled=i>=ms.length-1;
  var y=+calMonth.slice(0,4), mo=+calMonth.slice(5,7);
  document.getElementById('mtitle').textContent=y+'년 '+mo+'월';
  var first=new Date(y,mo-1,1), days=new Date(y,mo,0).getDate(), h='';
  WD.forEach(function(w){h+='<div class="wd">'+w+'</div>';});
  for(var b=0;b<first.getDay();b++)h+='<div class="cell out"></div>';
  for(var dd=1;dd<=days;dd++){
    var k=calMonth+'-'+('0'+dd).slice(-2), rs=m[k]||[], wd=new Date(y,mo-1,dd).getDay();
    var c='cell'+(wd===0?' sun':wd===6?' sat':'')+(k===D.today?' today':'')+(k===selDate?' sel':'');
    h+='<div class="'+c+'" data-d="'+k+'"><span class="n">'+dd+'</span>'+
      (rs.length?'<span class="pills">'+rs.slice(0,3).map(function(r){return '<i class="'+cls(r.type)+'">'+esc(r.name)+'</i>';}).join('')+'</span>'+(rs.length>3?'<span class="more">+'+(rs.length-3)+'</span>':''):'')+'</div>';}
  var g=document.getElementById('grid');g.innerHTML=h;
  Array.prototype.forEach.call(g.querySelectorAll('.cell[data-d]'),function(el){el.onclick=function(){selDate=el.getAttribute('data-d');renderCal();};});
  var p=document.getElementById('pick');
  if(selDate&&selDate.slice(0,7)===calMonth){p.innerHTML='<div class="day">'+label(selDate)+'<span>'+((m[selDate]||[]).length)+'건</span></div>'+list(m[selDate]);}
  else p.innerHTML='<div class="empty">날짜를 누르면 명단이 보여요</div>';}

var BODY="<header class=\"dv-h\">\n  <div class=\"top\">\n    <div><h1>부서 <b>복무</b></h1><div id=\"sync\"></div></div>\n    <button id=\"reload\">새로고침</button>\n  </div>\n  <nav>\n    <button data-s=\"today\" class=\"on\">오늘</button>\n    <button data-s=\"soon\">다가오는 2주</button>\n    <button data-s=\"cal\">달력</button>\n  </nav>\n</header>\n<main>\n  <section id=\"today\" class=\"sec on\"></section>\n  <section id=\"soon\" class=\"sec\"></section>\n  <section id=\"cal\" class=\"sec\">\n    <div class=\"mhead\"><button id=\"prev\">‹</button><b id=\"mtitle\"></b><button id=\"next\">›</button></div>\n    <div class=\"grid\" id=\"grid\"></div>\n    <div id=\"pick\"></div>\n  </section>\n</main>\n<footer>Prompted by kidsreturn_79</footer>\n";
function wire(){
  document.getElementById('prev').onclick=function(){var ms=months(),i=ms.indexOf(calMonth);if(i>0){calMonth=ms[i-1];renderCal();}};
  document.getElementById('next').onclick=function(){var ms=months(),i=ms.indexOf(calMonth);if(i<ms.length-1){calMonth=ms[i+1];renderCal();}};
  Array.prototype.forEach.call(document.querySelectorAll('nav button'),function(b){b.onclick=function(){
    Array.prototype.forEach.call(document.querySelectorAll('nav button'),function(x){x.classList.toggle('on',x===b);});
    Array.prototype.forEach.call(document.querySelectorAll('.sec'),function(s){s.classList.toggle('on',s.id===b.getAttribute('data-s'));});};});
  var rb=document.getElementById('reload');
  if(!OPT.onReload){rb.style.display='none';return;}
  rb.onclick=function(){rb.disabled=true;rb.textContent='…';
    Promise.resolve(OPT.onReload()).then(function(x){if(x){D=x;render();}}).catch(function(e){if(OPT.onError)OPT.onError(e);})
      .then(function(){rb.disabled=false;rb.textContent='새로고침';});};
}
window.DutyView={
  mount:function(root,data,opt){OPT=opt||{};D=data;root.innerHTML=BODY;if(OPT.staleText)STALE=OPT.staleText;wire();render();},
  update:function(data){D=data;render();}
};
})();
