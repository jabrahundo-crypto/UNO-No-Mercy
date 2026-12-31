'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../web/engine.js');
function rng(seed) { return () => (seed = (1664525*seed+1013904223) >>> 0)/4294967296; }
function play(s, kind, extra={}) {
  const c = {id: 400, clan: s.clan,kind};
  s.players[s.turn].hand.unshift(c);
  assert.ok(G.act(s,s.turn,{type:'play',id:400,rev:s.revision,...extra}));
}
test('invalid player, forged card, stale turn and out-of-range wild are atomic',()=>{
  const s=G.start(3);
  const id=s.players[0].hand[0].id;
  s.players[0].hand[0].clan=4;
  const json=JSON.stringify(s);
  for(const [i,a] of [[1,{type:'take'}],[0,{type:'play',id,clan:9}],[0,{type:'play',id:401}],
    [0,{type:'play',id,boost:true,clan:1}],[0,{type:'take',rev:-1}],[0,{type:'shield'}]]) {
    assert.equal(G.act(s,i,{rev:0,...a}),false);
    assert.equal(JSON.stringify(s),json);
  }
});
test('stack, reflect, shield, boost and elimination',()=>{
  const s=G.start(3);
  play(s,'blast'); play(s,'nova'); play(s,'mirror');
  assert.equal(s.debt,22); assert.equal(s.turn,1);
  s.players[1].charge=3;
  assert.ok(G.act(s,1,{type:'shield',rev:3}));
  assert.equal(s.debt,0); assert.equal(s.players[1].charge,0);
  s.players[0].charge=3;
  play(s,'nova',{boost:true}); play(s,'spark');
  assert.ok(G.act(s,1,{type:'take',rev:6}));
  assert.ok(s.players[1].out); assert.equal(s.turn,0);
});
test('private projection excludes deck and other hands',()=>{
  const s=G.start(4), v=G.view(s,1);
  assert.equal(v.draw,undefined);
  assert.deepEqual(v.players.map(x=>x.hand.length),[0,6,0,0]);
  assert.equal(v.pile.length,1);
});
test('sweep clears matching numbers only, freeze skips and last card wins',()=>{
  const s=G.start(2);
  s.players[0].hand=[{id:300,kind:'4',clan:s.clan},{id:301,kind:'spark',clan:s.clan}];
  play(s,'freeze'); assert.equal(s.turn,0);
  play(s,'sweep'); assert.equal(s.players[0].hand.length,1);
  play(s,'flip');
  assert.ok(G.act(s,0,{type:'play',id:301,rev:3}));
  assert.equal(s.winner,0);assert.ok(s.points>=30);
  assert.equal(G.act(s,0,{type:'take',rev:4}),false);
});
test('seeded complete matches with 2, 3 and 4 seats conserve every card',()=>{
  const total=G.deck().length;
  for(let seed=1;seed<=3000;seed++) {
    const r=rng(seed), s=G.start(2+seed%3,r);
    while(s.winner<0 && s.revision<1500) {
      assert.ok(!s.players[s.turn].out);
      assert.ok(G.act(s,s.turn,G.choose(s,r),r));
      assert.equal(s.draw.length+s.pile.length+s.players.reduce((n,p)=>n+p.hand.length,0),total);
    }
    assert.notEqual(s.winner,-1,'seed '+seed);
    const opponents=s.players.filter((_,k)=>k!==s.winner);
    const expected=30+opponents.reduce((sum,p)=>sum+(p.out?22:p.hand.length),0);
    assert.equal(s.points,expected,'score seed '+seed);
    const all=[...s.draw,...s.pile,...s.players.flatMap(p=>p.hand)];
    assert.equal(new Set(all.map(c=>c.id)).size,total);
  }
});
test('accept real private snapshots and reject modified card or score fields',()=>{
  for(let seed=0;seed<50;seed++){
    const r=rng(seed),s=G.start(4,r);
    while(s.winner<0) {
      assert.ok(G.act(s,s.turn,G.choose(s,r),r));
      for(let i=0;i<4;i++)assert.ok(G.validView(G.view(s,i),i,4));
    }
  }
  const v=G.view(G.start(3),2);
  v.players[0].count='<b>12</b>';
  assert.equal(G.validView(v,2,3),false);
  v.players[0].count=6;
  v.players[2].hand[0]={kind:'nova',clan:4,id:0};
  assert.equal(G.validView(v,2,3),false);
});
test('last survivor scores only defeated opponents, including the two-seat case',()=>{
  for(const n of [2,3,4]){
    const s=G.start(n,rng(15));
    for(let j=0;j<n-1;j++) {
      s.debt=G.LIMIT;
      assert.equal(G.act(s,j,{type:'take',rev:s.revision}),true);
    }
    assert.equal(s.winner,n-1);
    assert.equal(s.players[s.winner].hand.length,6);
    assert.equal(s.points,30+(n-1)*22);
  }
});
test('Gold tables for 2–6 seats finish with conserved cards and weighted scoring',()=>{
  const total=G.tableDeck().length;
  for(let seed=1;seed<=3000;seed++) {
    const r=rng(seed),n=2+seed%5,s=G.startTable(n,r);
    assert.ok(s.players.every(p=>p.hand.length===7));
    while(s.winner<0 && s.revision<1500) {
      assert.equal(s.players[s.turn].out,false);
      const a=G.choose(s,r);
      assert.ok(G.act(s,s.turn,a,r));
      assert.equal(s.draw.length+s.pile.length+s.players.reduce((n,p)=>n+p.hand.length,0),total);
      if(seed<=60) assert.ok(G.validState(s,n));
    }
    assert.ok(s.winner>=0,'seed '+seed);
    assert.ok(G.validState(s,n));
    assert.equal(s.points,30+s.players.reduce((n,p,k)=>k===s.winner?n:n+(p.out?100:p.hand.reduce((a,c)=>a+(G.isNumber(c)?Number(c.kind):c.clan===4?40:15),0)),0));
  }
});
test('Stack by last value, reject downgrade and reverse a penalty in a duel',()=>{
  const s=G.startTable(4);
  const add=(k,kind,clan)=>s.players[k].hand.unshift({id:400+k,kind,clan});
  add(0,'quad',s.clan);add(1,'six',4);add(2,'quad',1);add(3,'ten',4);
  const put=()=>G.act(s,s.turn,{type:'play',id:400+s.turn,rev:s.revision,clan:0});
  assert.ok(put()&&put());assert.equal(s.debt,10);
  const prior=JSON.stringify(s);assert.equal(put(),false);assert.equal(JSON.stringify(s),prior);
  s.players[2].hand[0].kind='six';assert.ok(put()&&put());assert.equal(s.debt,26);
  assert.ok(G.act(s,0,{type:'take',rev:4}));assert.ok(s.players[0].out);
  const d=G.startTable(2);
  d.players[0].hand.unshift({id:402,kind:'turnFour',clan:4});
  assert.ok(G.act(d,0,{type:'play',rev:0,id:402,clan:1}));
  assert.equal(d.direction,-1);assert.equal(d.turn,0);assert.equal(d.debt,4);
});
test('Draw until playable, hide drawn ID, rotate and swap hands, discard a whole color',()=>{
  const s=G.startTable(3);
  s.clan=0;s.pile=[{kind:'6',clan:0,id:300}];
  const card=(kind,clan,id)=>({kind,clan,id});
  s.players[0].hand=[card('5',1,301)];
  s.draw.push(card('7',0,302),card('8',2,303));
  assert.ok(G.act(s,0,{type:'take',rev:0}));
  assert.equal(s.last.n,2);assert.equal(s.turn,0);
  assert.equal(G.view(s,1).drawn,null);
  assert.equal(G.act(s,0,{type:'play',id:302,target:0,rev:1}),false);
  assert.ok(G.act(s,0,{type:'play',id:302,target:1,rev:1}));
  assert.equal(s.players[1].hand.length,2);
  const h=s.players[2].hand;play(s,'0');assert.equal(s.players[0].hand,h);
  s.players[2].hand=[card('double',s.clan,310),card('skip',s.clan,311)];
  play(s,'discard');assert.equal(s.last.n,2);assert.equal(s.winner,2);
});
test('Roulette assigns the next player the choice and includes ignored wilds in the draw',()=>{
  const s=G.startTable(3);
  s.players[0].hand.unshift({id:400,clan:4,kind:'roulette'});
  assert.ok(G.act(s,0,{type:'play',rev:0,id:400}));assert.equal(s.turn,1);
  assert.equal(G.act(s,1,{type:'take',rev:1}),false);
  s.draw.push({clan:3,kind:'2'},{clan:4,kind:'ten'},{clan:1,kind:'skip'});
  assert.ok(G.act(s,1,{type:'color',clan:3,rev:1}));
  assert.equal(s.last.n,3);assert.equal(s.clan,3);assert.equal(s.turn,2);
});
test('Last-card calls, timely challenges, two-card penalty and expiry on next play',()=>{
  function match(call=false) {
    const s=G.startTable(3);
    s.players[0].hand.length=1;
    play(s,'3',{call});
    assert.equal(s.turn,1);
    return s;
  }
  const s=match();
  assert.equal(s.call,0);
  assert.ok(!G.act(s,0,{type:'catch',rev:1}));
  assert.ok(!G.act(s,2,{type:'call',rev:1}));
  assert.ok(G.act(s,2,{type:'catch',rev:1}));
  assert.equal(s.turn,1);
  assert.equal(s.players[0].hand.length,3);
  assert.ok(!G.act(s,1,{type:'catch',rev:2}));
  const late=match();
  assert.ok(G.act(late,0,{type:'call',rev:1}));
  assert.ok(!G.act(late,1,{type:'catch',rev:1}));
  const early=match(true);
  assert.equal(early.call,-1);
  const safe=match();
  play(safe,'2');
  assert.ok(!G.act(safe,2,{type:'catch',rev:2}));
});

