# 한글 입력기(한/영) 상태가 입력칸 종류에 따라 어떻게 바뀌는지 실제 키 입력으로 확인하는 시험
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

S={'v':{},'focus':'','geom':{},'off':None,'ev':[]}
MID=[('plain','<input id="{}">'),('im-numeric','<input inputmode="numeric" id="{}">'),('im-email','<input inputmode="email" id="{}">'),('im-url','<input inputmode="url" id="{}">'),
 ('im-tel','<input inputmode="tel" id="{}">'),('im-decimal','<input inputmode="decimal" id="{}">'),('im-search','<input inputmode="search" id="{}">'),('im-text','<input inputmode="text" id="{}">'),
 ('ty-email','<input type="email" id="{}">'),('ty-url','<input type="url" id="{}">'),('ty-tel','<input type="tel" id="{}">'),('ty-number','<input type="number" id="{}">'),('ty-search','<input type="search" id="{}">'),('ty-password','<input type="password" id="{}">'),
 ('textarea','<textarea rows="1" id="{}"></textarea>'),('editable','<span contenteditable id="{}" style="display:inline-block;width:160px;border:1px solid"></span>'),
 ('ty-date','<input type="date" id="{}">'),('ty-time','<input type="time" id="{}">'),('select','<select id="{}"><option>a<option>b</select>'),('checkbox','<input type="checkbox" id="{}">'),('button','<button id="{}">버튼</button>'),('divfocus','<div tabindex="-1" id="{}" style="display:inline-block;width:160px;background:#eee">칸 아님</div>')]
