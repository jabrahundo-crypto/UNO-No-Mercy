'use strict';
const test=require('node:test');
const assert=require('node:assert/strict')
global.Arena=require('../web/engine.js');require('../web/room.js');
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
global.document={hidden:false}
global.Audio=class{play(){return Promise.resolve()}pause(){}}
global.MediaStream=class{constructor(t){this.t=t}getTracks(){return this.t}}
let lastTrack;
Object.defineProperty(navigator,'mediaDevices',{value:{async getUserMedia(){let t={stopped:false,stop(){this.stopped=true}};lastTrack=t;return {getAudioTracks(){return [t]},getTracks(){return[t]}}}}})
function pair(t) {
 let events=[];
 const h=new Room({name:'host'},(type,n)=>events.push(['host',type,n]));
 const c=new Room({name:'guest'},(type,n)=>events.push(['guest',type,n]));
 h.listenForReturns=()=>{}; // No public broker for test doubles.
 t.after(()=>{h.close();c.close()});
 h.host=true;h.people=[h.profile];c.host=false;c.seat=-1;c.target='host';
 function channel(id){
  const senders=[0,1,2].map(()=>({sender:{track:null,replaceTrack(next){this.track=next;return Promise.resolve()}},receiver:{track:{}}}))
  let l={slot:-1,id,pc:{getTransceivers(){return senders},close(){}},dc:{readyState:'open',bufferedAmount:0,close(){this.readyState='closed'}}};
  return l;
 }
 const a=channel('guest'),b=channel('host');
 a.dc.send=json=>c.update(b,JSON.parse(json));
 b.dc.send=json=>h.command(a,JSON.parse(json));
 h.links.set('guest',a);c.links.set('host',b);
 c.send({t:'hello',user:c.profile});assert.equal(c.seat,1);h.begin();
 assert.equal(c.state.turn,0);assert.equal(c.state.players[0].hand.length,0)
 return {h,c,a,b,events}
}
test('Queued turns reach the other seat when the data channel drains or a send fails',async t=>{
  for(const fail of [false,true]) {
    const {h,c,a}=pair(t);
    const send=a.dc.send;
    if(fail) a.dc.send=()=>{throw Error('temporary send error')};
    else a.dc.bufferedAmount=262144;
    h.play(Arena.choose(h.state));
    assert.equal(h.state.revision,1);
    assert.equal(c.state.revision,0);
    a.dc.send=send;a.dc.bufferedAmount=0;
    await wait(370);
    assert.equal(c.state.revision,1);
    assert.equal(c.state.turn,h.state.turn);
    assert.ok(!a.queue.length);
  }
});
test('Rejected voice sender stops its track and never advertises an active mic',async t=>{
  const {h,c,b,events}=pair(t);
  b.pc.getTransceivers()[0].sender.replaceTrack=()=>Promise.reject(Error('audio unavailable'));
  await c.microphone(true);
  assert.ok(!c.local && lastTrack.stopped && !h.people[1].mic && !h.inputs.has(1));
  assert.ok(events.some(([who,kind])=>who==='guest' && kind==='notice'));
});
test('A guest needs the correct seat ticket and recovers the same hand',t=>{
  const {h,c,a}=pair(t);
  const before=h.state.players[1].hand.slice();
  h.drop(a);
  assert.equal(h.people[1].away,true);
  assert.equal(h.people[1].bot,false);
  const make=id=>{const l={id,slot:-1,pc:a.pc,dc:{...a.dc,readyState:'open'}};h.links.set(id,l);return l};
  const other=make('other');
  h.command(other,{t:'hello',ticket:'B'.repeat(28)});
  assert.ok(other.dead && h.people[1].away);
  const restored=make('return');
  h.command(restored,{t:'hello',ticket:c.ticket});
  assert.equal(restored.slot,1);
  assert.ok(!h.people[1].away && !h.grace.size);
  assert.deepEqual(before,c.state.players[1].hand);
});
