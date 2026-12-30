"""Integration exercise with real Chromium WebRTC peers and synthetic mics.
   Uses a local signaling fixture, so it does not join public rooms."""
from pathlib import Path
import asyncio
import json
from shutil import which
from aiohttp import web
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[1]
sockets = {}
async def broker(request):
    ws = web.WebSocketResponse()
    await ws.prepare(request)
    name = request.query['id']
    if name in sockets:
        await ws.send_json(dict(type='ID-TAKEN'))
        return ws
    sockets[name] = ws
    try:
        await ws.send_json(dict(type='OPEN'))
        async for message in ws:
            m = json.loads(message.data)
            if m['type']=='HEARTBEAT':
                continue
            m['src']=name
            if m['dst'] in sockets:
                await sockets[m['dst']].send_json(m)
            else:
                await ws.send_json(dict(type='EXPIRE'))
    finally:
        sockets.pop(name,None)
    return ws
channels={}
async def relay(request):
    ws = web.WebSocketResponse()
    await ws.prepare(request)
    name=request.match_info['channel']
    clients=channels.setdefault(name,set())
    clients.add(ws)
    try:
        async for message in ws:
            if message.type==web.WSMsgType.TEXT:
                for peer in list(clients):
                    if peer is not ws and not peer.closed:
                        try: await peer.send_str(message.data)
                        except ConnectionResetError: pass
    finally:
        clients.discard(ws)
    return ws
async def test_interface(request):
    page = (ROOT/'web/index.html').read_text()
    page = page.replace('wss://0.peerjs.com', 'ws://127.0.0.1:8795').replace('wss://router.metapage.io','ws://127.0.0.1:8795')
    return web.Response(text=page, content_type='text/html')
async def client(request):
    return web.Response(text='<script src="/engine.js"></script><script src="/room.js"></script>',content_type='text/html')
async def script(request):
    js = (ROOT/'web'/request.match_info['file']).read_text()
    js = js.replace('wss://router.metapage.io','ws://127.0.0.1:8795').replace('wss://0.peerjs.com/peerjs', 'ws://127.0.0.1:8795/peerjs').replace('{iceServers,bundlePolicy:', '{iceServers:[],bundlePolicy:')
    return web.Response(text=js,content_type='text/javascript')
async def server():
    app = web.Application()
    app.router.add_get('/peerjs',broker)
    app.router.add_get('/onu-room-v3-{channel}',relay)
    app.router.add_get('/onu-room-v4-{channel}',relay)
    app.router.add_get('/test',client)
    app.router.add_get('/index.html',test_interface)
    app.router.add_get('/{file:room.js|engine.js|relay.js}',script)
    app.router.add_static('/',ROOT/'web')
    run = web.AppRunner(app)
    await run.setup()
    await web.TCPSite(run,'127.0.0.1',8795).start()
    return run
FLAGS=['--no-sandbox','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream',
       '--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling']
