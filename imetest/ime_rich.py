# 안내 본문 칸(rich.js) 시험에 쓰는 키 입력 도우미. 한글 입력기(한/영) 상태가 입력칸 종류에 따라 어떻게 바뀌는지 실제 키 입력으로 확인하는 시험
import ctypes as C, ctypes.wintypes as W, time, threading, http.server, json, os, subprocess, sys, base64, io, tempfile, traceback
u=C.WinDLL('user32',use_last_error=True); imm=C.WinDLL('imm32'); k32=C.WinDLL('kernel32',use_last_error=True)
try: u.SetProcessDPIAware()
except Exception: pass
UP=C.c_size_t
class KI(C.Structure): _fields_=[('wVk',W.WORD),('wScan',W.WORD),('dwFlags',W.DWORD),('time',W.DWORD),('dwExtraInfo',UP)]
class MI(C.Structure): _fields_=[('dx',W.LONG),('dy',W.LONG),('mouseData',W.DWORD),('dwFlags',W.DWORD),('time',W.DWORD),('dwExtraInfo',UP)]
class UN(C.Union): _fields_=[('ki',KI),('mi',MI)]
class INPUT(C.Structure): _fields_=[('type',W.DWORD),('u',UN)]
u.SendInput.argtypes=[W.UINT,C.POINTER(INPUT),C.c_int]; u.SendInput.restype=W.UINT
u.GetForegroundWindow.restype=W.HWND; imm.ImmGetDefaultIMEWnd.argtypes=[W.HWND]; imm.ImmGetDefaultIMEWnd.restype=W.HWND
u.SendMessageTimeoutW.argtypes=[W.HWND,W.UINT,W.WPARAM,W.LPARAM,W.UINT,W.UINT,C.POINTER(UP)]
u.GetWindowThreadProcessId.argtypes=[W.HWND,C.POINTER(W.DWORD)]
u.GetKeyboardLayout.restype=C.c_void_p
u.SetForegroundWindow.argtypes=[W.HWND]; u.ShowWindow.argtypes=[W.HWND,C.c_int]
u.PostMessageW.argtypes=[W.HWND,W.UINT,W.WPARAM,W.LPARAM]
def log(*a): print(*a,flush=True)
def send(i):
    n=u.SendInput(1,C.byref(i),C.sizeof(INPUT))
    if n!=1: log('SendInput 실패',C.get_last_error())
def kev(vk,up,scan=None,ext=False):
    i=INPUT(); i.type=1; i.u.ki=KI(vk,scan if scan is not None else u.MapVirtualKeyW(vk,0)&0xff,(2 if up else 0)|(1 if ext else 0),0,0); send(i)
def tap(vk,scan=None,ext=False,d=.045):
    kev(vk,False,scan,ext); time.sleep(.02); kev(vk,True,scan,ext); time.sleep(d)
def typ(s):
    for ch in s: tap(ord(ch.upper()) if ch.isalnum() else {'\t':9,'\n':13,' ':32}[ch])
def mouse(x,y,click=True):
    sw,sh=u.GetSystemMetrics(0),u.GetSystemMetrics(1)
    def m(f,x=0,y=0):
        i=INPUT(); i.type=0; i.u.mi=MI(x,y,0,f,0,0); send(i)
    m(0x8001,int(x*65535/(sw-1)),int(y*65535/(sh-1))); time.sleep(.05)
    if click: m(0x2); time.sleep(.03); m(0x4); time.sleep(.05)
def imc(what):
    h=u.GetForegroundWindow(); w=imm.ImmGetDefaultIMEWnd(h); r=UP(0)
    if not w: return None
    ok=u.SendMessageTimeoutW(w,0x283,what,0,2,500,C.byref(r)); return r.value if ok else None
def st(): return 'open=%s conv=%s'%(imc(5),imc(1))
def title(h):
    b=C.create_unicode_buffer(300); u.GetWindowTextW(h,b,300); return b.value
def fg():
    h=u.GetForegroundWindow(); t=u.GetWindowThreadProcessId(h,None); return '%s hkl=%x'%(title(h),(u.GetKeyboardLayout(t) or 0)&0xffffffff)
