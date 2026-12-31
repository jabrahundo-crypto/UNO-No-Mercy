'use strict';
const $=q=>document.querySelector(q);
const all=q=>Array.from(document.querySelectorAll(q));
const app=$('#app'), shade=$('#shade'), sheet=$('#sheet');
const bn=n=>String(n).replace(/[0-9]/g,d=>'০১২৩৪৫৬৭৮৯'[+d]);
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button=(id,k,label,cls='')=>'<button class="round '+cls+'" data-do="'+id+'" aria-label="'+label+'" title="'+label+'">'+icon(k)+'</button>';
const cta=(id,label,k,cls='')=>'<button class="cta '+cls+'" data-do="'+id+'">'+(k?icon(k):'')+label+'</button>';
const store=(key,value)=>{try {if(value===null) localStorage.removeItem(key);else localStorage.setItem(key,JSON.stringify(value));}catch{}};
const load=(key,fallback)=>{try {return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
const opt=Object.assign({name:'Player',avatar:0,sound:true,swaps:true,light:matchMedia('(prefers-reduced-motion: reduce)').matches,auto:true,
  theme:0,scale:1,finish:0,sort:0,bass:1,fxVol:78,musicVol:27,quality:1,haptic:true,shake:true,wins:0,games:0,score:0,history:[]},load('onu-profile',{}));
if(!Number.isInteger(opt.avatar)||opt.avatar<0||opt.avatar>=9)opt.avatar=0;
for(const key of ['fxVol','musicVol','quality'])opt[key]=Math.max(0,Math.min(key==='quality'?2:100,Number(opt[key])||0));
const custom={
  theme:['টেবিল',['এমেরাল্ড','স্যাফায়ার','রুবি']],
  scale:['কার্ডের আকার',['ছোট','বড়','আরও বড়']],
  finish:['কার্ডের ফিনিশ',['ফয়েল','ম্যাট','গোল্ড']],
  sort:['হাত সাজান',['যেভাবে পেলেন','রং','খেলা যাবে আগে']],
  bass:['সাউন্ড',['সফট','পাঞ্চ','স্টেডিয়াম']]
};
for(const k of Object.keys(custom))if(![0,1,2].includes(opt[k]))opt[k]=0;
function save(){
  store('onu-profile',opt);document.body.classList.toggle('light',opt.light);
  for(const k of Object.keys(custom))document.body.dataset[k]=opt[k];
}
save();
let armed=false;
let resume=load('onu-offline-v1',null);
let scene='',panel='',game,people=[],seat=0,online=null,epoch=0,selected=null,charged=false,seen='',final=false;
let count=3,aiTimer,clock,toastTimer,chat=[],unread=0,voiceMeter,ac,reminder,latest=null,checking=false,updateNote='';
function toast(value) {
  const t=$('#toast');
  t.textContent=value;
  t.classList.add('on');clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>t.classList.remove('on'),2600);
}
function unlock() {
  try {
    if(!ac) ac=new AudioContext();
    Encore.init();
    if(ac.state==='suspended') ac.resume().catch(()=>{});
  } catch {}
}
function fx(){Encore.sound('tap');}
function mixPanel(){
  const slider=(key,title)=>'<label>'+title+'<output>'+bn(opt[key])+'%</output><input aria-label="'+title+'" type="range" min="0" max="100" value="'+opt[key]+'" data-level="'+key+'"></label>';
  return '<div class="mix-panel">'+slider('fxVol','সাউন্ড ইফেক্ট')+slider('musicVol','ব্যাকগ্রাউন্ড মিউজিক')+
    '<strong>অ্যানিমেশন</strong><div class="motion-options">'+['কম','মাঝারি','আল্ট্রা'].map((t,i)=>'<button class="soft" data-do="motion'+i+'" aria-pressed="'+((opt.light?0:opt.quality)===i)+'">'+t+'</button>').join('')+'</div>'+
    '<small>ভয়েস চ্যাটে কেউ কথা বললে গেমের আওয়াজ নিজে থেকেই কমে যাবে।</small></div>';
}
sheet.addEventListener('input',e=>{
  const key=e.target.dataset.level;
  if(!['fxVol','musicVol'].includes(key))return;
  opt[key]=Number(e.target.value);e.target.previousElementSibling.textContent=bn(opt[key])+'%';
  save();Encore.levels();
});
sheet.addEventListener('change',e=>{if(e.target.dataset.level==='fxVol'){unlock();fx();}});
function openPanel(id,name,content,exit='close') {
  panel=id;
  sheet.dataset.panel=id;
  sheet.innerHTML='<header class="between"><h2 id="sheet-title">'+name+'</h2>'+button(exit,'x','বন্ধ করুন')+'</header>'+content;
  shade.hidden=false;
  app.inert=true;
  sheet.scrollTop=0;
}
function hide(){
  panel='';shade.hidden=true;app.inert=false;sheet.replaceChildren();
}
function home(){
  hide();clearTimeout(aiTimer);clearInterval(clock);stopMeters();
  if(online) online.close();
  pending='';cancelSwipe?.();cancelSwipe=null;
  online=null;game=null;people=[];seat=0;epoch=0;final=false;scene='home';Encore.reset();
  chat=[];unread=0;seen='';selected=null;charged=false;
  app.innerHTML='<div class="home"><header class="between head">'+
    '<button data-do="profile" class="profile">'+portrait(opt.avatar)+'<div><strong>'+esc(opt.name)+'</strong><small>'+icon('cup')+bn(opt.wins)+' জয়</small></div>'+icon('edit')+'</button>'+
    '<div class="tools">'+button('sound',opt.sound?'sound':'quiet','সাউন্ড')+button('settings','settings','সেটিংস',latest?'dot':'')+'</div></header>'+
    hero()+'<div class="home-bottom"><div class="menu">'+
    cta('online','<span>অনলাইনে খেলুন<small>বন্ধুদের সঙ্গে · ২–৬ জন</small></span>'+icon('right','end'),'world')+
    cta('offline','<span>'+(resume?'ম্যাচে ফিরুন':'অফলাইনে খেলুন')+'<small>'+(resume?'আগের খেলা চালিয়ে যান':'কম্পিউটারের বিরুদ্ধে')+'</small></span>'+icon('right','end'),'bot','violet')+
    '</div><nav class="nav"><button data-do="studio">'+icon('crown')+'সাজান</button><button data-do="rules">'+icon('book')+'নিয়ম</button><button data-do="powers">'+icon('cards')+'সব কার্ড</button><button data-do="stats">'+icon('cup')+'ফলাফল</button></nav></div></div>';
  if(latest) showUpdate();
}
let lastUpdateCheck=0, releaseVersion='', lastChecked='', releaseError=false;
let downloadState={phase:'idle',done:0,total:0,error:''};
const releaseBase='https://github.com/jabrahundo-crypto/UNO-No-Mercy/releases/';
const androidUpdater=()=>!!window.AndroidUpdate && typeof window.AndroidUpdate.start==='function';
function updateControls(){
  const d=downloadState, running=['downloading','verifying'].includes(d.phase);
  const percent=d.total>0?Math.min(100,Math.floor(d.done*100/d.total)):0;
  const size=bytes=>Math.max(0,bytes/1048576).toFixed(1)+' MB';
  let out='<div class="update-block"><div class="between"><span>ইনস্টল করা</span><strong>v'+esc(BUILD.version)+'</strong></div>'+
    '<div class="between"><span>সর্বশেষ প্রকাশিত</span><strong>'+esc(releaseVersion||'—')+'</strong></div>'+
    '<p class="update-status" role="status">'+esc(updateNote||'নতুন ভার্সন খুঁজে দেখুন।')+'</p>'+
    (lastChecked?'<small>শেষ চেক: '+esc(lastChecked)+(releaseError?' · সংযোগ ব্যর্থ':'')+'</small>':'');
  if(latest){
    out+='<div class="update-release"><strong>'+esc(latest.version)+'</strong>'+(latest.size>0?'<small>'+size(latest.size)+'</small>':'')+
      (latest.notes?'<p class="release-notes">'+esc(latest.notes)+'</p>':'')+'</div>';
    if(running){
      out+='<div class="between"><strong>'+ (d.phase==='verifying'?'APK যাচাই হচ্ছে…':'ডাউনলোড হচ্ছে · '+(d.total>0?percent+'%':size(d.done)))+'</strong><small>'+size(d.done)+(d.total>0?' / '+size(d.total):'')+'</small></div>'+
        '<progress aria-label="ডাউনলোড" '+(d.total>0?'value="'+percent+'" max="100"':'')+'></progress><button class="soft" data-do="cancelupdate">বাতিল</button>';
    }else if(d.phase==='ready'){
      if(d.error)out+='<p class="update-problem">'+esc(d.error)+'</p>';
      out+=cta('installupdate','ইনস্টল করুন','check')+'<small>APK যাচাই সফল। Android-এর Install confirmation-এ অনুমতি দিন।</small>';
    }else{
      if(d.error)out+='<p class="update-problem">'+esc(d.error)+'</p>';
      if(androidUpdater())out+=cta('downloadupdate',d.phase==='error'?'আবার ডাউনলোড করুন':'অ্যাপের ভেতর আপডেট নিন','update');
      else out+='<a class="cta" href="'+esc(latest.url)+'">'+icon('update')+' APK ডাউনলোড · '+esc(latest.version)+'</a>';
    }
  }
  return out+'<button class="soft" data-do="update" '+(checking||running?'disabled':'')+'>'+icon('update')+(checking?' খোঁজা হচ্ছে…':' আপডেট চেক করুন')+'</button></div>';
}
let returnStyle='';
function studio(){
  const choices=Object.entries(custom).map(([k,[label,names]])=>
    '<fieldset><legend>'+label+'</legend><div class="motion-options">'+names.map((name,i)=>
      '<button class="soft" data-do="stylepick" data-part="'+k+'" data-value="'+i+'" aria-pressed="'+(opt[k]===i)+'">'+name+'</button>'
    ).join('')+'</div></fieldset>').join('');
  openPanel('studio','টেবিল ও কার্ড','<div class="design-room"><div class="tray" aria-hidden="true"><span>'+packLogo+'</span><span>'+tableFace({kind:'8',clan:2})+'</span><span>'+tableFace({kind:'ten',clan:4})+'</span></div>'+
    choices+'<div class="tools"><button class="soft" data-do="resetlook">ডিফল্ট</button><button class="cta" data-do="close">ঠিক আছে</button></div></div>');
}
function settings(){
  const toggle=(key,label)=>'<div class="between setting">'+label+'<button role="switch" aria-label="'+label+'" aria-checked="'+opt[key]+'" class="switch '+(opt[key]?'on':'')+'" data-do="'+key+'"></button></div>';
  openPanel('settings','সেটিংস','<div class="stack"><div>'+
    '<button class="soft style-link" data-do="studio">'+icon('crown')+' টেবিল ও কার্ড সাজান '+icon('right')+'</button>'+toggle('sound','গেমের সাউন্ড')+mixPanel()+toggle('haptic','ভাইব্রেশন')+toggle('shake','স্ক্রিন শেক')+toggle('auto','স্বয়ংক্রিয় আপডেট চেক')+
    '</div><div class="summary"><div class="between"><strong>UNO Power House</strong><small>Live Update</small></div><div id="update-controls">'+updateControls()+'</div></div>'+
    (androidUpdater()?'<div class="summary"><strong>লাইভ রুম নোটিফিকেশন</strong><p class="small">ব্যাকগ্রাউন্ড ভয়েস চালু থাকবে। Android-এর বাধ্যতামূলক মাইক নির্দেশক থাকবে; নোটিফিকেশন পছন্দ ফোনে পরিবর্তন করা যায়।</p><button class="soft" data-do="voicenotifications">নোটিফিকেশন সেটিংস</button></div>':'')+'</div>');
}
function updateView(){
  const el=$('#update-controls');if(!el)return;
  const next=updateControls();
  if(el.dataset.render!==next){el.innerHTML=next;el.dataset.render=next;}
}
function showUpdate(){
  if(!latest || panel || scene!=='home'||!opt.auto||reminder===latest.version) return;
  reminder=latest.version;
  openPanel('update','নতুন আপডেট এসেছে','<div class="stack"><div id="update-controls">'+updateControls()+'</div><button class="soft" data-do="close">পরে দেখব</button></div>');
}
function isNewer(tag){
  if(typeof tag!=='string' || !/^v?\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(tag)) return false;
  const a=tag.replace(/^v/,'').split('.').map(Number), b=BUILD.version.split('.').map(Number);
  for(let i=0;i<3;i++) if(a[i]!==b[i]) return a[i]>b[i];
  return false;
}
function syncDownload(){
  if(!androidUpdater())return;
  try{
    const d=JSON.parse(AndroidUpdate.status());if(!d||!['idle','downloading','verifying','ready','error'].includes(d.phase))return;
    const before=JSON.stringify(downloadState);
    // A download is tied to one selected release only.
    if(d.version&&latest&&d.version!==latest.version.replace(/^v/,''))return;
    downloadState=d;
    if(JSON.stringify(d)!==before)updateView();
  }catch{}
}
function startUpdate(){
  if(!latest||!androidUpdater()||checking)return;
  try{AndroidUpdate.start(latest.version.replace(/^v/,''),latest.url,latest.digest,latest.size);syncDownload();}
  catch{toast('ডাউনলোড শুরু করা যায়নি।');}
}
function installUpdate(){
  if(online||scene==='arena'||scene==='lobby')return toast('ম্যাচ শেষ করে আপডেট ইনস্টল করুন।');
  try{AndroidUpdate.install();syncDownload();}catch{toast('অ্যাপ ইনস্টল করা যায়নি।');}
}
async function checkUpdate(){
  if(checking||['downloading','verifying'].includes(downloadState.phase))return;
  checking=true;lastUpdateCheck=Date.now();updateNote='খোঁজা হচ্ছে…';releaseError=false;updateView();
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
  try{
    const res=await fetch('https://api.github.com/repos/jabrahundo-crypto/UNO-No-Mercy/releases/latest',{signal:controller.signal,credentials:'omit',cache:'no-store'});
    if(!res.ok&&res.status!==404)throw Error();
    const r=res.ok?await res.json():{};
    const version=String(r.tag_name||'').replace(/^v/,'');
    const validTag=/^v?\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(r.tag_name||'');
    releaseVersion=validTag&&!r.draft&&!r.prerelease?'v'+version:'';
    const matches=x=>x.browser_download_url===releaseBase+'download/'+r.tag_name+'/'+x.name;
    const asset=Array.isArray(r.assets)&&(
      r.assets.find(x=>x.name==='UNOPowerHouse-'+version+'.apk'&&matches(x))||
      r.assets.find(x=>x.name==='ONUPowerHouse-'+version+'.apk'&&matches(x)));
    if(asset&&isNewer(r.tag_name)&&!r.draft&&!r.prerelease){
      const digest=String(asset.digest||'').replace(/^sha256:/i,'').toLowerCase();
      if(androidUpdater()&&(!/^v/.test(r.tag_name)||!/^[0-9a-f]{64}$/.test(digest)||!Number.isSafeInteger(asset.size)||asset.size<=0)){
        latest=null;updateNote='আপডেটের নিরাপদ যাচাইয়ের তথ্য পাওয়া যায়নি।';
      }else{
        if(latest?.version!==r.tag_name)downloadState={phase:'idle',done:0,total:0,error:''};
        latest={version:r.tag_name,url:asset.browser_download_url,digest,size:Number(asset.size)||0,notes:typeof r.body==='string'?r.body.slice(0,2500):''};
        updateNote='নতুন স্থিতিশীল ভার্সন প্রস্তুত।';syncDownload();
      }
    }else{
      latest=null;downloadState={phase:'idle',done:0,total:0,error:''};
      updateNote=isNewer(r.tag_name)&&!r.draft&&!r.prerelease?'সঠিক APK প্রকাশ করা হয়নি। পরে আবার চেষ্টা করুন।':releaseVersion?'আপনার অ্যাপ আপ টু ডেট।':'নতুন আপডেট প্রকাশিত হয়নি।';
    }
    lastChecked=new Date().toLocaleString('bn-BD',{dateStyle:'short',timeStyle:'short'});
  }catch{releaseError=true;updateNote='আপডেট চেক ব্যর্থ। ইন্টারনেট দেখে আবার চেষ্টা করুন।';}
  finally{
    clearTimeout(timer);checking=false;
    document.querySelector('[data-do=settings]')?.classList.toggle('dot',!!latest);
    updateView();showUpdate();
  }
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden){syncDownload();if(opt.auto&&Date.now()-lastUpdateCheck>60000)checkUpdate();}});
setInterval(()=>{if(!document.hidden){syncDownload();if(opt.auto&&Date.now()-lastUpdateCheck>120000)checkUpdate();}},1000);
function profile(){
  openPanel('profile','আপনার প্রোফাইল','<form class="stack" id="profile"><label for="name">খেলায় আপনার নাম</label>'+
    '<input id="name" maxlength="16" value="'+esc(opt.name)+'" autocomplete="off" required>'+
    '<div class="avatar-grid">'+animalNames.map((n,i)=>'<button type="button" data-avatar="'+i+'" aria-pressed="'+(opt.avatar===i)+'" aria-label="'+n+'" class="avatar '+(opt.avatar===i?'picked':'')+'">'+portrait(i)+'<span>'+n+'</span></button>').join('')+'</div>'+
    '<button class="cta">সেভ করুন</button></form>');
  $('#profile').onsubmit=e=>{
    e.preventDefault();
    const name=$('#name').value.replace(/[<>\u202a-\u202e\u2066-\u2069]/g,'').trim();
    if(!name) return toast('নাম লিখুন।');
    opt.name=name;opt.avatar=+$('.picked').dataset.avatar;save();home();
  };
}
const isTable=()=>!game || game.mode==='table';
const rankOf=c=>isTable()?tableTitle(c):title(c);
const paint=c=>isTable()?tableFace(c):face(c);
const interrupted=()=>online?.recovering || online?.departing;
function rules(){
  if(isTable()) return openPanel('rules','খেলার নিয়ম','<div class="stack guide">'+
    '<p><b class="gold">শুরু ও জয়</b><br>নতুন গোল্ড টেবিলে ২–৬ জন, নিজস্ব ১৬৮ কার্ডের সেট। সবার হাতে ৭টি কার্ড। প্রথমে হাত খালি করলে অথবা শেষ পর্যন্ত একা টিকে থাকলে জয়। হাতে ২৫ বা বেশি কার্ড হলেই ওই খেলোয়াড় বাদ।</p>'+
    '<p><b class="gold">সাধারণ চাল</b><br>মাঝের কার্ডের রং, নম্বর বা চিহ্নের সঙ্গে মিলিয়ে একটি কার্ড দিন। কালো Wild দিয়ে রং বদলাতে পারবেন। মিল না থাকলে স্কিপ চেপে কার্ড না নিয়েই পালা ছাড়তে পারবেন। কার্ড নিন চাপলে মিল পাওয়া পর্যন্ত কার্ড উঠবে এবং মিল পাওয়া কার্ডটি খেলতে হবে। পেনাল্টি বা রুলেটের সময় স্কিপ করা যাবে না।</p>'+
    '<p><b class="gold">+ কার্ড জমা (Stacking)</b><br>আক্রমণ এলে শেষ + কার্ডের সমান বা বেশি মানের + কার্ড দিতে পারবেন। +২ → +৪ → +৬ → +১০ দেয়া যায়, উল্টো নয়। সব + যোগ হয়। পাল্টা কার্ড না দিলে জমা কার্ড সব নিতে হবে এবং চাল বাদ যাবে।</p>'+
    '<p><b class="gold">০ ও ৭</b><br>সাধারণ নিয়মে ০ দিলে সবাই খেলার বর্তমান দিক অনুযায়ী পরের জনকে পুরো হাত দেবে। ৭ দিলে বেঁচে থাকা একজনকে বেছে তার সঙ্গে পুরো হাত বদলাতে হবে। শেষ কার্ড দিলে সঙ্গে সঙ্গে জয়। চাইলে ম্যাচের আগে হাত বদলের নিয়ম বন্ধ করতে পারেন।</p>'+
    '<p><b class="gold">UNO!</b><br>দুটি কার্ড থাকলে চাল দেওয়ার আগে UNO! চাপুন। একটি বাকি থাকা অবস্থায় পরের চালের আগে ভুল ধরতে পারলে +২ কার্ড জরিমানা।</p>'+
    '<p><b class="gold">বিশেষ কার্ড</b><br>Skip পরের পালা বাদ দেয়। Reverse খেলার দিক বদলায়। Skip All-এ আবার আপনার চাল। Discard All একই রঙের সব কার্ড নামায়। Wild Color Roulette-এ পরের খেলোয়াড় রং বেছে নেবে এবং সেই রং ওঠা পর্যন্ত কার্ড নেবে। Wild Reverse +4 দিক বদলে +৪ আক্রমণ করে; দুজনের খেলায় আক্রমণ আপনার দিকেই ফেরে।</p>'+
    '<small>গোল্ড টেবিল স্কোর: জয়ের জন্য ৩০, প্রতিপক্ষের অবশিষ্ট নম্বর কার্ডের মুখের মান, রঙিন অ্যাকশন কার্ডে ১৫, Wild-এ ৪০ এবং বাদ পড়া প্রতি প্রতিপক্ষে ১০০ পয়েন্ট। পুরোনো সেভ ও Quick Match-এ আগের স্কোর থাকবে।</small>'+
    cta('powers','কার্ডগুলো দেখুন','cards')+'</div>');
  openPanel('rules','খেলার নিয়ম','<div class="stack guide">'+
    '<p><b class="gold">জিতবেন যেভাবে</b><br>শুরুতে সবার ৬টি কার্ড। আগে হাত খালি করুন। হাতে ২২টি কার্ড জমলে আপনি বাদ। শেষ পর্যন্ত একা টিকে থাকলেও জিতবেন।</p>'+
    '<p><b class="gold">চাল দিন</b><br>মাঝের কার্ডের সঙ্গে প্রাণী, নম্বর বা চিহ্ন মেলান। Wild দিয়ে দল বেছে নিন। কার্ডে চাপলে ক্ষমতা দেখবেন। ওপরে সোয়াইপ করলে চাল যাবে। হাত দেখতে বাঁ–ডানে টানুন। মিল না থাকলে পেনাল্টি ছাড়া স্কিপ করতে পারবেন।</p>'+
    '<p><b class="gold">আক্রমণ</b><br>যেকোনো + কার্ড দিয়ে আক্রমণ বাড়ান, Mirror দিয়ে ফেরত দিন অথবা জমে থাকা কার্ড নিন। শেষ কার্ড নামালেই জয়।</p>'+
    '<p><b class="gold">চার্জ</b><br>নম্বর কার্ড খেললে বা কার্ড নিলে ১ চার্জ পাবেন। ৩ চার্জে ঢাল দিয়ে পুরো আক্রমণ থামান অথবা বুস্ট দিয়ে যেকোনো কার্ড খেলুন এবং +৩ যোগ করুন। বুস্ট করলে Freeze-এর বদলে আক্রমণ হয়।</p>'+
    '<p>জয়ী পাবেন ৩০ পয়েন্ট ও প্রতিপক্ষের প্রতি কার্ডে ১ পয়েন্ট। বাদ পড়া প্রতিজনের জন্য ২২ পয়েন্ট যোগ হবে।</p>'+
    cta('powers','কার্ডগুলো দেখুন','cards')+'</div>');
}
let galleryFilter=-1,galleryScroll=0,galleryOrigin='';
function galleryCatalog(){
  const table=isTable(),legacy=table&&game?.mode==='table'&&game.deckSize!==Arena.GOLD_TABLE_SIZE;
  const deck=table?Arena.tableDeck(legacy):Arena.deck();
  const map=new Map();
  for(const c of deck){
    const key=c.clan+'-'+c.kind;
    if(map.has(key))map.get(key).copies++;
    else map.set(key,{...c,copies:1});
  }
  const order=['0','1','2','3','4','5','6','7','8','9','double','quad','skip','reverse','again','discard','turnFour','six','ten','roulette'];
  const items=[...map.values()].sort((a,b)=>a.clan-b.clan||(table?order.indexOf(a.kind)-order.indexOf(b.kind):a.id-b.id));
  return {deck,items,table,labels:table?colors:clans};
}
function powers(filter=-1,scroll=0){
  const {deck,items,table,labels}=galleryCatalog();
  galleryFilter=Number.isInteger(filter)&&filter>=-1&&filter<=4?filter:-1;
  const tabs=[-1,0,1,2,3,4].map(i=>'<button class="catalog-filter '+(i===galleryFilter?'active':'')+'" data-do="catalog'+i+'" aria-pressed="'+(i===galleryFilter)+'">'+
      (i>=0?'<i class="catalog-dot hue'+i+'"></i>':'')+(i===-1?'সব':labels[i])+'</button>').join('');
  const groups=(galleryFilter===-1?[0,1,2,3,4]:[galleryFilter]).map(clan=>{
    const cards=items.filter(c=>c.clan===clan);
    if(!cards.length)return '';
    const total=cards.reduce((n,c)=>n+c.copies,0);
    return '<section class="catalog-group" aria-label="'+esc(labels[clan])+'"><div class="catalog-head"><h3><i class="catalog-dot hue'+clan+'"></i>'+esc(labels[clan])+'</h3><small>'+total+'টি</small></div>'+
      '<div class="catalog-grid">'+cards.map(c=>{
        const name=table?tableTitle(c):title(c);
        const caption=table&&Arena.isNumber(c)?c.kind:name;
        return '<button class="catalog-card" data-do="catalogcard'+c.id+'" aria-label="'+esc(labels[clan]+' '+name+', '+c.copies+'টি; বিস্তারিত দেখুন')+'">'+
          '<span class="catalog-face '+(table?'paper':'')+'">'+(table?tableFace(c):face(c))+'</span>'+
          '<span class="catalog-name">'+esc(caption)+'</span><small>×'+c.copies+'</small></button>';
      }).join('')+'</div></section>';
  }).join('');
  openPanel('powers','সব কার্ড','<div class="catalog"><div class="catalog-overview"><strong>'+deck.length+'টি কার্ড</strong><span>'+items.length+'টি আলাদা ডিজাইন</span></div>'+
    '<small class="catalog-balance">'+(table?'নিজস্ব টেবিল ডেক · খেলায় ব্যবহৃত সঠিক সংখ্যা':'পাওয়ার ম্যাচ ডেক')+'</small><div class="catalog-filters" aria-label="কার্ডের রং">'+tabs+'</div>'+groups+'</div>');
  sheet.scrollTop=scroll;
}
function catalogDetail(id){
  const {items,table,labels}=galleryCatalog(), c=items.find(x=>x.id===id);
  if(!c)return;
  galleryScroll=sheet.scrollTop;
  const name=table?tableTitle(c):title(c);
  openPanel('catalogdetail',name,'<div class="stack card-detail">'+
    '<div class="detail-face '+(table?'paper':'')+'">'+(table?tableFace(c):face(c))+'</div>'+
    '<div class="detail-meta"><span><i class="catalog-dot hue'+c.clan+'"></i>'+esc(labels[c.clan])+'</span><strong>ডেকে '+c.copies+'টি</strong></div>'+
    '<p>'+esc(table?tableHint(c):info(c))+'</p>'+
    '<button class="soft" data-do="catalogback">'+icon('back')+' সব কার্ডে ফিরুন</button></div>');
}
function stats(){
  openPanel('stats','আমার ফলাফল','<div class="stack"><div class="between summary"><div>ম্যাচ <b>'+bn(opt.games)+'</b></div><div>জয় <b>'+bn(opt.wins)+'</b></div><div class="gold">পয়েন্ট <b>'+bn(opt.score)+'</b></div></div><h3>সাম্প্রতিক ম্যাচ</h3>'+
    (opt.history.map(h=>'<div class="between"><span>'+esc(h.mode)+' · '+bn(h.size)+' জন</span><span class="gold">'+esc(h.winner)+' জিতেছেন</span></div>').join('')||'<p class="muted">একটি ম্যাচ শেষ করলে ফলাফল এখানে আসবে।</p>')+'</div>');
}
function offline(){
  openPanel('offline','অফলাইন ম্যাচ','<div class="stack">'+(resume?cta('resume','আগের ম্যাচে ফিরুন','flip')+'<small>নতুন ম্যাচ শুরু করলে আগের ম্যাচ শেষ হবে।</small>':'')+
    '<button class="soft '+(opt.swaps?'on':'')+'" data-do="swaps">০ ও ৭ হাত বদল · '+(opt.swaps?'চালু':'বন্ধ')+'</button><p>আপনিসহ মোট খেলোয়াড়</p><div class="seat-choice">'+[2,3,4,5,6].map(i=>'<button data-do="size'+i+'" class="choice big '+(count===i?'on':'')+'">'+bn(i)+'</button>').join('')+'</div>'+
    cta('start','নতুন ম্যাচ শুরু','bolt',resume?'violet':'')+'</div>');
}
function beginOffline(restore=false) {
  hide();epoch++;final=false;
  seat=0;game=restore?resume:Arena.startTable(count);if(!restore)game.swaps=opt.swaps;
  count=game.players.length;
  people=game.players.map((p,i)=>{const a=(i+opt.avatar)%animalNames.length;return i?{name:animalNames[a],avatar:a,bot:true}:{name:opt.name,avatar:opt.avatar};});
  mount();
  refresh();
}
function connect(invite='',problem=''){
  openPanel('connect','অনলাইনে খেলুন','<div class="stack">'+
    cta('create','Create Room','add')+
    '<form id="join" class="stack join-box"><label for="code">বন্ধুর রুমে যোগ দিন</label>'+
    '<input id="code" value="'+esc(invite)+'" placeholder="XXXX-XXXX-XXXX-XXXX" autocomplete="off" autocorrect="off" autocapitalize="characters" spellcheck="false" aria-label="রুম কোড">'+
    '<small id="join-note" role="status">'+esc(problem||'বন্ধুর কাছ থেকে পাওয়া ১৬ অক্ষরের কোড পেস্ট করুন।')+'</small>'+
    '<button class="soft">Join Room</button></form>'+
    '<button class="soft quick" data-do="quick">'+icon('world')+' Quick Match · পরীক্ষামূলক</button>'+
    '<p class="small">একই ভার্সন ব্যবহার করুন · v'+esc(BUILD.version)+'। কোড শুধু বন্ধুদের দিন।</p></div>');
  $('#code').oninput=e=>{
    const code=RelayRoom.parseCode(e.target.value);
    $('#join-note').textContent=/^[A-Z2-9]{16}$/.test(code)?'কোড প্রস্তুত। Join Room চাপুন।':
      /[^A-Z2-9]/.test(code)?'কোডে ভুল অক্ষর আছে।':bn(code.length)+' / ১৬ অক্ষর';
  };
  $('#join').onsubmit=e=>{
    e.preventDefault();
    const invite=RelayRoom.parseCode($('#code').value);
    if(!/^[A-Z2-9]{16}$/.test(invite)) return toast('নতুন রুমের ১৬ অক্ষরের কোড দিন।');
    enter('join',invite);
  };
}
function enter(mode,invite){
  hide();scene='lobby';
  app.innerHTML='<div class="lobby">'+logo+'<div class="stack"><h2>রুমে সংযোগ হচ্ছে…</h2><button class="soft" data-do="home">বাতিল</button></div></div>';
  const Connection=mode==='quick'?Room:RelayRoom;
  const r=new Connection(opt,(type,data)=>{
    if(online!==r) return;
    if(type==='error'){
      const returnToJoin=scene==='lobby'&&mode==='join';
      home();
      if(returnToJoin)connect(invite,data);else toast(data);
      return;
    }
    if(type==='route'){updateRoute();return;}
    if(type==='notice') toast(data);
    if(type==='say'){
      chat.push({name:people[data.i].name,text:data.text});
      if(chat.length>60)chat.shift();
      if(panel==='chat') messages();
      else {unread++;toolbar();toast(people[data.i].name+' · '+[...data.text].slice(0,44).join(''));}
    }
    if(type==='sync'){
      people=r.people;seat=r.seat;
      if(!r.state) {lobby();if(panel==='voices')voices();return;}
      if(scene!=='arena'||epoch!==r.epoch){
        clearInterval(clock);hide();final=false;epoch=r.epoch;game=r.state;mount();
      }
      game=r.state;
      refresh();
      if(panel==='voices') voices();
    }
  },ac);
  online=r;
  r.swaps=opt.swaps;
  r.open(mode,invite);
}
function lobby(){
  const r=online;
  clearInterval(clock);
  app.innerHTML='<div class="lobby"><div class="room-brand">'+logo+'<button class="room-deck" data-do="powers" aria-label="সব কার্ড"><span>'+tableFace({kind:'reverse',clan:1})+'</span><span>'+tableFace({kind:'quad',clan:2})+'</span><span>'+tableFace({kind:'ten',clan:4})+'</span></button></div><div class="stack">'+(r.quick?'<h2 id="clock">খেলোয়াড় খোঁজা হচ্ছে…</h2>':
    '<div class="invite"><small>রুম কোড</small><div class="tools"><span class="code">'+esc(r.code?.match(/.{1,4}/g)?.join('-')||'')+'</span>'+button('copy','copy','কোড কপি')+'</div></div>')+
    '<div class="seats room-grid">'+Array.from({length:r.relay?Arena.MAX_TABLE_SEATS:4},(_,i)=>{
      const p=people[i];
      return '<div class="'+(!p?'vacant':p.away?'away':i===seat?'mine':'occupied')+'">'+
        (p?'<span data-unit="'+i+'">'+portrait(p.avatar)+'</span><strong>'+esc(p.name)+'</strong><small>'+
          (p.away?'সংযোগ নেই':(p.mic?'● ':'')+(i===r.lead?'Host':'Player '+bn(i+1))+(i===seat?' · আপনি':''))+'</small>':
          icon('people')+'<small>খালি আসন</small>')+'</div>';
    }).join('')+'</div>'+
    (r.relay?'<div class="room-status"><i></i>'+(r.recovering?'সংযোগ ফেরানো হচ্ছে…':bn(people.filter(p=>!p.away).length)+' / '+bn(Arena.MAX_TABLE_SEATS)+' জন · '+(r.host?'আপনি হোস্ট':'রুমে যুক্ত হয়েছেন'))+'</div>'+
      '<div id="actions" class="tools lobby-actions"></div>':'')+
    (r.host && r.relay?'<button class="soft '+(r.swaps?'on':'')+'" data-do="swaps">০ ও ৭ হাত বদল · '+(r.swaps?'চালু':'বন্ধ')+'</button>':r.relay?'<small>০ ও ৭ হাত বদল · '+(r.swaps?'চালু':'বন্ধ')+'</small>':'')+
    (r.host && !r.quick?(r.recovering||people.some(p=>p.away)?'<small>খেলোয়াড় ফিরে আসার অপেক্ষায়…</small>':people.length>1?cta('deal','খেলা শুরু করুন','bolt'):'<small>বন্ধুদের রুম কোড দিন</small>'):!r.quick?'<small>হোস্ট খেলা শুরু করবেন</small>':'<small>ম্যাচের জন্য অন্তত ২ জন দরকার</small>')+
    '<button class="soft" data-do="exit">রুম ছাড়ুন</button></div></div>';
  if(r.relay){toolbar();if(!voiceMeter)monitor();}
  if(r.quick && r.countdown){
    const tick=()=>{if($('#clock')) $('#clock').textContent='খেলা শুরু হবে '+bn(Math.max(0,Math.ceil((r.countdown-Date.now())/1000)))+' সেকেন্ডে';};
    tick();clock=setInterval(tick,500);
  }
}
function mount() {
  cancelSwipe?.();pending='';scene='arena';seen='';selected=null;charged=false;
  app.innerHTML='<div class="arena '+(isTable()?'table-mode':'')+'"><header class="between head">'+
    button('leave','back','ম্যাচ থেকে বের হন')+
    '<button class="gamelabel" data-do="studio" aria-label="টেবিল ও কার্ড সাজান"><b>UNO</b> POWER HOUSE</button><div class="tools" id="actions"></div></header>'+
    '<div class="squad" id="opponents"></div>'+
    '<div class="table"><div class="orbit"></div><div class="packs">'+
    '<button id="pile" data-do="draw" aria-label="কার্ড নিন"><span class="backface">'+(isTable()?packLogo:icon('bolt'))+'</span><b id="cost"></b></button>'+
    '<div id="top"></div></div><div id="clan"></div></div>'+
    '<div class="status" role="status" aria-live="polite"></div>'+
    '<div class="between self" id="self"></div>'+
    '<div class="hand" id="hand"><div class="spread"></div></div>'+
    '<div id="control" class="between"></div></div>';
  cancelSwipe=swipe();Encore.reset();
  if(online) monitor();
}
function toolbar(){
  const r=online;
  if(!$('#actions'))return;
  const html=online?
    button('mic',r.local?'mic':'off',r.local?'মাইক বন্ধ':'মাইক চালু',r.local?'hot':'')+
    button('voices',r.speaker?'sound':'quiet','ভয়েস সেটিংস')+
    button('chat','chat','চ্যাট',unread?'dot':''):
    button('rules','book','খেলার নিয়ম')+button('settings','settings','সেটিংস');
  const bar=$('#actions');
  if(bar.dataset.key!==html){bar.innerHTML=html;bar.dataset.key=html;}
}
function players(){
  const s=game;
  $('#opponents').classList.toggle('many',people.length>4);
  $('#opponents').innerHTML=people.map((p,i)=>{
    if(i===seat)return '';
    const v=s.players[i], n=v.count??v.hand.length;
    return '<div data-live="'+(p.mic?'on':'off')+'" class="player '+(v.out?'out':i===s.turn?'current':'')+'"><div class="unit" data-unit="'+i+'">'+portrait(p.avatar)+
      '<span class="total">'+(v.out?'×':bn(n))+'</span></div><strong>'+esc(p.name)+'</strong>'+
      '<small>'+(v.out?'বাদ':p.away?'সংযোগ নেই':(p.mic?'● ':'')+
      (p.bot?'AI ':online?.lead===i?'Host ':'')+(isTable()?(n===1?'UNO!':i===s.turn?'চাল দিচ্ছেন':''):bn(v.charge)+'/৩ ⚡'))+'</small></div>';
  }).join('');
  const me=s.players[seat];
  if(isTable()){
    const missing=s.call>=0 && !me.out && !interrupted(), mine=s.call===seat;
    const callButton=missing ? '<button data-do="declare" class="soft '+(mine?'call':'catch')+'">'+(mine?'UNO!':'ধরুন +২')+'</button>' :
      myTurn() && me.hand.length===2?'<button data-do="arm" class="soft call '+(armed?'armed':'')+'">'+(armed?'UNO ✓':'UNO!')+'</button>':
      me.hand.length===1?'<small class="gold">UNO!</small>':'';
    $('#self').innerHTML='<div class="row"><span data-unit="'+seat+'">'+portrait(opt.avatar)+'</span><b>'+(me.out?'বাদ · দর্শক':'আপনি · '+bn(me.hand.length)+'<small> / ২৫</small>')+'</b></div>'+
      '<div class="tools">'+callButton+
      (me.hand.length?'<button class="soft show-hand" data-do="handview">'+icon('cards')+' সব দেখুন</button>':'')+
      (online?'<button class="soft" data-do="rules">নিয়ম</button>':'')+'</div>';
    return;
  }
  $('#self').innerHTML='<div class="row"><span data-unit="'+seat+'">'+portrait(opt.avatar)+'</span><b>আপনি · '+bn(me.hand.length)+'<small> / ২২</small></b></div><div class="powerline">'+icon('bolt')+
    [0,1,2].map(i=>'<i class="'+(i<me.charge?'lit':'')+'"></i>').join('')+
    '<button class="soft '+(charged?'on':'')+'" data-do="charge" '+(Arena.full(s,seat)&&myTurn()?'':'disabled')+'>'+(s.debt?'ঢাল':charged?'বুস্ট ✓':'বুস্ট')+'</button></div>';
}
function myTurn(){return !interrupted() && game && game.turn===seat && game.winner<0 && !game.players[seat].out;}
function hand(){return game.players[seat].hand;}
function playable(c){return myTurn() && (charged || Arena.legal(game,c));}
function moveText(){
  const s=game, a=s.last;
  if(!a) return isTable()?'রং, নম্বর বা চিহ্ন মেলান':'প্রাণী, নম্বর বা চিহ্ন মেলান';
  const name=a.by===seat?'আপনি':people[a.by].name;
  if(a.type==='catch')return people[a.target].name+' · UNO ডাকেননি · +২';
  if(a.out) return name+' বাদ পড়েছেন';
  if(a.type==='color') return name+' · '+colors[s.clan]+' · '+bn(a.n)+'টি নিয়েছেন';
  if(a.pass===true)return name+' · চাল স্কিপ করেছেন';
  if(a.type==='take') return name+' '+bn(a.n)+'টি কার্ড নিয়েছেন';
  if(a.type==='shield') return name+' ঢাল দিয়ে আক্রমণ ঠেকিয়েছেন';
  return name+' · '+rankOf(Arena.top(s))+(a.boost?' +৩':'')+(a.n?' · আরও '+bn(a.n)+'টি':'');
}
function refresh(){
  const s=game;
  const key=epoch+'-'+s.revision+'-'+!!interrupted();
  if(seen!==key)armed=false;
  toolbar();players();
  if(seen===key){Encore.update(s);return;}
  const first=!seen;
  seen=key;
  charged=false;selected=null;

  if(['wild','swap','roulette','handview'].includes(panel)) hide();
  const c=Arena.top(s);
  $('#top').innerHTML=paint(c);
  $('#top').setAttribute('aria-label',rankOf(c));
  $('.roulette-show')?.remove();
  if(!first && s.last?.type==='color' && s.last.revealed?.length && !opt.light &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    // Each revealed card is a public draw. Short playback does not block the
    // next turn or hold up online clients; an ensuing move dismisses it.
    const cards=s.last.revealed;
    const step=Math.min(330,Math.max(90,Math.round(1900/cards.length)));
    const reveal=document.createElement('div');reveal.className='roulette-show';
    reveal.setAttribute('aria-hidden','true');
    reveal.innerHTML=cards.map((card,i)=>'<span class="reveal-face" style="--ms:'+step+'ms;--delay:'+i*step+'ms">'+tableFace(card)+'</span>').join('');
    $('.table').append(reveal);setTimeout(()=>reveal.remove(),step*cards.length+60);
  }
  $('#top').className=!first && s.last?.type==='play'?'land':'';
  if(!first && s.last?.type==='play' && !opt.light && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const origin=$('[data-unit="'+s.last.by+'"]')?.getBoundingClientRect(),target=$('#top').getBoundingClientRect();
    const x=origin?(origin.left+origin.width/2-target.left-target.width/2)*.62:0;
    const y=origin?(origin.top+origin.height/2-target.top-target.height/2)*.7:52;
    $('#top').animate([{transform:'translate('+x+'px,'+y+'px) scale(.53) rotate(-15deg)'},{transform:'rotate(7deg) scale(1.04)',offset:.82},{transform:'rotate(4deg)'}],{duration:260,easing:'ease-out'});
  }
  $('#cost').textContent=s.debt?'+'+bn(s.debt):myTurn() && Arena.canTake(s)?'কার্ড নিন':'ডেক';
  $('#pile').disabled=!myTurn() || !Arena.canTake(s);
  $('#clan').innerHTML='<span class="tag '+(isTable()?'hue':'c')+s.clan+'">'+icon('flip',s.direction<0?'rev':'')+(s.roulette?'রং বাছাই':(isTable()?colors:clans)[s.clan])+'</span>';
  $('.status').innerHTML='<strong class="'+(myTurn()?'active':'')+'">'+
    (s.players[seat].out?'আপনি দর্শক':myTurn()?'আপনার চাল':esc(people[s.turn].name)+' এর চাল')+
    (s.debt?' <span class="red">+'+bn(s.debt)+' আক্রমণ</span>':'')+'</strong><small>'+esc(moveText())+'</small>';
  if(interrupted()) $('.status').innerHTML='<strong class="gold">'+(online.departing?'হোস্ট বদল হচ্ছে…':'আবার সংযোগ হচ্ছে…')+'</strong><small>অ্যাপ খোলা রাখুন</small>';
  renderHand();
  Encore.update(s);
  if(s.roulette && myTurn() && !panel) chooseColor(true);
  if(!online) {
    resume=s.winner<0?s:null;store('onu-offline-v1',resume);
    schedule();
  }
  if(s.winner>=0 && !final){
    final=true;opt.games++;
    if(s.winner===seat) {opt.score+=s.points;opt.wins++;}
    opt.history.unshift({mode:online?'অনলাইন':'অফলাইন',size:people.length,winner:people[s.winner].name});
    opt.history=opt.history.slice(0,8);save();
    winScreen();Encore.victory();
  }
}
function schedule(){
  clearTimeout(aiTimer);
  if(online || scene!=='arena'||!game||document.hidden||!shade.hidden||myTurn()||game.winner>=0)return;
  aiTimer=setTimeout(()=>{
    if(online || !game || !shade.hidden) return;
    const a=game.call===seat?{type:'catch',rev:game.revision}:Arena.choose(game);
    if(Arena.act(game,game.turn,a))refresh();
  },game.call===seat?2700:850);
}
function winScreen(){
  const i=game.winner, p=people[i];
  openPanel('won','ম্যাচের ফলাফল','<div class="stack result">'+icon('cup')+portrait(p.avatar)+
    '<h2>'+(i===seat?'আপনি জিতেছেন!':esc(p.name)+' জিতেছেন')+'</h2><p class="gold">+'+bn(game.points)+' পয়েন্ট · '+bn(game.revision)+' চাল</p>'+
    (!online || online.host?cta('again','আবার খেলুন','flip'):'<small>পরের ম্যাচ হোস্ট শুরু করতে পারবেন।</small>')+
    '<button class="soft" data-do="home">হোমে ফিরুন</button></div>','home');
}
function shownHand(){
  const cards=hand().slice();
  if(opt.sort)cards.sort((a,b)=>(opt.sort===2?Number(playable(b))-Number(playable(a)):0)||a.clan-b.clan||a.id-b.id);
  return cards;
}
function renderHand(){
  const rail=$('#hand'), spread=$('.spread');
  const old=rail.scrollLeft;
  const cards=shownHand();
  const ids=cards.map(c=>c.id).join(',');
  if(spread.dataset.ids!==ids) {
    const existing=new Map(Array.from(spread.children, el=>[+el.dataset.card,el]));
    const nodes=cards.map(c=>{
      const tag=c.clan+'-'+c.kind;
      let el=existing.get(c.id);
      if(el?.dataset.face===tag)return el;
      el=document.createElement('button');el.type='button';
      el.dataset.card=c.id;el.dataset.face=tag;el.className='card';
      el.setAttribute('aria-label',isTable()?colors[c.clan]+' '+tableTitle(c):clans[c.clan]+' '+title(c));
      el.innerHTML=paint(c);return el;
    });
    spread.dataset.ids=ids;
    spread.replaceChildren(...nodes);
    rail.scrollLeft=opt.sort===2?0:old;
    if(game.drawn!=null)spread.querySelector('[data-card="'+game.drawn+'"]')?.scrollIntoView({block:'nearest',inline:'center'});
  }
  Array.from(spread.children).forEach((el,i)=>{
    const c=cards[i];
    const allowed=playable(c);
    el.classList.toggle('can',allowed);
    el.classList.toggle('dim',myTurn() && !allowed);
    el.classList.toggle('selected',selected===c.id);
    el.setAttribute('aria-pressed',String(c.id===selected));
  });
  control();
}
function viewHand(){
  if(!game||!hand().length)return;
  const count=hand().filter(playable).length;
  openPanel('handview','আমার হাত · '+bn(hand().length),'<div class="stack"><small>'+
    (myTurn()?'খেলা যাবে · '+bn(count)+'টি। কার্ড চাপলে সেটি বাছাই হবে।':'কার্ড চাপলে তার কাজ দেখতে পাবেন।')+
    '</small><div class="hand-grid">'+shownHand().map(c=>
      '<button data-do="inspect'+c.id+'" class="hand-tile '+(playable(c)?'available':'')+'" aria-label="'+
      esc(colors[c.clan]+' '+tableTitle(c)+(playable(c)?' · খেলা যাবে':''))+'">'+tableFace(c)+
      (playable(c)?'<i>'+icon('check')+'</i>':'')+'</button>').join('')+'</div></div>');
}
function control(){
  const c=hand().find(x=>x.id===selected);
  const ok=!!c && playable(c);
  const can=hand().some(playable);
  if(myTurn() && !can && (!online||online.host||game.passEnabled===true) && Arena.canPass(game)){
    $('#control').innerHTML='<div class="hint">মিল নেই</div><button class="soft pass-turn" data-do="pass">স্কিপ</button>'+cta('draw','কার্ড নিন','cards');
    return;
  }
  if(isTable()){
    const hint=interrupted()?'সংযোগের জন্য অপেক্ষা করুন':game.roulette && myTurn()?'যে রং ওঠা পর্যন্ত কার্ড নেবেন':c?(game.swaps===false&&['0','7'].includes(c.kind)?'সাধারণ নম্বর কার্ড।':tableHint(c)):
      !myTurn()?'কার্ডে চাপলে তার কাজ দেখবেন':game.drawn!=null?'নতুন কার্ডটি খেলুন':
      game.debt?(can?'সমান বা বড় + কার্ড খেলুন':'আক্রমণের কার্ড নিন'):
      can?'কার্ড চাপুন, তারপর চাল দিন বা ওপরে টানুন':'মিল নেই। ডেক থেকে কার্ড নিন।';
    $('#control').innerHTML='<div class="hint">'+esc(hint)+'</div>'+
      (myTurn() && game.roulette?cta('roulette','রং বাছুন','shift'):ok?cta('play','চাল দিন','bolt'):
       myTurn() && Arena.canTake(game)?cta('draw',game.debt?bn(game.debt)+'টি নিন':'কার্ড নিন','cards',can?'violet':''):'');
    return;
  }
  const text=c?info(c):!myTurn()?'কার্ডে চাপলে ক্ষমতা দেখবেন':charged?'কার্ড বাছুন · আক্রমণে +৩':!can?(Arena.full(game,seat)?'চার্জ ব্যবহার করতে পারেন।':'মিল নেই। কার্ড নিন।'):game.debt?'আক্রমণ বাড়ান বা ফেরত দিন':'চাল দিতে কার্ড ওপরে টানুন';
  $('#control').innerHTML='<div class="hint">'+esc(text)+'</div>'+
    (ok?cta('play','চাল দিন','bolt'):myTurn()?cta('draw',bn(game.debt||1)+'টি নিন','cards',can?'violet':''):'');
}
function pick(id,send=false){
  const c=hand().find(x=>x.id===id);
  if(!c) return;
  if((send||selected===id) && playable(c)){
    selected=id;
    decide();
    return;
  }
  if(send && !playable(c)) return toast(myTurn()?'এই চালটি দেওয়া যাবে না।':'আপনার পালার জন্য অপেক্ষা করুন।');
  selected=id===selected?null:id;
  renderHand();
  if(selected!==null){
    Encore.sound('lift');
    $('#hand [data-card="'+id+'"]')?.scrollIntoView({block:'nearest',inline:'nearest',behavior:opt.light?'auto':'smooth'});
  }
}
function chooseColor(roulette=false){
  openPanel(roulette?'roulette':'wild',roulette?'কোন রং তুলবেন?':'পরের রং বেছে নিন',
    '<div class="seats">'+colors.slice(0,4).map((n,i)=>
      '<button class="choice choose-color hue'+i+'" data-do="'+(roulette?'roll':'clan')+i+'"><i></i>'+n+'</button>').join('')+'</div>');
}
function decide(clan,target){
  const c=hand().find(x=>x.id===selected);
  if(!c || !playable(c))return;
  if(isTable() && game.swaps!==false && c.kind==='7' && hand().length>1 && target===undefined){
    openPanel('swap','কার সঙ্গে হাত বদলাবেন?','<div class="stack">'+people.map((p,i)=>{
      const q=game.players[i];
      return i===seat || q.out?'':'<button class="choice" data-do="swap'+i+'">'+portrait(p.avatar)+esc(p.name)+' · '+bn(q.count??q.hand.length)+'টি</button>';
    }).join('')+'</div>');return;
  }
  if(c.clan===4 && clan===undefined && c.kind!=='roulette') {
    if(isTable())return chooseColor();
    openPanel('wild','পরের দল বেছে নিন','<div class="seats">'+clans.slice(0,4).map((n,i)=>
      '<button class="choice" data-do="clan'+i+'">'+portrait(i)+n+'</button>').join('')+'</div>');
    return;
  }
  hide();
  action({type:'play',id:c.id,boost:charged,clan,target,call:armed});
}
let pending='';
function action(a) {
  if(!myTurn()) return;
  a.rev=game.revision;
  if(online){
    const token=epoch+'-'+a.rev;
    if(pending===token) return;
    pending=token;online.play(a);
    setTimeout(()=>{if(pending===token)pending='';},350);
  } else if(Arena.act(game,seat,a)) refresh();
}
let cancelSwipe=null;
function swipe() {
  const rail=$('#hand');
  let grab=null,ignore=0,frame=0;
  function clear(g=grab){
    if(!g)return;
    g.el.classList.remove('ghost-source');$('#top')?.classList.remove('drop-ready');
    g.ghost?.remove();if(grab===g)grab=null;
    cancelAnimationFrame(frame);frame=0;
  }
  function lift(g){
    const rect=g.el.getBoundingClientRect(), ghost=g.el.cloneNode(true);
    ghost.removeAttribute('data-card');ghost.removeAttribute('aria-label');ghost.setAttribute('aria-hidden','true');
    ghost.className='swipe-ghost';ghost.style.cssText='left:'+rect.left+'px;top:'+rect.top+'px;width:'+rect.width+'px;height:'+rect.height+'px';
    document.body.append(ghost);g.ghost=ghost;g.rect=rect;g.el.classList.add('ghost-source');
  }
  function render(g){
    const x=Math.max(-64,Math.min(64,g.dx*.42)), y=Math.min(10,g.dy);
    g.ghost.style.transform='translate3d('+x+'px,'+y+'px,0) rotate('+Math.max(-8,Math.min(8,x*.09))+'deg) scale(1.06)';
    $('#top')?.classList.toggle('drop-ready',-g.dy>g.threshold && g.valid);
  }
  function settle(g,played=false){
    if(!g.ghost){clear(g);return;}
    const ghost=g.ghost, target=$('#top')?.getBoundingClientRect();
    grab=null;cancelAnimationFrame(frame);frame=0;$('#top')?.classList.remove('drop-ready');
    if(opt.light||matchMedia('(prefers-reduced-motion: reduce)').matches){clear(g);return;}
    ghost.style.transition='transform 180ms cubic-bezier(.2,.8,.2,1),opacity 160ms ease';
    if(played&&target&&!panel){
      const scale=Math.min(1.35,target.width/g.rect.width);
      ghost.style.transform='translate3d('+(target.left+target.width/2-g.rect.left-g.rect.width/2)+'px,'+(target.top+target.height/2-g.rect.top-g.rect.height/2)+'px,0) rotate(3deg) scale('+scale+')';
      ghost.style.opacity='0';
    }else ghost.style.transform='translate3d(0,0,0) scale(1)';
    setTimeout(()=>{ghost.remove();g.el.classList.remove('ghost-source');},190);
  }
  rail.onpointerdown=e=>{
    const el=e.target.closest('.card');
    if(!el||!e.isPrimary||e.button>0)return;
    unlock();clear();
    const c=hand().find(c=>c.id===+el.dataset.card),rect=el.getBoundingClientRect();
    grab={el,x:e.clientX,y:e.clientY,id:e.pointerId,rev:game.revision,time:performance.now(),dx:0,dy:0,
      threshold:Math.max(34,Math.min(56,rect.height*.29)),valid:playable(c)};
    el.setPointerCapture(e.pointerId);
  };
  rail.onpointermove=e=>{
    const g=grab;if(!g||e.pointerId!==g.id)return;
    g.dx=e.clientX-g.x;g.dy=e.clientY-g.y;
    if(!g.dir&&Math.hypot(g.dx,g.dy)>7){
      g.dir=Math.abs(g.dx)>Math.abs(g.dy)*.85?'x':g.dy<0?'y':'down';
      if(g.dir==='y')lift(g);
    }
    if(g.dir!=='y')return;
    if(e.cancelable)e.preventDefault();
    if(!frame)frame=requestAnimationFrame(()=>{frame=0;if(grab===g&&g.ghost)render(g);});
  };
  rail.onpointercancel=e=>{if(e.pointerId===grab?.id)clear();};
  rail.onlostpointercapture=e=>{if(e.pointerId===grab?.id)clear();};
  rail.onpointerup=e=>{
    if(!grab||e.pointerId!==grab.id)return;
    const g=grab;ignore=Date.now()+340;
    if(!game||g.rev!==game.revision){clear(g);return;}
    const dy=g.y-e.clientY, dx=Math.abs(g.x-e.clientX), elapsed=Math.max(1,performance.now()-g.time);
    if(g.dir==='x'||g.dir==='down'||dx>Math.max(20,dy*1.05)){settle(g);return;}
    const fast=dy>=24&&dy/elapsed>.62;
    if(dy>=g.threshold||fast){
      const id=+g.el.dataset.card,before=game.revision;
      pick(id,true);
      settle(g,!!g.valid&&(game.revision!==before||!panel));
    }else{
      settle(g);
      if(Math.abs(dy)<12&&dx<13)pick(+g.el.dataset.card);
    }
  };
  rail.onclick=e=>{const el=e.target.closest('.card');if(el&&(!e.detail||Date.now()>ignore))pick(+el.dataset.card);};
  return ()=>clear();
}
function messages(){
  const el=$('#messages');
  if(!el)return;
  el.innerHTML=chat.map(m=>'<p><strong class="gold">'+esc(m.name)+'</strong> '+esc(m.text)+'</p>').join('')||'<small>এই ম্যাচে এখনো কোনো মেসেজ নেই।</small>';
  el.scrollTop=el.scrollHeight;
}
function openChat(){
  unread=0;toolbar();
  openPanel('chat','লাইভ চ্যাট','<div class="stack"><div id="messages" role="log"></div><form id="say" class="row"><input id="msg" maxlength="160" autocomplete="off" placeholder="মেসেজ লিখুন…" aria-label="মেসেজ"><button class="round hot" aria-label="পাঠান">'+icon('send')+'</button></form></div>');
  messages();
  let sent=0;
  $('#say').onsubmit=e=>{
    e.preventDefault();
    const text=$('#msg').value.trim();
    if(!text)return;
    if(Date.now()-sent<600)return toast('একটু পরে পাঠান।');
    sent=Date.now();
    if(online.send({t:'say',text})) $('#msg').value='';else toast('সংযোগ ফিরলে আবার পাঠান।');
  };
}
const routeNames={speaker:'লাউডস্পিকার',earpiece:'ইয়ারপিস',headset:'হেডসেট',system:'ফোনের ডিফল্ট',paused:'ভয়েস বিরতিতে'};
function updateRoute(){
  const r=online, status=$('#audio-output');
  if(!r?.native||!status)return;
  status.textContent=!r.speaker?'শোনা বন্ধ আছে':r.outputDevice==='paused'?'ভয়েস বিরতিতে · আবার আউটপুট বাছুন':
    'এখন চলছে · '+(routeNames[r.outputDevice]||routeNames.system);
  all('[data-route]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.route===r.outputChoice)));
}
function voices(){
  const r=online;
  if(!r)return;
  const scroll=panel==='voices'?sheet.scrollTop:0;
  openPanel('voices','ভয়েস চ্যাট','<div class="stack"><div class="voice-main">'+
    '<button class="soft '+(r.speaker?'on':'')+'" aria-pressed="'+r.speaker+'" data-do="listen">'+icon(r.speaker?'sound':'quiet')+(r.speaker?' শোনা চালু':' শোনা বন্ধ')+'</button>'+
    '<button class="soft '+(r.local?'on':'')+'" aria-pressed="'+!!r.local+'" data-do="mic">'+icon(r.local?'mic':'off')+(r.local?' মাইক চালু':' মাইক বন্ধ')+'</button></div>'+
    (r.native?'<section class="output-box"><strong id="audio-output" role="status"></strong><div class="route-picker">'+
      [['auto','অটো'],['speaker','লাউডস্পিকার'],['earpiece','ইয়ারপিস']].map(([id,text])=>
        '<button class="soft" data-do="route" data-route="'+id+'">'+text+'</button>').join('')+'</div>'+
      '<small>ভলিউম বাড়াতে ফোনের ভলিউম বোতাম চাপুন। অটো মোডে হেডসেট থাকলে সেটি আগে ব্যবহার হবে।</small></section>':'')+
    people.map((p,i)=>i===seat||p.bot?'':'<div class="between setting"><b class="fill">'+esc(p.name)+'</b>'+button('mute'+i,r.muted.has(i)?'quiet':'sound',r.muted.has(i)?'আবার শুনুন':'শুধু আমার জন্য মিউট')+
      (r.host?'<button class="soft" data-do="lock'+i+'">'+(p.locked?'অনুমতি দিন':'মাইক বন্ধ')+'</button>':'')+'</div>').join('')+
    '<small>'+(r.native?'অ্যাপ মিনিমাইজ করলেও মাইক চালু থাকবে।':'মাইক চালু রাখতে অ্যাপ খোলা রাখুন।')+'</small></div>');
  updateRoute();sheet.scrollTop=scroll;
}
let probes=new Map();
function stopMeters(){
  clearInterval(voiceMeter);voiceMeter=null;Encore.duck(false);
  probes.forEach(p=>p.src.disconnect());
  probes.clear();
}
function monitor(){
  stopMeters();
  voiceMeter=setInterval(()=>{
    if(!online || (!ac&&!online.native) || document.hidden) return;
    people.forEach((p,i)=>{
      if(online.native){
        const active=!!p.mic&&NativeRoom.talking(online.routes?.[i]);
        $('[data-unit="'+i+'"] .portrait')?.classList.toggle('talking',active);
        return;
      }
      const tr=online.inputs.get(i);
      let entry=probes.get(i);
      if(entry && entry.tr!==tr) {entry.src.disconnect();probes.delete(i);entry=null;}
      if(tr && !entry){
        const src=ac.createMediaStreamSource(new MediaStream([tr])),an=ac.createAnalyser();
        an.fftSize=256;src.connect(an);
        entry={tr,src,an,buf:new Uint8Array(256)};probes.set(i,entry);
      }
      let active=false;
      if(entry){entry.an.getByteTimeDomainData(entry.buf);active=entry.buf.some(n=>Math.abs(128-n)>6);}
      $('[data-unit="'+i+'"] .portrait')?.classList.toggle('talking',active);
    });
    Encore.duck(!!online.local||!!document.querySelector('.portrait.talking')||(!online.relay&&people.some(p=>p.mic)));
  },145);
}
window.pauseVoice=()=>{
  if(online?.local || online?.starting) online.microphone(false);
};
document.addEventListener('visibilitychange',()=>{
  Encore.levels();
  if(document.hidden){if(!online?.native)pauseVoice();clearTimeout(aiTimer);}
  else {schedule();if(online){online.mix();if(online.native)online.tick();}}
});
window.addEventListener('pagehide',()=>online?.close());
function leave(){
  openPanel('leave',online?'ম্যাচ ছাড়বেন?':'ম্যাচ বিরতি','<div class="stack"><p>'+
    (online?(online.host?'বের হলে সংযুক্ত একজনকে হোস্ট করার চেষ্টা হবে। আপনার হয়ে AI খেলবে।':'বের হলে আপনার জায়গায় AI খেলবে।'):'আপনার ম্যাচ সেভ করা আছে। পরে আবার খেলতে পারবেন।')+
    '</p>'+cta('close','খেলায় ফিরুন','flip')+'<button class="soft" data-do="'+(online?'exit':'home')+'">হোমে ফিরুন</button></div>');
}
window.goBack=()=>{
  if(online?.departing)return true;
  if(panel==='won') home();
  else if(panel==='studio'&&returnStyle==='settings'){returnStyle='';settings();}
  else if(panel==='catalogdetail'&&galleryOrigin==='peek'){galleryOrigin='';hide();}
  else if(panel==='catalogdetail')powers(galleryFilter,galleryScroll);
  else if(panel==='powers'&&galleryOrigin==='rules'){galleryOrigin='';rules();}
  else if(panel){hide();schedule();}
  else if(scene==='arena')leave();
  else if(scene==='lobby' && online?.people.length){
    openPanel('exitroom','রুম ছাড়বেন?','<div class="stack">'+
      (online.host?'<p>আপনি বের হলে এই রুম বন্ধ হবে।</p>':'')+
      cta('close','রুমে ফিরুন','back')+'<button class="soft" data-do="exit">রুম ছাড়ুন</button></div>');
  }
  else if(scene==='lobby')home();
  else return false;
  return true;
};
document.addEventListener('keydown',e=>{if(e.key==='Escape')goBack();});
document.addEventListener('click',async e=>{
  const avatar=e.target.closest('[data-avatar]');
  if(avatar){all('[data-avatar]').forEach(a=>{a.classList.toggle('picked',a===avatar);a.setAttribute('aria-pressed',String(a===avatar));});return;}
  if(e.target===shade && panel!=='won'){goBack();return;}
  const b=e.target.closest('[data-do]');
  if(!b || b.disabled)return;
  const k=b.dataset.do;
  unlock();
  if(k==='online'||k==='offline'||k==='create')Encore.sound('open');else if(k!=='sound')fx();
  if(k==='close'){goBack();}
  else if(k==='exit'){
    const r=online;
    hide();if(r)await r.depart();
    if(online===r) home();
  }
  else if(k==='home')home();
  else if(k==='studio'){returnStyle=panel;studio();}
  else if(k==='stylepick'||k==='resetlook'){
    if(k==='resetlook')Object.assign(opt,{theme:0,scale:1,finish:0,sort:0,bass:1});
    else opt[b.dataset.part]=Number(b.dataset.value);
    save();Encore.levels();
    all('[data-do=stylepick]').forEach(n=>n.setAttribute('aria-pressed',String(opt[n.dataset.part]===Number(n.dataset.value))));
    if(b.dataset.part==='bass')Encore.sound('ten');
    if(scene==='arena'){renderHand();$('#hand').scrollLeft=0;}
  }
  else if(k==='peek'){
    const c=galleryCatalog().items.find(c=>c.kind===b.dataset.kind&&c.clan===Number(b.dataset.clan));
    if(c){galleryOrigin='peek';galleryFilter=c.clan;catalogDetail(c.id);Encore.sound(c.kind);}
  }
  else if(k==='profile')profile();
  else if(k==='settings'){settings();if(!checking&&Date.now()-lastUpdateCheck>30000)checkUpdate();}
  else if(k==='update')checkUpdate();
  else if(k==='downloadupdate')startUpdate();
  else if(k==='installupdate')installUpdate();
  else if(k==='cancelupdate'){window.AndroidUpdate?.cancel();syncDownload();}
  else if(k==='voicenotifications'){try{window.AndroidUpdate?.voiceNotifications();}catch{toast('ফোনের সেটিংস থেকে নোটিফিকেশন পরিবর্তন করুন।');}}
  else if(/^motion[012]$/.test(k)){
    opt.quality=+k.slice(-1);opt.light=!opt.quality;save();
    all('.motion-options button').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.do===k)));
  }
  else if(['sound','haptic','shake','auto'].includes(k)){
    opt[k]=!opt[k];save();Encore.levels();
    if(panel==='settings'){
      b.classList.toggle('on',opt[k]);b.setAttribute('aria-checked',String(opt[k]));
      if(k==='haptic'&&opt.haptic)navigator.vibrate?.(18);
    }else home();
    if(k==='auto'&&opt.auto)checkUpdate();
  }
  else if(k==='rules')rules();
  else if(k==='stats')stats();
  else if(k==='powers'){galleryOrigin=panel==='rules'?'rules':'';powers();}
  else if(k==='catalogback'){if(galleryOrigin==='peek')galleryOrigin='';powers(galleryFilter,galleryScroll);}
  else if(k.startsWith('catalogcard'))catalogDetail(+k.slice(11));
  else if(k.startsWith('catalog'))powers(+k.slice(7));
  else if(k==='offline')offline();
  else if(k.startsWith('size')){count=+k[4];offline();}
  else if(k==='start'||k==='resume') beginOffline(k==='resume');
  else if(k==='online')connect();
  else if(k==='create'||k==='quick')enter(k);
  else if(k==='swaps'){
    if(online?.host && !online.state){online.swaps=!online.swaps;online.broadcast();}
    else if(!online){opt.swaps=!opt.swaps;save();offline();}
  }
  else if(k==='deal')online.begin();
  else if(k==='copy'){
    try{await navigator.clipboard.writeText(online.code);toast('কোড কপি হয়েছে।');}
    catch{toast('কোডটি চেপে ধরে কপি করুন।');}
  }
  else if(k==='again')online?online.begin():beginOffline();
  else if(k==='leave')leave();
  else if(k==='handview')viewHand();
  else if(k.startsWith('inspect')){
    const id=+k.slice(7);
    hide();selected=null;pick(id);
    const el=$('.spread [data-card="'+id+'"]');
    if(el)el.scrollIntoView({block:'nearest',inline:'center',behavior:opt.light?'auto':'smooth'});
    schedule();
  }
  else if(k==='play')decide();
  else if(k.startsWith('clan'))decide(+k[4]);
  else if(k==='arm'){armed=!armed;players();}
  else if(k==='declare'){
    const a={type:game.call===seat?'call':'catch',rev:game.revision};
    if(online)online.play(a);
    else if(Arena.act(game,seat,a)){store('onu-offline-v1',game);refresh();}
  }
  else if(k==='roulette')chooseColor(true);
  else if(k.startsWith('roll')){hide();action({type:'color',clan:+k[4]});}
  else if(k.startsWith('swap'))decide(undefined,+k[4]);
  else if(k==='pass')action({type:'pass'});
  else if(k==='draw')action({type:'take'});
  else if(k==='charge'){
    if(game.debt)action({type:'shield'});
    else{charged=!charged;players();renderHand();}
  }
  else if(k==='chat')openChat();
  else if(k==='voices')voices();
  else if(k==='mic'){
    if(interrupted()) return toast('সংযোগ ফিরলে মাইক চালু করুন।');
    if(!online?.people[seat]||online.people[seat].locked) return toast('হোস্ট মাইক বন্ধ রেখেছেন।');
    b.disabled=true;
    await online.microphone(!online.local);
    if(online){toolbar();if(panel==='voices')voices();}
  }
  else if(k==='listen'){online.listen(!online.speaker);toolbar();voices();}
  else if(k==='route'&&online?.native){
    if(!online.speaker){online.speaker=true;online.mix();toolbar();voices();}
    if(!NativeRoom.output(online,b.dataset.route))toast('রুমে সংযোগ হলে আবার চেষ্টা করুন।');
  }
  else if(k.startsWith('mute')){online.mute(+k[4]);voices();}
  else if(k.startsWith('lock'))online.lock(+k[4]);
});
home();
if(opt.auto && location.protocol!=='file:')checkUpdate();
