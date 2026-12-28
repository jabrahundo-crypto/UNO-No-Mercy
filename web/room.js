/* A peer-hosted room. Signaling only exchanges connection information.
   Each client has one reliable ordered data channel and three audio slots
   to the host. The host relays tracks, never a loopback of the listener. */
(function (root) {
  'use strict';
  const broker = 'wss://0.peerjs.com/peerjs';
  // Public defaults documented in https://github.com/peers/peerjs/blob/master/lib/util.ts
  // For a high-volume deployment provision your own TURN with short-lived access.
  const iceServers = [
    {urls:'stun:stun.l.google.com:19302'},
    {urls:['turn:eu-0.turn.peerjs.com:3478','turn:us-0.turn.peerjs.com:3478'],
      username:'peerjs',credential:'peerjsp'}
  ];
  const pool = 'onuph-v1-find-7b28';
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const code = n => Array.from(crypto.getRandomValues(new Uint8Array(n)),v=>alphabet[v%32]).join('');
  const clampText = (s,n) => typeof s === 'string' ? [...s.replace(/[\x00-\x1f\x7f<>\u202a-\u202e\u2066-\u2069]/g,'').trim()].slice(0,n).join('') : '';
  function member(p={}) {
    return {name:clampText(p.name,16)||'Player',avatar:[0,1,2,3].includes(p.avatar)?p.avatar:0,
            bot:false,locked:false,mic:false};
  }
  const routes = seat => [0,1,2,3].filter(k=>k!==seat);
  const deliver = (link, data) => {
    if (link && link.dc?.readyState==='open' && link.dc.bufferedAmount<262144) {
      try { link.dc.send(JSON.stringify(data)); return true; } catch {}
    }
    return false;
  };
  class Room {
    constructor(profile,onEvent) {
      this.profile=member(profile);
      this.emit=onEvent;
      this.people=[];
      this.links=new Map();
      this.inputs=new Map();
      this.muted=new Set();
      this.audio=new Map();
      this.seat=0;
      this.speaker=true;
      this.epoch=0;
      this.countdown=0;
      this.micSeq=0;
    }
    fail(reason) {
      if (this.closed) return;
      this.close();
      this.emit('error',reason);
    }
    async open(mode, invite) {
      this.quick=mode==='quick';
      this.code=this.quick?'':mode==='create'?code(8):invite;
      this.target=this.quick?pool:'onuph-v1-'+this.code;
      try {
        this.host=mode!=='join';
        if(this.host) {
          const acquired=await this.register(this.target);
          if (this.closed) return;
          if (!acquired && !this.quick) return this.fail('এই কোডটি ব্যস্ত। আবার রুম তৈরি করুন।');
          this.host=acquired;
        }
        if (this.host) {
          this.people=[this.profile];
          this.broadcast();
        } else {
          this.seat=-1;
          if (!await this.register('onuph-user-'+code(16))) return this.fail('আবার চেষ্টা করুন।');
          if (this.closed) return;
          const link=this.link(this.target,'dc_'+code(14));
          for(let i=0;i<3;i++) link.pc.addTransceiver('audio',{direction:i?'recvonly':'sendrecv'});
          this.channel(link,link.pc.createDataChannel('onu-1'));
          await link.pc.setLocalDescription(await link.pc.createOffer());
          this.signal(link,'OFFER',{sdp:link.pc.localDescription,label:'onu-1',serialization:'json',reliable:true});
          this.publishIce(link);
        }
      } catch { this.fail('অনলাইন সংযোগ হয়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।'); }
    }
    register(id) {
      return new Promise((resolve,reject)=>{
        const ws=new WebSocket(broker+'?key=peerjs&id='+id+'&token='+code(24));
        this.socket=ws;
        let ready=false;
        const timeout=setTimeout(()=>{ws.close(); reject();},12000);
        ws.onmessage=e=>{
          let m;
          try {m=JSON.parse(e.data);} catch {return;}
          if(ws!==this.socket || this.closed) return;
          if(m.type==='OPEN') {
            clearTimeout(timeout);
            ready=true;
            this.beat=setInterval(()=>{if(ws.readyState===1) ws.send('{"type":"HEARTBEAT"}');},5000);
            return resolve(true);
          }
          if(m.type==='ID-TAKEN') {
            clearTimeout(timeout); this.socket=null; ws.close(); return resolve(false);
          }
          if(m.type==='ERROR') {clearTimeout(timeout); ws.close();return reject();}
          if(ready) this.receive(m).catch(()=>this.drop(this.links.get(m.src)));
        };
        ws.onclose=()=>{
          clearTimeout(timeout);
          if(!ready) reject();
          if(this.socket===ws && ready && !this.state && !this.closed)
            this.fail('রুমের সংযোগ বন্ধ হয়েছে। আবার চেষ্টা করুন।');
        };
      });
    }
    detach() {
      clearInterval(this.beat);
      const ws=this.socket;
      this.socket=null;
      if(ws) ws.close();
    }
    signal(l,type,payload) {
      if(this.socket?.readyState===1)
        this.socket.send(JSON.stringify({type,dst:l.id,payload:{type:'data',connectionId:l.cid,...payload}}));
    }
    publishIce(link) {
      link.sent=true;
      for(const candidate of link.ice) this.signal(link,'CANDIDATE',{candidate});
      link.ice=[];
    }
    async receive(m) {
      if(this.closed || this.state) return;
      const p=m.payload||{};
      let l=this.links.get(m.src);
      if (m.type==='EXPIRE' && !this.host && !this.people.length)
        return this.fail('রুম পাওয়া যায়নি। কোডটি মিলিয়ে দেখুন।');
      if(m.type==='OFFER' && this.host && !l && /^onuph-user-[A-Z2-9]{16}$/.test(m.src)
         && this.links.size<3 && p.label==='onu-1' && p.sdp?.type==='offer') {
        l=this.link(m.src,p.connectionId);
        l.pc.ondatachannel=e=>this.channel(l,e.channel);
        await l.pc.setRemoteDescription(p.sdp);
        const trans=l.pc.getTransceivers();
        if(trans.length!==3 || trans.some(t=>t.receiver.track.kind!=='audio')) return this.drop(l);
        trans.forEach((t,i)=>t.direction=i?'sendonly':'sendrecv');
        await l.pc.setLocalDescription(await l.pc.createAnswer());
        this.signal(l,'ANSWER',{sdp:l.pc.localDescription});
        this.publishIce(l);
      } else if(!l || l.cid!==p.connectionId) return;
      else if(m.type==='ANSWER' && !this.host && p.sdp?.type==='answer')
        await l.pc.setRemoteDescription(p.sdp);
      else if(m.type==='CANDIDATE' && p.candidate) l.waiting.push(p.candidate);
      if(l.pc.remoteDescription) {
        for(const c of l.waiting.splice(0)) await l.pc.addIceCandidate(c).catch(()=>{});
      }
    }
    link(id,cid) {
      const pc=new RTCPeerConnection({iceServers,bundlePolicy:'max-bundle'});
      const l={pc,id,cid,waiting:[],ice:[],slot:-1};
      this.links.set(id,l);
      l.timeout=setTimeout(()=>this.drop(l),20000);
      pc.onicecandidate=e=>{
        if(!e.candidate) return;
        if(!l.sent) l.ice.push(e.candidate);
        else this.signal(l,'CANDIDATE',{candidate:e.candidate});
      };
      pc.onconnectionstatechange=()=>{
        clearTimeout(l.delay);
        if(pc.connectionState==='failed') this.drop(l);
        if(pc.connectionState==='disconnected') l.delay=setTimeout(()=>this.drop(l),14000);
      };
      return l;
    }
    channel(l,dc) {
      if(l.dc || dc.label!=='onu-1') {dc.close(); return;}
      l.dc=dc;
      dc.onopen=()=>{ if(!this.host) deliver(l,{t:'hello',user:this.profile}); };
      dc.onclose=()=>this.drop(l);
      dc.onmessage=e=>{
        if(this.closed || l.dead || typeof e.data!=='string' || e.data.length>18000) return;
        try {
          const m=JSON.parse(e.data);
          if(!m || typeof m!=='object') return;
          if(this.host) this.command(l,m);
          else this.update(l,m);
        } catch { this.drop(l); }
      };
    }
    command(l,m) {
      if(l && l.slot<0) {
        if(m.t!=='hello' || this.state || this.people.length>=4) return this.drop(l);
        clearTimeout(l.timeout);
        l.slot=this.people.length;
        this.people.push(member(m.user));
        if(this.quick && !this.countdown) {
          this.countdown=Date.now()+8000;
          this.auto=setTimeout(()=>this.begin(),8000);
        }
        this.broadcast();
        if(this.quick && this.people.length===4) this.begin();
        return;
      }
      const i=l?l.slot:0;
      const p=this.people[i];
      if(!p || p.bot) return;
      if(m.t==='act' && this.state && m.epoch===this.epoch && Arena.act(this.state,i,m.a)) this.broadcast();
      if(m.t==='say' && this.state) {
        if(l && Date.now()-l.lastChat<500) return;
        if(l) l.lastChat=Date.now();
        const msg={t:'say',i,text:clampText(m.text,160)};
        if(!msg.text) return;
        this.links.forEach(client=>deliver(client,msg));
        this.emit('say',msg);
      }
      if(m.t==='mic' && this.state && this.state.winner<0 && !p.locked && p.mic!==!!m.on) {
        p.mic=!!m.on;
        this.broadcast();
      }
    }
    send(m) {
      if(this.host) this.command(null,m);
      else if(!deliver(this.links.get(this.target),m)) this.fail('হোস্টের সাথে সংযোগ নেই।');
    }
    update(l,m) {
      if(m.t==='say' && this.state && Number.isInteger(m.i) && this.people[m.i]) {
        this.emit('say',{i:m.i,text:clampText(m.text,160)}); return;
      }
      if(m.t!=='sync' || !Array.isArray(m.people) || m.people.length>4 || ![1,2,3].includes(m.seat)) return;
      if (m.seat>=m.people.length || !Number.isSafeInteger(m.epoch) ||
          (this.state && !m.state) || (m.state && !Arena.validView(m.state,m.seat,m.people.length))) {
        return this.fail('ম্যাচের তথ্য মেলেনি। একই ভার্সন দিয়ে আবার খেলুন।');
      }
      clearTimeout(l.timeout);
      const first=!this.state, changed=this.epoch!==m.epoch;
      this.people=m.people.map(p=>({...member(p),mic:!!p.mic,bot:!!p.bot,locked:!!p.locked}));
      this.seat=m.seat;
      this.epoch=m.epoch;
      this.state=m.state;
      this.countdown=m.wait?Date.now()+m.wait:0;
      if(this.state && first) this.detach();
      if(changed || this.people[this.seat]?.locked || this.state?.winner>=0) this.silence();
      this.mix();
      this.emit('sync');
    }
    broadcast() {
      if(this.closed) return;
      const done=this.state?.winner>=0;
      if(done) {
        this.silence();
        this.people.forEach(p=>p.mic=false);
      }
      this.links.forEach(l=>{
        if(l.slot>=1) deliver(l,{t:'sync',people:this.people,seat:l.slot,
          epoch:this.epoch,wait:Math.max(0,this.countdown-Date.now()),
          state:this.state?Arena.view(this.state,l.slot):null});
      });
      this.mix();
      this.emit('sync');
      clearTimeout(this.ai);
      if(this.state && !done && this.people[this.state.turn].bot)
        this.ai=setTimeout(()=>{
          const s=this.state;
          if(Arena.act(s,s.turn,Arena.choose(s))) this.broadcast();
        },800);
    }
    begin() {
      if(!this.host || this.closed || this.people.length<2 || this.state?.winner<0) return;
      clearTimeout(this.auto);
      this.countdown=0;
      this.detach();
      this.state=Arena.start(this.people.length);
      this.epoch++;
      this.people.forEach(p=>p.mic=false);
      this.silence();
      for(const l of this.links.values()) if(l.slot<0) this.drop(l);
      this.broadcast();
    }
    play(a) {this.send({t:'act',epoch:this.epoch,a});}
    lock(i) {
      if(!this.host || i===0 || !this.people[i] || this.people[i].bot) return;
      const p=this.people[i];
      p.locked=!p.locked;
      p.mic=false;
      this.broadcast();
    }
    mute(i) {
      if(this.muted.has(i)) this.muted.delete(i);
      else this.muted.add(i);
      this.mix();
    }
    listen(on) {this.speaker=on;this.mix();}
    async microphone(on) {
      if(!this.state || this.state.winner>=0 || this.people[this.seat].locked || this.closed) return;
      if(!on) {this.silence();this.send({t:'mic',on:false});this.mix();return;}
      const seq=++this.micSeq;
      try {
        if(!navigator.mediaDevices?.getUserMedia) throw Error();
        const stream=await navigator.mediaDevices.getUserMedia({
          audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false
        });
        if(this.closed || seq!==this.micSeq || document.hidden || this.people[this.seat].locked) {
          stream.getTracks().forEach(t=>t.stop());return;
        }
        this.local=stream.getAudioTracks()[0];
        this.local.onended=()=>this.microphone(false);
        this.send({t:'mic',on:true});
        this.mix();
      } catch {if(!this.closed) this.emit('notice','মাইক চালু হয়নি। মাইক্রোফোনের অনুমতি দেখুন।');}
    }
    silence() {
      this.micSeq++;
      if(this.local) {this.local.stop();this.local=null;}
    }
    mix() {
      if(!this.state || this.closed) return;
      const active=this.state.winner<0;
      const tracks=new Map();
      const enabled=i=>active && this.people[i]?.mic && !this.people[i].locked && !this.people[i].bot;
      if(enabled(this.seat) && this.local) tracks.set(this.seat,this.local);
      const swap=(sender,track)=>{
        if(sender && sender.track!==(track||null)) sender.replaceTrack(track||null).catch(()=>{
          if(!this.closed) this.emit('notice','অডিও সংযোগে সমস্যা হয়েছে।');
        });
      };
      for(const l of this.links.values()) {
        const tr=l.pc.getTransceivers();
        if(this.host) {
          if(enabled(l.slot)) tracks.set(l.slot,tr[0]?.receiver.track);
        } else {
          routes(this.seat).forEach((k,j)=>{if(enabled(k)) tracks.set(k,tr[j]?.receiver.track);});
          swap(tr[0]?.sender,tracks.get(this.seat));
        }
      }
      if(this.host) this.links.forEach(l=>{
        if(l.slot<1) return;
        const tr=l.pc.getTransceivers();
        routes(l.slot).forEach((k,j)=>swap(tr[j]?.sender,tracks.get(k)));
      });
      this.inputs=tracks;
      for(let k=0;k<4;k++) {
        const track=tracks.get(k);
        if(k===this.seat) continue;
        let a=this.audio.get(k);
        if(!a && track) { a=new Audio(); a.autoplay=true; this.audio.set(k,a); }
        if(!a) continue;
        if(!track) {a.pause(); a.srcObject=null;continue;}
        a.muted=!this.speaker || this.muted.has(k);
        if(a.srcObject?.getTracks()[0]!==track) a.srcObject=new MediaStream([track]);
        if(a.paused) a.play().catch(()=>{});
      }
    }
    drop(l) {
      if(!l || l.dead) return;
      l.dead=true;
      clearTimeout(l.timeout);clearTimeout(l.delay);
      this.links.delete(l.id);
      l.dc?.close();l.pc.close();
      if(this.closed) return;
      if(!this.host) return this.fail(this.state?'হোস্টের সংযোগ শেষ হয়েছে।':'রুমে ঢোকা যায়নি। কোড বা নেটওয়ার্ক দেখুন।');
      if(l.slot<1) return;
      if(this.state) {
        const p=this.people[l.slot];
        p.bot=true; p.mic=false;
        this.emit('notice',p.name+' চলে গেছেন। এখন AI খেলবে।');
      } else {
        this.people.splice(l.slot,1);
        this.links.forEach(x=>{if(x.slot>l.slot) x.slot--;});
        if(this.people.length===1) {clearTimeout(this.auto);this.countdown=0;}
      }
      this.broadcast();
    }
    close() {
      if(this.closed) return;
      this.closed=true;
      this.detach();this.silence();
      clearTimeout(this.ai); clearTimeout(this.auto);
      this.links.forEach(l=>this.drop(l));
      this.audio.forEach(a=>{a.pause();a.srcObject=null;});
      this.audio.clear();this.inputs.clear();
    }
  }
  root.Room=Room;
})(globalThis);