def shot(name,q=35,w=1000):
    try:
        from PIL import ImageGrab
        im=ImageGrab.grab().convert('RGB'); im.thumbnail((w,w)); b=io.BytesIO(); im.save(b,'JPEG',quality=q)
        s=base64.b64encode(b.getvalue()).decode(); log('@@IMG %s %d'%(name,len(s)))
        for i in range(0,len(s),4000): log('@@D '+s[i:i+4000])
        log('@@END')
    except Exception as e: log('shot 실패',e)


import re
S={'geom':{},'off':None,'r':None,'cmd':None,'n':0}
IDX=open('mirae15/index.html',encoding='utf-8').read(); GM=re.search(r'function gmark\(src\)\{.*?\n\}',IDX,re.S).group(0); CSS=re.search(r'<style>(.*?)</style>',IDX,re.S).group(1)
PAGE=("""<!doctype html><html lang=ko><meta charset=utf-8><title>IMETEST</title><style>"""+CSS+"""
body{display:block;margin:10px;padding:0}#E{min-height:420px;padding:14px;border:1px solid #888}</style><body><div class="dtb" id="T"></div><div class="in wr-e gb" id="E" contenteditable="true" spellcheck="false"></div><p><input id="plain"> <button id="far">바깥</button></p>
<script>const $=s=>document.querySelector(s),esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),toast=()=>{},api=async()=>{throw new Error('x')},MAXF=15e6,toB64=async()=>'',GIMG={},loadImgs=()=>{};
"""+GM+"""</script><script src="/rich.js"></script><script>
const post=o=>fetch('/log',{method:'POST',body:JSON.stringify(o)}).catch(()=>{}),E=$('#E');let EV=[],ERR=[];addEventListener('error',e=>ERR.push(e.message));
['compositionstart','compositionend','beforeinput','input','keydown'].forEach(t=>E.addEventListener(t,e=>EV.push(t.replace('composition','C-')+(e.key?':'+e.key:e.inputType?':'+e.inputType:'')+(e.data?'='+e.data:'')),true));
const ED=wrRich(E,$('#T'),()=>'전체');document.querySelectorAll('#T [data-w]').forEach(b=>b.id='w_'+b.dataset.w);$('#T [name=n]').id='lkn';$('#T [name=u]').id='lku';
addEventListener('mousemove',e=>post({ev:'off',x:e.screenX-e.clientX,y:e.screenY-e.clientY}));
const geom=()=>{const r={};document.querySelectorAll('[id]').forEach(x=>{const b=x.getBoundingClientRect();if(b.width)r[x.id]=[b.left+Math.min(b.width/2,40),b.top+b.height/2]});return {r,dpr:devicePixelRatio}};addEventListener('load',()=>post({ev:'geom',...geom()}));
(async()=>{for(;;){try{const c=await (await fetch('/cmd')).json();if(c.n){if(c.set!=null){ED.set(c.set);EV=[]}const s=getSelection();post({ev:'r',n:c.n,mark:ED.get(),foc:document.activeElement.id||document.activeElement.tagName,html:E.innerHTML.replace(/<span class="we-t">.*?<\\/span>/g,'').replace(/\\u200b/g,'·'),evs:EV.slice(-(c.k||14)),err:ERR,...geom()})}}catch(e){}await new Promise(r=>setTimeout(r,40))}})();
</script>""")
class H(http.server.BaseHTTPRequestHandler):
    def log_message(self,*a): pass
    def do_GET(self):
        t='text/html'; b=b''
        if self.path=='/rich.js': b=open('mirae15/rich.js','rb').read(); t='text/javascript'
        elif self.path=='/cmd': b=json.dumps(S['cmd'] or {}).encode(); S['cmd']=None; t='application/json'
        elif self.path!='/favicon.ico': b=PAGE.encode()
        self.send_response(200); self.send_header('Content-Type',t+';charset=utf-8'); self.send_header('Content-Length',str(len(b))); self.send_header('Cache-Control','no-store'); self.end_headers(); self.wfile.write(b)
    def do_POST(self):
        o=json.loads(self.rfile.read(int(self.headers['Content-Length']))); e=o.get('ev')
        if e=='off': S['off']=(o['x'],o['y'])
        else:
            S['geom']=o
            if e=='r': S['r']=o
        self.send_response(204); self.end_headers()
def cmd(**k):
    S['n']+=1; S['cmd']={**k,'n':S['n']}
    for _ in range(120):
        time.sleep(.03)
        if S['r'] and S['r']['n']==S['n']: return S['r']
    return S['r'] or {'mark':'?','html':'','evs':[],'err':['응답 없음'],'foc':''}
