'use strict';
const paths = {
  bolt:'M13 2 4 14h7l-1 8 10-13h-8l1-7Z',
  sound:'M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8M19 5q7 7 0 14',
  quiet:'M3 9h4l5-5v16l-5-5H3ZM16 9l6 6m0-6-6 6',
  settings:'M10 3l.6-1h3L15 5l2 .8 3-.3 2 3-2 2v3l2 2-2 3-3-.3-2 .8-1.4 3h-3L9 19l-2-.8-3 .3-2-3 2-2v-3l-2-2 2-3 3 .3L9 5ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
  cup:'M7 3h10v6q0 6-5 6T7 9ZM7 5H3q0 7 5 7M17 5h4q0 7-5 7M12 15v5m-4 1h8',
  cards:'M9 4h11v16H9zM6 6 2 7l3 13 2-.5M15 8l-3 5h3l-1 3 3-5h-3l1-3Z',
  book:'M12 6Q6 2 2 5v14q5-3 10 1 5-4 10-1V5q-4-3-10 1Zm0 0v14',
  world:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q9 10 0 20-9-10 0-20Z',
  people:'M8 11a4 4 0 1 1 0-8 4 4 0 1 1 0 8ZM2 21v-2a6 5 0 0 1 12 0v2M15 4a3.5 3.5 0 0 1 0 7m2 3q5 0 5 6',
  bot:'M4 8h16a2 2 0 0 1 2 2v9H2v-9a2 2 0 0 1 2-2ZM12 8V4m-1 0h2M8 12v3m8-3v3',
  mic:'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0ZM5 10v1a7 7 0 0 0 14 0v-1m-7 8v4m-3 0h6',
  off:'M9 5a3 3 0 0 1 6 0v6M9 9v2a3 3 0 0 0 4 3M5 10v1a7 7 0 0 0 11 6m3-4v-3m-7 8v4m-3 0h6M3 3l18 18',
  chat:'M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6 4v-4H2V6a2 2 0 0 1 2-2ZM7 10h10M7 14h6',
  x:'M6 6l12 12M6 18 18 6', right:'M9 5l7 7-7 7',back:'M20 12H4m7 7-7-7 7-7',
  copy:'M8 8h13v13H8zM4 16H3V3h13v1', edit:'M4 16 16 4l4 4L8 20H4zM14 6l4 4',
  send:'M2 3l20 9-20 9 4-9Zm4 9h16',
  shield:'M12 2 3 6v4q0 8 9 12 9-4 9-12V6ZM8 12l3 3 5-6',
  mirror:'M4 11l5-6v4q10 0 11 10-5-6-11-5v4Z',
  flip:'M19 10a7 7 0 0 0-12-3l-3 3m0-5v5h5m-4 4a7 7 0 0 0 12 3l3-3m0 5v-5h-5',
  freeze:'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3',
  sweep:'M2 6h12m-9 5h15m-11 5h13m-6-4 4 4-4 4',
  shift:'M12 2 2 12l10 10 10-10ZM12 7l-5 5 5 5 5-5Z',
  update:'M12 2v13M7 10l5 5 5-5M3 16v5h18v-5',
  crown:'M2 5l5 5 5-7 5 7 5-5-2 12H4ZM5 21h14',
  check:'M4 12l5 5 11-11', add:'M12 4v16M4 12h16'
};
function icon(k,cls='') {
  return '<svg class="ico '+cls+'" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>';
}
const clans=['Tiger','Shark','Dragon','Wolf','Wild'];
const names={spark:'Spark', surge:'Surge', fang:'Fang', blast:'Blast', nova:'Supernova', mirror:'Mirror',
  sweep:'Sweep', flip:'Reverse', freeze:'Freeze',shift:'Shift'};
