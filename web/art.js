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
const animalNames=['Tiger','Shark','Dragon','Wolf','Lion','Eagle','Panther','Gorilla','Cobra'];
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
function portrait(i){const n=Number.isInteger(i)&&i>=0&&i<animalNames.length?i:0;return '<i class="portrait c'+(n%4)+' animal-'+n+'" role="img" aria-label="'+animalNames[n]+'"></i>';}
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
// Gold crown emblem. Faceted card forms and sharp crown geometry are original.
const crestArt='<g stroke-linejoin="round"><path d="M9 36L43 23 59 84 29 94Z" fill="#7d101c" stroke="#ffc74c" stroke-width="4"/><path d="M13 38L40 28 50 64 21 55Z" fill="#f43246"/><path d="M13 38L40 28 36 53Z" fill="#ff6470"/>'+
 '<path d="M73 23L108 36 91 94 58 84Z" fill="#073e88" stroke="#ffc74c" stroke-width="4"/><path d="M76 28L103 38 95 57 66 64Z" fill="#159bf3"/><path d="M76 28L103 38 85 49Z" fill="#5bd1ff"/>'+
 '<path d="M37 12H80L74 81H43Z" fill="#dca122" stroke="#ffe18b" stroke-width="5"/><path d="M42 18H75L58 34Z" fill="#fff277"/><path d="M42 18L58 34 45 75Z" fill="#ffcb39"/><path d="M75 18L71 75 58 34Z" fill="#e9a51b"/>'+
 '<path d="M24 58L45 70 58 32 71 70 93 58 78 88 64 83 58 93 52 83 38 88Z" fill="#d5901c" stroke="#141019" stroke-width="4"/>'+
 '<path d="M26 60L46 73 58 38 70 73 90 60 76 84 65 80 58 89 51 80 40 84Z" fill="#ffce42"/><path d="M58 38V74L46 73Z M26 60L40 84 46 73Z M90 60L76 84 70 73Z" fill="#fff39e"/><path d="M58 74L70 73 76 84 65 80 58 89Z" fill="#c77a0c"/></g>';
const logo='<div class="logo brand-logo" role="img" aria-label="UNO Power House"></div>';
const splash=('<svg class="burst" viewBox="0 0 540 480" aria-hidden="true"><g transform="translate(270 240)">'+
  Array.from({length:42},(_,i)=>'<path transform="rotate('+i*360/42+')" fill="'+['#7a64ff','#2d9dff','#ba71ff'][i%3]+'" opacity="'+(.08+i%4*.035)+'" d="M0 0L'+(i%2?7:14)+' -'+(142+i%5*32)+' -10 -'+(100+i%4*43)+'Z"/>').join('')+
  '</g><g fill="none" stroke-linejoin="miter" stroke="#957dff" stroke-width="4"><path d="M20 310l77-88-40 9L173 93M506 85l-89 145 70-48-77 90m-83 91 109-35-31 42 115-69"/></g>'+
  '<g fill="#ffe050"><path d="M38 153l48 18-7-22 74 64-52-19 9 23ZM420 135l12-47 10 19 35-44-33 78-8-16-24 35ZM99 288l-64 72 38-16-22 41 70-67-33 9Z"/></g></svg>');
// Vector faces sized in card coordinates, including the exposed corner of a fanned hand.
const colors=['হলুদ','নীল','লাল','সবুজ','ওয়াইল্ড'];
const ink=['#ffc910','#087ee4','#f40d2b','#109539'];
const tableNames={double:'Draw +2',quad:'Draw +4',six:'Wild Draw +6',ten:'Wild Draw +10',
  turnFour:'Wild Reverse +4',skip:'Skip',reverse:'Reverse',again:'Skip Everyone',
  discard:'Discard All',roulette:'Wild Color Roulette','7':'7 · Swap','0':'0 · Rotate'};
