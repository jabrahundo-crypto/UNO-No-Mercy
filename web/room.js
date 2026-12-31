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
  const pool = 'onuph-v2-find-7b28';
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const code = n => Array.from(crypto.getRandomValues(new Uint8Array(n)),v=>alphabet[v%32]).join('');
  const clampText = (s,n) => typeof s === 'string' ? [...s.replace(/[\x00-\x1f\x7f<>\u202a-\u202e\u2066-\u2069]/g,'').trim()].slice(0,n).join('') : '';
  function member(p={}) {
    return {name:clampText(p.name,16)||'Player',avatar:Number.isInteger(p.avatar)&&p.avatar>=0&&p.avatar<9?p.avatar:0,
            bot:false,locked:false,mic:false};
  }
  const routes = (seat,lead) => [lead,...[0,1,2,3].filter(k=>k!==lead && k!==seat)];
  const isSecret=value=>typeof value==='string' && /^[A-Z2-9]{28}$/.test(value);
  const rejoinWindow=25000;
  // WebRTC guarantees delivery after send succeeds. Until then retain the
  // latest state for each turn stream and keep control messages in order.
  function flush(l) {
    clearTimeout(l.retry);
    if(l.dead || !l.queue?.length) return;
    while(l.queue.length && l.dc.readyState==='open' && l.dc.bufferedAmount<262144) {
      try { l.dc.send(l.queue[0].data); }
      catch { break; }
      l.queue.shift();
    }
    if(!l.queue.length) {l.since=0;return;}
    if(!l.since) l.since=Date.now();
    if(Date.now()-l.since>10000 || l.queue.length>80) {
      l.retry=setTimeout(()=>l.onStall?.(),0);
    } else l.retry=setTimeout(()=>flush(l),220);
  }
  function deliver(l,msg) {
    if(!l || l.dead || l.dc?.readyState!=='open') return false;
    if(!l.queue) l.queue=[];
    const last=l.queue[l.queue.length-1];
    const key=msg.t==='sync'?'sync:'+msg.epoch:null;
    const data=JSON.stringify(msg);
    if(key && last?.key===key) last.data=data;
    else l.queue.push({key,data});
    flush(l);
    return true;
  }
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
      this.lead=0;
      this.tickets=[];
      this.grace=new Map();
      this.recovering=false;
      this.departing=false;
    }
    fail(reason) {
      if (this.closed) return;
      this.close();
      this.emit('error',reason);
    }
    async open(mode, invite) {
      this.quick=mode==='quick';
      this.code=this.quick?'':mode==='create'?code(8):invite;
      this.target=this.quick?pool:'onuph-v2-'+this.code;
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
          await this.dial();
        }
      } catch { this.fail('অনলাইন সংযোগ হয়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।'); }
    }
    async dial() {
      if(!await this.register('onuph-user-'+code(16))) throw Error('Address busy');
      if(this.closed) return;
      const link=this.link(this.target,'dc_'+code(14));
      for(let i=0;i<3;i++) link.pc.addTransceiver('audio',{direction:i?'recvonly':'sendrecv'});
      this.channel(link,link.pc.createDataChannel('onu-2'));
      await link.pc.setLocalDescription(await link.pc.createOffer());
      if(link.dead || this.closed) return;
      this.signal(link,'OFFER',{sdp:link.pc.localDescription,label:'onu-2',serialization:'json',reliable:true});
      this.publishIce(link);
    }
    // A separately generated address is shared only after admission. The public
    // lobby ID can be reused for the next Quick Match, never for a seat restore.
    async listenForReturns() {
      if(this.closed || !this.host || !this.address || this.departing) return;
      clearTimeout(this.brokerRetry);
      this.detach();
      try {
        if(await this.register(this.address)) return;
      } catch {}
      if(!this.closed && !this.departing)
        this.brokerRetry=setTimeout(()=>this.listenForReturns(),2500);
    }
    reconnect(reason) {
      if(this.closed || this.host || this.departing) return;
      if(!this.ticket || !this.address || !this.state || this.state.winner>=0) {
        this.fail(reason || 'হোস্টের সংযোগ শেষ হয়েছে।');return;
      }
      if(!this.recovering) {
        this.recovering=true;
        this.until=Date.now()+90000;
        this.silence();
        this.audio.forEach(a=>{a.pause();a.srcObject=null;});
        this.inputs.clear();
        this.emit('sync');
        this.emit('notice','সংযোগ ফিরিয়ে আনা হচ্ছে। মাইক বন্ধ রাখা হয়েছে।');
      }
      this.detach();
      clearTimeout(this.redial);
      if(Date.now()>this.until) return this.fail('ম্যাচে ফেরা যায়নি। হোস্টের সংযোগ যাচাই করুন।');
      this.target=this.address;
      this.redial=setTimeout(async()=>{
        if(this.closed || this.host || !this.recovering || this.links.size) return;
        if(Date.now()>this.until) return this.reconnect();
        try {await this.dial();}
        catch {
          if(this.closed || !this.recovering) return;
          const l=this.links.get(this.target);
          if(l) this.drop(l); else this.reconnect();
        }
      },900+Math.random()*350);
    }
    // A request/response heartbeat also repairs any missed revision without
    // relying on another player toggling the mic or making a move.
    heartbeat() {
      clearInterval(this.pulse);
      this.pulse=setInterval(()=>{
        if(this.closed || this.host || this.recovering || !this.state || this.state.winner>=0) return;
        const link=this.links.get(this.target);
        if(link && !document.hidden && Date.now()-link.lastReply>25000) return this.drop(link);
        this.send({t:'poll',epoch:this.epoch,rev:this.state.revision});
      },5000);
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
          if(this.socket!==ws || !ready || this.closed) return;
          if(!this.state) return this.fail('রুমের সংযোগ বন্ধ হয়েছে। আবার চেষ্টা করুন।');
          if(this.host && !this.departing) {
            clearTimeout(this.brokerRetry);
            this.brokerRetry=setTimeout(()=>this.listenForReturns(),1400);
          }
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
      if(this.closed || this.departing) return;
      const p=m.payload||{};
      let l=this.links.get(m.src);
      if(m.type==='EXPIRE' && this.recovering) return this.drop(this.links.get(this.target));
      if (m.type==='EXPIRE' && !this.host && !this.people.length)
        return this.fail('রুম পাওয়া যায়নি। কোডটি মিলিয়ে দেখুন।');
      if(m.type==='OFFER' && this.host && !l && /^onuph-user-[A-Z2-9]{16}$/.test(m.src)
         && this.links.size<(this.state?6:3) && p.label==='onu-2' && p.sdp?.type==='offer') {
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
      l.timeout=setTimeout(()=>this.drop(l),this.recovering?8000:20000);
      pc.onicecandidate=e=>{
        if(!e.candidate) return;
        if(!l.sent) l.ice.push(e.candidate);
        else this.signal(l,'CANDIDATE',{candidate:e.candidate});
      };
      pc.onconnectionstatechange=()=>{
        if(l.dead) return;
        clearTimeout(l.delay);
        if(pc.connectionState==='failed') this.drop(l);
        if(pc.connectionState==='disconnected') l.delay=setTimeout(()=>this.drop(l),5000);
      };
      return l;
    }
    channel(l,dc) {
      if(l.dc || dc.label!=='onu-2') {dc.close(); return;}
      l.dc=dc;
      dc.bufferedAmountLowThreshold=65536;
      dc.onbufferedamountlow=()=>flush(l);
      l.onStall=()=>this.drop(l);
      dc.onopen=()=>{ if(!this.host) deliver(l,{t:'hello',user:this.profile,ticket:this.ticket}); };
      dc.onclose=()=>this.drop(l);
      dc.onmessage=e=>{
        if(this.closed || l.dead || typeof e.data!=='string' || e.data.length>18000) return;
        try {
          const m=JSON.parse(e.data);
          if(!m || typeof m!=='object') return;
          l.lastReply=Date.now();
          if(this.host) this.command(l,m);
          else this.update(l,m);
        } catch { this.drop(l); }
      };
    }
    command(l,m) {
      if(this.departing) {
        if(m.t==='handoff-ok' && l===this.successor) this.finishExit?.();
        return;
      }
      if(l && l.slot<0) {
        if(m.t!=='hello') return this.drop(l);
        if(this.state) {
          const k=isSecret(m.ticket)?this.tickets.indexOf(m.ticket):-1;
          if(k<0 || k===this.seat || !this.people[k]) return this.drop(l);
          clearTimeout(l.timeout);
          for(const prev of this.links.values()) if(prev!==l && prev.slot===k) this.retire(prev);
          this.clearGrace(k);
          l.slot=k;
          Object.assign(this.people[k],{away:false,bot:false,mic:false});
          this.broadcast();
          return;
        }
        if(this.people.length>=(this.relay?Arena.MAX_TABLE_SEATS:4) || m.ticket) return this.drop(l);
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
      const i=l?l.slot:this.seat;
      const p=this.people[i];
      if(!p || p.bot) return;
      if(m.t==='poll' && l && this.state) {
        if(m.epoch!==this.epoch || m.rev!==this.state.revision) this.snapshot(l);
        else deliver(l,{t:'pong'});
        return;
      }
      if(m.t==='leave' && l) {
        this.tickets[i]=null;
        this.drop(l,true);return;
      }
      if(m.t==='act' && this.state) {
        if(m.epoch===this.epoch && Arena.act(this.state,i,m.a)) this.broadcast();
        else if(l) this.snapshot(l);
      }
      if(m.t==='say' && (this.state||this.relay)) {
        if(l && Date.now()-l.lastChat<500) return;
        if(l) l.lastChat=Date.now();
        const msg={t:'say',i,text:clampText(m.text,160)};
        if(!msg.text) return;
        this.links.forEach(client=>{if(client.slot>=0) deliver(client,msg);});
        this.emit('say',msg);
      }
      if(m.t==='mic' && (this.state?this.state.winner<0:this.relay) && !p.locked && p.mic!==!!m.on) {
        p.mic=!!m.on;
        this.broadcast();
      }
    }
    send(m) {
      if(this.closed || this.recovering || this.departing) return false;
      if(this.host) this.command(null,m);
      else {
        const link=this.links.get(this.target);
        if(!deliver(link,m)) {
          if(link) this.drop(link);else this.reconnect();
          return false;
        }
      }
      return true;
    }
    update(l,m) {
      if(m.t==='pong') return;
      if(m.t==='handoff') return this.adopt(l,m);
      if(m.t==='audio-failed') {this.micFailure();return;}
      if(m.t==='say' && (this.state||this.relay) && Number.isInteger(m.i) && this.people[m.i]) {
        this.emit('say',{i:m.i,text:clampText(m.text,160)}); return;
      }
      if(m.t!=='sync' || !Array.isArray(m.people) || m.people.length>(this.relay?Arena.MAX_TABLE_SEATS:4) || !Number.isInteger(m.seat) || m.seat<0) return;
      if (m.seat>=m.people.length || !Number.isSafeInteger(m.epoch) ||
          !Number.isInteger(m.lead) || m.lead<0 || m.lead>=m.people.length || m.lead===m.seat ||
          (m.state && (!isSecret(m.ticket) || !/^onuph-live-[A-Z2-9]{28}$/.test(m.address))) ||
          (this.state && !m.state) || (m.state && !Arena.validView(m.state,m.seat,m.people.length))) {
        return this.fail('ম্যাচের তথ্য মেলেনি। একই ভার্সন দিয়ে আবার খেলুন।');
      }
      clearTimeout(l.timeout);
      const first=!this.state, changed=this.epoch!==m.epoch, resumed=this.recovering;
      this.lead=m.lead;
      if(m.state) {
        this.address=m.address;this.ticket=m.ticket;this.recovering=false;
        clearTimeout(this.redial);
        l.lastReply=Date.now();
      }
      this.people=m.people.map(p=>({...member(p),mic:!!p.mic,bot:!!p.bot,away:!!p.away,locked:!!p.locked}));
      this.seat=m.seat;
      this.epoch=m.epoch;
      this.state=m.state;
      this.countdown=m.wait?Date.now()+m.wait:0;
      if(this.state && (first || resumed)) {
        this.detach();this.heartbeat();
        if(resumed) this.emit('notice','সংযোগ ফিরেছে। আবার কথা বলতে মাইক চালু করুন।');
      }
      if((changed && !(this.relay&&first)) || this.people[this.seat]?.locked || this.state?.winner>=0) this.silence();
      this.mix();
      this.emit('sync');
    }
    snapshot(l) {
      if(l.slot<0 || l.dead) return;
      if(!deliver(l,{t:'sync',people:this.people,seat:l.slot,lead:this.seat,ticket:this.tickets[l.slot],
          address:this.address,epoch:this.epoch,wait:Math.max(0,this.countdown-Date.now()),
          state:this.state?{...Arena.view(this.state,l.slot),passEnabled:true}:null})) {
        setTimeout(()=>this.drop(l),0);
      }
    }
    broadcast() {
      if(this.closed || this.departing) return;
      const done=this.state?.winner>=0;
      if(done) {
        this.silence();
        this.people.forEach(p=>p.mic=false);
      }
      this.links.forEach(l=>this.snapshot(l));
      this.mix();
      this.emit('sync');
      clearTimeout(this.ai);
      if(this.state && !done && !this.recovering && this.people[this.state.turn].bot)
        this.ai=setTimeout(()=>{
          const s=this.state;
          if(!this.closed&&!this.recovering&&!this.departing&&s.winner<0&&this.people[s.turn].bot&&Arena.act(s,s.turn,Arena.choose(s))) this.broadcast();
        },800);
    }
    begin() {
      if(!this.host || this.closed || this.people.length<2 || this.state?.winner<0) return;
      clearTimeout(this.auto);
      this.countdown=0;
      if(!this.address) {
        this.address='onuph-live-'+code(28);
        this.tickets=this.people.map((p,i)=>i===this.seat?null:code(28));
        this.listenForReturns();
      }
      const keepVoice=this.relay&&!this.state;
      this.state=Arena.startTable(this.people.length,Math.random,!this.relay);
      if(this.relay)this.state.swaps=this.swaps!==false;
      this.epoch++;
      if(!keepVoice){this.people.forEach(p=>p.mic=false);this.silence();}
      for(const l of this.links.values()) if(l.slot<0) this.drop(l);
      this.broadcast();
    }
    play(a) {this.send({t:'act',epoch:this.epoch,a});}
    lock(i) {
      if(!this.host || i===this.seat || !this.people[i] || this.people[i].bot) return;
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
      if(!this.state || this.state.winner>=0 || this.closed || this.departing || this.recovering) return;
      if(!on) {this.silence();this.send({t:'mic',on:false});this.mix();return;}
      if(this.local || this.starting || this.people[this.seat].locked || document.hidden) return;
      const seq=++this.micSeq;
      this.starting=true;
      try {
        const stream=await navigator.mediaDevices.getUserMedia({
          audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false
        });
        const stale=()=>seq!==this.micSeq || this.closed || document.hidden || this.people[this.seat].locked;
        if(stale()){stream.getTracks().forEach(t=>t.stop());return;}
        const track=this.staging=stream.getAudioTracks()[0];
        if(!track) throw Error();
        // Do not transmit (or advertise an active mic) until every live uplink accepts the track.
        track.enabled=false;
        track.onended=()=>{if(seq===this.micSeq)this.microphone(false);};
        await Promise.all([...this.links.values()].filter(l=>!this.host || l.slot>=0)
          .map(l=>l.pc.getTransceivers()[0].sender.replaceTrack(track)));
        if(stale() || track.readyState==='ended') {track.stop();this.mix();return;}
        this.local=track;this.staging=null;
        track.enabled=true;
        if(!this.send({t:'mic',on:true})) this.silence();
        this.mix();
      } catch {
        if(seq===this.micSeq) this.micFailure();
      } finally {
        if(seq===this.micSeq) {
          this.starting=false;
          if(this.staging){this.staging.stop();this.staging=null;this.mix();}
        }
      }
    }
    micFailure() {
      if(this.closed) return;
      this.silence();
      this.send({t:'mic',on:false});
      this.mix();
      this.emit('sync');
      this.emit('notice','মাইক চালু হয়নি। অনুমতি ও সংযোগ দেখে আবার চেষ্টা করুন।');
    }
    silence() {
      this.micSeq++;this.starting=false;
      for(const key of ['local','staging']) {
        if(this[key]) {this[key].onended=null;this[key].stop();this[key]=null;}
      }
    }
    mix() {
      if(!this.state || this.closed || this.recovering || this.departing) return;
      const active=this.state.winner<0;
      const tracks=new Map();
      const enabled=i=>active && this.people[i]?.mic && !this.people[i].locked && !this.people[i].bot;
      if(this.local && active) tracks.set(this.seat,this.local);
      const swap=(l,sender,k)=>{
        const track=tracks.get(k)||null;
        if(!sender || sender.track===track || (k===this.seat && this.staging)) return;
        sender.replaceTrack(track).catch(()=>{
          if(this.closed || l.dead || this.departing) return;
          if(!track) {this.drop(l);return;}
          if(this.inputs.get(k)!==track) return;
          if(k===this.seat) {this.micFailure();return;}
          if(this.host && enabled(k)) {
            this.people[k].mic=false;
            this.links.forEach(source=>{if(source.slot===k)deliver(source,{t:'audio-failed'});});
            this.broadcast();
          }
        });
      };
      for(const l of this.links.values()) {
        const tr=l.pc.getTransceivers();
        if(this.host) {
          if(enabled(l.slot)) tracks.set(l.slot,tr[0]?.receiver.track);
        } else {
          routes(this.seat,this.lead).forEach((k,j)=>{if(enabled(k)) tracks.set(k,tr[j]?.receiver.track);});
          swap(l,tr[0]?.sender,this.seat);
        }
      }
      if(this.host) this.links.forEach(l=>{
        if(l.slot<0) return;
        const tr=l.pc.getTransceivers();
        routes(l.slot,this.seat).forEach((k,j)=>swap(l,tr[j]?.sender,k));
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
    clearGrace(i) {
      clearTimeout(this.grace.get(i));
      this.grace.delete(i);
    }
    away(i) {
      const p=this.people[i];
      this.clearGrace(i);
      p.away=true;p.mic=false;
      this.grace.set(i,setTimeout(()=>{
        this.grace.delete(i);
        if(this.closed || !p.away) return;
        p.away=false;p.bot=true;
        this.broadcast();
      },rejoinWindow));
    }
    retire(l) {
      if(!l || l.dead) return;
      l.dead=true;
      clearTimeout(l.timeout);clearTimeout(l.delay);clearTimeout(l.retry);
      this.links.delete(l.id);
      l.dc?.close();l.pc.close();
    }
    drop(l,permanent=false) {
      if(!l || l.dead) return;
      this.retire(l);
      if(this.closed || this.departing) return;
      if(!this.host) return this.reconnect(this.state?'হোস্টের সংযোগ শেষ হয়েছে।':'রুমে ঢোকা যায়নি। কোড বা নেটওয়ার্ক দেখুন।');
      if(l.slot<0) return;
      if(this.state) {
        const p=this.people[l.slot];
        if(permanent || !this.tickets[l.slot] || this.state.winner>=0) {
          this.tickets[l.slot]=null;
          this.clearGrace(l.slot);
          p.bot=true;p.mic=false;p.away=false;
          this.emit('notice',p.name+' চলে গেছেন। এখন AI খেলবে।');
        } else {
          this.away(l.slot);
          this.emit('notice',p.name+' আবার সংযোগের চেষ্টা করছেন।');
        }
      } else {
        this.people.splice(l.slot,1);
        this.links.forEach(x=>{if(x.slot>l.slot) x.slot--;});
        if(this.people.length===1) {clearTimeout(this.auto);this.countdown=0;}
      }
      this.broadcast();
    }
    // Only the elected successor receives the full deck, once the old host
    // freezes play. All other seats retain just their own private snapshots.
    adopt(l,m) {
      if(l.dead || this.host || this.recovering || !this.state || this.state.winner>=0 ||
        this.links.get(this.target)!==l || this.epoch!==m.epoch ||
        !Array.isArray(m.tickets) || m.tickets.length!==this.people.length ||
        m.tickets[this.seat]!==this.ticket || !m.tickets.every(x=>x===null||isSecret(x)) ||
        !Arena.validState(m.state,this.people.length) || m.state.revision!==this.state.revision ||
        m.state.winner>=0 || !deliver(l,{t:'handoff-ok'})) return;
      this.silence();clearInterval(this.pulse);
      this.links.delete(l.id);
      l.dead=true;
      clearTimeout(l.delay);clearTimeout(l.timeout);clearTimeout(l.retry);
      setTimeout(()=>{l.dc.close();l.pc.close();},1200);
      this.host=true;this.lead=this.seat;
      this.state=m.state;this.tickets=m.tickets;this.tickets[this.seat]=null;
      this.people.forEach((p,k)=>{
        p.mic=false;
        if(k===this.seat) p.locked=false;
        else if(!this.tickets[k]) Object.assign(p,{bot:true,away:false});
        else if(!p.bot) this.away(k);
      });
      this.listenForReturns();
      this.broadcast();
      this.emit('notice','এখন আপনি হোস্ট। মাইক আবার চালু করতে পারবেন।');
    }
    async depart() {
      if(this.closed || this.departing) return;
      if(!this.host || !this.state || this.state.winner>=0) {
        if(!this.host && !this.recovering && this.state) {
          this.silence();this.send({t:'leave'});
          await new Promise(resolve=>setTimeout(resolve,120));
        }
        this.close();return;
      }
      const live=[...this.links.values()].filter(l=>l.slot>=0 && !l.dead && l.dc?.readyState==='open');
      const l=live.find(x=>!this.state.players[x.slot].out)||live[0];
      if(!l){this.close();return;}
      this.successor=l;this.departing=true;
      clearTimeout(this.ai);clearTimeout(this.brokerRetry);
      this.silence();this.detach();this.emit('sync');
      await new Promise(resolve=>{
        this.finishExit=resolve;
        this.exitTimer=setTimeout(resolve,5500);
        if(!deliver(l,{t:'handoff',epoch:this.epoch,state:this.state,tickets:this.tickets})) resolve();
      });
      this.close();
    }
    close() {
      if(this.closed) return;
      this.closed=true;
      this.detach();this.silence();
      clearInterval(this.pulse);clearTimeout(this.redial);clearTimeout(this.brokerRetry);
      clearTimeout(this.exitTimer);this.finishExit?.();
      this.grace.forEach(id=>clearTimeout(id));this.grace.clear();
      clearTimeout(this.ai); clearTimeout(this.auto);
      this.links.forEach(l=>this.retire(l));
      this.audio.forEach(a=>{a.pause();a.srcObject=null;});
      this.audio.clear();this.inputs.clear();
    }
  }
  root.Room=Room;
})(globalThis);
