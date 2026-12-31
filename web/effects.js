// Independent game buses. Voice streams never pass through these nodes.
const Encore=(()=>{
  let effects,bed,noise,music,buffer,loading=false,ducked=false;
  let revision=-1,counts=[],outs=[],lastCall=-1,turn=-1,opening;
  const reduced=()=>opt.light||opt.quality===0||matchMedia('(prefers-reduced-motion: reduce)').matches;
  const colours=['#ffcc3d','#49c7ff','#ff536b','#44ffab'];
  function init(){
    if(!ac||effects)return;
    const limit=ac.createDynamicsCompressor();
    limit.threshold.value=-10;limit.ratio.value=6;limit.attack.value=.003;
    effects=ac.createGain();bed=ac.createGain();
    effects.connect(limit);bed.connect(limit);limit.connect(ac.destination);
    noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
    const data=noise.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    levels();
  }
  function levels(){
    if(!effects)return;
    const live=opt.sound&&!document.hidden, now=ac.currentTime;
    const vol=live?opt.fxVol/100:0;
    effects.gain.setTargetAtTime(vol*(ducked?.20:1),now,.025);
    bed.gain.setTargetAtTime(live?opt.musicVol/100*(ducked?.09:.65):0,now,.06);
    const want=live&&opt.musicVol>0&&scene==='arena'&&!final;
    if(!want&&music){music.stop();music=null;}
    if(want&&!music&&buffer){
      music=ac.createBufferSource();music.buffer=buffer;music.loop=true;music.connect(bed);music.start();
    }else if(want&&!loading&&!buffer){
      loading=true;
      ac.decodeAudioData(Uint8Array.from(atob(tableMusic),c=>c.charCodeAt(0)).buffer)
        .then(b=>{buffer=b;levels()}).catch(()=>{loading=false});
    }
  }
  function duck(active){if(active!==ducked){ducked=active;levels();}}
  function sound(kind){
    if(!opt.sound||!opt.fxVol||!ac||document.hidden)return;
    init();
    const now=ac.currentTime;
    function hit(f,to,d,v,t=0,type='sine'){
      const start=now+t,amp=ac.createGain(),hiss=type==='noise';
      const src=hiss?ac.createBufferSource():ac.createOscillator();
      let tone=src;
      if(hiss){src.buffer=noise;tone=ac.createBiquadFilter();tone.type='bandpass';src.connect(tone);}
      else src.type=type;
      tone.frequency.setValueAtTime(f,start);tone.frequency.exponentialRampToValueAtTime(to,start+d);
      amp.gain.setValueAtTime(0,start);amp.gain.linearRampToValueAtTime(v,start+.006);
      amp.gain.exponentialRampToValueAtTime(.0001,start+d);
      tone.connect(amp).connect(effects);src.start(start);src.stop(start+d+.015);
    }
    const mode=opt.bass??1;
    const bass=(v,t=0)=>{
      hit(176,48,.39,v*[.48,1,1.16][mode],t);
      if(mode>0)hit(292,94,.22,v*(mode===2?.36:.23),t+.009,'triangle');
      if(mode===2)hit(1080,220,.25,.18,t+.035,'noise');
    };
    if(kind==='lift'){hit(410,835,.10,.095);hit(700,4200,.095,.15,0,'noise');return;}
    if(kind==='open'){hit(590,4300,.26,.34,0,'noise');hit(300,160,.19,.22,.03);bass(.27,.06);return;}
    if(kind==='pass'){hit(2600,410,.17,.22,0,'noise');return;}
    if(kind==='tap'){hit(660,360,.065,.083);return;}
    if(kind==='start'){bass(.35,.44);for(let j=0;j<6;j++)hit(5100,950,.12,.18,j*.075,'noise');[0,.22,.44].forEach((t,i)=>hit(524+i*180,410+i*200,.14,.14,t));return;}
    if(kind==='win'){bass(.56);bass(.29,.32);[0,.09,.19,.29,.38].forEach(t=>{hit(1250,6700,.38,.17,t,'noise');hit(540+t*1640,1100+t*2000,.48,.12,t)});return;}
    if(kind==='uno'){
      window.AndroidFeedback?.callUno(Math.round(opt.fxVol*(ducked?.2:1)));
      hit(480,1020,.25,.15);hit(970,1540,.25,.1,.11);return;}
    if(kind==='heart'){bass(.25);bass(.16,.18);return;}
    if(kind==='take'||kind==='discard'){
      for(let j=0;j<3;j++)hit(5400,850,.11,.31,j*.06,'noise');return;
    }
    hit(3800,600,.13,.24,0,'noise');hit(245,92,.094,.19,.045);
    if(kind==='roulette'||kind==='color'){
      for(let i=0;i<9;i++)hit(1100+i*65,500,.045,.13,i*.028+i*i*.005,'triangle');
    }else if(['skip','again','shield'].includes(kind)){
      [820,1490,2270].forEach(f=>hit(f,f*.91,.26,.085,.07,'triangle'));bass(.19);
    }else if(['reverse','turnFour','swap'].includes(kind)){
      hit(370,6500,.33,.43,0,'noise');hit(4500,200,.4,.42,.15,'noise');bass(.3,.19);
    }else if(['ten','six','quad','double','catch','out','blast','nova','spark','surge','fang'].includes(kind)){
      const big=kind==='ten'||kind==='nova';
      bass(big?.72:.48,.045);hit(1600,90,big?.8:.41,.59,.04,'noise');
      if(big||kind==='out')bass(.36,.18);
      if(big&&mode>0){hit(7200,130,.57,.42,.005,'noise');hit(270,91,.35,.23,.16,'triangle');}
      if(kind==='double')hit(650,210,.12,.18,.08);
      if(kind==='six')hit(355,69,.43,.23,.12,'triangle');
      if(kind==='six'||kind==='out')for(let j=0;j<5;j++)hit(7100,320,.13,.41,j*.056,'noise');
      if(kind==='quad')hit(340,78,.42,.21,.06,'triangle');
    }
  }
  function animate(node,frames,duration,delay=0){
    if(node?.animate)node.animate(frames,{duration,delay,easing:'cubic-bezier(.17,.75,.3,1)',fill:'backwards'});
  }
  function burst(kind,anchor,clan=0){
    if(!anchor||document.hidden||reduced())return;
    const rect=anchor.getBoundingClientRect(),layer=document.createElement('div');
    layer.className='impact';layer.setAttribute('aria-hidden','true');
    layer.style.left=rect.left+rect.width/2+'px';layer.style.top=rect.top+rect.height/2+'px';
    const wild=['turnFour','roulette','color','win','uno'].includes(kind);
    const ink=({ten:'#ffc332',quad:'#ff712d',six:'#66eaff',out:'#fe5571',skip:'#ff545f'})[kind]||colours[clan]||'#ffda5b';
    layer.style.setProperty('--ink',ink);
    const labels={double:'+2',quad:'+4',turnFour:'↻ +4',six:'+6',ten:'+10',reverse:'↺',skip:'⊘',again:'⊘',roulette:'◉',out:'OUT',uno:'UNO!',swap:'⇄',catch:'+2'};
    if(labels[kind]){
      const tag=document.createElement('b');tag.textContent=labels[kind];layer.append(tag);
      animate(tag,[{opacity:0,transform:'translate(-50%,-50%) scale(.4)'},{opacity:1,transform:'translate(-50%,-180%) scale(1.1)',offset:.26},{opacity:1,offset:.62},{opacity:0,transform:'translate(-50%,-223%) scale(.9)'}],600);
    }
    const ring=document.createElement('i');layer.append(ring);
    animate(ring,[{opacity:.97,transform:'scale(.16)'},{opacity:0,transform:'scale(1.6) rotate(160deg)'}],540);
    const count=(opt.quality===2?24:12)*(kind==='win'?2:1);
    for(let j=0;j<count;j++){
      const spark=document.createElement('span'),a=j*6.283/count,r=55+Math.random()*73;
      spark.style.background=wild?colours[j%4]:j%3?ink:'#fff';
      spark.style.transform='rotate('+a+'rad)';
      const x=Math.cos(a)*r,y=Math.sin(a)*r;
      layer.append(spark);
      animate(spark,[{opacity:0,translate:x*.28+'px '+y*.28+'px'},{opacity:1,offset:.22},{opacity:0,translate:x+'px '+(y+(kind==='win'?102:22))+'px',scale:'.35'}],430+Math.random()*340,j%4*17);
    }
    if(kind==='six'){
      const bolt=document.createElement('em');layer.append(bolt);
      animate(bolt,[{opacity:0},{opacity:1,offset:.19},{opacity:0}],360);
    }
    document.body.append(layer);setTimeout(()=>layer.remove(),880);
    if(opt.shake&&['ten','six','quad'].includes(kind))animate($('.packs'),[{transform:'translateX(0)'},{transform:'translateX(-5px)'},{transform:'translateX(4px)'},{transform:'translateX(-2px)'},{transform:'translateX(0)'}],240);
    if(['reverse','turnFour','roulette'].includes(kind))animate(anchor.firstElementChild,[{transform:'rotate(0)'},{transform:'rotate(360deg)'}],450);
  }
  function cancel(){
    clearTimeout(opening);document.querySelectorAll('.impact,.ready-count').forEach(n=>n.remove());
  }
  function reset(){
    cancel();revision=-1;counts=[];outs=[];turn=-1;lastCall=-1;duck(false);levels();
  }
  function update(s){
    if(revision===s.revision){
      if(lastCall>=0&&s.call===-1){sound('uno');burst('uno',$('#top'));}
      lastCall=s.call;return;
    }
    const first=revision<0,move=s.last,top=Arena.top(s);
    revision=s.revision;lastCall=s.call;
    const next=s.players.map(p=>p.count??p.hand.length);
    const out=s.players.findIndex((p,i)=>p.out&&!outs[i]);
    if(!first)cancel();
    if(!document.hidden){
      if(first&&opt.sound)window.AndroidFeedback?.prepare();
      if(first&&s.revision===0){
        sound('start');
        if(!reduced()){
          Array.from(document.querySelectorAll('.spread .card')).slice(0,10).forEach((card,i)=>{
            animate(card.firstElementChild,[{opacity:.08,transform:'translate(36px,-18px) rotate(8deg) scale(.84)'},{opacity:1,transform:'none'}],208,i*40);
          });
          const el=document.createElement('div');el.className='ready-count';el.setAttribute('aria-hidden','true');
          el.innerHTML='<b>৩</b><b>২</b><b>১</b>';$('.table').append(el);
          opening=setTimeout(()=>el.remove(),690);
        }
      }else if(!first&&move){
        let kind=move.pass?'pass':move.type==='play'?top.kind:move.type;
        if(move.type==='play'&&s.swaps!==false&&['0','7'].includes(kind))kind='swap';
        sound(kind);
        if(kind!=='pass'&&(!Arena.isNumber(top)||kind==='swap'||move.type!=='play'))burst(kind,$(kind==='take'?'#pile':'#top'),s.clan);
        if(kind==='take'&&!reduced())animate($('#pile').firstElementChild,[{transform:'translateY(0)'},{transform:'translateY(-14px)'},{transform:'translateY(0)'}],210);
        if(out>=0){sound('out');burst('out',$('[data-unit="'+out+'"]'));}
        if(next[seat]===1&&counts[seat]!==1)sound('heart');
        if(move.type==='play'&&next[move.by]===1&&s.call===-1){sound('uno');burst('uno',$('[data-unit="'+move.by+'"]'));}
        if(opt.haptic&&move.by===seat){if(window.AndroidFeedback)AndroidFeedback.pulse(kind==='ten');else navigator.vibrate?.(12);}
      }
      if(turn!==s.turn&&s.turn===seat&&!reduced())animate($('.status'),[{boxShadow:'inset 0 0 19px #ffc84677'},{boxShadow:'inset 0 0 0 #ffc84600'}],690);
    }
    turn=s.turn;counts=next;outs=s.players.map(p=>p.out);
  }
  function victory(){levels();cancel();sound('win');burst('win',$('.result .portrait'));}
  return {playing:()=>!!music,ducked:()=>ducked,init,levels,duck,reset,sound,update,victory,burst};
})();