const tableHints={
  '0':'০ ও ৭ হাত বদল চালু থাকলে খেলার দিকে প্রত্যেকে পরের জনকে নিজের হাত দেবেন।',
  '7':'০ ও ৭ হাত বদল চালু থাকলে অন্য একজনকে বেছে নিয়ে হাত বদল করুন।',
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
    case 'roulette':return '<g stroke-width="2.5"><path d="M0 0V-33A33 33 0 0 1 33 0Z" fill="'+ink[0]+'"/><path d="M0 0H33A33 33 0 0 1 0 33Z" fill="'+ink[1]+'"/><path d="M0 0V33A33 33 0 0 1 -33 0Z" fill="'+ink[3]+'"/><path d="M0 0H-33A33 33 0 0 1 0 -33Z" fill="'+ink[2]+'"/><circle r="9" fill="#faffff"/><path d="M-3 0L16-25 5 3Z" fill="#fff"/><path d="M0-40L10-50H-10Z" fill="#fff"/></g>';
    case 'discard':return [-26,-9,9,24].map((deg,i)=>stamp(block(-11,-16,22,32),-9+10*i,-23-Math.min(i,3-i)*4,1,deg)).join('')+
      '<path d="M12-5Q12 3 0 10L0 6L-6 16L7 16L4 13Q17 5 16-5Z" fill="#101018" stroke="none"/>'+
      [6,3,0].map(y=>stamp('<path d="M-6 14H21L13 32H-16Z" stroke-width="2"/>',-16,5+y)).join('');
    default:return '';
  }
}
const faces=new Map();
// Original bright print: clean, saturated fields, a stepped central panel,
// readable rank marks and a thin neutral edge. No metallic trim or oval art.
const vivid=[
  ['#ffc400','#e6a500','#ffdf43','#9c6500'],
  ['#087eea','#035acc','#38b5ff','#033e96'],
  ['#f1243c','#cf102e','#ff6573','#8e1025'],
  ['#0ab952','#088f3c','#46e17f','#05642a'],
  ['#101923','#090e16','#344657','#05080d']
];
const printColors=['#ffd033','#168dfa','#f63748','#1ec765'];
const cleanReverse='<path d="M-32-21H8V-31L33-10 8 9V-2H-32Z"/><path d="M32 21H-8V31L-33 10-8-9V2H32Z"/>';
const cleanSkip='<path fill-rule="evenodd" d="M0-34A34 34 0 1 1-.1-34ZM-22 13L13-22A26 26 0 0 0-22 13ZM22-13L-13 22A26 26 0 0 0 22-13Z"/>';
const cleanAgain='<path d="M28-17A33 33 0 1 0 32 10L21 5A23 23 0 1 1 19-12L10-12 29 4 41-20 31-17Z"/>';
const cleanDiscard='<g stroke-width="2.4">'+stamp(block(-13,-30,23,34),-17,0,1,-20)+stamp(block(-12,-30,24,34),0,-5,1,0)+stamp(block(-13,-30,23,34),17,0,1,20)+
 '<path d="M-7 8H7V20H18L0 37-18 20H-7Z"/></g>';
