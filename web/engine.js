/* The same engine runs on the offline device and on the hosting phone.
   No browser globals, timers or network effects are required for a match. */
(function (root) {
  'use strict';
  const LIMIT = 22;
  const MAX_CHARGE = 3;
  const numbers = ['1','2','3','4','5','6','7','8'];
  const hit = { spark: 3, surge: 5, fang: 7, blast: 9, nova: 12 };
  const isNumber = card => numbers.includes(card.kind);
  const top = state => state.pile[state.pile.length - 1];
  const power = card => hit[card.kind] || 0;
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
    if (s.debt) return power(c) > 0 || c.kind === 'mirror';
    return c.clan === 4 || c.clan === s.clan || c.kind === top(s).kind;
  }
  function full(s,i) { return s.players[i].charge === MAX_CHARGE; }
  function win(s,i) {
    s.winner = i;
    s.points = 30 + s.players.reduce((n,p) => n + (p.out ? LIMIT : p.hand.length),0);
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
    if (!a || !Number.isInteger(i) || i !== s.turn || a.rev !== s.revision || s.winner >= 0) return false;
    const p = s.players[i];
    if (!p || p.out) return false;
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
    return {...publicState,pile:[top(s)],players:players.map((p,k)=>({
      count:p.hand.length, charge:p.charge, out:p.out, hand:k===i?p.hand:[]
    }))};
  }
  // Never let untrusted room data supply markup, addresses or new card types.
  const canonical = deck();
  function validView(s,seat,count) {
    const int=(n,min,max)=>Number.isSafeInteger(n) && n>=min && n<=max;
    const card=c=>!!c && int(c.id,0,canonical.length-1) &&
      c.clan===canonical[c.id].clan && c.kind===canonical[c.id].kind;
    if (!s || !int(count,2,4) || !int(seat,0,count-1) ||
        !int(s.turn,0,count-1) || !int(s.winner,-1,count-1) ||
        !int(s.revision,0,Number.MAX_SAFE_INTEGER) || !int(s.points,0,150) ||
        !int(s.clan,0,3) || !int(s.debt,0,2000) || ![1,-1].includes(s.direction) ||
        !Array.isArray(s.pile) || s.pile.length!==1 || !card(top(s)) ||
        !Array.isArray(s.players) || s.players.length!==count) return false;
    if (s.last && (!int(s.last.by,0,count-1) || !int(s.last.n,0,2000) ||
        !['take','shield','play'].includes(s.last.type))) return false;
    return s.players.every((p,i)=>p && int(p.charge,0,MAX_CHARGE) &&
      typeof p.out==='boolean' && int(p.count,0,LIMIT-1) &&
      Array.isArray(p.hand) && p.hand.length===(i===seat?p.count:0) && p.hand.every(card));
  }
  const api = {validView, LIMIT, MAX_CHARGE, deck, start, act, choose, view, top, full, power, legal, isNumber};
  if (typeof module !== 'undefined') module.exports = api;
  else root.Arena = api;
})(globalThis);