const details={
  mirror:'আক্রমণ ঘুরিয়ে আরও ১ যোগ করে। আক্রমণ না থাকলে দিক বদলায়।',
  flip:'খেলার দিক উল্টে দেয়।', freeze:'পরের জনের পালা বাদ দেয়।',
  sweep:'একই দলের সব নম্বর কার্ড একসঙ্গে নামায়।',
  shift:'পরের চালের দল বেছে নিন।',nova:'১২ কার্ডের আক্রমণ। পরের দলও আপনি বেছে নেবেন।'
};
const title=c=>names[c.kind] || clans[c.clan]+' '+c.kind;
const info=c=>details[c.kind] || (Arena.power(c)?'আক্রমণে আরও '+bn(Arena.power(c))+' কার্ড যোগ করে।':'একই দল বা নম্বরে খেলুন। চার্জ ১ বাড়ে।');
function portrait(i){return '<i class="portrait c'+i+'"></i>';}
function face(c) {
  const hit=Arena.power(c);
  const num=Arena.isNumber(c);
  const mark=hit?'+'+hit:num?c.kind:icon(c.kind);
  return '<span class="face c'+c.clan+(num?' numeral':'')+(hit?' attack':'')+'" data-number="'+(num?c.kind:'')+'">'+
    '<span class="illustration"></span><span class="edge"></span><b class="rank">'+mark+'</b>'+
    '<span class="pip">'+(num?icon('bolt'):hit?icon('bolt'):icon(c.kind))+'</span>'+
    '<b class="cardname">'+(num?clans[c.clan]:names[c.kind])+'</b><span class="foil"></span></span>';
}
const badge=(c,k)=>'<div class="sample">'+face({clan:c,kind:k})+'</div>';
// Hand-lettered block wordmark. Bevels and the shadow are separate vector layers.
const logo='<svg class="logo" viewBox="0 0 400 167" aria-label="UNO Power House" role="img">'+
  '<defs><linearGradient id="goldInk" x2="0" y2="1"><stop stop-color="#fff8a0"/><stop offset=".4" stop-color="#ffdf34"/><stop offset="1" stop-color="#ff9d09"/></linearGradient>'+
  '<linearGradient id="iceInk" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".58" stop-color="#fff"/><stop offset="1" stop-color="#b2caff"/></linearGradient>'+
  '<g id="uno"><path fill-rule="evenodd" d="M0 0H28V66H55V0H83V76L69 90H13L0 77Z M91 0H120L150 44V0H177V90H149L118 45V90H91Z M184 14L198 0H258L269 11V76L255 90H195L184 79ZM212 23V67H241V23Z"/></g>'+
  '<g id="power"><text x="0" y="0" style="font:italic 900 55px Arial,sans-serif;letter-spacing:-2px;stroke-width:2px" textLength="355" lengthAdjust="spacingAndGlyphs">POWER HOUSE</text></g></defs>'+
  '<g transform="rotate(-5 200 80)"><g transform="translate(78 12) skewX(-13)">'+
  '<use href="#uno" y="9" fill="#3d33ac" stroke="#090921" stroke-width="15"/><use href="#uno" y="6" fill="#593fdf" stroke="#593fdf" stroke-width="4"/>'+
  '<use href="#uno" fill="url(#iceInk)" stroke="#0c0d27" stroke-width="3"/>'+
  '<path d="M132 -6l-15 32h13l-4 29 29-41h-13l7-20Z" stroke="#0b0c26" stroke-width="3" fill="url(#goldInk)"/></g>'+
  '<g transform="translate(20 143)" stroke-linejoin="round"><text x="0" y="4" style="font:italic 900 55px Arial,sans-serif;letter-spacing:-2px" textLength="355" lengthAdjust="spacingAndGlyphs" stroke="#0b092b" stroke-width="13" fill="#0b092b">POWER HOUSE</text>'+
  '<use href="#power" y="4" stroke="#eb5906" fill="#eb5906"/><use href="#power" fill="url(#goldInk)" stroke="#ffdc35"/></g></g></svg>';
