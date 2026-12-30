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
    case 'roulette':return '<g stroke-width="2.5"><path d="M0 0V-33A33 33 0 0 1 33 0Z" fill="'+ink[0]+'"/><path d="M0 0H33A33 33 0 0 1 0 33Z" fill="'+ink[1]+'"/><path d="M0 0V33A33 33 0 0 1 -33 0Z" fill="'+ink[3]+'"/><path d="M0 0H-33A33 33 0 0 1 0 -33Z" fill="'+ink[2]+'"/><circle r="9" fill="#faffff"/><path d="M-3 0L16-25 5 3Z" fill="#fff"/><path d="M0-40L10-50H-10Z" fill="#fff"/></g>';
    case 'discard':return [-26,-9,9,24].map((deg,i)=>stamp(block(-11,-16,22,32),-9+10*i,-23-Math.min(i,3-i)*4,1,deg)).join('')+
      '<path d="M12-5Q12 3 0 10L0 6L-6 16L7 16L4 13Q17 5 16-5Z" fill="#101018" stroke="none"/>'+
      [6,3,0].map(y=>stamp('<path d="M-6 14H21L13 32H-16Z" stroke-width="2"/>',-16,5+y)).join('');
    default:return '';
  }
}
const faces=new Map();
// Each colour has an independent jewel palette. The die-cut gold perimeter,
// faceted angled ribbons and deep central plate match the approved brand concept.
const gem=[
  ['#ffe263','#ffc020','#bd7408','#754505','#4b2a03'],
  ['#51c8ff','#087bf3','#0758bc','#06336c','#031b40'],
  ['#ff6c69','#ed293b','#bc1029','#710d1b','#470915'],
  ['#5cf292','#0ac76c','#078f46','#064d2e','#042d1a'],
  ['#9cacc8','#263344','#1c2433','#111720','#0a0d13']
];
function tableFace(c){
  const k=c.kind,key=c.clan+'-'+k;
  if(faces.has(key))return faces.get(key);
  const num=Arena.isNumber(c),hit=Arena.power(c),wild=c.clan===4;
  const [g1,g2,g3,g4,g5]=gem[c.clan];
  const titles={double:'DRAW 2',quad:'DRAW 4',six:'WILD DRAW 6',ten:'WILD DRAW 10',
    turnFour:'REVERSE +4',skip:'SKIP',reverse:'REVERSE',again:'SKIP ALL',discard:'DISCARD ALL',roulette:'COLOR ROULETTE'};
  const symbol=symbolArt(k),mark=num?k:hit?'+'+hit:'';
  const poly=(d,fill,op='')=>'<path d="'+d+'" fill="'+fill+'"'+(op?' opacity="'+op+'"':'')+'/>';
  const frame='<path d="M13 5H107L116 14V168L107 177H13L4 168V14Z" fill="#101218" stroke="#8d939e" stroke-width="1.25"/>'+
    '<path d="M14 9H106L112 15V167L106 173H14L8 167V15Z" fill="'+g5+'" stroke="#f1c96b" stroke-width="1.5"/>'+
    '<path d="M15 11H105L110 16V165L105 171H15L10 166V16Z" fill="'+g4+'"/>';
  const shield=poly('M62 31H89L109 57V122L62 151H33L11 124V60Z',g5)+
    poly('M62 31H89L109 57 62 43 11 60Z',g3,'.42')+
    poly('M11 60L62 43 109 106 62 151 33 151 11 124Z',g4,'.43')+
    '<path d="M62 31H89L109 57V122L62 151H33L11 124V60Z" fill="none" stroke="'+(wild?'#536074':g2)+'" stroke-width="1.5"/>';
  function edgeFacet(p,light,main,deep){
    return '<g'+(p?' transform="rotate(180 60 91)"':'')+'>'+
      poly('M10 16L15 11H103L66 43 10 79Z',deep)+
      poly('M48 11H103L66 43H51L10 78V64Z',main)+
      poly('M63 11H103L67 40 56 34Z',light,'.83')+
      poly('M10 64L51 29 64 34 11 82Z',light,'.9')+
      poly('M103 11L110 17 110 56 90 32Z',main)+
      poly('M103 11L110 17 90 32 97 20Z',light,'.78')+'</g>';
  }
  let facets;
  if(wild){
    // Four independently recognisable colour corners, without ornamental ovals.
    facets=edgeFacet(false,'#ff6c69','#ed293b','#780e1e')+edgeFacet(true,'#5df697','#0ac76c','#05522c')+
       poly('M87 11H105L110 17V57L91 34 73 34Z','#087bf3')+
       poly('M87 11H105L91 34H73Z','#56caff')+
       poly('M33 171H15L10 165V125L29 148H47Z','#ffc020')+
       poly('M33 171H15L29 148H47Z','#ffdf5b');
  }else facets=edgeFacet(false,g1,g2,g3)+edgeFacet(true,g1,g2,g3);
  const corner=mark?'<text x="27" y="35" font-size="'+(hit===10?22:29)+'" text-anchor="middle">'+mark+'</text>':stamp(symbol,26,29,k==='roulette'?.33:.31);
  const center=num?'<text x="60" y="123" font-size="92" text-anchor="middle">'+mark+'</text>':
    hit?'<text x="60" y="'+(k==='turnFour'?'106':'116')+'" font-size="'+(hit===10?64:83)+'" text-anchor="middle">'+mark+'</text>'+
      (k==='turnFour'?stamp(arrowPair,60,124,.32):''):
      stamp(symbol,60,89,k==='roulette'?1.05:1.03);
  const unders=num&&['6','9'].includes(k)?'<path d="M44 130H77" stroke="#fff" stroke-width="3" stroke-linecap="round"/>':'';
  const label=num?(k==='0'?'PASS':k==='7'?'SWAP':''):titles[k];
  const svg='<span class="printed hue'+c.clan+(wild?' wild-print':'')+'" aria-hidden="true"><svg viewBox="0 0 120 182">'+
    frame+shield+facets+
    '<path d="M14 9H106L112 15V167L106 173H14L8 167V15Z" fill="none" stroke="#f3cf75" stroke-width="1.5"/>'+
    '<g stroke="#0b101a" stroke-width="1.3" fill="#fffef9" stroke-linejoin="round" stroke-linecap="round" font-family="Power,Arial,sans-serif" font-weight="900" style="paint-order:stroke fill" class="card-marks">'+
    center+corner+'<g transform="rotate(180 60 91)">'+corner+'</g></g>'+unders+
    (label?'<rect x="24" y="139" width="72" height="9" rx="4.5" fill="#080d15" opacity=".72"/><text x="60" y="146" fill="#fdf7e8" text-anchor="middle" font-size="'+(label.length>10?7:8)+'" font-weight="800" letter-spacing=".15">'+label+'</text>':'')+
    '</svg></span>';
  faces.set(key,svg);return svg;
}
const printBadge=(clan,kind)=>'<div class="sample paper">'+tableFace({clan,kind})+'</div>';

function hero() {
  return '<div class="hero"><div class="crest">'+logo+'</div><div class="fan">'+
    printBadge(1,'reverse')+printBadge(2,'quad')+printBadge(4,'ten')+'</div></div>';
}
const packLogo='<svg viewBox="0 0 120 182" aria-hidden="true"><path d="M14 9H106L112 15V167L106 173H14L8 167V15Z" fill="#0c1422" stroke="#e8b746" stroke-width="1.5"/>'+
 '<path d="M12 61L61 12H104L12 104ZM108 121L59 170H16L108 78Z" fill="#1a2a43"/>'+
 '<g transform="translate(16 30) scale(.73)">'+crestArt+'</g>'+
 '<g text-anchor="middle" font-family="Power,Arial,sans-serif" font-weight="900"><text x="60" y="123" font-size="37" fill="#fff8e8" textLength="88" lengthAdjust="spacingAndGlyphs">UNO</text>'+
 '<text x="60" y="141" font-size="13" fill="#ffd16b" textLength="92" lengthAdjust="spacingAndGlyphs">POWER HOUSE</text></g>'+
 '<path d="M18 151L38 151 60 158 82 151H102" fill="none" stroke="#e8b746" stroke-width="1.3"/></svg>';
