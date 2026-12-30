import {createRequire} from 'node:module';import {existsSync,writeFileSync} from 'node:fs';import {setTimeout as sleep} from 'node:timers/promises';
const require=createRequire(import.meta.url);globalThis.Arena=require('../web/engine.js');require('../web/room.js');require('../web/voice.js');require('../web/relay.js');globalThis.document={hidden:false};
const dir=process.env.NATIVE_TEST_DIR,code=process.env.NATIVE_TEST_CODE;
if(!dir||!/^[A-Z2-9-]{16,19}$/.test(code))throw Error('Test input');
const marker=name=>dir+'/'+name, mark=name=>writeFileSync(marker(name),'ok');
const until=async(fn,label,ms=30000)=>{const end=Date.now()+ms;while(Date.now()<end){if(fn())return;await sleep(90);}throw Error(label)};
let total=0,stopped=false;
const g=new RelayRoom({name:'Test guest'},(t,v)=>{if(t==='error')console.log('room ended',v)});
try{
 await g.open('join',code);await until(()=>g.joined,'Android host unreachable');console.log('PASS Android native room joined');mark('joined');
 g.voice.receive=(i,b)=>{if(b.length===720)total++};
 g.local={enabled:true,stop(){}};g.send({t:'mic',on:true});
 const pulse=setInterval(async()=>{if(!stopped){const b=new Uint8Array(720);b.fill(128);b[200]=175;await g.voiceFrame(b);}},100);
 try{
  await until(()=>g.people[0]?.mic&&total>=5,'Android mic did not send audio',35000);mark('audio');
  await until(()=>existsSync(marker('minimized')),'Device not minimized',90000);
  const before=total;
  await until(()=>total>=before+12,'No packets after minimizing',15000);
  console.log('PASS continuous encrypted native mic packets after minimizing');mark('background');
  await until(()=>existsSync(marker('muting')),'Mute test did not start',30000);
  await until(()=>g.people[0]?.mic===false,'Microphone status did not clear',15000);
  const final=total;await sleep(2600);if(total>final+1)throw Error('Audio continued after mute');
  console.log('PASS microphone stopped and room remains connected');mark('muted');
  await until(()=>existsSync(marker('ending'))||g.closed,'Leave test did not start',20000);
 }finally{stopped=true;clearInterval(pulse);}
}finally{g.close()}
