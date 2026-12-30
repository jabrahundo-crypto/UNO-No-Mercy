// Native socket and audio bridge is available only in the installed Android app.
// Browser clients retain their existing Web Audio/WebSocket fallback.
(function(root){
  'use strict';
  const bridge=root.AndroidRoom;
  if(!bridge)return;
  let serial=0, activeRoom=null, request=0;
  const sockets=new Map(), requests=new Map();
  class NativeSocket {
    constructor(url){
      this.token=++serial;this.readyState=0;sockets.set(this.token,this);
      bridge.open(url,this.token);
    }
    get bufferedAmount(){return bridge.pendingBytes(this.token);}
    send(s){if(this.readyState!==1||!bridge.send(this.token,s))throw Error('Room is offline');}
    close(){if(this.readyState===3)return;this.readyState=3;sockets.delete(this.token);bridge.close(this.token);}
  }
  root.__nativeRoomEvent=(id,type,value)=>{
    const ws=sockets.get(id);if(!ws)return;
    if(type==='open'){ws.readyState=1;ws.onopen?.();}
    else if(type==='message')ws.onmessage?.({data:value});
    else if(type==='pulse')ws.onpulse?.();
    else if(type==='route' && activeRoom?.bus===ws){
      const [choice,actual]=value.split('/');
      activeRoom.outputChoice=choice;
      activeRoom.outputDevice=actual;
      activeRoom.emit('route');
    }
    else if(type==='close'){ws.readyState=3;sockets.delete(id);ws.onclose?.();}
  };
  root.__nativeMicResult=(id,ok)=>{
    const p=requests.get(id);if(!p)return;
    requests.delete(id);clearTimeout(p.timer);
    if(ok)p.resolve();else p.reject(new Error('Microphone unavailable'));
  };
  root.__nativeMicEnded=()=>{activeRoom?.nativeMicEnded();};
  root.__nativeRoomEnded=()=>{activeRoom?.fail('রুমটি বন্ধ হয়েছে।');};
  root.NativeRoom={
    connect(r,url){activeRoom=r;return new NativeSocket(url);},
    config(r,opts){if(activeRoom===r&&r.bus instanceof NativeSocket&&r.bus.readyState===1)bridge.config(r.bus.token,JSON.stringify(opts));},
    output(r,mode){
      if(activeRoom!==r||r.bus?.readyState!==1||!bridge.output)return false;
      bridge.output(r.bus.token,mode);return true;
    },
    async microphone(r){
      if(activeRoom!==r||!r.bus||r.bus.readyState!==1)throw Error('Room is offline');
      const id=++request;
      await new Promise((resolve,reject)=>{const timer=setTimeout(()=>{requests.delete(id);bridge.stopMic();reject(Error('Microphone timeout'));},25000);
        requests.set(id,{resolve,reject,timer});bridge.requestMic(r.bus.token,id);});
      return {native:true,enabled:true,readyState:'live',stop(){this.enabled=false;this.readyState='ended';bridge.stopMic();}};
    },
    stop(){for(const p of requests.values()){clearTimeout(p.timer);p.reject(Error('Microphone stopped'));}requests.clear();bridge.stopMic();},
    talking(id){return !!id&&bridge.talking(id);},
    end(r){if(activeRoom===r){activeRoom=null;this.stop();bridge.endRoom();}},
  };
})(globalThis);
