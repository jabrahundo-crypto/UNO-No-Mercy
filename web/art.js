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
// Flashline: bold full-colour fields and original angular print details.
// No dark centre panel, oval, downloaded artwork or brand assets.
const flash=[
  {base:'#ffca24',light:'#ffe671',shade:'#d99a06',ink:'#322207'},
  {base:'#148eed',light:'#6bceff',shade:'#0867b4',ink:'#102b51'},
  {base:'#ef2d46',light:'#ff7e88',shade:'#bb1534',ink:'#4c1120'},
  {base:'#19b85e',light:'#79e999',shade:'#087d43',ink:'#103c28'},
  {base:'#202a38',light:'#687a91',shade:'#101722',ink:'#111826'}
];
const flashColors=flash.slice(0,4).map(p=>p.base);
const flashText=(value,x,y,size,weight=7,anchor='middle')=>
 '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-family="Power,Arial,sans-serif" font-weight="900" textLength="'+(String(value).length===1?size*.47:String(value).length*size*.40)+'" lengthAdjust="spacingAndGlyphs" font-size="'+size+'" fill="#fff" stroke="#111722" stroke-width="'+weight+'" paint-order="stroke fill" stroke-linejoin="round">'+value+'</text>';
const flashLabel=(value,y=288,size=21)=>'<text x="120" y="'+y+'" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="'+size+'" fill="#fff" stroke="#111722" stroke-width="3" paint-order="stroke fill" letter-spacing=".35">'+value+'</text>';
const flashLine=(path,w=12)=>'<path d="'+path+'" fill="none" stroke="#111722" stroke-width="'+(w+7)+'" stroke-linecap="round" stroke-linejoin="round"/><path d="'+path+'" fill="none" stroke="#fff" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>';
const flashTile=(x,y,w,h,a=0,color='#fff')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="5" fill="'+color+'" stroke="#111722" stroke-width="5" transform="rotate('+a+' '+(x+w/2)+' '+(y+h/2)+')"/>';
function flashIcon(k,small=false){
 switch(k){
  case 'reverse':return flashLine('M62 145H165L144 124M165 145L144 166M178 218H75L96 197M75 218L96 239',19);
  case 'skip':return '<g><circle cx="120" cy="181" r="61" fill="none" stroke="#111722" stroke-width="25"/><circle cx="120" cy="181" r="61" fill="none" stroke="#fff" stroke-width="17"/>'+flashLine('M79 222L161 140',16)+'</g>';
  case 'again':return flashLine('M176 162A60 60 0 1 0 177 199M176 131V168H139',15)+'<g fill="#fff" stroke="#111722" stroke-width="3"><circle cx="96" cy="181" r="7"/><circle cx="120" cy="181" r="7"/><circle cx="144" cy="181" r="7"/></g>';
  case 'discard':return flashTile(54,119,62,86,-18)+flashTile(88,109,64,91,0)+flashTile(122,119,62,86,18)+flashLine('M120 216V251M99 231L120 251 141 231',11);
  case 'roulette':{
   const points=[[120,115],[166,134],[185,180],[166,226],[120,245],[74,226],[55,180],[74,134]];
   return '<g>'+flashColors.map((color,i)=>'<path d="M120 180L'+points[i*2].join(' ')+'L'+points[i*2+1].join(' ')+'L'+points[(i*2+2)%8].join(' ')+'Z" fill="'+(small?'#fff':color)+'" stroke="#121922" stroke-width="5"/>').join('')+
     '<circle cx="120" cy="180" r="15" fill="#fff" stroke="#111722" stroke-width="5"/><path d="M120 99L133 126H107Z" fill="#fff" stroke="#111722" stroke-width="4"/></g>';
  }
  default:return '';
 }
}
const flashRanks={double:'+2',quad:'+4',turnFour:'+4',six:'+6',ten:'+10'};
const flashCorner=(k,x,y)=>{
 const mark=flashRanks[k]||(/^[0-9]$/.test(k)?k:'');
 return mark?'<g transform="translate('+x+' '+y+')">'+flashText(mark,0,12,mark.length>2?28:36,3.7)+
    (['6','9'].includes(k)?'<path d="M-9 18H9" stroke="#fff" stroke-width="2.5"/>':'')+'</g>':
  '<g transform="translate('+x+' '+y+') scale(.25) translate(-120 -180)">'+flashIcon(k,true)+'</g>';
};
function flashArt(k,c){
 if(/^[0-9]$/.test(k)){
  return flashText(k,120,232,184,10)+(k==='0'?flashLabel('ROTATE',279,23):
    k==='7'?flashLabel('SWAP',279,23):
    ['6','9'].includes(k)?flashLine('M94 250H146',7):'');
 }
 if(k==='double'||k==='quad'){
  const n=k==='double'?2:4;
  return (n===2?flashTile(68,101,61,87,-12)+flashTile(112,105,61,87,11):
    flashTile(56,104,45,68,-14)+flashTile(84,93,45,68,-5)+flashTile(112,99,45,68,7)+flashTile(140,113,45,68,15))+
    flashText('+'+n,120,255,93,6)+flashLabel('DRAW',289,20);
 }
 if(k==='turnFour'||k==='six'||k==='ten'){
  const n=k==='turnFour'?4:k==='six'?6:10;
  let cards='';
  // Distinct coloured pips on two aligned rows, not a copy of the reference's scattered artwork.
  const per=Math.ceil(n/2);
  for(let i=0;i<n;i++){
    const row=i<per?0:1, col=i%per, len=row===0?per:n-per;
    const w=n>6?22:30,h=n>6?32:39,gap=n>6?5:6;
    cards+=flashTile(120-(len*(w+gap)-gap)/2+col*(w+gap),97+row*(h+6),w,h,0,flashColors[i%4]);
  }
  return cards+flashText('+'+n,120,k==='turnFour'?246:254,n===10?86:99,7)+
    (k==='turnFour'?'<g transform="translate(120 266) scale(.22) translate(-120 -180)">'+flashIcon('reverse')+'</g>':'')+
    flashLabel(k==='turnFour'?'REVERSE':'DRAW',k==='turnFour'?297:288,18);
 }
 const labels={reverse:'REVERSE',skip:'SKIP',again:'SKIP ALL',discard:'DISCARD ALL',roulette:'ROULETTE'};
 return flashIcon(k)+flashLabel(labels[k]||'',290,k==='discard'?19:22);
}
function tableFace(c){
 const k=c.kind,key=c.clan+'-'+k;
 if(faces.has(key))return faces.get(key);
 const wild=c.clan===4,p=flash[c.clan];
 const field='<rect x="7" y="7" width="226" height="350" rx="19" fill="'+p.base+'"/>';
 // Broad diagonal facets carry colour right through the face, and leave the main symbol unobstructed.
 const colorField=field+
  '<path d="M7 37L213 7Q233 7 233 27V76L7 152Z" fill="'+p.light+'" opacity=".66"/>'+
  '<path d="M7 158L233 82V113L7 186Z" fill="'+p.light+'" opacity=".29"/>'+
  '<path d="M7 300L233 217V338Q233 357 214 357H26Q7 357 7 338Z" fill="'+p.shade+'" opacity=".84"/>'+
  '<path d="M7 276L233 195V205L7 287Z" fill="'+p.light+'" opacity=".68"/>';
 const wildField=field+
  '<path d="M7 44L82 7H132L7 80Z" fill="'+flashColors[0]+'"/>'+
  '<path d="M7 91L190 7H213Q233 7 233 26L7 130Z" fill="'+flashColors[1]+'"/>'+
  '<path d="M7 305L233 201V239L12 339Z" fill="'+flashColors[2]+'"/>'+
  '<path d="M106 357L233 297V333Q233 357 211 357Z" fill="'+flashColors[3]+'"/>'+
  '<path d="M7 269L233 165V174L7 278Z" fill="#75859a" opacity=".34"/>';
 const glyphs=['<circle r="4.5"/>','<path d="M0-5L5 0 0 5-5 0Z"/>','<rect x="-4.5" y="-4.5" width="9" height="9"/>','<path d="M0-5L5 4H-5Z"/>'];
 const colorTag=wild?'<g fill="'+flashColors[0]+'"><rect x="188" y="24" width="8" height="8" rx="1"/></g><g fill="'+flashColors[1]+'"><rect x="199" y="24" width="8" height="8" rx="1"/></g><g fill="'+flashColors[2]+'"><rect x="188" y="35" width="8" height="8" rx="1"/></g><g fill="'+flashColors[3]+'"><rect x="199" y="35" width="8" height="8" rx="1"/></g>':
    '<g transform="translate(203 32) scale(1.8)" fill="#fff" stroke="#111722" stroke-width="1.7">'+glyphs[c.clan]+'</g>';
 const svg='<span class="printed hue'+c.clan+(wild?' wild-print':'')+'"><svg viewBox="0 0 120 182" aria-hidden="true"><g transform="scale(.5)">'+
  '<rect x="1" y="1" width="238" height="362" rx="25" fill="#111722"/>'+
  (wild?wildField:colorField)+
  '<rect x="12" y="12" width="216" height="340" rx="15" fill="none" stroke="#ffffff" stroke-opacity=".35" stroke-width="1.7"/>'+
  // Corner markings are upright for easier recognition of 6 and 9.
  flashCorner(k,37,43)+flashCorner(k,203,320)+colorTag+
  flashArt(k,c.clan)+'</g></svg></span>';
 faces.set(key,svg);return svg;
}