async def main():
    runner=await server()
    errors=[]
    async with async_playwright() as pw:
        browser=await pw.chromium.launch(executable_path=which("google-chrome") or which("chromium"),args=FLAGS)
        pages=[]
        for i in range(4):
            page=await browser.new_page()
            page.set_default_timeout(8000)
            page.on('pageerror',lambda e:errors.append(str(e)))
            await page.goto('http://127.0.0.1:8795/test')
            await page.evaluate("""i=>{window.events=[];window.room=new Room({name:'Seat '+i,avatar:i},
                (t,v)=>{events.push({t,v});if(t==='error')console.error(v)})}""",i)
            pages.append(page)
        host=pages[0]
        await host.evaluate("room.open('create')")
        code=await host.evaluate('room.code')
        for i,page in enumerate(pages[1:]):
            await page.evaluate("code=>room.open('join',code)",code)
            await page.wait_for_function('room.seat>0')
        await host.evaluate("""()=>{let seed=26;
            const original=Arena.startTable;
            Arena.startTable=(n,_random,legacy)=>original(n,()=> (seed=1664525*seed+1013904223>>>0)/4294967296,legacy);
            room.begin(); Arena.startTable=original;
        }""")
        for i,page in enumerate(pages):
            await page.wait_for_function('room.state?.revision===0')
            if i:
                assert await page.evaluate('room.state.players.filter(p=>p.hand.length).length===1 && !room.state.draw')
            assert await page.evaluate('room.local===undefined')
        for i in range(4):
            await pages[i].wait_for_function("i=>room.state.revision===i",arg=i)
            await pages[i].evaluate('i=>room.play({type:"play",id:[128,130,138,246][i],rev:i})',i)
            await host.wait_for_function('i=>room.state.revision===i',arg=i+1)
        await pages[2].evaluate("room.send({t:'say',text:'hello সবাই'})")
        await pages[1].wait_for_function("events.some(e=>e.t==='say'&&e.v.text==='hello সবাই'&&e.v.i===2)")
        print('PASS four seats, hidden hands, round trip and chat',flush=True)
        for page in pages: await page.evaluate('room.microphone(true)')
        for page in pages:
            await page.wait_for_function('room.inputs.size===4 && room.audio.size===3')
            await page.evaluate("""()=>{const ctx=window.ctx=new AudioContext();
                window.probes=Array.from(room.audio.values()).map(a=>{
                const s=ctx.createMediaStreamSource(a.srcObject), an=ctx.createAnalyser();
                s.connect(an);return [an,new Float32Array(an.fftSize)]});
                return ctx.resume()}""")
            await page.wait_for_function("""probes.every(([an,buf])=>{an.getFloatTimeDomainData(buf);
                return buf.some(v=>Math.abs(v)>.0001)})""")
        print('PASS all twelve remote audio paths have a nonzero signal',flush=True)
        await pages[3].evaluate('room.mute(2)')
        assert await pages[3].evaluate('room.audio.get(2).muted && !room.audio.get(1).muted')
        await pages[2].evaluate('room.listen(false)')
        assert await pages[2].evaluate('Array.from(room.audio.values()).every(x=>x.muted)')
        await host.evaluate('room.lock(1)')
        await pages[1].wait_for_function('!room.local && room.people[1].locked')
        await pages[3].wait_for_function('!room.inputs.has(1)')
        before=await pages[2].evaluate('JSON.stringify(room.state.players[2].hand)')
        await pages[2].evaluate('room.drop(room.links.get(room.target))')
        await pages[2].wait_for_function('room.recovering && !room.local')
        await host.wait_for_function('room.people[2].away && !room.people[2].mic')
        await pages[2].wait_for_function('!room.recovering && !room.people[2].bot && !room.closed',timeout=15000)
        assert await pages[2].evaluate('JSON.stringify(room.state.players[2].hand)')==before
        assert await pages[2].evaluate('room.seat===2 && room.state.revision===4 && !room.local')
        print('PASS lost transport, automatic rejoin, original hand and mic off',flush=True)
        await pages[2].evaluate('room.depart()')
        await host.wait_for_function('room.people[2].bot')
        await host.evaluate('room.play({type:"play",id:211,rev:4})')
        await pages[1].wait_for_function('room.state.revision===5')
        await pages[1].evaluate('room.play({type:"play",id:202,rev:5})')
        await host.wait_for_function('room.state.revision===7')
        print('PASS mutes, host lock, explicit departure and bot replacement',flush=True)
        await pages[3].wait_for_function('room.state.revision===7')
        await host.evaluate('room.depart()')
        await pages[1].wait_for_function('room.host && room.lead===1 && !room.local && room.people[0].bot')
        await pages[3].wait_for_function('!room.recovering && !room.closed && room.lead===1',timeout=15000)
        await pages[1].wait_for_function('!room.people[3].away')
        assert await pages[3].evaluate('!room.state.draw && room.state.players.filter(p=>p.hand.length).length===1')
        for page in [pages[1],pages[3]]: await page.evaluate('room.microphone(true)')
        for page in [pages[1],pages[3]]: await page.wait_for_function('room.inputs.has(1)&&room.inputs.has(3)')
        await pages[3].evaluate('room.send({t:"say",text:"handoff"})')
        await pages[1].wait_for_function("events.some(e=>e.t==='say'&&e.v.text==='handoff'&&e.v.i===3)")
        assert await pages[3].evaluate('room.state.turn===3')
        await pages[3].evaluate('room.play(Arena.choose(room.state))')
        await pages[1].wait_for_function('room.state.revision>=8')
        for page in pages: await page.evaluate('room.close()')
        print('PASS host handoff, rejoin on new host, private hands, voice and chat',flush=True)
        for p in pages[:2]:
            await p.evaluate("window.room=new Room({name:'Q'},()=>{});room.open('quick')")
            await p.wait_for_function('room.people.length>=1')
        await host.wait_for_function('room.people.length===2')
        await pages[1].wait_for_function('room.state?.revision===0',timeout=11000)
        print('PASS quick match and automatic start',flush=True)
        await browser.close()
    await runner.cleanup()
    assert not errors,errors
if __name__=='__main__': asyncio.run(main())
