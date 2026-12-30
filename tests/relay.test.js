'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
global.Arena=require('../web/engine.js');
require('../web/room.js');require('../web/voice.js');require('../web/relay.js');
global.document={hidden:false};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const until=async(fn,why='condition',ms=8000)=>{
 const end=Date.now()+ms;
 while(Date.now()<end){if(fn())return;await wait(12);}
 throw Error('Timeout: '+why);
};
const buses=new Map(), wire=[];
global.WebSocket=class{
 constructor(url){this.url=url;this.readyState=0;this.bufferedAmount=0;setTimeout(()=>{
  if(this.readyState!==0)return;this.readyState=1;
  if(!buses.has(url))buses.set(url,new Set());buses.get(url).add(this);this.onopen?.();
 },0);}
 send(data){if(this.readyState!==1)throw Error('closed');wire.push(JSON.parse(data));
  for(const other of buses.get(this.url)||[]){if(other!==this&&other.readyState===1)
   setTimeout(()=>other.onmessage?.({data}),0);}
 }
 close(){if(this.readyState===3)return;this.readyState=3;buses.get(this.url)?.delete(this);this.onclose?.();}
};
function make(name,t){const events=[];const r=new RelayRoom({name},(type,data)=>events.push({type,data}));r.events=events;t.after(()=>r.close());return r;}
test('encrypted room invites, lobby chat, game state, microphone packets, mute, rejoin and handoff',async t=>{
 const h=make('Host',t),g=make('Guest',t),p=make('Third',t),q=make('Fourth',t),f=make('Fifth',t),z=make('Sixth',t);
 await h.open('create');await until(()=>h.people.length===1,'host');
 assert.equal(RelayRoom.parseCode(h.code.match(/.{4}/g).join('-')),h.code);
 for(const r of [g,p,q,f,z]){await r.open('join',h.code);await until(()=>r.seat>0&&r.joined,'admission');}
 await until(()=>[h,g,p,q,f,z].every(r=>r.people.length===6),'all seats');
 const refused=make('Seventh',t);await refused.open('join',h.code);
 await until(()=>refused.closed,'room full');
 assert.ok(refused.events.some(e=>e.type==='error'&&e.data.includes('৬')));
 h.swaps=false;h.broadcast();await until(()=>g.swaps===false);
 g.send({t:'say',text:'lobby-test-plain'});await until(()=>q.events.some(e=>e.type==='say'&&e.data.text==='lobby-test-plain'));
 assert.ok(!JSON.stringify(wire).includes('lobby-test-plain'));
 h.begin();await until(()=>[g,p,q,f,z].every(r=>r.state?.revision===0),'game start');
 assert.equal(h.state.swaps,false);assert.equal(g.state.players.filter(x=>x.hand.length).length,1);
 assert.equal(g.state.draw,undefined);
 h.play(Arena.choose(h.state));await until(()=>q.state.revision>=1,'move');
 g.local={stop(){},enabled:true};g.send({t:'mic',on:true});
 await until(()=>[h,p,q,f,z].every(r=>r.people[g.seat].mic),'mic status');
 let heard=0;q.voice.receive=(i,data)=>{assert.equal(i,g.seat);if(data.length===720&&data[321]===213)heard++};
 const frame=new Uint8Array(720);frame[321]=213;
 await g.voiceFrame(frame);await until(()=>heard===1,'audio packet');
 q.mute(g.seat);await g.voiceFrame(frame);await wait(120);assert.equal(heard,1);
 q.mute(g.seat);await g.voiceFrame(frame);await until(()=>heard===2,'unmute');
 const key=g.ticket,before=JSON.stringify(g.state.players[g.seat].hand);
 g.bus.close();await until(()=>g.recovering,'recovering');
 await until(()=>!g.recovering&&g.ticket===key&&g.links.size,'restored');
 assert.equal(JSON.stringify(g.state.players[g.seat].hand),before);
 assert.ok(!g.local);
 await h.depart();await until(()=>g.host||p.host||q.host||f.host||z.host,'handoff');
 const host=[g,p,q,f,z].find(r=>r.host), peers=[g,p,q,f,z].filter(r=>r!==host);
 await until(()=>peers.every(r=>!r.recovering&&r.lead===host.seat),'handoff reconnect',16000);
 assert.ok(host.state&&host.state.swaps===false);assert.equal(host.people[0].bot,true);
});

test('native bridge room lifecycle keeps a microphone active when the document is hidden',async t=>{
 const map=new Map(),configs=[], stops=[];
 global.AndroidRoom={
  open(url,id){const ws=new WebSocket(url);map.set(id,ws);ws.onopen=()=>__nativeRoomEvent(id,'open','');ws.onmessage=e=>__nativeRoomEvent(id,'message',e.data);ws.onclose=()=>__nativeRoomEvent(id,'close','');},
  send(id,text){try{map.get(id).send(text);return true}catch{return false}},
  pendingBytes(){return 0},close(id){map.get(id)?.close();map.delete(id)},endRoom(){stops.push('room')},
  output(id,mode){__nativeRoomEvent(id,'route',mode+'/speaker')},
  config(id,json){configs.push(JSON.parse(json))},requestMic(id,req){setTimeout(()=>__nativeMicResult(req,true),10)},
  stopMic(){stops.push('mic')},talking(){return false}
 };
 require('../web/native.js');
 const h=make('NativeHost',t),g=make('BrowserGuest',t);
 g.native=false;
 try{
  await h.open('create');await until(()=>h.people.length===1);
  await g.open('join',h.code);await until(()=>g.joined);
  assert.equal(h.outputDevice,'speaker');
  assert.equal(NativeRoom.output(h,'speaker'),true);
  h.listen(false);assert.equal(configs.at(-1).listen,false);
  h.listen(true);assert.equal(configs.at(-1).listen,true);
  assert.equal(h.outputChoice,'speaker');assert.ok(!h.local);
  await h.microphone(true);await until(()=>g.people[0].mic);
  assert.equal(h.local.native,true);assert.ok(configs.some(c=>c.send&&c.own===h.id&&c.key.length===44));
  document.hidden=true;const prior=h.local;__nativeRoomEvent(h.bus.token,'pulse','');await wait(80);
  assert.equal(h.local,prior);assert.equal(h.people[0].mic,true);
  __nativeMicEnded();await until(()=>!g.people[0].mic);assert.equal(h.local,null);
  document.hidden=false;await h.microphone(true);await until(()=>g.people[0].mic);
  h.close();assert.ok(stops.includes('room'));
 }finally{document.hidden=false;h.close();g.close();delete global.AndroidRoom;delete global.NativeRoom;}
});


test('a lobby mute stays with the same guest after the host removes a seat',async t=>{
 const [h,first,second,listener]=['Host','First','Second','Listener'].map(n=>make(n,t));
 await h.open('create');await until(()=>h.people.length===1);
 for(const r of [first,second,listener]){
  await r.open('join',h.code);await until(()=>r.joined);
 }
 listener.mute(second.seat);
 await first.depart();
 await until(()=>listener.people.length===3 && second.seat===1);
 assert.ok(listener.muted.has(second.seat));assert.ok(!listener.muted.has(listener.seat));
});

test('invites tolerate pasted hyphens, whitespace and Bengali numerals',()=>{
 assert.equal(RelayRoom.parseCode(' UNO Power House: ABCD–EFGH-২৩৪৫-৮৯PQ '),'ABCDEFGH234589PQ');
});