test('Mercy threshold, ordinary 0/7 when disabled, skip-all, and final action win',()=>{
  const mk=(id,clan,kind)=>({id,clan,kind}), put=(s,c,fields={})=> {
    s.players[s.turn].hand.unshift(c);
    return G.act(s,s.turn,{type:'play',id:c.id,rev:s.revision,...fields});
  };
  const s=G.startTable(4);s.swaps=false;
  const p=s.players[0].hand.length, h=s.players[1].hand;
  assert.ok(put(s,mk(400,s.clan,'7')));
  assert.equal(s.players[0].hand.length,p);assert.equal(s.players[1].hand,h);
  assert.ok(put(s,mk(401,s.clan,'0')));
  assert.equal(s.players[1].hand.length,7);assert.equal(s.turn,2);
  assert.ok(put(s,mk(402,s.clan,'again')));
  assert.equal(s.turn,2);
  s.players[2].hand=[mk(405,s.clan,'skip')];
  assert.ok(G.act(s,2,{type:'play',id:405,rev:s.revision}));
  assert.equal(s.winner,2);
  const d=G.startTable(3);
  while(d.players[1].hand.length<24)d.players[1].hand.push(d.draw.pop());
  assert.ok(put(d,mk(411,d.clan,'double')));
  assert.ok(G.act(d,1,{type:'take',rev:d.revision}));
  assert.equal(d.players[1].out,true);
  assert.equal(d.last.n,1);
  assert.equal(d.turn,2);
});