function printSymbol(k){
  if(k==='reverse'||k==='turnFour')return cleanReverse;
  if(k==='skip')return cleanSkip;
  if(k==='again')return cleanAgain;
  if(k==='discard')return cleanDiscard;
  return symbolArt(k);
}
// Each class has a distinct high-contrast crest. Card outlines and rank marks
// are original; corner ranks stay upright so 6 and 9 cannot be read backwards.
function tableFace(c){
  const k=c.kind,key=c.clan+'-'+k;
  if(faces.has(key))return faces.get(key);
  const num=Arena.isNumber(c),hit=Arena.power(c),wild=c.clan===4;
  const [base,shade,light,deep]=vivid[c.clan];
  const titles={double:'DRAW 2',quad:'DRAW 4',six:'WILD DRAW 6',ten:'WILD DRAW 10',
    turnFour:'REVERSE +4',skip:'SKIP',reverse:'REVERSE',again:'SKIP ALL',discard:'DISCARD ALL',roulette:'COLOR ROULETTE'};
  const accents={turnFour:'#b891ff',six:'#61d7ff',ten:'#ffba54',roulette:'#74e4a3'};
  const accent=wild?accents[k]||'#ffe4a4':light;
  const label=num?(k==='0'?'ROTATE':k==='7'?'SWAP':''):titles[k];
  const mark=num?k:hit?'+'+hit:'';
  const symbol=printSymbol(k);
  const smallRank=mark?'<text x="0" y="7" font-size="'+(mark.length>2?22:25)+'" text-anchor="middle">'+mark+'</text>':stamp(symbol,0,0,.27);
  const colorGlyph=[
    '<circle r="4.8"/>','<path d="M0-6L6 0 0 6-6 0Z"/>','<path d="M-5-5H5V5H-5Z"/>','<path d="M0-6L6 5H-6Z"/>'
  ];
  const frame='<rect x="1" y="1" width="118" height="180" rx="10" fill="#101620"/>'+
    '<rect x="4" y="4" width="112" height="174" rx="8" fill="'+(wild?'#111a27':base)+'"/>';
  const coloredArt='<path d="M4 18Q4 4 16 4H104Q116 4 116 16V50L83 50 37 95H4Z" fill="'+shade+'"/>'+
    '<path d="M4 100L53 51 116 51V71L69 118H4Z" fill="'+light+'" opacity=".8"/>'+
    '<path d="M116 105V166Q116 178 104 178H16Q4 178 4 166V150L45 150 88 105Z" fill="'+deep+'" opacity=".8"/>'+
    '<path d="M16 53L60 39 104 53V124L60 138 16 124Z" fill="'+deep+'" stroke="'+light+'" stroke-width="1.6"/>'+
    '<path d="M20 58L60 45 100 58V120L60 132 20 120Z" fill="'+shade+'"/>'+
    '<path d="M20 58L60 45 100 58 60 72Z" fill="'+base+'" opacity=".8"/>';
  const wildArt='<path d="M4 16Q4 4 16 4H54L32 29 4 46Z" fill="#ef4557"/>'+
    '<path d="M66 4H104Q116 4 116 16V46L88 29Z" fill="#329af5"/>'+
    '<path d="M116 136V166Q116 178 104 178H68L88 153Z" fill="#45d785"/>'+
    '<path d="M4 136L32 153 52 178H16Q4 178 4 166Z" fill="#ffd253"/>'+
    '<path d="M7 48L60 20 113 48V134L60 162 7 134Z" fill="#172536" stroke="'+accent+'" stroke-opacity=".7" stroke-width="1.2"/>'+
    '<path d="M16 57L60 35 104 57V125L60 147 16 125Z" fill="#0b1322" stroke="'+accent+'" stroke-opacity=".36" stroke-width="2"/>'+
    (k==='ten'?'<path d="M69 37L30 100H57L48 146 94 73H66Z" fill="'+accent+'" opacity=".18"/>':
     k==='six'?'<g stroke="'+accent+'" stroke-width="2" opacity=".23" fill="none"><circle cx="60" cy="88" r="45"/><circle cx="60" cy="88" r="37"/><path d="M60 43V133M15 88H105"/></g>':
     k==='turnFour'?'<g transform="translate(60 90) scale(1.35)" fill="'+accent+'" opacity=".18">'+cleanReverse+'</g>':
     '<g transform="translate(60 90) scale(1.44)" stroke="'+accent+'" fill="none" opacity=".25"><circle r="32"/><circle r="27"/><path d="M-36 0H36M0-36V36"/></g>');
  const mainMark='<text x="60" y="'+(k==='turnFour'?'99':'115')+'" font-size="'+(num?91:hit===10?66:77)+'" text-anchor="middle">'+mark+'</text>';
  const center=mark?mainMark+(k==='turnFour'?stamp(cleanReverse,60,115,.39):'')+
      (num&&['6','9'].includes(k)?'<path d="M44 122H76" stroke="#fff" stroke-width="3.4" fill="none"/>':''):
      stamp(symbol,60,90,k==='roulette'?1.03:.88);
  const upper=wild?'<circle cx="94" cy="20" r="8" fill="#101620" stroke="'+accent+'" stroke-width="1.4"/>'+
    '<g transform="translate(94 20)" fill="'+accent+'"><path d="M0-5L5 0 0 5-5 0Z"/></g>':
    '<g transform="translate(96 20)" fill="#fff" stroke="#12202c" stroke-width="1">'+colorGlyph[c.clan]+'</g>';
  const bottomLabel=label?'<rect x="17" y="142" width="86" height="14" rx="4" fill="#101620"/>'+
    '<text x="60" y="152" fill="#fff" text-anchor="middle" font-size="'+(label.length>11?8.2:10)+'" font-weight="900" letter-spacing=".12">'+label+'</text>':'';
  const svg='<span class="printed hue'+c.clan+(wild?' wild-print':'')+'"><svg viewBox="0 0 120 182" aria-hidden="true">'+frame+
    (wild?wildArt:coloredArt)+upper+
    '<g stroke="#09101a" stroke-linejoin="round" stroke-linecap="round" stroke-width="3" fill="#fff" font-family="Power,Arial,sans-serif" font-weight="900" style="paint-order:stroke fill" class="card-marks">'+
    center+'<g stroke-width="1.8">'+stamp(smallRank,23,24)+stamp(smallRank,95,165,.85)+'</g></g>'+
    bottomLabel+'</svg></span>';
  faces.set(key,svg);return svg;
}
const printBadge=(clan,kind)=>'<div class="sample paper">'+tableFace({clan,kind})+'</div>';

function hero() {
  return '<div class="hero"><div class="crest">'+logo+'</div><div class="fan">'+
    printBadge(1,'reverse')+printBadge(2,'quad')+printBadge(4,'ten')+'</div></div>';
}
const packLogo='<svg viewBox="0 0 120 182" aria-hidden="true">'+
 '<rect x="2" y="2" width="116" height="178" rx="10" fill="#101621" stroke="#8c99a8" stroke-width="1.5"/>'+
 '<rect x="7" y="7" width="106" height="168" rx="7" fill="#122442" stroke="#547092" stroke-width="1"/>'+
 '<path d="M8 8H42L8 48Z" fill="#f1243c"/><path d="M112 8H78L112 48Z" fill="#168dfa"/>'+
 '<path d="M112 174H78L112 134Z" fill="#1ec765"/><path d="M8 174H42L8 134Z" fill="#ffd033"/>'+
 '<path d="M14 55L60 24 106 55V127L60 158 14 127Z" fill="#0d172a" stroke="#435b7a" stroke-width="1.4"/>'+
 '<g transform="translate(18 32) scale(.70)">'+crestArt+'</g>'+
 '<g text-anchor="middle" font-family="Power,Arial,sans-serif" font-weight="900"><text x="60" y="123" font-size="38" fill="#fff" textLength="90" lengthAdjust="spacingAndGlyphs">UNO</text>'+
 '<text x="60" y="141" font-size="13" fill="#fff" textLength="94" lengthAdjust="spacingAndGlyphs">POWER HOUSE</text></g></svg>';
