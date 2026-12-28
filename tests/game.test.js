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