test('Gold deck has 168 cards; older deck/state remains playable and identity-stable',()=>{
  const old=G.tableDeck(true),gold=G.tableDeck();
  assert.equal(old.length,144);assert.equal(gold.length,168);
  assert.deepEqual(gold.slice(0,144),old);
  const s=G.startTable(4,rng(15),true);
  assert.equal(s.deckSize,undefined);assert.ok(G.validState(s,4));
  for(let i=0;i<60&&s.winner<0;i++){assert.ok(G.act(s,s.turn,G.choose(s)));assert.ok(G.validState(s,4));}
  const six=G.startTable(6,rng(25));assert.ok(G.validState(six,6));
  const view=G.view(six,5);assert.equal(view.players[5].hand.length,7);assert.ok(G.validView(view,5,6));
});

test('pass only a blocked normal turn, with hidden hands and reverse order',()=>{
  for(const legacy of [false,true]){
    const s=G.startTable(4,rng(431),legacy);
    s.players[0].hand=[{kind:'5',clan:1,id:20}];s.clan=0;s.pile=[{kind:'3',clan:0,id:44}];
    const pass={type:'pass',rev:0};
    for (const change of [{debt:6},{roulette:true},{drawn:20},{clan:1},{winner:2}]){
      const copy={...s,...change},before=JSON.stringify(copy);
      assert(!G.canPass(copy));assert(!G.act(copy,0,pass));assert.equal(JSON.stringify(copy),before);
    }
    s.players[0].hand.push({kind:'ten',clan:4,id:900});assert(!G.act(s,0,pass));s.players[0].hand.pop();
    s.players[1].out=true;s.direction=-1;s.players[3].out=true;
    const cards=JSON.stringify([s.draw,s.pile,s.players]);assert(G.canPass(s)&&G.canTake(s));
    assert(!G.act(s,1,pass));assert(G.act(s,0,pass));assert.equal(s.turn,2);
    assert.equal(s.revision,1);assert(!G.act(s,2,pass));assert.equal(JSON.stringify([s.draw,s.pile,s.players]),cards);
  }
});
