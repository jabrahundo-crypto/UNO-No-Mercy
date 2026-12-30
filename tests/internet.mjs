// Exercise the production friend-room transport across separate CI runners.
// Use synthetic speech packets and a random, short-lived invite.
import { createHash } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
globalThis.Arena=require('../web/engine.js');
require('../web/room.js');require('../web/voice.js');require('../web/relay.js');
globalThis.document={hidden:false};
const {TEST_SESSION,SIDE}=process.env;
if(!/^[a-f0-9]{32}$/.test(TEST_SESSION)||!['host','guest'].includes(SIDE))throw Error('Missing test side');
const code=Array.from(createHash('sha256').update(TEST_SESSION).digest().subarray(0,16),b=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b%32]).join('');
const host=SIDE==='host';
RelayRoom.createCode=()=>code;
const until=async(fn,label,ms=45000)=>{
 const end=Date.now()+ms;
 while(Date.now()<end){if(fn())return;await sleep(90);}
 throw Error('Timeout: '+label);
};
const messages=[];let gotVoice=false;
const r=new RelayRoom({name:SIDE},(type,data)=>{if(type==='say')messages.push(data.text);if(type==='error')console.log('Room error',data)});
try {
 await r.open(host?'create':'join',code);
 await until(()=>r.people.length===2,'remote joined',35000);
 console.log('PASS remote room join');
 r.voice.receive=(i,data)=>{if(data.length===720&&data[310]===(host?62:126))gotVoice=true};
 r.local={enabled:true,stop(){}};
 r.send({t:'mic',on:true});
 await until(()=>r.people.every(p=>p.mic),'mic status');
 for(let i=0;i<35;i++){
  r.send({t:'say',text:SIDE+'-ready'});
  const samples=new Uint8Array(720);samples[310]=host?126:62;
  await r.voiceFrame(samples);
  if(gotVoice&&messages.includes((host?'guest':'host')+'-ready')){for(let j=0;j<3;j++){r.send({t:'say',text:SIDE+'-ready'});await r.voiceFrame(samples);await sleep(700);}break;}
  await sleep(1200);
 }
 if(!gotVoice||!messages.includes((host?'guest':'host')+'-ready'))throw Error('No chat/audio packets');
 console.log('PASS encrypted bidirectional chat and audio packets');
 await sleep(2300);
 if(host){r.begin();r.play(Arena.choose(r.state));}
 await until(()=>r.state?.revision>=1,'remote turn');
 console.log('PASS game state synchronized');
 await sleep(2500);
}finally{r.close();}
