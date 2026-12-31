/* The same engine runs on the offline device and on the hosting phone.
   No browser globals, timers or network effects are required for a match. */
(function (root) {
  'use strict';
  const LIMIT = 22;
  const MAX_CHARGE = 3;
  const numbers = ['1','2','3','4','5','6','7','8'];
  const hit = { spark: 3, surge: 5, fang: 7, blast: 9, nova: 12 };
  const isNumber = card => /^[0-9]$/.test(card.kind);
  const top = state => state.pile[state.pile.length - 1];
  const power = card => hit[card.kind] || tablePowers[card.kind] || 0;
  function shuffle(cards, random) {
    for (let i = cards.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    return cards;
  }
  function deck() {
    const cards = [];
    function add(clan, kind) { cards.push({id: cards.length, clan, kind}); }
    for (let i = 0; i < 4; i++) {
      for (const k of [...numbers, ...numbers, 'spark','spark','surge','surge','fang','blast',
                        'mirror','mirror','freeze','freeze','flip','sweep']) add(i,k);
      add(4, 'nova');
      add(4, 'shift');
    }
    return cards;
  }
  function start(count, random = Math.random) {
    if (![2,3,4].includes(count)) throw Error('Invalid seats');
    const draw = shuffle(deck(),random);
    const pile = draw.splice(draw.findIndex(isNumber),1);
    const players = Array.from({length:count}, () => ({
      hand: draw.splice(-6), charge: 0, out: false
    }));
    return {draw, pile, players, turn:0, direction:1, clan:pile[0].clan,
            debt:0, winner:-1, revision:0, last:null, points:0};
  }
  // The Table deck uses its own IDs so saved Power games keep their identities.
  const TABLE_LIMIT=25, LEGACY_TABLE_SIZE=144, GOLD_TABLE_SIZE=168, MAX_TABLE_SEATS=6;
  const tablePowers={double:2,quad:4,turnFour:4,six:6,ten:10};
  function tableDeck(legacy=false){
    const cards=[];
    const add=(clan,kind)=>cards.push({id:120+cards.length,clan,kind});
    for(let k=0;k<4;k++){
      for(let n=0;n<10;n++){add(k,String(n));add(k,String(n));}
      for(const kind of ['double','quad','reverse','skip','again','discard']){
        add(k,kind);add(k,kind);
      }
      for(const kind of ['turnFour','six','ten','roulette']) add(4,kind);
    }
    // Gold Edition uses a new balanced 168-card mix. Preserve the first
    // 144 IDs exactly so previously saved rounds keep working.
    if(!legacy)for(let k=0;k<4;k++){
      for(const kind of ['0','7','2','4','reverse','skip'])add(k,kind);
    }
    return cards;
  }
  function startTable(count,random=Math.random,legacy=false) {
    if(!Number.isInteger(count)||count<2||count>(legacy?4:MAX_TABLE_SEATS)) throw Error('Invalid seats');
    const draw=shuffle(tableDeck(legacy),random);
    const pile=draw.splice(draw.findIndex(isNumber),1);
    const players=Array.from({length:count},()=>({hand:draw.splice(-7),charge:0,out:false}));
    return {mode:'table',...(legacy?{}:{deckSize:GOLD_TABLE_SIZE}),draw,pile,players,turn:0,direction:1,clan:pile[0].clan,
            debt:0,call:-1,roulette:false,drawn:null,winner:-1,revision:0,last:null,points:0};
  }
  function tableLegal(s,c) {
    if(s.roulette || (s.drawn!=null && s.drawn!==c.id)) return false;
    if(s.debt) return power(c)>0 && power(c)>=power(top(s));
    return c.clan===4 || c.clan===s.clan || c.kind===top(s).kind;
  }
  function canPass(s) {
    const p=s.players[s.turn];
    return s.winner<0 && !!p && !p.out && p.hand.length>0 && !s.debt && !s.roulette &&
      s.drawn==null && !p.hand.some(c=>legal(s,c));
  }
  function canTake(s) {
    return s.winner<0 && (s.mode!=='table' || (!s.roulette && (s.debt>0 ||
      !s.players[s.turn].hand.some(c=>legal(s,c)))));
  }
  function tableAct(s,i,a,random) {
    const p=s.players[i], last={by:i,type:a.type,n:0};
    let again=false, skip=false;
    const color=k=>[0,1,2,3].includes(k);
    function draw(){
      const c=drawOne(s,random);
      last.n++;p.hand.push(c);
      if(p.hand.length>=TABLE_LIMIT) {
        p.out=true;last.out=true;
        // Reserve the eliminated hand under the discard pile. These cards
        // re-enter only on the next reshuffle, never the current draw.
        s.pile.unshift(...p.hand);p.hand=[];
      }
      return c;
    }
    if(s.roulette) {
      if(a.type!=='color' || !color(a.clan)) return false;
      s.clan=a.clan;s.roulette=false;
      // Roulette alone publicly reveals the actual draw. Other draw events
      // still reveal only a count to other players.
      const revealed=[];let c;
      do {c=draw();revealed.push(c);}while(!p.out&&c.clan!==s.clan);
      if(s.deckSize===GOLD_TABLE_SIZE)last.revealed=revealed;
    } else if(a.type==='take') {
      if(!canTake(s)) return false;
      if(s.debt) {
        while(!p.out && last.n<s.debt) draw();
        s.debt=0;
      } else {
        // Keep the turn for the drawn card, including its colour or seat prompt.
        let c;
        do {c=draw();} while(!p.out && !legal(s,c));
        if(!p.out) {s.drawn=c.id;again=true;}
      }
    } else if(a.type==='play') {
      const at=p.hand.findIndex(c=>c.id===a.id), c=p.hand[at];
      if(!legal(s,c) || a.boost || (c.clan===4 && c.kind!=='roulette' && !color(a.clan))) return false;
      const swap=s.swaps!==false && c.kind==='7' && p.hand.length>1;
      if(swap && (!Number.isInteger(a.target) || a.target===i || !s.players[a.target] || s.players[a.target].out)) return false;
      s.drawn=null;
      p.hand.splice(at,1);
      if(c.kind!=='roulette') s.clan=c.clan===4?a.clan:c.clan;
      const two=s.players.filter(x=>!x.out).length===2;
      if(c.kind==='reverse' || c.kind==='turnFour') s.direction*=-1;
      if(c.kind==='again' || (two && ['reverse','turnFour'].includes(c.kind))) again=true;
      if(c.kind==='skip') skip=true;
      if(c.kind==='discard'){
        p.hand=p.hand.filter(x=>{
          if(x.clan!==c.clan) return true;
          s.pile.push(x);last.n++;return false;
        });
      }
      s.pile.push(c);
      s.debt+=power(c);
      last.kind=c.kind;
      if(p.hand.length) {
        if(c.kind==='roulette') s.roulette=true;
        if(swap) {
          const q=s.players[a.target];
          [p.hand,q.hand]=[q.hand,p.hand];last.target=a.target;
        }
        if(s.swaps!==false && c.kind==='0'){
          const before=s.players.map(x=>x.hand);
          s.players.forEach((x,j)=>{if(!x.out)s.players[next(s,j)].hand=before[j];});
        }
      }
    } else return false;
    // Calling early is part of the play. A late call can still beat a
    // challenge until the next accepted move. Neither takes a player's turn.
    s.call=last.type==='play' && p.hand.length===1 && !a.call ? i : -1;
    s.last=last;s.revision++;
    if(!p.out && !p.hand.length) win(s,i);
    else if(s.players.filter(x=>!x.out).length===1) win(s,next(s));
    else if(!again) {s.turn=next(s);if(skip) s.turn=next(s);}
    return true;
  }
  function tableChoose(s,random) {
    const i=s.turn,p=s.players[i],rev=s.revision;
    const counts=[0,1,2,3].map(k=>p.hand.filter(c=>c.clan===k).length);
    const clan=counts.indexOf(Math.max(...counts));
    if(s.roulette) return {type:'color',clan,rev};
    const size=j=>s.players[j].count??s.players[j].hand.length;
    let target=next(s);
    s.players.forEach((q,j)=>{if(j!==i && !q.out && size(j)<size(target)) target=j;});
    let best={type:'take',rev},score=-Infinity;
    for(const c of p.hand) {
      if(!legal(s,c)) continue;
      let value=(counts[c.clan]||0)+random()*2;
      if(c.kind==='discard') value+=counts[c.clan]*5;
      if(s.swaps!==false && c.kind==='7') value+=(p.hand.length-1-size(target))*3;
      if(s.swaps!==false && c.kind==='0') value-=p.hand.length<4?5:0;
      if(['skip','again','reverse'].includes(c.kind)) value+=2;
      if(c.kind==='turnFour' && s.players.filter(x=>!x.out).length===2) value-=10;
      if(c.clan===4 && !s.debt) value-=4;
      if(power(c)) value+=power(c)*(size(next(s))<=2?2:.4);
      if(value>score) {best={type:'play',id:c.id,clan,target,rev,call:true};score=value;}
    }
    return best;
  }
  function next(s, i = s.turn) {
    const n = s.players.length;
    for (let t = 0; t < n; t++) {
      i = (i + n + s.direction) % n;
      if (!s.players[i].out) return i;
    }
    throw Error('No active player');
  }
  function legal(s,c) {
    if (!c || s.winner >= 0) return false;
    if (s.mode==='table') return tableLegal(s,c);
    if (s.debt) return power(c) > 0 || c.kind === 'mirror';
    return c.clan === 4 || c.clan === s.clan || c.kind === top(s).kind;
  }
  function full(s,i) { return s.players[i].charge === MAX_CHARGE; }
  function win(s,i) {
    s.winner = i;
    // Distinct Gold Edition reward: remaining numbers at face value,
    // action cards 15, wild cards 40, knockouts 100, participation base 30.
    s.points = 30 + s.players.reduce((n,p,k) => {
      if(k===i)return n;
      if(s.deckSize!==GOLD_TABLE_SIZE)return n+(p.out?(s.mode==='table'?TABLE_LIMIT:LIMIT):p.hand.length);
      return n+(p.out?100:p.hand.reduce((sum,c)=>sum+(isNumber(c)?Number(c.kind):c.clan===4?40:15),0));
    },0);
    s.debt = 0;
  }
  function drawOne(s, random) {
    if (!s.draw.length) {
      const visible = s.pile.pop();
      s.draw = shuffle(s.pile, random);
      s.pile = [visible];
    }
    return s.draw.pop();
  }
  // Validate the entire request before changing any state. A revision belongs
  // to one turn, even when an effect gives that same player a second turn.
  function act(s,i,a,random = Math.random) {
    if (!a || !Number.isInteger(i) || a.rev !== s.revision || s.winner >= 0) return false;
    if(s.mode==='table' && ['call','catch'].includes(a.type)) {
      const j=s.call;
      if(!s.players[i] || s.players[i].out || !(j>=0) || (i===j)!==(a.type==='call') ||
        s.players[j].hand.length!==1) return false;
      s.call=-1;
      if(i!==j) {
        s.players[j].hand.push(drawOne(s,random),drawOne(s,random));
        s.last={type:'catch',by:i,target:j,n:2};
        s.revision++;
      }
      return true;
    }
    if(i!==s.turn) return false;
    const p = s.players[i];
    if (!p || p.out) return false;
    if(a.type==='pass'){
      if(!canPass(s))return false;
      // Keep the old snapshot vocabulary so older guests can follow the turn.
      s.last={type:'take',by:i,n:0,pass:true};
      if(s.mode==='table')s.call=-1;
      s.turn=next(s);s.revision++;
      return true;
    }
    if(s.mode==='table') return tableAct(s,i,a,random);
    const last = {by:i, type:a.type, n:0};
    let skip = false;
    if (a.type === 'take') {
      const amount = s.debt || 1;
      for (let j=0; j<amount; j++) {
        p.hand.push(drawOne(s,random));
        last.n++;
        if (p.hand.length >= LIMIT) {
          p.out = true;
          last.out = true;
          // Keep the visible card and recycle the defeated player's hand.
          s.draw = shuffle(s.draw.concat(p.hand),random);
          p.hand = [];
          break;
        }
      }
      s.debt = 0;
      p.charge = Math.min(MAX_CHARGE,p.charge+1);
    } else if (a.type === 'shield') {
      if (!s.debt || !full(s,i)) return false;
      last.n = s.debt;
      s.debt = p.charge = 0;
    } else if (a.type === 'play') {
      const at = p.hand.findIndex(c => c.id === a.id);
      const c = p.hand[at];
      const boost = a.boost === true;
      if (!c || (boost ? s.debt || !full(s,i) : !legal(s,c))) return false;
      if (c.clan === 4 && ![0,1,2,3].includes(a.clan)) return false;
      p.hand.splice(at,1);
      s.clan = c.clan === 4 ? a.clan : c.clan;
      last.kind = c.kind;
      last.boost = boost;
      if (boost) p.charge = 0;
      else if (isNumber(c)) p.charge = Math.min(MAX_CHARGE, p.charge+1);
      if (c.kind === 'mirror' || c.kind === 'flip') s.direction *= -1;
      if (c.kind === 'mirror' && s.debt) s.debt++;
      if (c.kind === 'freeze') skip = true;
      if (c.kind === 'sweep') {
        p.hand = p.hand.filter(x => {
          if (!isNumber(x) || x.clan !== s.clan) return true;
          s.pile.push(x);
          last.n++;
          return false;
        });
      }
      s.pile.push(c);
      s.debt += power(c) + (boost ? 3 : 0);
      if (s.debt) skip = false;
    } else return false;
    s.last = last;
    s.revision++;
    if (!p.out && !p.hand.length) win(s,i);
    else if (s.players.filter(x => !x.out).length === 1) win(s,next(s));
    else {
      s.turn = next(s);
      if (skip) s.turn = next(s);
    }
    return true;
  }
  // The computer only uses its own hand and public counts.
  function choose(s,random = Math.random) {
    if(s.mode==='table') return tableChoose(s,random);
    const i = s.turn, p = s.players[i], enemy = s.players[next(s)];
    const clanCounts = [0,1,2,3].map(k => p.hand.filter(x => x.clan === k).length);
    const clan = clanCounts.indexOf(Math.max(...clanCounts));
    const best = { type:'take', rev:s.revision };
    let score = -10;
    for (const c of p.hand) {
      const normal = legal(s,c);
      const canBoost = !s.debt && full(s,i);
      if (!normal && !canBoost) continue;
      const boost = canBoost && (!normal || power(c) >= 5 || enemy.hand.length <= 2);
      const sweep = c.kind==='sweep' ? p.hand.filter(x=>isNumber(x) && x.clan===c.clan).length : 0;
      const attack = power(c);
      const value = random()*2 + sweep*9 + (clanCounts[c.clan]||0)
        + (s.debt && c.kind === 'mirror' ? 10 : 0)
        + (attack ? (enemy.hand.length<=2 || s.debt ? attack*1.5 : attack*.4) : 0)
        + (c.kind === 'freeze' ? 5 : 0) + (isNumber(c) ? 1 : 0)
        - (c.clan===4 && !s.debt && enemy.hand.length>2 ? 4 : 0);
      if (value > score) {
        score = value;
        Object.assign(best,{type:'play',id:c.id,clan,boost});
      }
    }
    if (best.type==='take' && s.debt && full(s,i)) best.type='shield';
    return best;
  }
  function view(s,i) {
    const {draw,pile,players,...publicState} = s;
    if (s.mode==='table' && i!==s.turn) publicState.drawn=null;
    return {...publicState,pile:[top(s)],players:players.map((p,k)=>({
      count:p.hand.length, charge:p.charge, out:p.out, hand:k===i?p.hand:[]
    }))};
  }
  // Never let untrusted room data supply markup, addresses or new card types.
  const canonical = deck().concat(tableDeck());
  function validView(s,seat,count) {
    const int=(n,min,max)=>Number.isSafeInteger(n) && n>=min && n<=max;
    const size=s?.deckSize===GOLD_TABLE_SIZE?GOLD_TABLE_SIZE:LEGACY_TABLE_SIZE;
    const card=c=>!!c && int(c.id,s.mode==='table'?120:0,s.mode==='table'?119+size:119) &&
      c.clan===canonical[c.id].clan && c.kind===canonical[c.id].kind;
    if (!s || !int(count,2,s?.deckSize===GOLD_TABLE_SIZE?MAX_TABLE_SEATS:4) || !int(seat,0,count-1) ||
        !int(s.turn,0,count-1) || !int(s.winner,-1,count-1) ||
        !int(s.revision,0,Number.MAX_SAFE_INTEGER) || !int(s.points,0,s.deckSize===GOLD_TABLE_SIZE?5000:150) ||
        !int(s.clan,0,3) || !int(s.debt,0,2000) || ![1,-1].includes(s.direction) ||
        !Array.isArray(s.pile) || s.pile.length!==1 || !card(top(s)) ||
        !Array.isArray(s.players) || s.players.length!==count) return false;
    if(s.mode!=null && s.mode!=='table')return false;
    if(s.deckSize!=null && !(s.mode==='table'&&s.deckSize===GOLD_TABLE_SIZE))return false;
    if(s.swaps!=null && typeof s.swaps!=='boolean')return false;
    if(s.mode==='table' && (!int(s.call,-1,count-1) || (s.call>=0 && s.players[s.call]?.count!==1) || typeof s.roulette!=='boolean' || (s.drawn!==null && (!int(s.drawn,120,canonical.length-1) ||
       (seat===s.turn && !s.players[seat]?.hand?.some(c=>c.id===s.drawn)))) ||
       (s.debt && !power(top(s))) || (s.roulette && top(s).kind!=='roulette'))) return false;
    if (s.last && (!int(s.last.by,0,count-1) || !int(s.last.n,0,2000) ||
        (s.last.type==='catch' && !int(s.last.target,0,count-1)) ||
        !['take','shield','play','color','catch'].includes(s.last.type))) return false;
    if(s.last?.revealed!=null && (s.deckSize!==GOLD_TABLE_SIZE || s.last.type!=='color' ||
      !Array.isArray(s.last.revealed) || s.last.revealed.length!==s.last.n ||
      s.last.revealed.length>TABLE_LIMIT || !s.last.revealed.every(card)))return false;
    return s.players.every((p,i)=>p && int(p.charge,0,MAX_CHARGE) &&
      typeof p.out==='boolean' && int(p.count,0,(s.mode==='table'?TABLE_LIMIT:LIMIT)-1) &&
      Array.isArray(p.hand) && p.hand.length===(i===seat?p.count:0) && p.hand.every(card));
  }
  function validState(s,count) {
    try {
      const table=s.mode==='table', start=table?120:0, total=table?(s.deckSize===GOLD_TABLE_SIZE?GOLD_TABLE_SIZE:LEGACY_TABLE_SIZE):120;
      if(!Array.isArray(s.draw) || !Array.isArray(s.pile) || !s.pile.length ||
        !s.players.every((p,i)=>validView(view(s,i),i,count) && (p.out?!p.hand.length:!!p.hand.length || i===s.winner))) return false;
      const all=[...s.draw,...s.pile,...s.players.flatMap(p=>p.hand)];
      return all.length===total && new Set(all.map(c=>c.id)).size===total && (s.winner>=0 || !s.players[s.turn].out) &&
        all.every(c=>Number.isInteger(c.id) && c.id>=start && c.id<start+total &&
          canonical[c.id].kind===c.kind && canonical[c.id].clan===c.clan);
    } catch { return false; }
  }
  const api = {validState, TABLE_LIMIT, MAX_TABLE_SEATS, GOLD_TABLE_SIZE, tableDeck, startTable, canPass, canTake, validView, LIMIT, MAX_CHARGE, deck, start, act, choose, view, top, full, power, legal, isNumber};
  if (typeof module !== 'undefined') module.exports = api;
  else root.Arena = api;
})(globalThis);
