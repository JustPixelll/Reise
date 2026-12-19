/* Pair games share one encrypted "game" slot. No player names, photos or clocks
 * in that slot. Every move is checked locally and written against its version. */
(() => {
  'use strict';
  const titles = {quiz:'Quizduell', pairs:'Paare finden', quan:'Ô Ăn Quan'};
  const art = {quiz:'lampion', pairs:'elefant', quan:'sampan'};
  const kinds = Object.keys(titles);
  const rules = () => window.REISE_MODULE.test;
  const empty = () => ({v:1, k:'empty'});
  const copy = x => JSON.parse(JSON.stringify(x));
  const index = (x, length) => Number.isInteger(x) && x >= 0 && x < length;
  const player = n => index(n, 2);
  const list = (a, n, test) => Array.isArray(a) && a.length === n && a.every(test);
  const bool = x => typeof x === 'boolean';
  const score = g => g.k === 'quan' ? g.board.punkte : g.points;
  const shuffled = values => {
    const a = values.slice();
    for (let i=a.length-1;i>0;i--) {
      const j = Math.floor(Math.random()*(i+1));
      [a[i],a[j]] = [a[j],a[i]];
    }
    return a;
  };

  function invite(k, host) {
    if (!kinds.includes(k) || !player(host)) return null;
    const g = {v:1, k, host, id:Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2),
      phase:'wait', points:[0,0]};
    if (k === 'quiz') {
      g.questions = shuffled(rules().FRAGEN.map((_,i)=>i)).slice(0,10);
      g.round = 0;
      g.order = shuffled([1,2,3]);
      g.chosen = [0,0];
      g.ready = [false,false];
    } else if (k === 'pairs') {
      const ids = shuffled(Object.keys(rules().MOTIVE)).slice(0,8);
      g.cards = shuffled(ids.concat(ids));
      g.owners = Array(16).fill(-1);
      g.open = [];
      g.turn = host;
      g.last = -1;
    } else {
      g.board = rules().oaqStart();
      g.board.dran = host;
    }
    return g;
  }

  // Reject unknown versions and malformed remote state instead of overwriting it.
  function valid(g) {
    if (!g || g.v !== 1) return false;
    if (g.previous && (!kinds.includes(g.previous.k) ||
        !list(g.previous.points,2,x=>Number.isInteger(x)&&Math.abs(x)<=800))) return false;
    if (g.k === 'empty') return true;
    if (!player(g.host) || !kinds.includes(g.k) || typeof g.id !== 'string' || !g.id ||
        !['wait','play','end'].includes(g.phase) || !list(g.points,2,x=>index(x,11))) return false;
    if (g.k === 'quiz') {
      return list(g.questions,10,i=>index(i, rules().FRAGEN.length)) && index(g.round,10) &&
        list(g.order,3,n=>[1,2,3].includes(n)) && new Set(g.order).size === 3 &&
        list(g.chosen,2,n=>index(n,4)) && list(g.ready,2,bool);
    }
    if (g.k === 'pairs') {
      return player(g.turn) && list(g.cards,16,x=>typeof x==='string' && Object.prototype.hasOwnProperty.call(rules().MOTIVE,x)) &&
        list(g.owners,16,x=>player(x)||x===-1) && Array.isArray(g.open) && g.open.length<=2 &&
        g.open.every(x=>index(x,16)) && (g.last===-1 || index(g.last,16));
    }
    const b = g.board;
    return !!(b && list(b.dan,12,x=>index(x,71)) && b.quan && bool(b.quan[0]) &&
      bool(b.quan[6]) && list(b.punkte,2,x=>Number.isInteger(x)&&Math.abs(x)<=800) &&
      player(b.dran) && index(b.zug,161) && bool(b.ende) &&
      (!g.move || (index(g.move.from,12) && [1,-1].includes(g.move.dir) && index(g.move.gain,71))));
  }

  // A null return means this move is stale, out of turn or invalid.
  function move(old, who, cmd, arg) {
    if (!player(who) || !valid(old)) return null;
    // A quick rematch must not hide the result from a phone that polls later.
    const retain = g => {
      if (g && old.phase==='end') g.previous={k:old.k, points:score(old).slice()};
      else if (g && old.previous) g.previous=copy(old.previous);
      return g;
    };
    if (cmd === 'invite' && (old.k === 'empty' || old.phase === 'end')) return retain(invite(arg, who));
    if (old.k === 'empty') return null;
    if (cmd === 'leave') return retain(empty());
    const g = copy(old);
    if (cmd === 'join' && g.phase === 'wait' && g.host !== who) {
      delete g.previous;
      g.phase = 'play';
      return g;
    }
    if (g.phase !== 'play') return null;
    if (g.k === 'quiz') {
      if (cmd === 'answer' && g.chosen[who] === 0 && g.order.includes(arg)) {
        g.chosen[who] = arg;
        if (g.chosen.every(Boolean)) {
          g.chosen.forEach((value,i)=>{ if (value === 1) g.points[i]++; });
          if (g.round === 9) g.phase='end';
        }
      } else if (cmd === 'next' && g.chosen.every(Boolean) && !g.ready[who]) {
        g.ready[who] = true;
        if (g.ready.every(Boolean)) {
          g.round++;
          g.chosen=[0,0]; g.ready=[false,false]; g.order=shuffled([1,2,3]);
        }
      } else return null;
    } else if (g.k === 'pairs') {
      if (who !== g.turn) return null;
      if (cmd === 'hide' && g.open.length===2) {
        g.open=[];
      } else if (cmd==='card' && index(arg,16) && g.open.length<2 &&
          g.owners[arg]===-1 && !g.open.includes(arg)) {
        g.last=-1;
        g.open.push(arg);
        if (g.open.length===2) {
          const [a,b]=g.open;
          if (g.cards[a]===g.cards[b]) {
            g.owners[a]=g.owners[b]=who;
            g.open=[]; g.last=a; g.points[who]++;
            if (!g.owners.includes(-1)) g.phase='end';
          } else {
            // Keep the mismatch visible until the next player has actually seen it.
            g.turn=1-who;
          }
        }
      } else return null;
    } else {
      if (cmd!=='sow' || g.board.dran !== who || !Array.isArray(arg) ||
          !rules().oaqZuege(g.board).some(([i,d])=>i===arg[0] && d===arg[1])) return null;
      const [from,dir]=arg;
      const {s,schritte}=rules().oaqZug(g.board,from,dir);
      g.move={from,dir,gain:schritte.reduce((sum,z)=>sum+(z.t==='fang'?z.p:0),0)};
      g.board=s;
      if (s.ende) g.phase='end';
    }
    return g;
  }

  const esc = text => String(text).replace(/[&<>"']/g,c=>(
    {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const icon = id => window.REISE_MODULE.motiv(id);
  const button = (cmd,label,css='primary',disable=false) =>
    '<button type="button" class="'+css+'" data-cmd="'+cmd+'"'+(disable?' disabled':'')+'>'+label+'</button>';

  const css = `
    :host{display:block;color:#103f40;--ink:#103f40;--red:#af4128;--line:#d5dcd5;
      font:400 17px/1.4 DM,system-ui,sans-serif;--title:Fraunces,Georgia,serif;
      scroll-margin-top:85px;overflow-wrap:anywhere;-webkit-tap-highlight-color:transparent}
    *,*::before,*::after{box-sizing:border-box}
    main{max-width:560px;margin:0 auto}
    button{font:inherit;color:inherit;background:transparent;border:0;text-align:center;padding:0;
      cursor:pointer;min-height:46px;touch-action:manipulation}
    button:disabled{cursor:default}
    button:enabled:active{transform:translateY(1px);filter:brightness(.93)}
    button:focus-visible,summary:focus-visible{outline:3px solid #e19939;outline-offset:3px}
    h2,h3,p{margin:0}h2,h3{font:400 26px/1.15 var(--title);text-wrap:balance}
    .primary,.outline,.subtle{padding:10px 12px;border-radius:12px;width:100%;font-weight:700}
    .primary{background:var(--ink);color:#fff}
    .outline{border:1px solid var(--ink)}
    .subtle{color:#88452d;text-decoration:underline;text-underline-offset:4px}
    .primary:disabled,.outline:disabled,.list button:disabled{opacity:.55}
    .caption{color:#586965;font-size:15px}
    .title{display:flex;gap:14px;align-items:center;margin-bottom:12px}
    .title p{margin-top:5px}
    .header{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}
    .header h2{font-size:23px}
    .status{display:flex;align-items:center;gap:6px;flex-shrink:0;font-size:14px;font-weight:bold}
    .status::before{content:'';width:9px;height:9px;display:inline-block;background:#237361;border-radius:50%}
    .status.wait::before{background:#c2902d}
    .title svg{width:26%;max-width:99px;flex:none}
    .list{display:grid;gap:10px;margin:15px 0}
    .list button{display:grid;grid-template-columns:58px 1fr 10px;gap:13px;
      border-radius:14px;background:#fff;border:1px solid var(--line);align-items:center;
      padding:14px 12px;text-align:left;min-height:100px}
    .list button::after{content:'';width:9px;height:9px;border-top:2px solid currentColor;
      border-right:2px solid currentColor;transform:rotate(45deg);margin-right:4px}
    .list strong,.list small{display:block}.list strong{font:400 22px/1.15 var(--title)}
    .list small{line-height:1.35;color:#465958;margin-top:5px;font-size:15px}
    .panel,.warn,.note{border-radius:16px;padding:14px;background:#e1eee6;display:grid;gap:10px;margin:12px 0}
    .panel{text-align:center;padding:20px 15px}
    .panel svg{width:90px;justify-self:center}
    .panel h3{font-size:29px}
    .warn{background:#f9e8d6;color:#783116}
    .note{border-radius:11px;font-size:16px;gap:6px}
    .note p{color:#2c4b46}
    .scores{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px}
    .score{display:flex;align-items:center;gap:5px;justify-content:space-between;border:1px solid var(--line);
      padding:7px 10px;font-weight:bold;line-height:1.18;font-size:16px;border-radius:12px}
    .score b{font:400 29px var(--title)}
    .score.on{background:var(--ink);color:#fff;border-color:transparent}
    .score small{display:block;font-weight:400;font-size:14px;margin-top:3px}
    .bar{display:flex;gap:4px;margin:12px 0}.bar span{height:5px;border-radius:5px;flex:1;background:#dfe3dd}
    .bar .past{background:#25685e}.bar .now{background:var(--red)}
    .quizPicture{display:block;width:min(100%,328px);max-height:27vh;margin:12px auto;border-radius:14px;overflow:hidden;aspect-ratio:320/200;background:#f8eeda}
    .quizPicture .szene,.quizPicture>svg,.quizPicture>img{display:block;width:100%;height:100%;object-fit:cover}
    .question{font-size:clamp(21px,5vw,25px);line-height:1.2;margin-bottom:15px}
    .answers{display:grid;gap:8px}
    .answer{display:grid;grid-template-columns:30px 1fr;gap:10px;align-items:center;font-size:17px;
      border:1.5px solid var(--line);border-radius:12px;background:white;padding:11px;text-align:left}
    .answer i{display:grid;place-items:center;background:#f1efe6;border-radius:50%;font:700 15px DM,sans-serif;
      width:30px;height:30px}.answer b{font-weight:400}
    .answer.chosen{border-color:var(--ink);background:#e8f1ef}.answer.correct{background:#d7eada;border-color:#1d6b49}
    .answer.wrong{border-color:#bd866b;background:#ffefe2}
    .answer small{font-size:14px;font-weight:bold;display:block;margin-top:3px}
    .deck{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;max-width:364px;margin:12px auto}
    .tile{border:1.5px solid #195553;background:#144e4b;color:#f8cb8a;aspect-ratio:1/1;
      border-radius:12px;display:grid;place-items:center;position:relative;min-width:0}
    .tile.closed:before{content:'';position:absolute;inset:4px;border:1px solid #e1c28780;border-radius:8px}
    .tile.closed:after{content:attr(data-number);font:400 27px/1 var(--title)}
    .tile.open{background:white;border:2px solid var(--red)}
    .tile.found{background:#dcece3;border-color:#438670}
    .tile.other{background:#f9e0c3;border-color:#bc855d}
    .tile svg{width:88%;animation:show .18s ease-out}
    @keyframes show{from{transform:scaleX(.2)}to{transform:scaleX(1)}}
    @media(prefers-reduced-motion:reduce){*{animation:none!important}}
    .board{display:grid;grid-template-columns:.75fr repeat(5,minmax(0,1fr)) .75fr;
      background:#c9a678;gap:3px;border:3px solid #c9a678;border-radius:18px;margin:7px 0}
    .pit{border-radius:8px;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:4px;
      font-weight:700;background:#fdf0dc;min-height:74px;padding:6px 0}
    .pit:disabled{background:#eed4ad;color:#534226}
    .pit.selected{background:#155751;color:white}
    .pit.quan{grid-row:span 2;border-radius:14px}
    .pit span{color:white;background:#ad3e22;padding:3px;border-radius:50%;font-size:14px}
    .stones{display:block;width:94%;max-width:44px}
    .directions{display:flex;gap:8px;margin-top:14px}
    .foot{margin-top:13px;border-top:1px solid var(--line);padding-top:7px;display:grid;gap:6px;text-align:center}
    details{margin-top:15px;font-size:16px}
    summary{cursor:pointer;min-height:44px;padding:9px 0;font-weight:700}
    details p{margin-bottom:10px}
    svg.holz{display:block;height:auto;max-width:100%;overflow:visible}
    .motiv .l{fill:none;stroke:#241f1b;stroke-width:2.3;stroke-linecap:round;stroke-linejoin:round}
    .motiv .a{fill:#103f40}.motiv .b{fill:#b7472c}.motiv .c{fill:#e2a93a}.motiv .d{fill:#6f9a7c}
    .motiv .e{fill:#fffdf7}.motiv .g{fill:#e3a08c}.motiv .k{fill:#241f1b;stroke:none}
    .motiv .rot{stroke:#b7472c;stroke-width:3}.motiv .hell{stroke:#fffdf7}.motiv .papierk{fill:#fffdf7}
    @media(max-width:350px){.list button{grid-template-columns:42px 1fr 9px;gap:10px}
      .score{padding:7px}.board{gap:2px;border-width:2px}.title{gap:8px}.title h2{font-size:23px}}
  `;

  const summaries = {
    quiz:'Zehn Fragen. Ihr antwortet unabhängig und seht danach die Lösung.',
    pairs:'Acht Paare. Wer zwei gleiche Motive findet, darf noch einmal.',
    quan:'Das vietnamesische Kieselspiel. Wähle ein Feld und eine Richtung.'
  };
  function quiz(g, me, them) {
    const q=rules().FRAGEN[g.questions[g.round]];
    const prompt=q[5] && window.REISE_QUIZ?.frage(q[5]);
    const art=prompt && window.REISE_QUIZ_BILDER?.html(prompt.b);
    const solved=g.chosen.every(Boolean);
    const mine=g.chosen[me], theirs=g.chosen[1-me];
    const hint = mine ? (theirs ? 'Beide Antworten sind da.' : 'Deine Antwort ist gespeichert. '+them+' ist noch dran.')
      : (theirs ? them+' hat schon gewählt. Was meinst du?' : 'Welche Antwort stimmt?');
    let html='<div class="caption">Frage '+(g.round+1)+' von 10</div>'+
      '<div class="bar" aria-hidden="true">'+g.questions.map((_,i)=>'<span class="'+
        (i===g.round?'now':i<g.round?'past':'')+'"></span>').join('')+'</div>'+
      (art?'<div class="quizPicture" aria-hidden="true">'+art+'</div>':'')+
      '<h3 class="question">'+esc(q[0])+'</h3><div class="answers">';
    html+=g.order.map((value,i)=>{
      const labels=[];
      if (value===mine) labels.push('Du');
      if (solved && value===theirs) labels.push(them);
      const mark=solved && value===1?'✓':solved && labels.length?'×':'ABC'[i];
      const cls=solved?(value===1?'correct':labels.length?'wrong':''):(value===mine?'chosen':'');
      return button('answer/'+value,'<i>'+mark+'</i><b>'+esc(q[value])+
        (labels.length?'<small>'+labels.join(' · ')+'</small>':'')+'</b>', 'answer '+cls,!!mine);
    }).join('')+'</div>';
    if (!solved) return html+'<div role="status" class="note">'+hint+'</div>';
    html+='<div role="status" class="note"><strong>'+(mine===1?'Richtig! Ein Punkt für dich.':'Richtig ist „'+
      esc(q[1])+'“.')+'</strong><p>'+esc(q[4])+'</p></div>';
    if (g.phase!=='end') html+=g.ready[me]?'<p class="caption">Gleich geht’s weiter. '+them+' liest noch.</p>':
      button('next','Nächste Frage');
    return html;
  }

  function pairs(g, me, them) {
    const mine=g.turn===me;
    const visible=g.open.length===2;
    const message = visible ? (mine?'Kein Paar. Merk dir die Karten, dann bist du dran.':'Kein Paar. '+them+' ist dran.')
      : ((mine?'Du bist dran.':them+' ist dran.')+(mine?(g.open.length?' Wähle die zweite Karte.':' Decke eine Karte auf.'):''));
    let html=g.phase==='end'?'':'<p role="status">'+message+'</p>';
    html+='<div class="deck">'+g.cards.map((id,i)=>{
      const owner=g.owners[i];
      const found=owner!==-1;
      const up=found || g.open.includes(i);
      const cls=found?(owner===me?'found':'found other'):up?'open':'closed';
      const label='Karte '+(i+1)+(up?', '+esc(rules().MOTIVE[id].name):', verdeckt')+
        (found?(owner===me?', dein Paar':', Paar von '+them):'');
      return '<button type="button" class="tile '+cls+'" data-number="'+(i+1)+'" aria-label="'+label+
        '" data-cmd="card/'+i+'"'+(!mine||visible||up||g.phase==='end'?' disabled':'')+'>'+(up?icon(id):'')+'</button>';
    }).join('')+'</div>';
    if (mine && visible) html+=button('hide','Karten umdrehen und loslegen');
    if (g.last!==-1) {
      const match=rules().MOTIVE[g.cards[g.last]];
      html+='<div class="note" role="status"><strong>Ein Paar! '+esc(match.name)+'</strong><p>'+esc(match.text)+'</p></div>';
    }
    return html;
  }

  function stones(n) {
    let svg='<svg aria-hidden="true" class="stones" viewBox="0 0 42 40">';
    const dots=Math.min(9,n);
    for(let i=0;i<dots;i++) {
      const row=Math.floor(i/3), columns=Math.min(3,dots-row*3);
      svg+='<circle cx="'+(21+(i%3-(columns-1)/2)*12)+'" cy="'+(20+12*(row-(Math.ceil(dots/3)-1)/2))+
        '" r="4.6" fill="#fcfaf0" stroke="#675032" stroke-width="1.5"/>';
    }
    return svg+'</svg>';
  }

  function quan(g, me, them, chosen) {
    const b=g.board, mine=b.dran===me;
    const turn=i=>(i+6*me)%12;  // Both players see their own five pits at the bottom.
    const pit=pos=>{
      const i=turn(pos), count=b.dan[i], special=i===0||i===6;
      const available=mine && !b.ende && pos>=7 && count>0;
      const value=count+(b.quan[i]?10:0);
      const label=(special?'Mandarinfeld':(pos>=7?'Dein Feld '+(12-pos):'Gegenüber '+pos))+
        ', '+value+' Punkte';
      return '<button type="button" class="pit'+(special?' quan':'')+(i===chosen?' selected':'')+
        '" data-cmd="pit/'+i+'" aria-label="'+label+'" aria-pressed="'+(i===chosen)+'"'+
        (available?'':' disabled')+'>'+(b.quan[i]?'<span>10</span>':'')+stones(count)+value+'</button>';
    };
    let html='<p class="caption">'+them+' · Zug '+(b.ende?b.zug:b.zug+1)+'</p>'+
      '<div class="board">'+[0,1,2,3,4,5,6,11,10,9,8,7].map(pit).join('')+'</div>';
    if (!b.ende) {
      html+='<p role="status">'+(mine?(chosen===null?'Du bist dran. Wähle unten ein helles Feld.':
        'In welche Richtung sollen die Kiesel wandern?'):them+' ist am Zug. Dir gehört die untere Reihe.')+'</p>';
      if (mine && chosen!==null) html+='<div class="directions">'+button('sow/1','← Links')+button('sow/-1','Rechts →')+'</div>';
    }
    if (g.move) {
      const player=b.ende?b.dran:1-b.dran;
      const dir=g.move.dir===1?'links':'rechts';
      html+='<div class="note">'+(player===me?'Du hast':them+' hat')+' von Feld '+
        (player===0?12-g.move.from:g.move.from)+' aus nach '+dir+' gespielt und '+
        g.move.gain+(g.move.gain===1?' Punkt':' Punkte')+' gesammelt.'+
        (!b.ende && b.nachgelegt?' Die leere Reihe wurde für fünf Punkte aufgefüllt.':'')+'</div>';
    }
    return html+'<details><summary>Wie geht Ô Ăn Quan?</summary>'+
      '<p>Wähle ein gefülltes Feld in deiner unteren Reihe und tippe auf links oder rechts. Lotus verteilt die Kiesel einzeln im Kreis.</p>'+
      '<p>Folgt auf den letzten Stein ein volles Dorffeld, geht es mit dessen Steinen weiter. Vor einem besetzten Mandarinfeld hältst du an.</p>'+
      '<p>Folgt ein leeres Feld, gehört dir der Inhalt des nächsten Felds. Das kann sich mehrmals hintereinander wiederholen.</p>'+
      '<p>Jeder Kiesel zählt einen Punkt, der rote Mandarin zehn. Die Zahl im Feld zeigt den Gesamtwert. Ist zu Beginn deines Zugs deine Reihe leer, kostet das Auffüllen fünf Punkte.</p>'+
      '<p>Sind beide Mandarinfelder leer oder 160 Züge gespielt, zählt jede Seite ihre übrigen Kiesel dazu. Wer mehr Punkte hat, gewinnt.</p></details>';
  }

  function scoreboard(g,me,them) {
    return '<div class="scores">'+[me,1-me].map(i=>{
      const active=g.phase==='play' && (g.k==='quiz'?!g.chosen[i]:g.k==='quan'?g.board.dran===i:g.turn===i);
      return '<div class="score'+(active?' on':'')+'"><span>'+(i===me?'Du':them)+
        '<small>'+(g.k==='pairs'?'Paare':'Punkte')+'</small></span><b>'+score(g)[i]+'</b></div>';
    }).join('')+'</div>';
  }

  function lobby(them) {
    return '<div class="title">'+icon('bucht')+'<div><h2>Jeder am eigenen Handy</h2>'+
      '<p>Wähle eine Partie für dich und '+them+'.</p></div></div>'+
      '<div class="list">'+kinds.map(k=>button('invite/'+k,icon(art[k])+
        '<span><strong>'+titles[k]+'</strong><small>'+summaries[k]+'</small></span>','')).join('')+
      '</div><p class="caption">Öffnet beide diese Ansicht. Ihr könnt jederzeit pausieren und hier weiterspielen.</p>';
  }


  class LotusDuell extends HTMLElement {
    static get test() { return {empty,valid,move,score}; }
    constructor() {
      super();
      this.attachShadow({mode:'open'}).innerHTML='<style>'+css+'</style><main></main>';
      this.main=this.shadowRoot.querySelector('main');
      this.main.addEventListener('click',e=>{
        const el=e.target.closest('button[data-cmd]');
        if (el && !el.disabled) this.clickGame(el.dataset.cmd);
      });
      this.generation=0;
      this.pairChanged=()=>this.sync(false);
      this.resume=()=>this.sync(true);
    }
    connectedCallback() {
      window.addEventListener('lotus:duo',this.pairChanged);
      window.addEventListener('online',this.resume);
      document.addEventListener('visibilitychange',this.resume);
      this.session=null;
      this.sync(true);
    }
    disconnectedCallback() {
      window.removeEventListener('lotus:duo',this.pairChanged);
      window.removeEventListener('online',this.resume);
      document.removeEventListener('visibilitychange',this.resume);
      clearTimeout(this.timer);
      this.generation++;
    }
    sync(force) {
      if (!this.isConnected) return;
      const api=window.LotusDuo, info=api?.state();
      const session=info?.paired && player(info.role)?info.role:-1;
      if (session!==this.session || info?.room!==this.room) {
        this.room=info?.room;
        this.session=session;
        this.generation++;
        this.me=session;
        this.version=-1;
        this.game=null;
        this.confirm=false;
        this.offline=false;
        this.busy=false;
        this.failures=0;
        this.notice='';
        this.pit=null;
        this.peer=esc(info?.names?.[1-session]||'Dein Gegenüber');
        this.render();
        force=true;
      }
      if (force) {
        clearTimeout(this.timer);
        if (!document.hidden && session!==-1 && !this.busy) this.poll();
      }
    }
    later() {
      clearTimeout(this.timer);
      if (this.isConnected && !document.hidden && this.me!==-1) {
        const delay=this.failures?Math.min(15000,5000*this.failures):2000;
        this.timer=setTimeout(()=>this.poll(),delay);
      }
    }
    receive(result) {
      // A read already in flight must not override a more recent write.
      if (result.version<this.version) return;
      const changed=result.version!==this.version;
      if (changed) {
        this.game=result.value==null?empty():result.value;
        this.version=result.version;
        this.confirm=false;
        this.pit=null;
        this.notice='';
      }
      const render=changed||this.offline;
      this.failures=0;
      this.offline=false;
      if (render) this.render();
    }
    failed(error) {
      if (error?.code==='unpaired') this.sync(false);
      if (this.me===-1) return;
      this.failures++;
      this.offline=true;
      this.render();
    }
    async poll() {
      const token=++this.generation;
      try {
        const r=await window.LotusDuo.get('game');
        if (token===this.generation) this.receive(r);
      } catch(error) {
        if (token===this.generation) this.failed(error);
      } finally {
        if (token===this.generation) this.later();
      }
    }
    async submit(cmd,arg) {
      const before=this.game, next=move(before,this.me,cmd,arg);
      if (!next) return;
      clearTimeout(this.timer);
      const token=++this.generation, api=window.LotusDuo;
      this.busy=true;
      this.notice='';
      this.render();
      let value=next;
      try {
        for(let attempt=0;attempt<2;attempt++) {
          try {
            const saved=await api.put('game',this.version,value);
            if (token!==this.generation) return;
            this.receive({version:saved.version,value});
            break;
          } catch(error) {
            if (token!==this.generation) return;
            if (error?.code!=='conflict') throw error;
            const latest=await api.get('game');
            if (token!==this.generation) return;
            this.receive(latest);
            const current=this.game;
            // Only independent quiz answers/acknowledgements can be merged.
            // Never replay moves, exits or invitations against a different board.
            if (attempt===0 && (cmd==='answer'||cmd==='next') && current?.k==='quiz' &&
                current.id===before.id && current.round===before.round) {
              value=move(current,this.me,cmd,arg);
              if (value) continue;
            }
            this.notice='Der Spielstand hat sich geändert. Hier seht ihr die aktuelle Runde.';
            break;
          }
        }
      } catch(error) {
        if (token===this.generation) this.failed(error);
      } finally {
        if (token===this.generation) {
          this.busy=false;
          this.render();
          this.later();
        }
      }
    }
    clickGame(action) {
      const [cmd,arg]=action.split('/');
      if (cmd==='local') return window.go('spiele');
      if (cmd==='setup') return window.LotusDuo?.setup();
      if (cmd==='retry') return this.sync(true);
      if (cmd==='stay') { this.confirm=false; return this.render(); }
      if (this.busy || this.offline || !valid(this.game)) return;
      if (cmd==='ask') { this.confirm=true; return this.render(); }
      const n=Number(arg);
      if (cmd==='pit') {
        this.pit=this.pit===n?null:n;
        return this.render();
      }
      this.submit(cmd,cmd==='sow'?[this.pit,n]:cmd==='invite'?arg:n);
    }
    play(g) {
      const me=this.me, them=this.peer;
      const previous=g.previous?'<p class="note">Letzte Partie · '+titles[g.previous.k]+'<br>Du '+
        g.previous.points[me]+' · '+them+' '+g.previous.points[1-me]+'</p>':'';
      if (g.k==='empty') return previous+lobby(them);
      if (this.confirm) return '<div class="warn"><h3>Partie beenden?</h3>'+
        '<p>Der Spielstand geht für euch beide verloren. Zum Pausieren reicht es, das Fenster zu schließen.</p>'+
        button('stay','Weiterspielen')+button('leave','Für beide beenden','outline')+'</div>';
      if (g.phase==='wait') {
        const host=g.host===me;
        return previous+'<div class="panel">'+icon(art[g.k])+'<h3>'+titles[g.k]+'</h3><p>'+
          (host?'Du hast '+them+' zum Spielen eingeladen.':them+' möchte mit dir spielen.')+
          '</p><p>'+summaries[g.k]+'</p>'+(host?'<p class="caption">Sobald '+them+
          ' hier beitritt, geht es los. Du kannst das Fenster auch schließen.</p>':button('join','Mitspielen'))+
          button('leave',host?'Einladung zurücknehmen':'Ablehnen','outline')+'</div>';
      }
      const p=score(g);
      let html='<div class="header"><h2>'+titles[g.k]+'</h2><span class="status'+
        (this.busy||this.offline?' wait':'')+'">'+(this.offline?'Pausiert':this.busy?'Sende …':'Verbunden')+
        '</span></div>'+scoreboard(g,me,them);
      if (g.k==='quiz') html+=quiz(g,me,them);
      if (g.k==='pairs') html+=pairs(g,me,them);
      if (g.k==='quan') html+=quan(g,me,them,this.pit);
      if (g.phase==='end') {
        const result=p[0]===p[1]?'Unentschieden!':p[me]>p[1-me]?'Du gewinnst!':them+' gewinnt!';
        return html+'<div role="status" class="panel">'+icon('lotus')+'<h3>'+result+'</h3>'+
          button('invite/'+g.k,'Revanche anbieten')+button('leave','Zur Spielauswahl','outline')+'</div>';
      }
      return html+'<div class="foot"><p class="caption">Fenster schließen pausiert die Partie. Ihr könnt später weiterspielen.</p>'+
        button('ask','Partie beenden','subtle')+'</div>';
    }
    render() {
      const local='<div class="foot">'+button('local','Auf einem Handy spielen','outline')+'</div>';
      const game=this.game;
      const detailsOpen=!!this.main.querySelector('details[open]');
      const focus=this.shadowRoot.activeElement?.dataset.cmd;
      let html='';
      if (!window.REISE_MODULE?.test) {
        html='<p>Die Spielkarten fehlen. Bitte öffne die App erneut.</p>';
      } else if (this.me===-1) {
        html='<div class="panel">'+icon('lampion')+'<h3>Auf zwei Handys spielen</h3>'+
          '<p>Verbindet eure Handys einmal, dann könnt ihr euch zum Spielen einladen.</p>'+
          (window.LotusDuo?button('setup','Handys verbinden'):'<p>Die Verbindung ist in dieser Ausgabe nicht verfügbar.</p>')+
          '</div>';
      } else if (game===null) {
        if(!this.offline) html='<p role="status">Die Partie wird geladen …</p>';
      } else if (!valid(game)) {
        html='<p>Diese Partie lässt sich nicht lesen. Bitte prüft, ob ihr beide die aktuelle App habt.</p>';
      } else html=this.play(game);
      const error=this.offline?'<div role="status" class="warn"><strong>Verbindung unterbrochen</strong>'+
        '<p>Lotus versucht es gleich wieder. Prüfe danach, ob der letzte Zug angekommen ist.</p>'+
        button('retry','Jetzt erneut verbinden','outline')+'</div>':
        this.notice?'<p class="note" role="status">'+this.notice+'</p>':'';
      this.main.innerHTML=error+'<section>'+html+'</section>'+local;
      const details=this.main.querySelector('details');
      if (details) details.open=detailsOpen;
      if (this.busy || this.offline) this.main.querySelectorAll('section button').forEach(el=>{el.disabled=true;});
      if (focus) {
        const target=[...this.main.querySelectorAll('button')].find(el=>!el.disabled&&el.dataset.cmd===focus);
        if (target) target.focus({preventScroll:true});
      }
      const scene=[game?.id||'',game?.phase||'',game?.round||0,this.confirm].join('/');
      if (scene!==this.scene && this.getBoundingClientRect().top<70) this.scrollIntoView?.({block:'start'});
      this.scene=scene;
    }
  }

  if (!customElements.get('lotus-duell')) customElements.define('lotus-duell',LotusDuell);
})();

