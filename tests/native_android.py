import os, sys, time, re, subprocess, xml.etree.ElementTree as ET
from pathlib import Path
ROOT=Path('native-test');ROOT.mkdir(exist_ok=True)
PKG='com.jabrahundo.onupowerhouse'
def adb(*args,timeout=25):
    return subprocess.check_output(['adb',*args],timeout=timeout)
def pic(name):
    (ROOT/(name+'.png')).write_bytes(adb('exec-out','screencap','-p'))
def nodes():
    adb('shell','uiautomator','dump','/sdcard/screen.xml')
    return list(ET.fromstring(adb('exec-out','cat','/sdcard/screen.xml')).iter('node'))
def title(n):return n.get('text','')+' '+n.get('content-desc','')
def tap(n):
    x,y,u,v=map(int,re.findall(r'\d+',n.get('bounds')))
    adb('shell','input','tap',str((x+u)//2),str((y+v)//2))
def locate(pattern, click=True, tries=12):
    for i in range(tries):
        try:
            ns=nodes()
            if any("Launcher isn't responding" in title(n) for n in ns):
                for n in ns:
                    if n.get('text')=='Close app':tap(n);break
                adb('shell','am','start','-W','-n',PKG+'/.GameActivity');time.sleep(2);continue
            for n in ns:
                m=re.search(pattern,title(n))
                if m:
                    if click:tap(n);time.sleep(1)
                    return m.group(0)
        except (subprocess.SubprocessError,ET.ParseError):pass
        time.sleep(1.3)
    pic('missing');raise AssertionError('Missing '+pattern)
def wait(name,secs=35,guest=None):
    end=time.monotonic()+secs
    while time.monotonic()<end:
        if (ROOT/name).exists():return
        if guest is not None and guest.poll() is not None:raise AssertionError('Guest failed '+name)
        time.sleep(.25)
    raise AssertionError('Timeout '+name)
def mark(name):(ROOT/name).touch()
p=None
try:
    adb('shell','am','start','-W','-n',PKG+'/.GameActivity',timeout=45)
    if '--seed-save' in sys.argv:
        locate('অফলাইনে খেলুন')
        locate('নতুন ম্যাচ শুরু')
        locate('ম্যাচ থেকে বের হন',False)
        time.sleep(2)
        pic('offline-before')
        adb('shell','am','force-stop',PKG)
        print('PASS started an offline match before the update')
        sys.exit(0)
    if '--check-save' in sys.argv:
        locate('ম্যাচে ফিরুন')
        locate('আগের ম্যাচে ফিরুন')
        locate('ম্যাচ থেকে বের হন',False)
        pic('offline-after')
        print('PASS resumed the existing offline match after the signed update')
        adb('shell','am','force-stop',PKG)
        adb('shell','am','start','-W','-n',PKG+'/.GameActivity',timeout=45)
    locate('অনলাইনে খেলুন');locate('Create Room')
    code=locate(r'[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}',False)
    pic('room')
    log=(ROOT/'guest.log').open('w')
    p=subprocess.Popen(['node','tests/native_guest.mjs'],env={**os.environ,'NATIVE_TEST_DIR':str(ROOT.resolve()),'NATIVE_TEST_CODE':code},stdout=log,stderr=subprocess.STDOUT)
    wait('joined',40,p)
    locate('মাইক চালু')
    wait('audio',40,p);pic('voice')
    locate('ভয়েস সেটিংস')
    locate('এখন চলছে · লাউডস্পিকার',False,5)
    pic('speaker-auto')
    # Confirm the route reported by Android, not the state of the listen button.
    locate(r'^\s*লাউডস্পিকার')
    locate('এখন চলছে · লাউডস্পিকার',False,5)
    locate('শোনা চালু'); locate('শোনা বন্ধ আছে',False,4)
    locate(r'^\s*শোনা বন্ধ\s*$'); locate('এখন চলছে · লাউডস্পিকার',False,5)
    pic('speaker-selected')
    locate('বন্ধ করুন')
    print('PASS Android communication device reports loudspeaker, including after mute and unmute')
    adb('shell','input','keyevent','KEYCODE_HOME');time.sleep(2);mark('minimized')
    wait('background',18,p)
    svc=adb('shell','dumpsys','activity','services',PKG).decode(errors='replace')
    assert 'RoomVoiceService' in svc and 'isForeground=true' in svc,svc[:1000]
    pic('minimized')
    adb('shell','am','start','-W','-n',PKG+'/.GameActivity');time.sleep(2)
    mark('muting');locate('মাইক বন্ধ');wait('muted',22,p)
    mark('ending');locate('রুম ছাড়ুন')
    locate('অনলাইনে খেলুন',False)
    time.sleep(2)
    svc=adb('shell','dumpsys','activity','services',PKG).decode(errors='replace')
    assert 'RoomVoiceService' not in svc,'Service remained after leaving'
    print('PASS Android foreground voice service, room join, background packets, mute, stop')
finally:
    if p:
        try:p.wait(timeout=5)
        except subprocess.TimeoutExpired:p.terminate()
    if (ROOT/'guest.log').exists():print((ROOT/'guest.log').read_text())
    try:pic('last')
    except:pass