def page():
    rows=''.join('<div class=r><b>%s</b> <input id="s%d"> %s <input id="e%d"></div>'%(n,i,h.format('m%d'%i),i) for i,(n,h) in enumerate(MID))
    return '''<!doctype html><html lang=ko><meta charset=utf-8><title>IMETEST</title><style>body{margin:6px;font:13px sans-serif}.r{height:27px;white-space:nowrap}.r b{display:inline-block;width:90px}input:not([type=checkbox]),textarea{width:160px;height:20px;box-sizing:border-box;vertical-align:middle;font:13px sans-serif;padding:1px 3px;resize:none}</style><body>'''+rows+'''<div id=blank style="height:30px;background:#ddf">빈 곳</div>
<script>const post=o=>fetch('/log',{method:'POST',body:JSON.stringify(o)}).catch(()=>{});
const val=t=>t.isContentEditable?t.textContent:t.value;
addEventListener('focusin',e=>post({ev:'focus',id:e.target.id}));addEventListener('focusout',e=>post({ev:'blur',id:e.target.id}));
addEventListener('input',e=>post({ev:'input',id:e.target.id,v:val(e.target)}),true);
addEventListener('mousemove',e=>post({ev:'off',x:e.screenX-e.clientX,y:e.screenY-e.clientY}));
const geom=()=>{const r={};document.querySelectorAll('[id]').forEach(x=>{const b=x.getBoundingClientRect();r[x.id]=[b.left+Math.min(b.width/2,40),b.top+b.height/2]});post({ev:'geom',r,dpr:devicePixelRatio,iw:innerWidth,ih:innerHeight})};addEventListener('load',geom);addEventListener('resize',geom);setTimeout(geom,500)</script>'''
class H(http.server.BaseHTTPRequestHandler):
    def log_message(self,*a): pass
    def do_GET(self):
        b=(PAGES.get(self.path.split('?')[0]) or page)().encode() if self.path!='/favicon.ico' else b''
        self.send_response(200); self.send_header('Content-Type','text/html;charset=utf-8'); self.send_header('Content-Length',str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_POST(self):
        o=json.loads(self.rfile.read(int(self.headers['Content-Length']))); e=o.get('ev')
        if e=='focus': S['focus']=o['id']
        elif e=='blur':
            if S['focus']==o['id']: S['focus']=''
        elif e=='input': S['v'][o['id']]=o['v']
        elif e=='geom': S['geom']=o
        elif e=='off': S['off']=(o['x'],o['y'])
        S['ev'].append(o); self.send_response(204); self.end_headers()
PAGES={'/':page}
def click(id):
    g=S['geom']; d=g['dpr']; x,y=g['r'][id]; ox,oy=S['off']; mouse((x+ox)*d,(y+oy)*d); time.sleep(.35)
def hangul():
    tap(0x15,0xF2); time.sleep(.15)
def v(id): return S['v'].get(id,'')
def probe(id,keys='rk'):
    """지금 칸에 rk 를 쳐서 '가'면 한글, 'rk'면 영어"""
    a=v(id); typ(keys); time.sleep(.25); b=v(id); d=b[len(a):] if b.startswith(a) else b; return d
def ensure(id,want):
    """그 칸에서 한글/영어 상태로 맞춤. 맞춰진 뒤의 글자로 확인"""
    for _ in range(3):
        d=probe(id); now='H' if d and any('가'<=c<='힣' or 'ㄱ'<=c<='ㅣ' for c in d) else 'E'
        tap(0x27); time.sleep(.1)
        if now==want: return True
        hangul()
    return False
def lang(d): return '한글' if any('가'<=c<='힣' or 'ㄱ'<=c<='ㅣ' for c in d) else ('영어' if d else '입력없음')

def main():
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',8123),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
    exe=next((p for p in [r'C:\Program Files\Google\Chrome\Application\chrome.exe',r'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe',r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',r'C:\Program Files\Microsoft\Edge\Application\msedge.exe'] if os.path.exists(p)),None)
    log('browser',exe)
    subprocess.Popen([exe,'--user-data-dir='+tempfile.mkdtemp(),'--no-first-run','--no-default-browser-check','--disable-search-engine-choice-screen','--start-maximized','--lang=ko','http://localhost:8123/'])
    for _ in range(60):
        time.sleep(.5)
        if S['geom']: break
    log('geom',bool(S['geom']),{a:S['geom'].get(a) for a in ('dpr','iw','ih')}); time.sleep(2)
    log('foreground:',fg())
    hw=[]
    @C.WINFUNCTYPE(W.BOOL,W.HWND,W.LPARAM)
    def cb(h,l):
        if 'IMETEST' in title(h): hw.append(h)
        return True
    u.EnumWindows(cb,0); log('windows',[title(h) for h in hw])
    if hw: u.ShowWindow(hw[0],3); u.SetForegroundWindow(hw[0])
    time.sleep(1); sw,sh=u.GetSystemMetrics(0),u.GetSystemMetrics(1); log('screen',sw,sh)
    mouse(sw//2,sh//2,False); time.sleep(.3); mouse(sw//2+5,sh//2+3,False); time.sleep(.5)
    log('off',S['off'],'foreground:',fg()); shot('start')
    if not S['off']: return
    click('s0'); log('focus',S['focus'],st(),fg())
    d=probe('s0'); log('처음 상태로 rk 입력 →',repr(d),st()); hangul(); d=probe('s0'); log('한/영 누른 뒤 →',repr(d),st()); shot('typed')
    if lang(d)!='한글' :
        hangul(); d=probe('s0'); log('한 번 더 →',repr(d),st())
        for vk,sc,ex in ((0x15,0x72,False),(0x15,0x38,True),(0xA5,0x38,True)):
            tap(vk,sc,ex); time.sleep(.2); d=probe('s0'); log('다른 키',hex(vk),hex(sc),'→',repr(d),st())
            if lang(d)=='한글': break
    if lang(d)!='한글': log('!! 한글 입력기가 켜지지 않음 — 시험 중단'); return
    for want in 'HE':
        log('\n=== 앞 칸을 %s로 쓰다가 → 가운데 칸 → 다음 칸 ==='%('한글' if want=='H' else '영어'))
        for i,(n,_) in enumerate(MID):
            try:
                click('s%d'%i); ok=ensure('s%d'%i,want); a=st()
                click('m%d'%i); f1=S['focus']; b=st(); dm=probe('m%d'%i,'rk') if n not in ('ty-date','ty-time','select','checkbox','button','divfocus') else '-'
                click('e%d'%i); f2=S['focus']; c=st(); de=probe('e%d'%i)
                log('%-11s 준비%s [%s] | 가운데 %s [%s] %r | 다음 칸 → %s [%s] %r'%(n,'O' if ok else 'X',a,f1,b,dm,lang(de),c,de))
            except Exception as e: log(n,'오류',e)
    shot('end')
try: main()
except Exception: traceback.print_exc()