const splash=('<svg class="burst" viewBox="0 0 540 480" aria-hidden="true"><g transform="translate(270 240)">'+
  Array.from({length:42},(_,i)=>'<path transform="rotate('+i*360/42+')" fill="'+['#7a64ff','#2d9dff','#ba71ff'][i%3]+'" opacity="'+(.08+i%4*.035)+'" d="M0 0L'+(i%2?7:14)+' -'+(142+i%5*32)+' -10 -'+(100+i%4*43)+'Z"/>').join('')+
  '</g><g fill="none" stroke-linejoin="miter" stroke="#957dff" stroke-width="4"><path d="M20 310l77-88-40 9L173 93M506 85l-89 145 70-48-77 90m-83 91 109-35-31 42 115-69"/></g>'+
  '<g fill="#ffe050"><path d="M38 153l48 18-7-22 74 64-52-19 9 23ZM420 135l12-47 10 19 35-44-33 78-8-16-24 35ZM99 288l-64 72 38-16-22 41 70-67-33 9Z"/></g></svg>');
// Vector faces sized in card coordinates, including the exposed corner of a fanned hand.
const colors=['হলুদ','নীল','লাল','সবুজ','ওয়াইল্ড'];
const ink=['#ffc910','#087ee4','#f40d2b','#109539'];
const tableNames={double:'Draw +2',quad:'Draw +4',six:'Wild Draw +6',ten:'Wild Draw +10',
  turnFour:'Wild Reverse +4',skip:'Skip',reverse:'Reverse',again:'Skip Everyone',
  discard:'Discard All',roulette:'Wild Color Roulette','7':'7 · Swap','0':'0 · Pass'};
const tableHints={
  '0':'খেলার দিকে প্রত্যেকে পরের জনকে নিজের হাত দেবেন।',
  '7':'অন্য একজনকে বেছে নিয়ে হাত বদল করুন।',
  double:'পরের জন ২টি কার্ড নেবেন অথবা +২ বা বেশি খেলবেন।',
  quad:'পরের জন ৪টি কার্ড নেবেন অথবা +৪ বা বেশি খেলবেন।',
  six:'রং বেছে নিন। পরের জনকে +৬ বা +১০ খেলতে হবে, নইলে কার্ড নিতে হবে।',
  ten:'রং বেছে নিন। শুধু +১০ দিয়ে আক্রমণ বাড়ানো যায়।',
  turnFour:'দিক উল্টে +৪ দিন। দুজনে খেললে আক্রমণ আপনার কাছেই ফিরবে।',
  skip:'পরের জনের পালা বাদ যাবে।',reverse:'দিক উল্টে দিন। দুজনে খেললে আবার আপনার পালা।',
  again:'সবাইকে বাদ দিয়ে আবার চাল দিন।',
  discard:'এই রঙের বাকি সব কার্ড একসঙ্গে নামান।',
  roulette:'পরের জন রং বাছবেন। সেই রং ওঠা পর্যন্ত সব কার্ড নেবেন এবং তাঁর পালা শেষ হবে।'
};
const tableTitle=c=>tableNames[c.kind]||colors[c.clan]+' '+c.kind;
const tableHint=c=>tableHints[c.kind]||'একই রং বা নম্বরের ওপর খেলুন।';
const stamp=(shape,x,y,scale=1,angle=0)=>'<g transform="translate('+x+' '+y+') rotate('+angle+') scale('+scale+')">'+shape+'</g>';
const block=(x,y,w,h,col='#fff')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="3" fill="'+col+'" stroke="#090a10" stroke-width="2.9"/>';
const lettering=(value,x,y,sz,weight,width)=>'<text text-anchor="middle" x="'+x+'" y="'+y+'" font-size="'+sz+'" stroke-width="'+weight+'" textLength="'+width+'" lengthAdjust="spacingAndGlyphs">'+value+'</text>';
const arrowPair='<path d="M-27 5L-27-4Q-27-12-19-20L-8-31L-14-37L13-37L13-10L7-16L-17 8Q-23 13-27 5Z" transform="translate(4 2)"/>'+
 '<path d="M-27 5L-27-4Q-27-12-19-20L-8-31L-14-37L13-37L13-10L7-16L-17 8Q-23 13-27 5Z" transform="rotate(180) translate(4 2)"/>';
