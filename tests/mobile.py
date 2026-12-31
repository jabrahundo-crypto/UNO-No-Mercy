"""Local app-shell tests. Profiles, sizes, an upward gesture, room chat and updates."""
import asyncio, json
from pathlib import Path
from shutil import which
from playwright.async_api import async_playwright
from rtc import server, FLAGS

async def test():
    runner=await server()
    issues=[]
    async with async_playwright() as pw:
        browser=await pw.chromium.launch(executable_path=which('google-chrome') or which('chromium'),args=FLAGS)
        async def device(w,h):
            p=await browser.new_page(viewport={'width':w,'height':h},has_touch=True,is_mobile=True)
            p.set_default_timeout(6000)
            p.on('pageerror',lambda exc:issues.append(str(exc)))
            await p.route('https://api.github.com/**',lambda r: r.fulfill(status=404,headers={'Access-Control-Allow-Origin':'*'}))
            await p.goto('http://127.0.0.1:8795/index.html')
            await p.locator('.home').wait_for()
            await p.evaluate('document.fonts.ready')
            return p
        async def click(p,k):
            await p.locator('[data-do="'+k+'"]').first.click()
        async def check(p,selectors):
            for sel in selectors:
                box=await p.locator(sel).first.bounding_box()
                assert box,sel
                assert box['height']>16 and box['width']>16,(sel,box)
                assert box['x']>=-1 and box['y']>=-2 and box['x']+box['width']<=p.viewport_size['width']+2 and box['y']+box['height']<=p.viewport_size['height']+2,(sel,box,p.viewport_size)
        Path('out/screens').mkdir(parents=True,exist_ok=True)
        p=await device(390,844)
        assert await p.locator('.home .logo').get_attribute('aria-label')=='UNO Power House'
        await click(p,'settings')
        await click(p,'motion2')
        await click(p,'shake')
        await p.locator('[data-level=musicVol]').fill('18')
        await p.screenshot(path='out/screens/mix.png',animations='disabled')
        await click(p,'close')
        await p.reload()
        assert await p.evaluate('opt.quality===2 && !opt.shake && opt.musicVol===18')
        await click(p,'studio')
        await p.locator('[data-part=theme][data-value="2"]').click()
        await p.locator('[data-part=scale][data-value="2"]').click()
        await p.locator('[data-part=finish][data-value="2"]').click()
        await p.locator('[data-part=sort][data-value="2"]').click()
        await p.locator('[data-part=bass][data-value="2"]').click()
        await p.screenshot(path='out/screens/studio.png',animations='disabled')
        await click(p,'close')
        await p.reload()
        assert await p.evaluate('[opt.theme,opt.scale,opt.finish,opt.sort,opt.bass].every(n=>n===2)')
        await click(p,'offline')
        await click(p,'start')
        await check(p,['.head','#opponents','#top','#pile','#self','#control'])
        await p.screenshot(path='out/screens/ruby.png',animations='disabled')
        await p.locator('.gamelabel').click()
        await click(p,'resetlook')
        await click(p,'close')
        await click(p,'leave')
        await click(p,'home')
        await p.locator('.fan button').last.click()
        await p.locator('.detail-face .wild-print').wait_for()
        await click(p,'close')
        await p.locator('.home').wait_for()
        print('PASS custom table, persistent appearance, deck preview, in-match reset')
        await click(p,'profile')
        await p.locator('#name').fill('রানা')
        assert await p.locator('.avatar-grid .avatar').count()==9
        assert await p.locator('.avatar-grid .avatar').all_inner_texts()==['Tiger','Shark','Dragon','Wolf','Lion','Eagle','Panther','Gorilla','Cobra']
        await p.locator('[data-avatar="8"]').click()
        await p.screenshot(path='out/screens/animals.png',animations='disabled')
        await p.locator('form .cta').click()
        await p.reload()
        assert await p.locator('.profile strong').inner_text()=='রানা'
        await click(p,'powers')
        assert await p.locator('.catalog .printed').count()==68
        assert await p.locator('.catalog .wild-print').count()==4
        assert '168' in await p.locator('.catalog-overview').inner_text()
        assert '68' in await p.locator('.catalog-overview').inner_text()
        assert await p.locator('.catalog-group').count()==5
        await click(p,'catalog2')
        assert await p.locator('.catalog .printed').count()==16
        assert await p.locator('.catalog .wild-print').count()==0
        await p.screenshot(path='out/screens/cards.png',animations='disabled')
        await p.locator('.catalog-card').first.click()
        assert await p.locator('.detail-face .printed').count()==1
        await p.screenshot(path='out/screens/card-detail.png',animations='disabled')
        await click(p,'close')
        assert await p.locator('.catalog .printed').count()==16
        await click(p,'catalog4')
        assert await p.locator('.catalog .wild-print').count()==4
        assert await p.locator('.catalog-card small').all_inner_texts()==['×4']*4
        await p.screenshot(path='out/screens/wild-cards.png',animations='disabled')
        await p.locator('.catalog-card').last.click()
        await p.evaluate('goBack()')
        assert await p.locator('.catalog .wild-print').count()==4
        await click(p,'catalog-1')
        assert await p.locator('.catalog .printed').count()==68
        await p.set_viewport_size({'width':560,'height':1450})
        for hue in range(5):
            await click(p,'catalog'+str(hue))
            await p.locator('.catalog-grid').screenshot(path=f'out/screens/faces-{hue}.png',animations='disabled')
        print('PASS complete deck collection, color filters, per-card details and wild art')
        await click(p,'close')
        for w,h in [(320,568),(360,640),(390,844),(393,852),(412,915),(432,960),(844,390),(640,360),(568,320)]:
            await p.set_viewport_size({'width':w,'height':h})
            await check(p,['.head','.menu button','.nav','.crest','.fan .sample:nth-child(3)'])
            if w==390: await p.screenshot(path='out/screens/home.png',animations='disabled')
            await click(p,'offline')
            await click(p,'size4')
            await click(p,'start')
            await check(p,['.head','#opponents','#top','#pile','.status','#self','#control','.card'])
            assert await p.locator('.player').count()==3 and await p.locator('.card').count()==7
            if w in (390,844):
                await p.screenshot(path=f'out/screens/play-{w}.png',animations='disabled')
                assert await p.evaluate("Array.from(document.querySelectorAll('.card')).every(el=>getComputedStyle(el).opacity==='1')")
            if w==390:
                await p.evaluate("""()=>{game.players[0].hand=[
                  ['turnFour',4],['7',0],['6',3],['skip',2],['ten',4],['reverse',1],['roulette',4]
                ].map(([kind,clan],i)=>({kind,clan,id:600+i})); game.clan=0; game.pile=[{kind:'9',clan:0,id:720}];
                seen='';refresh()}""")
                await p.screenshot(path='out/screens/table.png',animations='disabled')
                await p.wait_for_function('()=>Encore.playing()')
                await p.evaluate("()=>{Encore.duck(true);Encore.sound('ten');Encore.burst('ten',document.querySelector('#top'))}")
                await p.wait_for_timeout(140)
                await p.locator('.impact b').first.wait_for()
                await p.screenshot(path='out/screens/impact.png')
                assert await p.evaluate("Encore.ducked()")
                await p.evaluate("Encore.duck(false)")
                await p.locator('.impact').first.wait_for(state='detached')
                print('PASS audio decode, soundtrack, ducking, animated bursts and preferences')
                await click(p,'handview')
                assert await p.locator('.hand-tile').count()==7
                assert await p.locator('.hand-tile.available').count()==4
                await p.screenshot(path='out/screens/hand.png',animations='disabled')
                await click(p,'inspect601')
                assert await p.evaluate("selected===601 && !panel && game.revision===0")
                await click(p,'play')
                assert await p.locator('[data-do^=swap]').count()==3
                await click(p,'swap2')
                assert await p.evaluate('game.last.target===2 && game.players[2].hand.length===6')
                await p.evaluate("""()=>{clearTimeout(aiTimer);game.turn=0;game.revision++;game.players[0].hand=[
                  {id:999,kind:'ten',clan:4},{id:998,kind:'3',clan:0}];refresh()}""")
                await p.screenshot(path='out/screens/arm.png')
                print("Arm target",await p.evaluate("""()=>{const el=document.querySelector('[data-do=arm]'),r=el.getBoundingClientRect();return [r.toJSON(),getComputedStyle(el).pointerEvents,app.inert,document.elementsFromPoint(r.x+r.width/2,r.y+r.height/2).map(n=>n.className),document.documentElement.scrollWidth]}"""),flush=True)
                await click(p,'arm')
                await p.evaluate("pick(999,true)")
                await click(p,'clan3')
                assert await p.evaluate("game.clan===3 && game.debt===10 && game.call===-1")
                await p.evaluate("""()=>{clearTimeout(aiTimer);game.turn=0;game.revision++;game.debt=0;
                    game.players[0].hand=[{id:990,kind:'2',clan:3},{id:995,kind:'4',clan:2}];refresh();pick(990,true)}""")
                await click(p,'declare')
                assert await p.evaluate('game.call===-1 && game.players[0].hand.length===1')
                await p.evaluate("""()=>{clearTimeout(aiTimer);game.turn=0;game.revision++;game.roulette=true;
                    game.draw.push({kind:'1',clan:1,id:400},{kind:'0',clan:2,id:401});refresh()}""")
                await click(p,'roll1')
                assert await p.evaluate("game.clan===1 && game.last.n===2 && game.turn===1")
                print('PASS seven target, wild color, call button, late call and roulette prompt')
            await click(p,'leave')
            await click(p,'home')
        print('PASS nine portrait and landscape sizes and profile persistence')
        await p.set_viewport_size({'width':390,'height':844})
        await click(p,'offline')
        await click(p,'resume')
        await p.evaluate("""()=>{game.players[0].hand[0]={kind:'3',clan:game.clan,id:999};renderHand()}""")
        card=await p.locator('.card').first.bounding_box()
        x,y=card['x']+15,card['y']+42
        await p.mouse.move(x,y)
        await p.mouse.down()
        await p.mouse.move(x,y-67,steps=5)
        await p.locator('.swipe-ghost').wait_for()
        assert await p.locator('#top.drop-ready').count()==1
        await p.mouse.up()
        await p.locator('.swipe-ghost').wait_for(state='detached')
        await p.locator('.card[data-card="999"]').wait_for(state='detached')
        assert await p.evaluate('game.revision>=1')
        await click(p,'leave')
        await click(p,'home')
        await click(p,'offline')
        await click(p,'resume')
        assert await p.evaluate('game.revision>=1 && game.players.length===4')
        print('PASS upward play and offline resume')
        await click(p,'leave')
        await click(p,'home')
        await click(p,'offline')
        await click(p,'size6')
        await click(p,'start')
        assert await p.locator('.player').count()==5
        await check(p,['.head','#opponents','#top','#pile','#self','#control'])
        await p.screenshot(path='out/screens/six-seat.png',animations='disabled')
        await p.evaluate('''()=>{game.players[0].hand=[{id:999,kind:'2',clan:1}];game.clan=0;game.pile=[{id:998,kind:'9',clan:0}];game.revision++;refresh()}''')
        await check(p,['[data-do=pass]','[data-do=draw]'])
        await p.screenshot(path='out/screens/skip.png',animations='disabled')
        await p.set_viewport_size({'width':320,'height':568})
        await check(p,['.head','#opponents','#top','#pile','#self','#control','[data-do=pass]','[data-do=draw]'])
        await click(p,'pass')
        assert await p.evaluate('game.turn===1 && game.last.pass && game.players[0].hand.length===1')
        print('PASS optional skip advances one seat without a draw')
        await p.set_viewport_size({'width':390,'height':844})
        await click(p,'leave')
        await click(p,'home')
        await click(p,'online')
        await click(p,'create')
        code=await p.locator('.code').inner_text()
        assert await p.locator('.room-grid>div').count()==6
        await p.screenshot(path='out/screens/room-six.png',animations='disabled')
        await p.locator('.room-deck').click()
        assert await p.locator('.catalog .printed').count()==68
        await click(p,'close')
        assert await p.locator('.code').inner_text()==code
        await p.evaluate('goBack()')
        await p.locator('[data-panel=exitroom]').wait_for()
        await click(p,'close')
        assert await p.locator('.code').inner_text()==code
        g=await device(360,720)
        await click(g,'online')
        await g.locator('#code').fill(code)
        await g.locator('#join button').click()
        await p.wait_for_function('()=>online.people.length===2')
        await g.wait_for_function('()=>online.people.length===2 && online.joined')
        await click(p,'voices')
        await p.locator('#sheet [data-do=listen]').click()
        assert await p.evaluate('online.speaker===false && !online.local')
        await p.locator('#sheet [data-do=listen]').click()
        assert await p.evaluate('online.speaker===true && !online.local')
        await p.screenshot(path='out/screens/voice-panel.png',animations='disabled')
        await click(p,'close')
        await click(g,'chat')
        await g.locator('#msg').fill('বাংলা <b>hello</b>')
        await g.locator('#say button').click()
        await p.locator('[data-do=chat].dot').wait_for()
        await click(p,'chat')
        await p.locator('#messages p').wait_for()
        assert await p.locator('[data-do=chat].dot').count()==0
        assert 'বাংলা' in await p.locator('#messages').inner_text()
        assert await p.locator('#messages b').count()==0
        await click(g,'close')
        await click(p,'close')
        await click(g,'mic')
        await p.wait_for_function('()=>online.inputs.has(1)',timeout=15000)
        await p.evaluate("()=>{const ctx=ac, tr=online.inputs.get(1); const src=ctx.createMediaStreamSource(new MediaStream([tr]));window.relayAnalyser=ctx.createAnalyser();src.connect(relayAnalyser);window.samples=new Float32Array(relayAnalyser.fftSize)}")
        await p.wait_for_function("()=>{relayAnalyser.getFloatTimeDomainData(samples);return samples.some(v=>Math.abs(v)>.0001)}",timeout=12000)
        print('PASS audio actually decoded and played in lobby')
        await click(p,'deal')
        await p.locator('.arena').wait_for()
        await g.locator('.arena').wait_for()
        await g.locator('#actions [data-do=mic].hot').wait_for()
        await p.locator('.player[data-live="on"]').wait_for()
        assert await p.evaluate('online.inputs.has(1)')
        await g.evaluate("window.pauseVoice()")
        await p.locator('.player[data-live="off"]').wait_for()
        assert await p.evaluate('!online.inputs.has(1)')
        print('PASS UI invite, Bengali chat, mic and pause')
        await click(p,'leave')
        await click(p,'exit')
        await p.locator('.home').wait_for()
        await g.wait_for_function('()=>online.host && online.lead===1 && !online.local')
        print('PASS UI match exit delegates control to the second phone')
        await g.close()
        await p.close()
        q=await device(390,844)
        assert await q.evaluate("isNewer('v1.10.0') && !isNewer('1.0.0') && !isNewer('v9-beta')")
        await q.unroute('https://api.github.com/**')
        bad={'tag_name':'v1.7.0','assets':[dict(name='ONUPowerHouse-1.0.0.apk',browser_download_url="https://github.com/jabrahundo-crypto/UNO-No-Mercy/releases/download/v1.7.0/ONUPowerHouse-1.0.0.apk")]}
        await q.route('https://api.github.com/**',lambda r:r.fulfill(json=bad,headers={'Access-Control-Allow-Origin':'*'}))
        await q.evaluate("checkUpdate()")
        await q.wait_for_function("()=>!checking")
        assert await q.evaluate("!latest && !document.querySelector('#sheet a')")
        await q.unroute('https://api.github.com/**')
        url='https://github.com/jabrahundo-crypto/UNO-No-Mercy/releases/download/v1.7.0/UNOPowerHouse-1.7.0.apk'
        data={'tag_name':'v1.7.0','assets':[dict(name='UNOPowerHouse-1.7.0.apk',browser_download_url=url)]}
        await q.route('https://api.github.com/**',lambda r:r.fulfill(json=data,headers={'Access-Control-Allow-Origin':'*'}))
        await q.reload()
        await q.locator('#sheet a').wait_for()
        assert await q.locator('#sheet a').get_attribute('href')==url
        await q.unroute('https://api.github.com/**')
        fallback_url=url.replace('UNOPowerHouse','ONUPowerHouse')
        fallback={'tag_name':'v1.7.0','assets':[dict(name='ONUPowerHouse-1.7.0.apk',browser_download_url=fallback_url)]}
        await q.route('https://api.github.com/**',lambda r:r.fulfill(json=fallback,headers={'Access-Control-Allow-Origin':'*'}))
        await q.reload()
        await q.locator('#sheet a').wait_for()
        assert await q.locator('#sheet a').get_attribute('href')==fallback_url
        print('PASS mocked release checks with both corrected and compatibility APK names')
        await q.unroute('https://api.github.com/**')
        await q.add_init_script("""window.mockDownload={phase:'idle',done:0,total:0,error:''};
        window.AndroidUpdate={status:()=>JSON.stringify(mockDownload),start:(version,url,sha,size)=>{
          window.startArgs=[version,url,sha,size]; mockDownload={phase:'downloading',done:size/2,total:size,version,error:''};
        },cancel:()=>{mockDownload.phase='idle';},install:()=>{window.installCalled=true;},voiceNotifications:()=>{}};""")
        await q.route('https://api.github.com/**',lambda r:r.fulfill(json=data,headers={'Access-Control-Allow-Origin':'*'}))
        await q.reload()
        await q.wait_for_function("()=>!checking")
        assert await q.evaluate("!latest")
        await q.unroute('https://api.github.com/**')
        signed={**data,'body':'New card art and in-app updater','assets':[dict(name='UNOPowerHouse-1.7.0.apk',browser_download_url=url,digest='sha256:'+'a'*64,size=2048000)]}
        await q.route('https://api.github.com/**',lambda r:r.fulfill(json=signed,headers={'Access-Control-Allow-Origin':'*'}))
        await q.evaluate('checkUpdate()')
        await q.locator('[data-do=downloadupdate]').wait_for()
        assert await q.locator('#sheet a').count()==0
        await click(q,'downloadupdate')
        await q.locator('progress[value="50"]').wait_for()
        assert await q.evaluate("startArgs[2]==='a'.repeat(64) && startArgs[3]===2048000")
        await q.screenshot(path='out/screens/update-progress.png',animations='disabled')
        await click(q,'cancelupdate')
        await q.locator('[data-do=downloadupdate]').wait_for()
        await click(q,'downloadupdate')
        await q.evaluate("mockDownload.phase='ready';mockDownload.done=mockDownload.total;syncDownload()")
        await click(q,'installupdate')
        assert await q.evaluate('window.installCalled===true')
        print('PASS native updater requires digest, reports progress, cancels and requests installation')
        await browser.close()
    await runner.cleanup()
    assert not issues,issues
if __name__=='__main__': asyncio.run(test())
