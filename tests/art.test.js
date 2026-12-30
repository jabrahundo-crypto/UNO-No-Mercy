const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const Arena=require('../web/engine.js');
const ctx=vm.createContext({Arena});
vm.runInContext(fs.readFileSync('web/art.js','utf8')+'\nthis.cardArt=tableFace;this.cardTitle=tableTitle;this.names=animalNames;this.portraitArt=portrait;',ctx);
test('each of 68 distinct faces has printable SVG and the 168-card deck keeps actual counts',()=>{
  const groups=new Map();
  for(const c of Arena.tableDeck()){
    const key=c.clan+':'+c.kind;
    if(!groups.has(key))groups.set(key,{c,count:0});
    groups.get(key).count++;
  }
  assert.equal(Arena.tableDeck().length,168);
  assert.equal(groups.size,68);
  assert.equal(ctx.cardTitle({kind:"0",clan:2}),"0 · Rotate");
  assert.equal(ctx.cardTitle({kind:"7",clan:2}),"7 · Swap");
  const art=new Set();
  const bright=['#ffca24','#148eed','#ef2d46','#19b85e','#202a38'];
  for(const {c,count} of groups.values()){
    const face=ctx.cardArt(c);
    assert.match(face,/<svg viewBox="0 0 120 182"/);
    assert.doesNotMatch(face,/undefined|NaN|null/);
    assert.ok(face.includes('width="226" height="350" rx="19" fill="'+bright[c.clan]+'"'), 'full colour field');
    assert.doesNotMatch(face,/<ellipse|M16 53L60 39/);
    assert.ok(!art.has(face),c.clan+':'+c.kind);
    art.add(face);
    if(c.clan===4){
      assert.equal(count,4);
      assert.match(face,/wild-print/);
    }
    if(['6','9'].includes(c.kind)){
      assert.match(face,/M94 250H146/);
    }
  }
  assert.equal([...groups.values()].filter(x=>x.c.clan===4).length,4);
});
test('all nine animal portraits have distinct tiles and single names',()=>{
  assert.deepEqual(Array.from(ctx.names),['Tiger','Shark','Dragon','Wolf','Lion','Eagle','Panther','Gorilla','Cobra']);
  for(let i=0;i<9;i++)assert.match(ctx.portraitArt(i),new RegExp('animal-'+i+'".*aria-label="'+ctx.names[i]+'"'));
  assert.equal(ctx.portraitArt(-1),ctx.portraitArt(0));
  assert.equal(ctx.portraitArt(9),ctx.portraitArt(0));
  assert.ok(fs.statSync('web/avatars.webp').size>1000);
});
