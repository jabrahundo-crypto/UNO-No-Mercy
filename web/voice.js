// Live mono speech for private rooms. Each packet is independently playable.
// Use the same Web Audio path on older Android WebViews without WebCodecs.
(function(root){
  'use strict';
  const rate=12000, length=720;
  function compand(value){
    const x=Math.max(-1,Math.min(1,value));
    return 128+Math.round(127*Math.sign(x)*Math.log1p(255*Math.abs(x))/Math.log(256));
  }
  const expand=Float32Array.from({length:256},(_,i)=>Math.sign(i-128)*(256**(Math.abs(i-128)/127)-1)/255);
  class RelayVoice {
    constructor(room,context) {
      this.r=room;this.ctx=context;this.players=new Map();
    }
    resume(){
      if(!this.ctx && root.AudioContext) this.ctx=new AudioContext({latencyHint:'interactive'});
      if(this.ctx?.state==='suspended'||this.ctx?.state==='interrupted')this.ctx.resume().catch(()=>{});
      return this.ctx;
    }
    start(track){
      this.stop();
      const ctx=this.resume();
      if(!ctx || ctx.state==='closed')throw Error('Audio unavailable');
      const src=this.src=ctx.createMediaStreamSource(new MediaStream([track]));
      const node=this.node=ctx.createScriptProcessor(1024,1,1);
      const silent=this.silent=ctx.createGain();silent.gain.value=0;
      const block=new Uint8Array(length);
      let phase=0,pos=0,sum=0,count=0;
      node.onaudioprocess=e=>{
        if(!track.enabled || this.r.local!==track || document.hidden)return;
        const samples=e.inputBuffer.getChannelData(0);
        for(let n=0;n<samples.length;n++){
          sum+=samples[n];count++;phase+=rate;
          if(phase>=ctx.sampleRate){
            phase-=ctx.sampleRate;
            block[pos++]=compand(sum/count);
            sum=0;count=0;
            if(pos===length){this.r.voiceFrame(block.slice());pos=0;}
          }
        }
      };
      src.connect(node);node.connect(silent);silent.connect(ctx.destination);
    }
    stop(){
      if(this.node)this.node.onaudioprocess=null;
      for(const k of ['src','node','silent']){this[k]?.disconnect();this[k]=null;}
    }
    forget(i){
      const p=this.players.get(i);
      if(!p)return;
      p.output.disconnect();
      p.track.stop();
      this.players.delete(i);
      this.r.inputs.delete(i);
    }
    reset(){
      this.stop();
      for(const i of this.players.keys())this.forget(i);
    }
    audible(i){
      const r=this.r,p=r.people[i];
      return !!(p?.mic && !p.bot && !p.away && !p.locked && i!==r.seat && !r.closed &&
        !r.departing && !r.recovering && r.speaker && !r.muted.has(i) && !(r.state?.winner>=0));
    }
    sync(){
      if(this.r.local)this.r.inputs.set(this.r.seat,this.r.local);
      else this.r.inputs.delete(this.r.seat);
      for(const i of this.players.keys())if(!this.audible(i))this.forget(i);
    }
    receive(i,bytes){
      if(bytes.length!==length || document.hidden || !this.audible(i))return;
      const ctx=this.resume();
      if(!ctx || ctx.state!=='running')return;
      let p=this.players.get(i);
      if(!p){
        const output=ctx.createGain(),tap=ctx.createMediaStreamDestination();
        // Give quiet voices a modest lift. Leave loud peaks inside the audio range.
        output.connect(ctx.destination);output.connect(tap);
        p={output,tap,track:tap.stream.getAudioTracks()[0],next:0};
        this.players.set(i,p);this.r.inputs.set(i,p.track);
      }
      const now=ctx.currentTime;
      // Drop old speech instead of playing a long backlog after congestion.
      if(p.next>now+.34)return;
      if(p.next<now+.005)p.next=now+.09;
      const buffer=ctx.createBuffer(1,length,rate),out=buffer.getChannelData(0);
      for(let n=0;n<length;n++){
        const v=expand[bytes[n]]*1.5,excess=Math.abs(v)-.64;
        out[n]=excess<=0?v:Math.sign(v)*(.64+.36*excess/(.36+excess));
      }
      const source=ctx.createBufferSource();
      source.buffer=buffer;source.connect(p.output);
      source.onended=()=>source.disconnect();
      source.start(p.next);p.next+=buffer.duration;
    }
  }
  root.RelayVoice=RelayVoice;
})(globalThis);