const roundArrow='<path d="M22 17A28 28 0 1 1 27-6L19-7L32 10L43-8L36-7A37 37 0 1 0 29 24Q33 19 28 16Q25 14 22 17Z" transform="translate(-3 0) scale(.91)"/>';
const sad=(x,y,k,angle)=>stamp('<path d="M-19-15H19Q24-15 24-9L21 10Q20 14 13 14H6L0 19L-6 14H-15Q-21 14-22 8L-24-10Q-24-15-19-15Z" fill="'+ink[k]+'" stroke-width="2.5"/>'+
  '<path d="M-6-6v2M6-6v2M-8 7Q0-3 8 7" stroke-width="3.1" fill="none"/>',x,y,1,angle);
function symbolArt(k) {
  switch(k) {
    case 'reverse':return arrowPair;
    case 'skip':return '<path fill-rule="evenodd" d="M0-33A33 33 0 1 1-.1-33ZM-19 10L10-19A22 22 0 0 0-19 10ZM19-10L-10 19A22 22 0 0 0 19-10Z"/>';
    case 'again':return roundArrow;
    case 'double':return block(-5,-34,28,43)+block(-24,-10,28,43);
    case 'quad':return [[6,-44],[-10,-27],[6,-8],[-27,9]].map(([x,y])=>block(x,y,23,35)).join('');
    case 'turnFour':return [[8,-47,0],[-16,-22,1],[-36,9,3],[0,-2,2]].map(([x,y,c])=>block(x,y,28,41,ink[c])).join('')+stamp(arrowPair,0,1,.94);
    case 'six':return [[3,-55,1],[20,-35,2],[-15,-36,0],[-33,-4,2],[5,-3,3],[-14,12,1]].map(([x,y,c])=>block(x,y,25,42,ink[c])).join('');
    case 'ten':return [[5,-57,0],[-19,-43,1],[22,-41,3],[-33,-15,0],[-5,-25,4],[10,-9,1],[-34,19,2],[-19,3,3],[24,3,2],[-4,15,4]].map(([x,y,c])=>block(x,y,21,33,ink[c]||'#101019')+(c===4?stamp('<ellipse rx="7" ry="14" stroke="none" fill="#fff"/>',x+10,y+16,1,27):'')).join('');
    case 'roulette':return sad(6,-30,0,8)+sad(17,-3,1,9)+sad(-18,-4,2,-11)+sad(-3,21,3,-4);
    case 'discard':return [-26,-9,9,24].map((deg,i)=>stamp(block(-11,-16,22,32),-9+10*i,-23-Math.min(i,3-i)*4,1,deg)).join('')+
      '<path d="M12-5Q12 3 0 10L0 6L-6 16L7 16L4 13Q17 5 16-5Z" fill="#101018" stroke="none"/>'+
      [6,3,0].map(y=>stamp('<path d="M-6 14H21L13 32H-16Z" stroke-width="2"/>',-16,5+y)).join('');
    default:return '';
  }
}
const faces=new Map();
function tableFace(c){
  const k=c.kind,key=c.clan+'-'+k;
  if(faces.has(key))return faces.get(key);
  const num=Arena.isNumber(c),hit=Arena.power(c),wild=c.clan===4;
  const titles={double:'DRAW 2',quad:'DRAW 4',six:'WILD DRAW 6',ten:'WILD DRAW 10',
    turnFour:'REVERSE +4',skip:'SKIP',reverse:'REVERSE',again:'SKIP ALL',discard:'DISCARD ALL',roulette:'COLOR ROULETTE'};
  const symbol=symbolArt(k);
  const mark=num?k:hit?'+'+hit:'';
  // Every card can be read from its exposed corner when overlapping.
  // Wilds have four square colour accents and a distinct dark field.
  const edge=wild?'<g opacity=".95">'+[0,1,2,3].map((i)=>'<rect x="'+(11+i*24)+'" y="7" width="19" height="5" rx="2.5" fill="'+ink[i]+'"/><rect x="'+(11+(3-i)*24)+'" y="170" width="19" height="5" rx="2.5" fill="'+ink[i]+'"/>').join('')+'</g>':'<path fill="none" stroke="#fff" stroke-width="1.4" opacity=".72" d="M14 43V14H47M106 139v29H73"/>';
  const corner=mark?'<text x="27" y="39" font-size="'+(hit===10?24:30)+'" text-anchor="middle" stroke-width="2.5">'+mark+'</text>':stamp(symbol,28,30,.33);
  const center=num?'<text x="60" y="111" font-size="89" text-anchor="middle" stroke-width="5">'+mark+'</text>':
    hit?'<text x="60" y="98" font-size="'+(hit===10?58:74)+'" text-anchor="middle" stroke-width="5">'+mark+'</text>'+
      (k==='turnFour'?stamp(arrowPair,60,120,.30):stamp(symbol,60,119,hit===10?.29:.34)):
      stamp(symbol,60,87,k==='roulette'?.85:.94);
  const unders=num&&['6','9'].includes(k)?'<path d="M43 121H77" stroke="#10121a" stroke-width="5" stroke-linecap="round"/><path d="M43 120H77" stroke="white" stroke-width="2.5" stroke-linecap="round"/>':'';
  const label=num?(k==='0'?'ROTATE':k==='7'?'SWAP':''):titles[k];
  // Asymmetric, offset ribbons rather than any existing card's oval design.
  const svg='<span class="printed hue'+c.clan+(wild?' wild-print':'')+'" aria-hidden="true"><svg viewBox="0 0 120 182">'+
    '<path d="M8 62L112 25V63L8 100Z" fill="#ffffff" opacity="'+(wild?'.055':'.14')+'"/>'+
    '<path d="M8 114L112 77V92L8 129Z" fill="#070a18" opacity=".15"/>'+
    '<path d="M8 128L112 91V97L8 134Z" fill="#ffffff" opacity=".16"/>'+edge+
    '<g stroke="#11131a" stroke-width="3" fill="#fff" stroke-linejoin="round" stroke-linecap="round" font-family="Arial,sans-serif" font-weight="900" style="paint-order:stroke fill">'+
    center+corner+'<g transform="rotate(180 60 91)">'+corner+'</g></g>'+unders+
    (label?'<rect x="18" y="142" width="84" height="12" rx="5" fill="#11131a" opacity=".82"/><text x="60" y="151" fill="white" text-anchor="middle" font-size="'+(label.length>10?8:9)+'" font-weight="800" letter-spacing=".3">'+label+'</text>':'')+
    '</svg></span>';
  faces.set(key,svg);return svg;
}
const printBadge=(clan,kind)=>'<div class="sample paper">'+tableFace({clan,kind})+'</div>';

function hero() {
  return '<div class="hero">'+splash+'<div class="crest">'+logo+'</div><div class="fan">'+
    printBadge(1,'reverse')+printBadge(2,'quad')+printBadge(4,'ten')+'</div></div>';
}
const packLogo='<svg viewBox="0 0 116 82" aria-hidden="true"><g font-family="Arial,sans-serif" font-weight="1000" text-anchor="middle" stroke-linejoin="round" style="paint-order:stroke fill">'+
 '<text x="58" y="46" font-size="46" textLength="100" lengthAdjust="spacingAndGlyphs" fill="#131118" stroke="#fff" stroke-width="8">UNO</text>'+
 '<text x="58" y="43" font-size="46" textLength="100" lengthAdjust="spacingAndGlyphs" fill="#ffdc3e" stroke="#111018" stroke-width="5">UNO</text>'+
 '<rect x="4" y="51" width="108" height="23" rx="3" fill="#100f17"/><text x="58" y="68" font-size="17" textLength="100" lengthAdjust="spacingAndGlyphs" fill="white" stroke="#fff" stroke-width="1">POWER HOUSE</text></g></svg>';