const printBadge=(clan,kind)=>'<div class="sample paper">'+tableFace({clan,kind})+'</div>';

function hero() {
  return '<div class="hero"><div class="crest">'+logo+'</div><div class="fan">'+
    printBadge(1,'reverse')+printBadge(2,'quad')+printBadge(4,'ten')+'</div></div>';
}
// Original Power House back: same bold colours, with existing project branding.
const packLogo='<svg viewBox="0 0 120 182" aria-hidden="true"><g transform="scale(.5)">'+
 '<rect x="1" y="1" width="238" height="362" rx="25" fill="#101722"/>'+
 '<rect x="7" y="7" width="226" height="350" rx="19" fill="#1b283d"/>'+
 '<path d="M8 45L128 8H200L8 89Z" fill="#ffca24"/><path d="M8 100L232 23V70L8 142Z" fill="#148eed"/>'+
 '<path d="M8 304L232 225V271L13 339Z" fill="#ef2d46"/><path d="M111 356L232 309V337Q232 356 210 356Z" fill="#19b85e"/>'+
 '<path d="M19 137L69 99H205L221 124V244L170 282H35L19 257Z" fill="#17243a" stroke="#e3eaf3" stroke-width="2.5"/>'+
 '<g transform="translate(60 106) scale(.98)">'+crestArt+'</g>'+
 '<g fill="#fff" text-anchor="middle" font-family="Power,Arial,sans-serif" font-weight="900" stroke="#101722" stroke-width="3" paint-order="stroke fill"><text x="120" y="226" font-size="76" textLength="158" lengthAdjust="spacingAndGlyphs">UNO</text>'+
 '<text x="120" y="259" font-size="28" textLength="170" lengthAdjust="spacingAndGlyphs">POWER HOUSE</text></g></g></svg>';