def click(id):
    g=S['geom']; d=g['dpr']; x,y=g['r'][id]; ox,oy=S['off']; mouse((x+ox)*d,(y+oy)*d); time.sleep(.25)
def hangul(): tap(0x15,0xF2); time.sleep(.15)
def chord(m,k):
    kev(m,False,ext=False); time.sleep(.02); tap(k,ext=k in (0x23,0x24,0x25,0x26,0x27,0x28,0x2E)); kev(m,True); time.sleep(.06)
def key(k): tap(k,ext=k in (0x23,0x24,0x25,0x26,0x27,0x28,0x2E))
CTRL,SHIFT=0x11,0x10
def sh_end():
    kev(CTRL,False); kev(SHIFT,False); time.sleep(.02); tap(0x23,ext=True); kev(SHIFT,True); kev(CTRL,True); time.sleep(.06)
def sel2(n,back=0):
    """맨 앞에서 한 글자 뒤부터 아래로 n줄 고르기(back=끝에서 덜 고를 글자 수)"""
    chord(CTRL,0x24); key(0x27); [chord(SHIFT,0x28) for _ in range(n)]; [chord(SHIFT,0x25) for _ in range(back)]
def end(): chord(CTRL,0x23)
def minus(): tap(0xBD)
def hsh(): chord(SHIFT,ord('3'))
def fast(s):
    for ch in s: tap({'\n':13,' ':32}.get(ch) or ord(ch.upper()),d=.001)
def eng(s):
    for ch in s:
        if ch==':': chord(SHIFT,0xBA)
        else: tap({'/':0xBF,'.':0xBE,'-':0xBD}.get(ch) or ord(ch.upper()))
def chrome():
    hw=[]
    @C.WINFUNCTYPE(W.BOOL,W.HWND,W.LPARAM)
    def cb(h,l):
        if 'IMETEST' in title(h) and u.IsWindowVisible(h): hw.append(h)
        return True
    u.EnumWindows(cb,0); return hw[0] if hw else None
def front():
    for n in range(8):
        h=chrome()
        if h and u.GetForegroundWindow()==h: break
        log('   앞 창:',title(u.GetForegroundWindow()))
        if n: tap(0x1B)
        if h: kev(0x12,False); u.SetForegroundWindow(h); kev(0x12,True); u.ShowWindow(h,3)
        time.sleep(.6)
    time.sleep(.3)
