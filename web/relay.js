// Private tables use one outbound HTTPS-port websocket per device. The router
// only broadcasts envelopes. Each seat's snapshots have a separate host key.
(function(root){
  'use strict';
  const endpoint='wss://router.metapage.io/onu-room-v4-';
  const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const random=n=>crypto.getRandomValues(new Uint8Array(n));
  const token=n=>Array.from(random(n),x=>alphabet[x%32]).join('');
  const encode=x=>btoa(String.fromCharCode(...new Uint8Array(x)));
  const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  const utf8=new TextEncoder(), decoder=new TextDecoder();
  const curve={name:'ECDH',namedCurve:'P-256'};
  const aes={name:'AES-GCM',length:256};
  const validID=s=>typeof s==='string'&&/^[A-Z2-9]{16}$/.test(s);
  const validPub=s=>typeof s==='string' && /^[a-zA-Z0-9+/]{87}=$/.test(s);
  const validTicket=s=>typeof s==='string' && /^[A-Z2-9]{28}$/.test(s);
  const noRoom='রুম পাওয়া যায়নি। সব ফোনে একই আপডেট দিয়ে হোস্টের নতুন রুম কোড মিলিয়ে দেখুন।';
  const lost='রুম সার্ভারে সংযোগ হয়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।';
  const sealParams=(from,to,n,iv)=>({name:'AES-GCM',iv,additionalData:utf8.encode(from+'|'+to+'|'+n)});
  async function pairKey(identity,other,secret){
    const remote=await crypto.subtle.importKey('raw',bytes(other),curve,false,[]);
    const raw=await crypto.subtle.deriveBits({name:'ECDH',public:remote},identity.privateKey,256);
    const input=await crypto.subtle.importKey('raw',raw,'HKDF',false,['deriveKey']);
    return crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:secret,
      info:utf8.encode('ONU table v4 private channel')},input,aes,false,['encrypt','decrypt']);
  }
  class RelayRoom extends Room {
    static createCode(){return token(16);}
    static parseCode(s){
      return String(s).normalize('NFKC').replace(/[০-৯]/g,n=>'০১২৩৪৫৬৭৮৯'.indexOf(n))
        .trim().toUpperCase().replace(/^(?:UNO|ONU)(?: POWER HOUSE)?\s*[:#-]\s*/,'')
        .replace(/[\s\u200b-\u200f\u2060\ufeff‐‑–—-]/g,'');
    }
    constructor(profile,emit,ctx){
      super(profile,emit);
      this.relay=true;this.native=!!root.NativeRoom;this.voice=new RelayVoice(this,ctx);
      this.known=new Map();this.lastSpoke=new Map();this.voiceN=0;
      this.retries=0;
      this.outputChoice='auto';this.outputDevice='system';
    }
    async open(mode,invite){
      this.host=mode==='create';this.quick=false;
      this.code=this.host?RelayRoom.createCode():RelayRoom.parseCode(invite);
      if(!validID(this.code))return this.fail('রুমের ১৬ অক্ষরের কোডটি দিন।');
      if(!crypto.subtle)return this.fail('Android System WebView আপডেট করে আবার চেষ্টা করুন।');
      this.seat=this.host?0:-1;
      this.secret=utf8.encode(this.code);
      this.until=Date.now()+23000;
      if(this.host)this.address='onuph-live-'+token(28);
      try{
        const hash=await crypto.subtle.digest('SHA-256',utf8.encode('ONU-v4/'+this.code));
        this.url=endpoint+Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');
        await this.connectBus();
      }catch{this.fail(lost);}
    }
    async connectBus(){
      if(this.closed||this.departing)return;
      this.cutBus();
      const id=this.id=token(16);
      this.known.clear();
      const identity=await crypto.subtle.generateKey(curve,false,['deriveBits']);
      const pub=encode(await crypto.subtle.exportKey('raw',identity.publicKey));
      if(this.closed||this.id!==id)return;
      this.identity=identity;this.pub=pub;
      const ws=this.bus=this.native?root.NativeRoom.connect(this,this.url):new WebSocket(this.url);
      this.openTimer=setTimeout(()=>{if(ws===this.bus)this.retry(lost);},10500);
      let chain=Promise.resolve();
      ws.onmessage=({data})=>{
        if(ws!==this.bus||typeof data!=='string'||data.length>36000)return;
        let m;
        try {m=JSON.parse(data);} catch{return;}
        if(!m||!validID(m.f)||m.f===this.id)return;
        if(m.to==='voice'){this.hear(m).catch(()=>{});return;}
        chain=chain.then(()=>{if(ws===this.bus&&!this.closed)return this.envelope(m,ws);}).catch(()=>{});
      };
      ws.onpulse=()=>{if(ws===this.bus)this.tick();};
      ws.onclose=()=>{if(ws===this.bus)this.retry(lost);};
      ws.onerror=()=>{if(ws===this.bus)this.retry(lost);};
      ws.onopen=()=>{
        if(ws!==this.bus||this.closed)return;
        clearTimeout(this.openTimer);this.retries=0;
        if(this.native)root.NativeRoom.output(this,this.outputChoice);
        if(this.host){
          if(!this.people.length)this.people=[this.profile];
          const resumed=this.recovering;
          this.recovering=false;this.until=0;
          this.broadcast();
          if(resumed)this.emit('notice','রুমের সংযোগ ফিরেছে।');
        }else this.find();
        this.heartbeat();
      };
    }
    cutBus(){
      clearTimeout(this.openTimer);clearInterval(this.pulse);clearTimeout(this.redial);
      const ws=this.bus;this.bus=null;
      if(ws){ws.onclose=ws.onerror=ws.onmessage=ws.onopen=ws.onpulse=null;ws.close();}
    }
    raw(data){
      if(this.bus?.readyState!==1)return false;
      try {this.bus.send(JSON.stringify(data));return true;}catch{return false;}
    }
    find(){
      this.raw({f:this.id,to:'host',pub:this.pub});
    }
    async envelope(m,ws){
      if(m.to==='host' && this.host && !this.departing && validPub(m.pub)){
        this.raw({f:this.id,to:m.f,pub:this.pub});
        return;
      }
      if(m.to!==this.id)return;
      if(!this.host && validPub(m.pub) && !this.links.size){
        const key=await pairKey(this.identity,m.pub,this.secret);
        if(ws!==this.bus || this.host || this.links.size)return;
        this.target=m.f;
        const l=this.attach(m.f,key);
        l.dc.send(JSON.stringify({t:'hello',user:this.profile,ticket:this.ticket}));
        return;
      }
      if(!Number.isSafeInteger(m.n)||m.n<1||typeof m.data!=='string'||typeof m.iv!=='string')return;
      let l=this.links.get(m.f);
      if(l && m.n<=l.inN)return;
      if(!l && (!this.host||!validPub(m.pub)||m.n!==1||this.departing))return;
      const key=l?l.key:await pairKey(this.identity,m.pub,this.secret);
      const clear=await crypto.subtle.decrypt(sealParams(m.f,this.id,m.n,bytes(m.iv)),key,bytes(m.data));
      if(ws!==this.bus || l?.dead)return;
      const obj=JSON.parse(decoder.decode(clear));
      if(!obj||typeof obj.t!=='string')return;
      if(!l){
        if(obj.t!=='hello'||this.known.has(m.f))return;
        if(this.known.size>256)this.known.delete(this.known.keys().next().value);
        this.known.set(m.f,true);
        l=this.attach(m.f,key);
      }
      l.inN=m.n;l.lastReply=Date.now();
      if(this.host){
        if(obj.t==='hello' && l.slot===-1){
          const k=validTicket(obj.ticket)?this.tickets.indexOf(obj.ticket):-1;
          if(k!==-1 && k!==this.seat && this.people[k]){
            for(const old of this.links.values())if(old!==l&&old.slot===k)this.retire(old);
            this.clearGrace(k);l.slot=k;
            Object.assign(this.people[k],{away:false,bot:false,mic:false});
            this.broadcast();
            return;
          }
          if(this.state || this.people.length>=Arena.MAX_TABLE_SEATS || obj.ticket){
            const why=this.state?'started':obj.ticket?'gone':'full';
            await this.write(l,{t:'rejected',why});
            this.retire(l);return;
          }
        }
        if(obj.t==='poll'&&!this.state){this.write(l,{t:'pong'});return;}
        if(obj.t==='handoff-ok'&&this.departing&&l===this.successor){
          for(const p of this.links.values())if(p!==l)this.write(p,{t:'redirect'});
          await Promise.allSettled([...this.links.values()].map(x=>x.pending));
        }
        this.command(l,obj);
      }else{
        if(obj.t==='rejected')return this.fail(obj.why==='full'?'রুমে ৬ জন হয়ে গেছে।':
          obj.why==='gone'?'এই আসন আর নেই। নতুন কোড নিন।':'ম্যাচ শুরু হয়েছে। পরের ম্যাচের জন্য নতুন রুম খুলুন।');
        if(obj.t==='redirect')return this.retry(lost);
        if(obj.t==='shutdown')return this.fail('হোস্ট রুম বন্ধ করেছেন।');
        if(obj.t==='sync'){
          if(!validTicket(obj.ticket)||!Array.isArray(obj.routes)||obj.routes.length>Arena.MAX_TABLE_SEATS||
             obj.routes[obj.seat]!==this.id||!Array.isArray(obj.people)||obj.routes.length!==obj.people.length)return;
          if(obj.sound!==this.sound){
            const mk=await crypto.subtle.importKey('raw',bytes(obj.sound),aes,false,['encrypt','decrypt']);
            if(ws!==this.bus||l.dead)return;
            this.setSound(obj.sound,Promise.resolve(mk));
          }
          this.ticket=obj.ticket;this.swaps=obj.swaps!==false;
          if(!obj.state){
            // Hosts compact lobby seats on leave. Follow the participant
            // across this change rather than muting the new occupant.
            const earlier=this.routes||[];
            if(earlier.length>obj.routes.length){
              this.muted=new Set([...this.muted].map(i=>earlier[i]?obj.routes.indexOf(earlier[i]):-1).filter(i=>i>=0));
            }
            this.recovering=false;this.until=0;
          }
          this.routes=obj.routes;
        }
        this.update(l,obj);
        if(!this.host&&obj.t==='sync'&&this.people.length){this.until=0;this.joined=true;}
      }
    }
    attach(id,key){
      const r=this;
      const l={id,key,slot:-1,outN:0,inN:0,lastReply:Date.now(),pending:Promise.resolve(),
        pc:{close(){}},dc:{
          readyState:'open',
          get bufferedAmount(){return r.bus?.bufferedAmount||0;},
          send(data){r.write(l,JSON.parse(data));},
          close(){this.readyState='closed';}
        }};
      l.onStall=()=>this.drop(l);
      this.links.set(id,l);
      return l;
    }
    write(l,m){
      if(l.dead||this.closed)return Promise.resolve();
      const f=this.id,to=l.id,n=++l.outN,iv=random(12);
      if(m.t==='sync')Object.assign(m,{sound:this.sound,routes:this.routes,swaps:this.swaps!==false});
      const clear=utf8.encode(JSON.stringify(m));
      const stale=()=>this.closed||f!==this.id||(l.dead&&m.t!=='handoff-ok');
      l.pending=l.pending.then(async()=>{
        if(stale())return;
        const data=await crypto.subtle.encrypt(sealParams(f,to,n,iv),l.key,clear);
        if(stale())return;
        if(!this.raw({f,to,n,iv:encode(iv),data:encode(data),pub:n===1?this.pub:undefined}))this.retry(lost);
      }).catch(()=>{if(!this.closed&&f===this.id)this.retry(lost);});
      return l.pending;
    }
    setSound(s,key){
      this.sound=s;this.soundKey=key;this.lastSpoke.clear();
    }
    broadcast(){
      if(!this.host||this.closed||this.departing)return;
      const ids=this.people.map((_,i)=>i===this.seat?this.id:null);
      this.links.forEach(l=>{if(l.slot>=0)ids[l.slot]=l.id;});
      // Rotate the live audio key whenever a listener joins, leaves or reconnects.
      if(!this.routes||this.routes.join()!==ids.join()){
        this.routes=ids;
        const raw=random(32);
        this.setSound(encode(raw),crypto.subtle.importKey('raw',raw,aes,false,['encrypt','decrypt']));
      }
      if(!this.state)this.tickets=this.people.map((p,k)=>k===this.seat?null:this.tickets[k]||token(28));
      super.broadcast();
    }
    listen(enabled){
      if(enabled && !this.native)this.voice.resume();
      super.listen(enabled);
      if(enabled && this.native)root.NativeRoom.output(this,this.outputChoice);
    }
    listenForReturns(){
      // The session stays on this channel. A new host advertises its own key.
      this.heartbeat();
    }
    heartbeat(){
      clearInterval(this.pulse);
      if(!this.native)this.pulse=setInterval(()=>this.tick(),2200);
    }
    tick(){
      if(this.closed||this.departing||this.bus?.readyState!==1)return;
      const now=Date.now();
      if(this.host){
        if(!this.links.size)this.raw({f:this.id,to:'keepalive'});
        for(const l of this.links.values()){
          if(l.slot>=0&&now-l.lastReply>22000&&(!document.hidden||this.native))this.drop(l);
        }
        return;
      }
      const link=this.links.get(this.target);
      if(this.until && now>this.until)return this.fail(this.joined?'সংযোগ ফেরানো যায়নি। হোস্টকে নতুন রুম খুলতে বলুন।':noRoom);
      if(!link)return this.find();
      if(!link.inN){
        if(now-link.lastReply>6000)this.retry(noRoom);
        return;
      }
      if((!document.hidden||this.native)&&now-link.lastReply>12500)return this.retry(lost);
      this.send({t:'poll',epoch:this.epoch,rev:this.state?.revision});
    }
    reconnect(reason){this.retry(reason||lost);}
    retry(reason){
      if(this.closed||this.departing)return;
      if(this.state?.winner>=0&&!this.host){this.cutBus();return;}
      clearTimeout(this.ai);
      const now=Date.now();
      if(!this.until)this.until=now+90000;
      if(now>this.until)return this.fail(reason);
      this.cutBus();this.silence();this.voice.reset();this.inputs.clear();
      this.recovering=!!this.people.length;
      for(const l of this.links.values()){
        this.retire(l);
        if(this.host && l.slot>=0)this.reserve(l.slot);
      }
      if(this.recovering)this.emit('sync');
      const delay=Math.min(4300,650*2**Math.min(this.retries++,3))+Math.random()*300;
      this.redial=setTimeout(()=>this.connectBus().catch(()=>this.retry(reason)),delay);
    }
    reserve(k){
      if(!this.people[k])return;
      if(this.state){this.away(k);return;}
      const p=this.people[k];p.mic=false;p.away=true;
      this.clearGrace(k);
      this.grace.set(k,setTimeout(()=>{
        this.grace.delete(k);
        if(p.away&&!this.state&&!this.closed)this.removeSeat(this.people.indexOf(p));
      },25000));
    }
    removeSeat(k){
      if(k<=0)return;
      this.clearGrace(k);
      this.people.splice(k,1);this.tickets.splice(k,1);
      for(const l of this.links.values())if(l.slot>k)l.slot--;
      this.muted=new Set([...this.muted].filter(n=>n!==k).map(n=>n>k?n-1:n));
      for(const key of [...this.grace.keys()])if(key>k){this.clearGrace(key);this.reserve(key-1);}
      this.broadcast();
    }
    drop(l,permanent=false){
      if(!l||l.dead)return;
      if(!this.host){this.retire(l);this.retry(lost);return;}
      if(this.state)return super.drop(l,permanent);
      this.retire(l);
      if(l.slot<0)return;
      if(permanent)this.removeSeat(l.slot);
      else {this.reserve(l.slot);this.broadcast();}
    }
    begin(){
      if(this.recovering||this.people.some(p=>p.away))return;
      super.begin();
    }
    mix(){
      if(!this.native){this.voice.sync();return;}
      root.NativeRoom.config(this,{
        own:this.id,key:this.sound||'',send:!!this.local&&!this.closed&&!this.departing&&!this.recovering&&
          !this.people[this.seat]?.locked&&!(this.state?.winner>=0),
        listen:this.speaker&&!this.closed&&!this.recovering&&!this.departing&&!(this.state?.winner>=0),
        allowed:(this.routes||[]).filter((id,i)=>id&&this.voice.audible(i))
      });
    }
    nativeMicEnded(){if(this.native&&!this.closed){this.silence();if(this.host)this.broadcast();else this.send({t:'mic',on:false});this.mix();this.emit('sync');}}

    silence(){
      this.voice.stop();if(this.native)root.NativeRoom.stop();super.silence();this.inputs.delete(this.seat);
      if(this.host&&this.people[this.seat])this.people[this.seat].mic=false;
    }
    async microphone(on){
      if(this.closed||this.departing||this.recovering||this.state?.winner>=0)return;
      if(!on){
        this.silence();
        if(this.host)this.broadcast();else this.send({t:'mic',on:false});
        this.emit('sync');return;
      }
      if(this.local||this.starting||document.hidden||this.people[this.seat]?.locked)return;
      const seq=++this.micSeq;this.starting=true;
      try{
        if(this.native){
          const tr=await root.NativeRoom.microphone(this);
          if(seq!==this.micSeq||this.closed||this.people[this.seat]?.locked){tr.stop();return;}
          this.local=tr;
          if(!this.send({t:'mic',on:true}))this.silence();
          this.mix();this.emit('sync');return;
        }
        this.voice.resume();
        const stream=await navigator.mediaDevices.getUserMedia({audio:{
          echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1},video:false});
        if(seq!==this.micSeq||this.closed||document.hidden||this.people[this.seat]?.locked){
          stream.getTracks().forEach(t=>t.stop());return;
        }
        const tr=this.local=stream.getAudioTracks()[0];
        if(!tr||tr.readyState==='ended')throw Error('No track');
        tr.onended=()=>{if(this.micSeq===seq)this.microphone(false);};
        this.voice.start(tr);
        if(!this.send({t:'mic',on:true}))this.silence();
        this.mix();this.emit('sync');
      }catch(e){
        if(seq===this.micSeq){
          this.silence();this.emit('sync');
          this.emit('notice',e.name==='NotAllowedError'?'ফোনের সেটিংস থেকে UNO Power House-এর মাইকের অনুমতি দিন।':'মাইক চালু হয়নি। অন্য কল বন্ধ করে আবার চেষ্টা করুন।');
        }
      }finally{if(seq===this.micSeq)this.starting=false;}
    }
    async voiceFrame(frame){
      const key=this.soundKey, f=this.id, n=++this.voiceN, iv=random(12);
      const seq=this.micSeq;
      if(!this.local||!key||this.bus?.readyState!==1||this.bus.bufferedAmount>24576||!this.links.size)return;
      try{
        const data=await crypto.subtle.encrypt(sealParams(f,'voice',n,iv),await key,frame);
        if(seq===this.micSeq&&this.local&&key===this.soundKey)this.raw({f,to:'voice',n,iv:encode(iv),data:encode(data)});
      }catch{if(this.local&&seq===this.micSeq)this.micFailure();}
    }
    async hear(m){
      const i=this.routes?.indexOf(m.f)??-1,key=this.soundKey;
      if(i<0||!key||!this.voice.audible(i)||!Number.isSafeInteger(m.n)||m.n<=0||
        typeof m.data!=='string'||m.data.length>1100||m.n<=(this.lastSpoke.get(i)||0))return;
      const data=await crypto.subtle.decrypt(sealParams(m.f,'voice',m.n,bytes(m.iv)),await key,bytes(m.data));
      if(key!==this.soundKey||m.n<=(this.lastSpoke.get(i)||0))return;
      this.lastSpoke.set(i,m.n);this.voice.receive(i,new Uint8Array(data));
    }
    async depart(){
      if(this.closed||this.departing)return;
      if(this.host&&this.state&&this.state.winner<0)return super.depart();
      this.silence();
      await Promise.all([...this.links.values()].map(l=>this.write(l,{t:this.host?'shutdown':'leave'})));
      this.close();
    }
    close(){
      if(this.closed)return;
      this.cutBus();this.voice.reset();super.close();
      this.known.clear();this.soundKey=null;this.identity=null;this.secret=null;
      if(this.native)root.NativeRoom.end(this);
    }
  }
  root.RelayRoom=RelayRoom;
})(globalThis);
