// Small public routing test. No user account or real game state.
import { randomUUID } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
const {TEST_SESSION,SIDE}=process.env;
if(!/^[a-f0-9]{32}$/.test(TEST_SESSION)||!['host','guest'].includes(SIDE))throw Error('Missing test side');
const nonce=randomUUID();
let sawPeer=false,ack=false;
const socket=new WebSocket('wss://router.metapage.io/onu-test-'+TEST_SESSION);
socket.onopen=()=>console.log('Relay connected');
socket.onerror=e=>console.error(e.message);
socket.onmessage=({data})=>{
  const {side,challenge,echo}=JSON.parse(data);
  if(side===SIDE) return;
  if(echo===nonce) ack=true;
  if(challenge){
    sawPeer=true;
    socket.send(JSON.stringify({side:SIDE,echo:challenge}));
  }
};
for(let i=0;i<65;i++){
  if(socket.readyState===1)socket.send(JSON.stringify({side:SIDE,challenge:nonce}));
  await sleep(1500);
  if(socket.readyState>1||ack&&sawPeer) break;
}
await sleep(2500);
socket.close();
if(!ack||!sawPeer) throw Error('No relay round trip');
console.log('PASS separate runners exchanged challenge and reply over WSS');
