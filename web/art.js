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
// The wordmark is drawn as paths so the first frame doesn't wait for a font.
const speedWing='<path d="M4 55L156 79 135 116 46 101 20 83 100 92 22 73Z" fill="url(#gilt)" stroke="#05121a" stroke-width="4"/><path d="M55 109L132 119 138 139 80 128Z" fill="#ea9038"/>';
const lettering='M0 0H34V65L40 71H63L69 65V0H103V74L82 96H20L0 75Z M114 0H147L186 49V0H219V96H187L147 46V96H114Z M251 0H325L345 20V75L324 96H251L230 75V21Z M271 25L264 32V64L271 71H304L311 64V32L304 25Z';
const logo=`<svg class="logo brand-logo" viewBox="0 0 480 250" role="img" aria-label="UNO Power House">
<defs>
<linearGradient id="gilt" x2="0" y2="1"><stop stop-color="#fff7b5"/><stop offset=".35" stop-color="#ffcd47"/><stop offset=".62" stop-color="#ff9713"/><stop offset="1" stop-color="#ffdc66"/></linearGradient>
<linearGradient id="ivory" x2=".1" y2="1"><stop stop-color="#fff"/><stop offset=".53" stop-color="#fffef2"/><stop offset=".54" stop-color="#e1eaf2"/><stop offset="1" stop-color="#b6cde0"/></linearGradient>
</defs>
${speedWing}<g transform="translate(480 0) scale(-1 1)">${speedWing}</g>
<path d="M105 87L127 39 182 24 217 74 199 100Z" fill="#ff4153" stroke="#161721" stroke-width="8"/>
<path d="M375 87L353 39 298 24 263 74 281 100Z" fill="#199bff" stroke="#161721" stroke-width="8"/>
<path d="M165 92L150 28 210 52 240 6 270 52 330 28 311 95Z" fill="url(#gilt)" stroke="#071421" stroke-width="8" stroke-linejoin="round"/>
<path d="M169 46L185 82H208ZM309 46L292 82H270Z" fill="#ae5710"/>
<path d="M245 23L210 65H236L224 85 272 46H246L254 30Z" fill="#0b1c30"/>
<path d="M56 78H429L413 189 371 194 351 223 240 245 114 225 94 205 35 184Z" fill="#071522" stroke="url(#gilt)" stroke-width="6"/>
<g transform="translate(84 82) skewX(-11)" stroke-linejoin="round" fill-rule="evenodd">
<path d="${lettering}" stroke="#06121c" stroke-width="16"/>
<path d="${lettering}" fill="#587290" transform="translate(0 6)"/>
<path d="${lettering}" fill="url(#ivory)"/>
</g>
<path d="M74 191H404L375 226H100Z" fill="url(#gilt)" stroke="#0b1727" stroke-width="4"/>
<text x="240" y="218" text-anchor="middle" font-family="Power,Arial,sans-serif" font-weight="900" font-size="31" letter-spacing="2" textLength="241" lengthAdjust="spacingAndGlyphs" fill="#101622">POWER HOUSE</text>
<path fill="#ffda6a" d="M415 55L419 73 437 77 419 81 415 99 411 81 393 77 411 73Z"/></svg>`;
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
const faces=new Map();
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
   const slices=flashColors.map((color,i)=>'<path d="M120 180V112A68 68 0 0 1 188 180Z" transform="rotate('+90*i+' 120 180)" fill="'+(small?'#fff':color)+'" stroke="#0a1326" stroke-width="6"/>').join('');
   return '<circle cx="120" cy="180" r="78" fill="#091426" stroke="#ffdb84" stroke-width="5"/>'+slices+
     '<circle cx="120" cy="180" r="56" fill="none" stroke="#fff" stroke-opacity=".46" stroke-width="4" stroke-dasharray="4 18"/>'+
     '<path d="M98 180L157 137L140 194L93 211Z" fill="white" stroke="#101729" stroke-width="6" stroke-linejoin="round"/>'+
     '<circle cx="120" cy="180" r="12" fill="#ffda71" stroke="#101729" stroke-width="6"/>';
  }
  default:return '';
 }
}
const flashRanks={double:'+2',quad:'+4',turnFour:'+4',six:'+6',ten:'+10'};
const flashCorner=(k,x,y)=>{
 const mark=flashRanks[k]||(/^[0-9]$/.test(k)?k:'');
 return mark?'<g transform="translate('+x+' '+y+')">'+flashText(mark,0,12,mark.length>2?44:58,6)+
    (['6','9'].includes(k)?'<path d="M-11 19H11" stroke="#fff" stroke-width="2.5"/>':'')+'</g>':
  '<g transform="translate('+x+' '+y+') scale(.37) translate(-120 -180)">'+flashIcon(k,true)+'</g>';
};
function flashArt(k,c){
 if(/^[0-9]$/.test(k)){
  return '<g transform="translate(-3 7)" opacity=".8">'+flashText(k,120,242,211,15)+'</g>'+flashText(k,120,242,211,12)+(k==='0'?flashLabel('ROTATE',279,23):
    k==='7'?flashLabel('SWAP',279,23):
    ['6','9'].includes(k)?flashLine('M94 250H146',7):'');
 }
 if(k==='double'||k==='quad'){
  const n=k==='double'?2:4;
  return (n===2?flashTile(68,101,61,87,-12)+flashTile(112,105,61,87,11):
    flashTile(56,104,45,68,-14)+flashTile(84,93,45,68,-5)+flashTile(112,99,45,68,7)+flashTile(140,113,45,68,15))+
    flashText('+'+n,120,257,108,8)+flashLabel('DRAW',289,20);
 }
 if(k==='turnFour'||k==='six'||k==='ten'){
  const value=flashRanks[k];
  const power=k==='turnFour'?'<g transform="translate(120 122) scale(.61) translate(-120 -180)">'+flashIcon('reverse')+'</g>':
    k==='ten'?'<path d="M66 95L98 113L120 77L142 113L174 95L160 146H80Z" fill="#ffc638" stroke="#10172a" stroke-width="7" stroke-linejoin="round"/><path d="M71 102L98 119L120 84V136H84Z" fill="#ffe994"/><path d="M120 104L132 119L120 134L108 119Z" fill="#fff"/><path d="M81 150H159" stroke="#ffcf40" stroke-width="7" stroke-linecap="round"/>':
    '<path d="M98 78H143L121 110H151L89 158L106 123H83Z" stroke="#151725" stroke-width="7" stroke-linejoin="round" fill="#ffd340"/><path d="M102 84H130L93 117Z" fill="#fff5ac"/>';
  return power+flashText(value,120,251,k==='ten'?138:141,9)+flashLabel(k==='turnFour'?'REVERSE':'DRAW',287,25);
 }
 const labels={reverse:'REVERSE',skip:'SKIP',again:'SKIP ALL',discard:'DISCARD ALL',roulette:'ROULETTE'};
 return flashIcon(k)+flashLabel(labels[k]||'',290,k==='discard'?19:22);
}
function tableFace(c){
 const k=c.kind,key=c.clan+'-'+k;
 if(faces.has(key))return faces.get(key);
 const wild=c.clan===4,p=flash[c.clan];
 const field='<rect x="7" y="7" width="226" height="350" rx="19" fill="'+p.base+'"/>';
 // Facets leave a quiet centre around the rank. Corner indices remain
 // visible when only the first third of a card is exposed in a full hand.
 const colorField=field+
  '<path d="M7 126V26Q7 7 26 7H192L133 46L158 45Z" fill="'+p.light+'" opacity=".8"/>'+
  '<path d="M7 192L134 66L93 87L206 7H215Q233 7 233 25V36Z" fill="#fff" opacity=".13"/>'+
  '<path d="M7 292L97 248L66 283L233 148V338Q233 357 214 357H26Q7 357 7 338Z" fill="'+p.shade+'" opacity=".65"/>'+
  '<path d="M7 325L116 271L98 299L233 195V216L64 338L84 306L7 344Z" fill="'+p.light+'" opacity=".41"/>'+
  '<path d="M233 264L233 338Q233 357 213 357H83Z" fill="'+p.ink+'" opacity=".26"/>'+
  '<path d="M19 176L82 117M147 254L221 187" stroke="#fff" stroke-width="3" opacity=".44"/>';
 const wildField=field+
  '<path d="M7 119V26Q7 7 26 7H165L113 36L128 37Z" fill="#128ded"/>'+
  '<path d="M7 101V26Q7 7 26 7H125Z" fill="#44bcff"/>'+
  '<path d="M75 7H213Q233 7 233 26V113L182 73L193 71Z" fill="#f3294c"/>'+
  '<path d="M113 7H213Q233 7 233 26V80Z" fill="#ff6383"/>'+
  '<path d="M7 238L70 289L53 291L153 357H26Q7 357 7 338Z" fill="#08b576"/>'+
  '<path d="M7 279L101 357H26Q7 357 7 338Z" fill="#42e69a"/>'+
  '<path d="M74 357L155 312L142 310L233 240V338Q233 357 214 357Z" fill="#ffb715"/>'+
  '<path d="M125 357L233 280V338Q233 357 214 357Z" fill="#ffdd5f"/>'+
  '<path d="M7 152L120 54L233 152V221L120 310L7 221Z" fill="#0d172a"/>'+
  '<path d="M7 163L120 67L233 163M7 207L120 296L233 207" fill="none" stroke="#87b3f7" stroke-width="3" opacity=".23"/>';
 const glyphs=['<circle r="4.5"/>','<path d="M0-5L5 0 0 5-5 0Z"/>','<rect x="-4.5" y="-4.5" width="9" height="9"/>','<path d="M0-5L5 4H-5Z"/>'];
 const colorTag=wild?'<g fill="'+flashColors[0]+'"><rect x="188" y="24" width="8" height="8" rx="1"/></g><g fill="'+flashColors[1]+'"><rect x="199" y="24" width="8" height="8" rx="1"/></g><g fill="'+flashColors[2]+'"><rect x="188" y="35" width="8" height="8" rx="1"/></g><g fill="'+flashColors[3]+'"><rect x="199" y="35" width="8" height="8" rx="1"/></g>':
    '<g transform="translate(203 32) scale(1.8)" fill="#fff" stroke="#111722" stroke-width="1.7">'+glyphs[c.clan]+'</g>';
 const svg='<span class="printed hue'+c.clan+(wild?' wild-print':'')+'"><svg viewBox="0 0 120 182" aria-hidden="true"><g transform="scale(.5)">'+
  '<rect x="1" y="1" width="238" height="362" rx="25" fill="#111722"/>'+
  (wild?wildField:colorField)+
  '<g class="foil-detail"><path d="M19 73V33Q19 19 33 19H173M221 291V331Q221 345 207 345H67" fill="none" stroke="#fff" stroke-width="3" opacity=".54"/>'+
  (wild?'<path d="M20 157L120 72 220 157M20 204L120 289 220 204" fill="none" stroke="#ffda76" stroke-width="3" opacity=".55"/>':
   '<path d="M120 62L210 111V222L120 302 30 222V111Z" fill="#061729" opacity=".095" stroke="#fff" stroke-width="5"/><path d="M30 158V111L120 62 210 111V158L120 90Z" fill="#fff" opacity=".15"/>')+'</g>'+
  '<rect x="12" y="12" width="216" height="340" rx="15" fill="none" stroke="#ffffff" stroke-opacity=".56" stroke-width="2.5"/>'+
  // Corner markings are upright for easier recognition of 6 and 9.
  flashCorner(k,48,50)+flashCorner(k,192,325)+colorTag+
  flashArt(k,c.clan)+'</g></svg></span>';
 faces.set(key,svg);return svg;
}

