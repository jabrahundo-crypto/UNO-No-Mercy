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
const logo='<svg class="logo" viewBox="0 0 400 167" aria-label="ONU Power House" role="img">'+
  '<defs><linearGradient id="goldInk" x2="0" y2="1"><stop stop-color="#fff8a0"/><stop offset=".4" stop-color="#ffdf34"/><stop offset="1" stop-color="#ff9d09"/></linearGradient>'+
  '<linearGradient id="iceInk" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".58" stop-color="#fff"/><stop offset="1" stop-color="#b2caff"/></linearGradient>'+
  '<g id="onu"><path fill-rule="evenodd" d="M0 14L14 0H74L85 11V76L71 90H11L0 79ZM28 23V67H57V23Z M91 0H120L150 44V0H177V90H149L118 45V90H91Z M184 0H212V66H239V0H267V76L253 90H197L184 77Z"/></g>'+
  '<g id="power"><text x="0" y="0" style="font:italic 900 55px Arial,sans-serif;letter-spacing:-2px;stroke-width:2px" textLength="355" lengthAdjust="spacingAndGlyphs">POWER HOUSE</text></g></defs>'+
  '<g transform="rotate(-5 200 80)"><g transform="translate(78 12) skewX(-13)">'+
  '<use href="#onu" y="9" fill="#3d33ac" stroke="#090921" stroke-width="15"/><use href="#onu" y="6" fill="#593fdf" stroke="#593fdf" stroke-width="4"/>'+
  '<use href="#onu" fill="url(#iceInk)" stroke="#0c0d27" stroke-width="3"/>'+
  '<path d="M132 -6l-15 32h13l-4 29 29-41h-13l7-20Z" stroke="#0b0c26" stroke-width="3" fill="url(#goldInk)"/></g>'+
  '<g transform="translate(20 143)" stroke-linejoin="round"><text x="0" y="4" style="font:italic 900 55px Arial,sans-serif;letter-spacing:-2px" textLength="355" lengthAdjust="spacingAndGlyphs" stroke="#0b092b" stroke-width="13" fill="#0b092b">POWER HOUSE</text>'+
  '<use href="#power" y="4" stroke="#eb5906" fill="#eb5906"/><use href="#power" fill="url(#goldInk)" stroke="#ffdc35"/></g></g></svg>';
const splash=('<svg class="burst" viewBox="0 0 540 480" aria-hidden="true"><g transform="translate(270 240)">'+
  Array.from({length:42},(_,i)=>'<path transform="rotate('+i*360/42+')" fill="'+['#7a64ff','#2d9dff','#ba71ff'][i%3]+'" opacity="'+(.08+i%4*.035)+'" d="M0 0L'+(i%2?7:14)+' -'+(142+i%5*32)+' -10 -'+(100+i%4*43)+'Z"/>').join('')+
  '</g><g fill="none" stroke-linejoin="miter" stroke="#957dff" stroke-width="4"><path d="M20 310l77-88-40 9L173 93M506 85l-89 145 70-48-77 90m-83 91 109-35-31 42 115-69"/></g>'+
  '<g fill="#ffe050"><path d="M38 153l48 18-7-22 74 64-52-19 9 23ZM420 135l12-47 10 19 35-44-33 78-8-16-24 35ZM99 288l-64 72 38-16-22 41 70-67-33 9Z"/></g></svg>');
function hero() {
  return '<div class="hero">'+splash+'<div class="crest">'+logo+'</div><div class="fan">'+
    badge(1,'fang')+badge(2,'blast')+badge(0,'nova')+'</div></div>';
}
