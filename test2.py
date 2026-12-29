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
        self.send_response(200); self.send_header('Content-Type',('text/javascript' if self.path.endswith('.js') else 'text/html')+';charset=utf-8'); self.send_header('Content-Length',str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_POST(self):
        o=json.loads(self.rfile.read(int(self.headers['Content-Length']))); e=o.get('ev')
        if e=='focus': S['focus']=o['id']
        elif e=='blur':
            if S['focus']==o['id']: S['focus']=''
        elif e=='input': S['v'][o['id']]=o['v']
        elif e=='geom': S['geom']=o
        elif e=='off': S['off']=(o['x'],o['y'])
        S['ev'].append(o); self.send_response(204); self.end_headers()
LED='''<!doctype html><html lang=ko><meta charset=utf-8><title>IMETEST</title><body style="font:13px sans-serif"><button id=openb>대장 열기</button> <input id=rank>
<script src="/led_%s.js"></script><script>
const post=o=>fetch('/log',{method:'POST',body:JSON.stringify(o)}).catch(()=>{});
const key=t=>t.id||t.dataset.k||t.dataset.o||t.dataset.l||t.tagName;
addEventListener('focusin',e=>post({ev:'focus',id:key(e.target)}));addEventListener('focusout',e=>post({ev:'blur',id:key(e.target)}));
addEventListener('input',e=>post({ev:'input',id:key(e.target),v:e.target.value}),true);
addEventListener('mousemove',e=>post({ev:'off',x:e.screenX-e.clientX,y:e.screenY-e.clientY}));
let gt=0;const geom=()=>{const r={};document.querySelectorAll('[id],[data-k],[data-o],[data-l]').forEach(x=>{const b=x.getBoundingClientRect(),k=key(x);if(b.width&&!(k in r))r[k]=[b.left+Math.min(b.width/2,40),b.top+b.height/2]});post({ev:'geom',r,dpr:devicePixelRatio,iw:innerWidth,ih:innerHeight})};
new MutationObserver(()=>{clearTimeout(gt);gt=setTimeout(geom,60)}).observe(document.body,{childList:true,subtree:true});addEventListener('load',geom);
openb.onclick=()=>LedUI.open({call:async(fn)=>fn==='led_find'?[]:null,later:{ready:()=>true,same:()=>[],alive:()=>true,fail:()=>{}},q:'',title:'시험',auto:true,onPick:async()=>{}});
</script>'''
FLOW='''<!doctype html><html lang=ko><meta charset=utf-8><title>IMETEST</title><body style="font:14px sans-serif;margin:10px"><input id=a> <input id=b> <button id=nw onclick="window.open('/flow?new=1','_blank')">새 탭</button> <button id=al>빈 단추</button><br><br><iframe id=fr src="/inner" style="width:300px;height:60px"></iframe>
<script>const post=o=>fetch('/log',{method:'POST',body:JSON.stringify(o)}).catch(()=>{});const NW=/new=1/.test(location.search);
addEventListener('focusin',e=>post({ev:'focus',id:e.target.id}));addEventListener('input',e=>post({ev:'input',id:(NW?'n':'')+e.target.id,v:e.target.value}),true);
addEventListener('mousemove',e=>post({ev:'off',x:e.screenX-e.clientX,y:e.screenY-e.clientY}));
const geom=()=>{const r={};document.querySelectorAll('[id]').forEach(x=>{const b=x.getBoundingClientRect();r[x.id]=[b.left+Math.min(b.width/2,40),b.top+b.height/2]});post({ev:'geom',r,dpr:devicePixelRatio,nw:NW})};addEventListener('load',geom);addEventListener('focus',geom)</script>'''
INNER='''<!doctype html><meta charset=utf-8><body style="margin:20px"><input id=i style="width:200px"><script>addEventListener('input',e=>fetch('/log',{method:'POST',body:JSON.stringify({ev:'input',id:'i',v:e.target.value})}),true)</script>'''
PAGES={'/':page,'/old':lambda:LED%'old','/new':lambda:LED%'new','/flow':lambda:FLOW,'/inner':lambda:INNER,'/led_old.js':lambda:open('led_old.js',encoding='utf-8').read(),'/led_new.js':lambda:open('led_new.js',encoding='utf-8').read()}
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


def start(url):
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',8123),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
    exe=next(p for p in [r'C:\Program Files\Google\Chrome\Application\chrome.exe',r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'] if os.path.exists(p)); log('browser',exe)
    subprocess.Popen([exe,'--user-data-dir='+tempfile.mkdtemp(),'--no-first-run','--no-default-browser-check','--disable-search-engine-choice-screen','--start-maximized','--lang=ko','http://localhost:8123'+url])
    for _ in range(80):
        time.sleep(.25)
        if S['geom']: break
    time.sleep(1.5); front(); calib(); log('foreground:',fg(),'off',S['off'])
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
    for d in (0,7,13):
        mouse(sw//2+d,sh-120+d,False); time.sleep(.2)
def goto(url):
    S['geom']={}; S['v'].clear(); tap(0x1B); kev(0x11,False); tap(ord('L')); kev(0x11,True); time.sleep(.2)
    # 주소창이 영어 상태가 되므로 그대로 침
    for ch in 'localhost:8123'+url: 
        if ch==':': kev(0x10,False); tap(0xBA); kev(0x10,True)
        elif ch=='/': tap(0xBF)
        else: tap(ord(ch.upper()))
    tap(13)
    for _ in range(40):
        time.sleep(.15)
        if S['geom']: break
    time.sleep(.6); calib()
def say(what,id,keys='rk'):
    b=st(); d=probe(id,keys); log('   %-34s → %s  %r  [%s]'%(what,lang(d),d,b)); return lang(d)
def ledger():
    start('/old')
    for ver in ('old','new'):
        if ver=='new': goto('/new')
        for name,steps in (('이름 → 휴대폰 → 메일 → 소속(누르기)',['phone','email','org']),('이름 → 휴대폰 → 소속(메일 건너뜀)',['phone','org']),('이름 → 메일 → 메모 → 소속',['email','memo','org'])):
            log('\n['+('고치기 전' if ver=='old' else '고친 뒤')+'] '+name)
            S['v'].clear(); click('openb'); time.sleep(.3); log('   창 열림, 커서:',S['focus'])
            if not ensure('ledm-q','H'): log('   !! 한글로 못 맞춤'); continue
            kev(0x11,False); tap(ord('A')); kev(0x11,True); tap(0x2E); typ('ghdrlfehd'); time.sleep(.3); log('   찾는 칸에 친 이름:',v('ledm-q')); tap(13); time.sleep(.6)
            for k in steps:
                click(k)
                if k=='phone': typ('01012345678'); time.sleep(.2); log('   휴대폰 칸 →',v('phone'),'['+st()+']')
                else: say({'email':'메일 칸','memo':'메모 칸','org':'소속 칸'}[k],k,'rudrl' if k=='org' else 'rk')
            if name.startswith('이름 → 휴대폰 → 메일'): shot('led_'+ver)
            tap(0x1B); time.sleep(.2); tap(0x1B); time.sleep(.4)
        log('\n['+('고치기 전' if ver=='old' else '고친 뒤')+'] Tab 키로만: 이름 → 휴대폰 → 메일 → 메모 → (체크) → 소속')
        S['v'].clear(); click('openb'); time.sleep(.3); ensure('ledm-q','H'); kev(0x11,False); tap(ord('A')); kev(0x11,True); tap(0x2E); typ('ghdrlfehd'); time.sleep(.2); tap(13); time.sleep(.6)
        click('name'); tap(0x23)
        for k in ('phone','email','memo','ck','org'):
            tap(9); time.sleep(.35)
            if k in ('memo','org'): say({'memo':'메모 칸','org':'소속 칸'}[k]+' (커서 '+S['focus']+')',k)
        tap(0x1B); time.sleep(.2); tap(0x1B); time.sleep(.3)
def flows():
    start('/flow'); click('a'); log('\n[처음 연 화면]'); say('첫 칸','a')
    def H(): click('a'); return ensure('a','H')
    H(); log('\n[한글로 쓰던 중] 옆 칸'); click('b'); say('옆 칸','b')
    H(); log('\n[한글로 쓰던 중] 단추 누르고 다시 칸'); click('al'); click('b'); say('칸','b')
    H(); log('\n[한글로 쓰던 중] 화면 새로고침(F5)'); S['geom']={}; S['v'].clear(); tap(0x74); time.sleep(1.6); click('a'); say('첫 칸','a')
    H(); log('\n[한글로 쓰던 중] 주소창 눌렀다가 돌아오기'); kev(0x11,False); tap(ord('L')); kev(0x11,True); time.sleep(.5); log('   주소창 상태 ['+st()+']'); typ('rk'); time.sleep(.3); log('   주소창에 rk 친 뒤 ['+st()+']'); shot('omni'); tap(0x1B); tap(0x1B); time.sleep(.3); click('al'); click('b'); say('칸','b')
    H(); log('\n[한글로 쓰던 중] 단추로 새 탭 열기(초빙 포털 열기처럼)'); click('nw'); time.sleep(1.8); log('   새 탭 ['+st()+']'); click('a'); say('새 탭 첫 칸','na'); kev(0x11,False); tap(ord('W')); kev(0x11,True); time.sleep(.7); click('b'); say('원래 탭으로 돌아온 칸','b')
    H(); log('\n[한글로 쓰던 중] 빈 새 탭(Ctrl+T) 열었다 닫기'); kev(0x11,False); tap(ord('T')); kev(0x11,True); time.sleep(1); log('   새 탭 주소창 ['+st()+']'); kev(0x11,False); tap(ord('W')); kev(0x11,True); time.sleep(.6); click('b'); say('돌아온 칸','b')
    H(); log('\n[한글로 쓰던 중] 다른 프로그램(메모장) 갔다 오기'); p=subprocess.Popen(['notepad.exe']); time.sleep(2.5); log('   메모장:',fg(),'['+st()+']'); typ('rk'); time.sleep(.3); front(); time.sleep(.5); click('b'); say('돌아온 칸','b'); subprocess.run(['taskkill','/IM','notepad.exe','/F'],capture_output=True)
    H(); log('\n[한글로 쓰던 중] 안쪽 틀(iframe) 칸'); click('fr'); g=S['geom']['r']['fr']; mouse(S['off'][0]+g[0]+20,S['off'][1]+g[1]); time.sleep(.4); say('안쪽 칸','i')
    shot('flows')
try:
    {'ledger':ledger,'flows':flows}[sys.argv[1]]()
except Exception: traceback.print_exc(); shot('err')
