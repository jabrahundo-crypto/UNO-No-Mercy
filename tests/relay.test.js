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
 const h=make('Host',t),g=make('Guest',t),p=make('Third',t),q=make('Fourth',t);
 await h.open('create');await until(()=>h.people.length===1,'host');
 assert.equal(RelayRoom.parseCode(h.code.match(/.{4}/g).join('-')),h.code);
 for(const r of [g,p,q]){await r.open('join',h.code);await until(()=>r.seat>0&&r.joined,'admission');}
 await until(()=>[h,g,p,q].every(r=>r.people.length===4),'all seats');
 const refused=make('Fifth',t);await refused.open('join',h.code);
 await until(()=>refused.closed,'room full');
 assert.ok(refused.events.some(e=>e.type==='error'&&e.data.includes('৪')));
 h.swaps=false;h.broadcast();await until(()=>g.swaps===false);
 g.send({t:'say',text:'lobby-test-plain'});await until(()=>q.events.some(e=>e.type==='say'&&e.data.text==='lobby-test-plain'));
 assert.ok(!JSON.stringify(wire).includes('lobby-test-plain'));
 h.begin();await until(()=>[g,p,q].every(r=>r.state?.revision===0),'game start');
 assert.equal(h.state.swaps,false);assert.equal(g.state.players.filter(x=>x.hand.length).length,1);
 assert.equal(g.state.draw,undefined);
 h.play(Arena.choose(h.state));await until(()=>q.state.revision>=1,'move');
 g.local={stop(){},enabled:true};g.send({t:'mic',on:true});
 await until(()=>[h,p,q].every(r=>r.people[g.seat].mic),'mic status');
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
 await h.depart();await until(()=>g.host||p.host||q.host,'handoff');
 const host=[g,p,q].find(r=>r.host), peers=[g,p,q].filter(r=>r!==host);
 await until(()=>peers.every(r=>!r.recovering&&r.lead===host.seat),'handoff reconnect',16000);
 assert.ok(host.state&&host.state.swaps===false);assert.equal(host.people[0].bot,true);
});