def calib():
    sw,sh=u.GetSystemMetrics(0),u.GetSystemMetrics(1); S['off']=None
    for d in (0,7,13): mouse(sw//2+d,sh-120+d,False); time.sleep(.2)
def ko():
    """본문 칸을 한글 상태로"""
    for _ in range(4):
        cmd(set=''); click('E'); typ('rk'); time.sleep(.3); m=cmd()['mark']
        if m=='가': return True
        log('   지금 상태로 rk →',repr(m),st()); hangul()
    return False
def link(name,u_,ko_after=True):
    chord(CTRL,ord('K')); time.sleep(.3); typ(name); tap(9); time.sleep(.2); hangul(); eng(u_); tap(13); time.sleep(.3)
    if ko_after: hangul()
L='https://a.kr'; LK='[여기]('+L+')'
SC=[('두 문단','',lambda:typ('rksk ek\nfk'),['가나 다\n\n라']),
 ('문단 안 줄바꿈','',lambda:(typ('rk'),chord(SHIFT,13),typ('sk')),['가\n나']),
 ('- 로 목록','',lambda:(minus(),typ(' ahrfhr\nenf\n\nrmf')),['- 목록\n- 둘\n\n글']),
 ('## 로 소제목','',lambda:(hsh(),hsh(),typ(' wpahr\nrmf')),['## 제목\n글']),
 ('Ctrl+B 켜고 끄기','',lambda:(typ('rk'),chord(CTRL,ord('B')),typ('sk'),chord(CTRL,ord('B')),typ('ek')),['가**나**다']),
 ('조합 중에 [목록]','',lambda:(typ('rk'),click('w_l'),typ('sk\nek')),['- 가나\n- 다']),
 ('조합 중에 [소제목]','',lambda:(typ('rk'),click('w_h'),typ('sk\nek')),['## 가나\n다']),
 ('조합 중에 [굵게]','',lambda:(typ('rk'),click('w_b'),typ('sk'),click('w_b'),typ('ek')),['가**나**다']),
 ('조합 중에 지우개','',lambda:(typ('rks'),key(8),typ('sk')),['가나']),
 ('조합 중에 엔터','',lambda:typ('dkssud\ndkssud'),['안녕\n\n안녕']),
 ('조합 중에 되돌리기','가',lambda:(end(),typ(' sk'),chord(CTRL,ord('Z')),chord(CTRL,ord('Z')),chord(CTRL,ord('Z')),chord(CTRL,ord('Z')),typ('ek')),['가다','다','가 다']),
 ('되돌렸다 다시 하기','',lambda:(typ('rk\nsk'),[chord(CTRL,ord('Z')) for _ in range(8)],[chord(CTRL,ord('Y')) for _ in range(8)],typ('ek')),['가\n\n나다']),
 ('링크 넣고 이어 쓰기','',lambda:(typ('tlscjd '),link('durl',L),typ('dp')),['신청 '+LK+'에']),
 ('목록 줄에서 링크 넣고 이어 쓰기','- 신청',lambda:(end(),typ(' '),link('durl',L),typ('dp\nek')),['- 신청 '+LK+'에\n- 다']),
 ('소제목에서 링크 넣고 이어 쓰기','## 신청',lambda:(end(),typ(' '),link('durl',L),typ('dp\nek')),['## 신청 '+LK+'에\n다']),
 ('이미 있는 줄 끝 링크 뒤','신청 '+LK,lambda:(end(),typ('dp')),['신청 '+LK+'에','신청 [여기에]('+L+')']),
 ('목록 줄 끝 링크 뒤','- 신청 '+LK,lambda:(end(),typ('dp\nek')),['- 신청 '+LK+'에\n- 다','- 신청 [여기에]('+L+')\n- 다']),
 ('버튼 아래 빈 줄','[버튼: 지도]('+L+')',lambda:(end(),typ('rk sk')),['[버튼: 지도]('+L+')\n\n가 나']),
 ('버튼 위 빈 줄','[버튼: 지도]('+L+')',lambda:(chord(CTRL,0x24),typ('rk sk')),['가 나\n\n[버튼: 지도]('+L+')']),
 ('가운데 끼워 쓰기','가다',lambda:(chord(CTRL,0x24),key(0x27),typ('sk')),['가나다']),
 ('한 글자 골라 바꿔 쓰기','가나다',lambda:(chord(CTRL,0x24),key(0x27),chord(SHIFT,0x27),typ('fk')),['가라다']),
 ('여러 줄 골라 바꿔 쓰기','가\n\n- 나\n- 다',lambda:(chord(CTRL,ord('A')),typ('fk')),['라','- 라']),
 ('세 문단 걸쳐 골라 바꿔 쓰기','가나\n\n다라\n\n마바',lambda:(sel2(2),typ('gksrmf')),['가한글바']),
 ('목록 세 줄 걸쳐 골라 바꿔 쓰기','- 가나\n- 다라\n- 마바',lambda:(sel2(2),typ('gksrmf')),['- 가한글바']),
 ('끝까지 골라 바꿔 쓰기','가나\n\n- 다라\n- 마바',lambda:(chord(CTRL,0x24),key(0x27),sh_end(),typ('gksrmf\nek')),['가한글\n\n다']),
 ('버튼을 사이에 두고 골라 바꿔 쓰기','가나\n\n[버튼: 지도]('+L+')\n\n마바',lambda:(chord(CTRL,0x24),key(0x27),sh_end(),typ('gksrmf')),['가한글']),
 ('목록에서 아래 글까지 골라 바꿔 쓰기','- 가나\n- 다라\n\n마바',lambda:(chord(CTRL,0x24),key(0x27),sh_end(),typ('gksrmf')),['- 가한글']),
 ('소제목부터 골라 바꿔 쓰기','## 가나\n다라',lambda:(chord(CTRL,0x24),key(0x27),sh_end(),typ('gksrmf')),['## 가한글']),
 ('여러 줄 바꿔 쓰고 되돌리기','가나\n\n다라\n\n마바',lambda:(sel2(2),typ('gks '),[chord(CTRL,ord('Z')) for _ in range(4)]),['가나\n\n다라\n\n마바']),
 ('여러 줄 바꿔 쓰고 되돌렸다 다시 하기','가나\n\n다라\n\n마바',lambda:(sel2(2),typ('gks'),[chord(CTRL,ord('Z')) for _ in range(4)],[chord(CTRL,ord('Y')) for _ in range(4)]),['가한바']),
 ('여러 줄 골라 치다가 지우개','가나\n\n다라',lambda:(chord(CTRL,0x24),key(0x27),sh_end(),typ('g'),key(8),typ('sk')),['가나']),
 ('여러 줄 골라 엔터 치고 이어 쓰기','가나\n\n- 다라',lambda:(chord(CTRL,0x24),key(0x27),sh_end(),typ('\ngksrmf')),['가\n\n한글']),
 ('여러 줄 골라 빈칸 치고 이어 쓰기','가나\n\n다라',lambda:(chord(CTRL,0x24),key(0x27),sh_end(),typ(' gksrmf')),['가 한글']),
 ('굵은 글 걸쳐 골라 바꿔 쓰기','가나\n\n**다라**',lambda:(chord(CTRL,0x24),key(0x27),sh_end(),typ('gksrmf')),['가한글','가**한글**']),
 ('모두 지우고 쓰기','- 가\n- 나',lambda:(chord(CTRL,ord('A')),key(0x2E),typ('ek')),['다']),
 ('목록 풀고 이어 쓰기','- 가',lambda:(chord(CTRL,0x24),key(8),typ('sk')),['나가']),
 ('굵은 글 뒤에 이어 쓰기','**가**',lambda:(end(),typ('sk')),['**가나**','**가**나']),
 ('다른 칸 다녀오기','',lambda:(typ('rk'),click('plain'),typ('ek'),click('E'),end(),typ('sk')),['가나']),
 ('빠르게 치기','',lambda:fast('dkssudgktpdy tlscjddms wldkssurdptj\ngktpdy rkatkgkqslek'),['안녕하세요 신청은 지안녁에서\n\n하세요 감사합니다']),
 ('빠르게 치며 목록','',lambda:(minus(),fast(' dkssud\ngktpdy\n\nrkatk')),['- 안녕\n- 하세요\n\n감사']),
 ('복사해 붙이고 이어 쓰기','가[나]('+L+')',lambda:(chord(CTRL,ord('A')),chord(CTRL,ord('C')),end(),typ('\n'),chord(CTRL,ord('V')),typ('ek')),['가[나]('+L+')\n\n가[나]('+L+')다','가[나]('+L+')\n\n가[나다]('+L+')'])]
def main():
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',8123),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
    exe=next(p for p in [r'C:\Program Files\Google\Chrome\Application\chrome.exe',r'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe',r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',r'C:\Program Files\Microsoft\Edge\Application\msedge.exe'] if os.path.exists(p)); log('browser',exe)
    subprocess.Popen([exe,'--user-data-dir='+tempfile.mkdtemp(),'--no-first-run','--no-default-browser-check','--disable-search-engine-choice-screen','--start-maximized','--lang=ko','http://localhost:8123/'])
    for _ in range(100):
        time.sleep(.25)
        if S['geom']: break
    time.sleep(1.5); front(); calib(); log('foreground:',fg(),'off',S['off']); cmd()
    if not ko(): log('!! 한글로 못 맞춤'); shot('no'); return
    ok=0; bad=0
    for name,m,f,want in SC:
        try:
            front() if u.GetForegroundWindow()!=chrome() else None
            cmd(set=m); click('E'); end(); f(); time.sleep(.25); a=cmd(k=30)
            chord(CTRL,0x23) if a['foc']=='E' else None; r=cmd(k=30); good=r['mark'] in want and not r['err']
            ok+=good; bad+=not good; log(('통과 ' if good else '실패 ')+name,'→',repr(r['mark']),'' if good else '기대 '+repr(want[0])+' 커서 칸 '+a['foc']+'\n      모양 '+r['html'][:300]+'\n      사건 '+' '.join(a['evs'])+'\n      오류 '+str(r['err']))
            if not good: shot('실패_%d'%bad,30,800)
            if name.startswith('다른 칸') or '링크' in name or not good:
                if not ko(): log('!! 한글로 못 돌아옴')
        except Exception as e: bad+=1; log('실패',name,repr(e))
    log('결과 통과 %d 실패 %d'%(ok,bad)); shot('end')
try: main()
except Exception: traceback.print_exc(); shot('err')