const printBadge=(clan,kind)=>'<button class="sample paper" data-do="peek" data-clan="'+clan+'" data-kind="'+kind+'" aria-label="'+tableTitle({kind,clan})+'">'+tableFace({clan,kind})+'</button>';

function hero() {
  return '<div class="hero"><div class="spark-field" aria-hidden="true"></div><div class="crest">'+logo+'</div><div class="fan">'+
    printBadge(1,'reverse')+printBadge(2,'quad')+printBadge(4,'ten')+'</div></div>';
}
// Original Power House back: same bold colours, with existing project branding.
const packLogo='<svg viewBox="0 0 120 182" aria-hidden="true"><g transform="scale(.5)">'+
 '<rect x="1" y="1" width="238" height="362" rx="25" fill="#101722"/>'+
 '<rect x="7" y="7" width="226" height="350" rx="19" fill="var(--sleeve,#101d31)"/><path d="M12 37L35 14H203L228 36V327L204 349H36L12 327Z" stroke="#ffdc8a" stroke-width="3" fill="none"/>'+
 '<path d="M8 45L128 8H200L8 89Z" fill="#ffca24"/><path d="M8 100L232 23V70L8 142Z" fill="#148eed"/>'+
 '<path d="M8 304L232 225V271L13 339Z" fill="#ef2d46"/><path d="M111 356L232 309V337Q232 356 210 356Z" fill="#19b85e"/>'+
 '<path d="M19 137L69 99H205L221 124V244L170 282H35L19 257Z" fill="#142038" stroke="#ffda79" stroke-width="4"/>'+
 '<g transform="translate(60 106) scale(.98)">'+crestArt+'</g>'+
 '<g fill="#fff" text-anchor="middle" font-family="Power,Arial,sans-serif" font-weight="900" stroke="#101722" stroke-width="3" paint-order="stroke fill"><text x="120" y="226" font-size="76" textLength="158" lengthAdjust="spacingAndGlyphs">UNO</text>'+
 '<text x="120" y="259" font-size="28" textLength="170" lengthAdjust="spacingAndGlyphs">POWER HOUSE</text></g></g></svg>';
