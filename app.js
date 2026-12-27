const CARDS = [
  {id:'fox',name:'Bramblefox',emoji:'🦊',atk:2,hp:3,ability:'Quick-footed',kind:'regular',glow:'#cf8155'},
  {id:'moth',name:'Lantern Moth',emoji:'🦋',atk:1,hp:4,ability:'Soft-winged',kind:'regular',glow:'#b49fca'},
  {id:'hare',name:'Thistle Hare',emoji:'🐇',atk:2,hp:2,ability:'Fleet-footed',kind:'regular',glow:'#bd9c79'},
  {id:'crow',name:'Ashen Crow',emoji:'🐦‍⬛',atk:2,hp:3,ability:'Diagonal hunter',kind:'diagonal',glow:'#82909b'},
  {id:'badger',name:'Moss Badger',emoji:'🦡',atk:1,hp:5,ability:'Old as stone',kind:'regular',glow:'#a89c80'},
  {id:'owl',name:'Hush Owl',emoji:'🦉',atk:3,hp:2,ability:'Diagonal hunter',kind:'diagonal',glow:'#c5a86d'},
  {id:'deer',name:'Mooncalf',emoji:'🦌',atk:2,hp:4,ability:'Gentle giant',kind:'regular',glow:'#c99b70'},
  {id:'frog',name:'Bog Toad',emoji:'🐸',atk:1,hp:4,ability:'Bog-born',kind:'regular',glow:'#8da77c'},
  {id:'hedgehog',name:'Burr Hedgehog',emoji:'🦔',atk:2,hp:3,ability:'Bristling',kind:'regular',glow:'#c28f69'},
  {id:'raven',name:'Gloam Raven',emoji:'🐦‍⬛',atk:3,hp:3,ability:'Diagonal hunter',kind:'diagonal',glow:'#8c879d'},
  {id:'swan',name:'Dusk Swan',emoji:'🦢',atk:3,hp:2,ability:'Diagonal hunter',kind:'diagonal',glow:'#c4c3b5'},
  {id:'wolf',name:'Cinder Wolf',emoji:'🐺',atk:3,hp:4,ability:'Pack-hearted',kind:'regular',glow:'#9f7774'},
  {id:'squirrel',name:'Penny Squirrel',emoji:'🐿️',atk:1,hp:3,ability:'Quick-footed',kind:'regular',glow:'#d18e5d'},
  {id:'cat',name:'Velvet Lynx',emoji:'🐈',atk:3,hp:3,ability:'Night-eyed',kind:'regular',glow:'#bb967c'}
];
const byId = Object.fromEntries(CARDS.map((card) => [card.id, card]));
const initialMarket = ['owl','deer','wolf'];
let state;
let toastTimer;
const $ = (selector) => document.querySelector(selector);

function makeUnit(cardId) { const card = byId[cardId]; return { uid: `${cardId}-${Math.random().toString(36).slice(2,8)}`, card, hp: card.hp }; }
function shuffled(items) { const result = [...items]; for (let i = result.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [result[i], result[j]] = [result[j], result[i]]; } return result; }
function newGame() {
  state = {
    round: 1, coins: 0, enemyCoins: 0, selected: null, busy: false, finished: false,
    player: [makeUnit('badger'), null, makeUnit('moth'), null],
    enemy: [null, makeUnit('fox'), null, makeUnit('crow')],
    hand: ['fox','hare','crow','badger','owl'],
    deck: shuffled(['hare','frog','hedgehog','deer','squirrel','cat','moth','wolf','owl','raven']),
    enemyHand: ['wolf','hare','frog','badger','owl'],
    enemyDeck: shuffled(['fox','deer','crow','hedgehog','swan','squirrel','cat','moth','raven','hare']),
    market: [...initialMarket], log: ['The lanterns are lit. Choose the first beast to join your side.'], history: [], expanded: false
  };
  render();
}
function countBeasts(board) { return board.filter(Boolean).length; }
function cardInHand(cardId) { return state.hand.includes(cardId); }
function renderUnit(unit, opponent=false) {
  if (!unit) return '';
  const card = unit.card;
  return `<div class="unit-card ${opponent?'opponent':''}" style="--glow:${card.glow}" title="${card.name}: ${card.atk} attack, ${unit.hp}/${card.hp} life">
    <div class="unit-glow"></div><div class="unit-art">${card.emoji}</div>
    <div class="unit-meta"><span class="unit-name">${card.name}</span><span class="unit-numbers"><span class="unit-atk">✦${card.atk}</span><span class="unit-hp">♥${unit.hp}</span></span></div>
  </div>`;
}
function renderBoard(board, opponent=false) {
  const container = opponent ? $('#enemy-board') : $('#player-board');
  container.innerHTML = board.map((unit,index) => `<button class="lane ${unit?'occupied':'empty'} ${!opponent && state.selected && !unit && !state.busy && !state.finished?'open-target':''}" data-lane="${index}" ${opponent?'disabled':''} aria-label="${opponent?'Opponent':'Your'} lane ${index+1}${unit?`: ${unit.card.name}, ${unit.hp} life`:': empty'}">
    <span class="lane-number">0${index+1}</span>${unit?renderUnit(unit,opponent):'<span class="slot-empty">✧</span>'}
  </button>`).join('');
  if (!opponent) container.querySelectorAll('.lane').forEach((lane) => lane.addEventListener('click', () => placeSelected(Number(lane.dataset.lane))));
}
function renderHand() {
  $('#player-hand').innerHTML = state.hand.map((id, index) => {
    const card = byId[id];
    return `<button class="hand-card ${state.selected===index?'selected':''} ${state.busy||state.finished?'unavailable':''}" data-hand="${index}" style="--glow:${card.glow}" aria-label="${card.name}, ${card.atk} attack, ${card.hp} life, ${card.ability}${state.selected===index?', selected':''}" ${state.busy||state.finished?'disabled':''}>
      <span class="card-halo"></span><span class="card-suit">✦</span><span class="card-cost">${card.kind==='diagonal'?'↗':'✧'}</span><span class="card-art">${card.emoji}</span>
      <span class="card-info"><span class="card-name">${card.name}</span><span class="card-ability">${card.ability}</span><span class="card-stats"><span class="stat-claw">⚔ ${card.atk}</span><span class="stat-heart">♥ ${card.hp}</span></span></span>
    </button>`;
  }).join('') || '<div class="empty-hand">Your satchel is empty. The market may yet have a friend.</div>';
  $('#player-hand').querySelectorAll('.hand-card').forEach((button) => button.addEventListener('click', () => {
    const index = Number(button.dataset.hand);
    state.selected = state.selected === index ? null : index;
    render();
  }));
  $('#hand-count').textContent = `(${state.hand.length})`;
  $('#deck-count').textContent = state.deck.length;
}
function renderMarket() {
  $('#market-items').innerHTML = state.market.map((id) => {
    const card = byId[id];
    const disabled = state.coins < 2 || state.busy || state.finished;
    return `<div class="market-item"><span class="market-art" style="--glow:${card.glow}">${card.emoji}</span><span><span class="market-name">${card.name}</span><span class="market-stats">⚔ ${card.atk} &nbsp; ♥ ${card.hp}${card.kind==='diagonal'?' · ↗':''}</span></span><button class="buy-btn" data-buy="${id}" ${disabled?'disabled':''}>◉ 2</button></div>`;
  }).join('');
  $('#market-items').querySelectorAll('[data-buy]').forEach((button) => button.addEventListener('click', () => purchase(button.dataset.buy)));
}
function render() {
  renderBoard(state.enemy, true); renderBoard(state.player, false); renderHand(); renderMarket();
  $('#coin-count').textContent = state.coins;
  $('#round-label').textContent = `SHIFT ${String(state.round).padStart(2,'0')}`;
  $('#enemy-count').textContent = `${countBeasts(state.enemy)} BEAST${countBeasts(state.enemy)===1?'':'S'}`;
  $('#player-count').textContent = `${countBeasts(state.player)} BEAST${countBeasts(state.player)===1?'':'S'}`;
  $('#log-text').textContent = state.expanded ? state.history.slice(-4).join('  ·  ') : state.log.at(-1);
  $('#log-expand').textContent = state.expanded ? '⌃' : '⌄';
  $('#end-turn').disabled = state.busy || state.finished;
  $('#end-turn').innerHTML = state.finished ? 'The tale is told' : state.busy ? 'The beasts are stirring…' : 'End shift <span>→</span>';
  $('#turn-hint').innerHTML = state.finished ? '<span class="hint-dot"></span> Begin another tale whenever you like' : state.busy ? '<span class="hint-dot"></span> The creatures are settling their quarrel' : state.selected !== null ? '<span class="hint-dot"></span> Now choose an open lane below' : '<span class="hint-dot"></span> Pick a card, then choose an open lane';
}
function say(message) { state.log.push(message); state.history.push(message); if (state.log.length > 1) state.log = state.log.slice(-1); render(); }
function showToast(message) { const toast = $('#toast'); toast.textContent = message; toast.classList.add('visible'); clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('visible'), 1900); }
function placeSelected(lane) {
  if (state.busy || state.finished) return;
  if (state.player[lane]) { showToast('That lane is already occupied.'); return; }
  if (state.selected === null || !state.hand[state.selected]) { showToast('Choose a beast from your hand first.'); return; }
  const [cardId] = state.hand.splice(state.selected, 1);
  state.player[lane] = makeUnit(cardId); state.selected = null;
  say(`${byId[cardId].name} joins your lane ${lane+1}.`);
}
function purchase(id) {
  if (state.coins < 2 || state.busy || state.finished) return;
  state.coins -= 2; state.deck.push(id); state.market = shuffled(CARDS.map(c=>c.id).filter(cardId=>!state.market.includes(cardId))).slice(0,3);
  say(`You welcomed a ${byId[id].name} into your satchel. The market has new wares.`);
}
function draw(player) {
  while (player.hand.length < 5 && player.deck.length) player.hand.push(player.deck.pop());
}
function targetLane(attacker, lane, otherBoard) {
  if (otherBoard[lane]) return lane;
  if (attacker.card.kind !== 'diagonal') return null;
  const neighbors = [lane - 1, lane + 1].filter(index => index >= 0 && index < 4 && otherBoard[index]);
  if (!neighbors.length) return null;
  neighbors.sort((a,b) => otherBoard[a].hp - otherBoard[b].hp);
  return neighbors[0];
}
function chooseEnemyPlay() {
  const open = state.enemy.map((unit,index)=>unit?null:index).filter(index=>index!==null);
  if (!open.length || !state.enemyHand.length) return null;
  const cardOrder = state.enemyHand.map((id,index)=>({id,index,card:byId[id]})).sort((a,b)=> (b.card.atk*1.2+b.card.hp*.4)-(a.card.atk*1.2+a.card.hp*.4));
  let pick = cardOrder[0];
  const desired = open.map(index=>({index, score:(state.player[index]?4:0)+(state.player[index]?.card.atk||0)*.4+Math.random()})).sort((a,b)=>b.score-a.score)[0].index;
  return {handIndex:pick.index,lane:desired};
}
function enemyTurn() {
  const choice = chooseEnemyPlay();
  if (!choice) { say(state.enemyHand.length ? 'The Hollow Court has no open lane.' : 'The Hollow Court has no beast to play.'); return; }
  const [id] = state.enemyHand.splice(choice.handIndex,1);
  state.enemy[choice.lane] = makeUnit(id);
  say(`The Hollow Court sends its ${byId[id].name} into lane ${choice.lane+1}.`);
}
async function combat() {
  const pDamage = Array(4).fill(0), eDamage = Array(4).fill(0);
  for (let lane=0; lane<4; lane++) {
    const player = state.player[lane], enemy = state.enemy[lane];
    if (player) { const target=targetLane(player,lane,state.enemy); if(target!==null) eDamage[target]+=player.card.atk; }
    if (enemy) { const target=targetLane(enemy,lane,state.player); if(target!==null) pDamage[target]+=enemy.card.atk; }
  }

  const strikes = pDamage.some(Boolean)||eDamage.some(Boolean);
  if (!strikes) {
    const flash=$('#combat-flash');
    flash.innerHTML='<span>✧ Ninguém atingiu o inimigo ✧</span>';
    showToast('Ninguém encontrou um alvo nesta rodada.');
    await new Promise(resolve=>setTimeout(resolve,850));
    flash.innerHTML='';
    say('O campo ficou quieto. Nenhum animal encontrou um alvo ao alcance.');
    return;
  }

  const flash=$('#combat-flash');
  const battlefield=$('.battlefield');
  battlefield.classList.add('turn-active');

  // Atacar em sequência torna possível acompanhar exatamente quem sofre dano.
  for (let lane=0; lane<4; lane++) {
    if (pDamage[lane] > 0) {
      flash.innerHTML=`<span>⌁ Corte sofre −${pDamage[lane]} vida</span>`;
      const enemyLane=$('#enemy-board').querySelector(`[data-lane="${lane}"]`);
      if (enemyLane) {
        enemyLane.querySelector('.unit-card')?.classList.add('hit');
        enemyLane.insertAdjacentHTML('beforeend',`<span class="damage-pop damage-enemy">−${pDamage[lane]}</span>`);
      }
    }
    if (eDamage[lane] > 0) {
      flash.innerHTML=`<span>✦ Seu clã causa −${eDamage[lane]} vida</span>`;
      const playerLane=$('#player-board').querySelector(`[data-lane="${lane}"]`);
      if (playerLane) {
        playerLane.querySelector('.unit-card')?.classList.add('attacking');
        playerLane.insertAdjacentHTML('beforeend',`<span class="damage-pop damage-player">−${eDamage[lane]}</span>`);
      }
    }
    await new Promise(resolve=>setTimeout(resolve,520));
  }

  const fallenPlayer=[], fallenEnemy=[];
  state.player.forEach((unit,index)=>{if(unit){unit.hp-=pDamage[index];if(unit.hp<=0)fallenPlayer.push(index);}});
  state.enemy.forEach((unit,index)=>{if(unit){unit.hp-=eDamage[index];if(unit.hp<=0)fallenEnemy.push(index);}});

  fallenEnemy.forEach(index=>{
    const lane=$('#enemy-board').querySelector(`[data-lane="${index}"]`);
    lane?.querySelector('.unit-card')?.classList.add('fallen');
  });
  fallenPlayer.forEach(index=>{
    const lane=$('#player-board').querySelector(`[data-lane="${index}"]`);
    lane?.querySelector('.unit-card')?.classList.add('fallen');
  });

  await new Promise(resolve=>setTimeout(resolve,760));
  flash.innerHTML='';
  battlefield.classList.remove('turn-active');

  fallenPlayer.forEach(index=>{const name=state.player[index].card.name;state.player[index]=null;state.coins++;state.history.push(`${name} caiu; você ganhou uma moeda lunar.`);});
  fallenEnemy.forEach(index=>{const name=state.enemy[index].card.name;state.enemy[index]=null;state.enemyCoins++;state.history.push(`${name} caiu; a Corte ganhou uma moeda lunar.`);});
  const details=[];
  if(fallenEnemy.length) details.push(`${fallenEnemy.length} animal${fallenEnemy.length>1?'s':''} da Corte caiu${fallenEnemy.length>1?'ram':''} — você ganhou ${fallenEnemy.length} moeda${fallenEnemy.length>1?'s':''}.`);
  if(fallenPlayer.length) details.push(`${fallenPlayer.length} dos seus animais caiu${fallenPlayer.length>1?'ram':''} — a Corte ganhou ${fallenPlayer.length} moeda${fallenPlayer.length>1?'s':''}.`);
  if(!details.length) details.push('Os golpes ficaram espalhados, mas todos os animais resistiram.');
  say(details.join(' '));
  render();
}
function checkWinner() {
  const playerBeasts = countBeasts(state.player);
  const enemyBeasts = countBeasts(state.enemy);

  // A coven is defeated the moment it has no animals on the battlefield.
  // Cards still in hand or in the deck are not allowed to continue the match.
  if (playerBeasts > 0 && enemyBeasts > 0) return false;

  state.finished = true;
  state.selected = null;

  const playerWon = enemyBeasts === 0 && playerBeasts > 0;
  const enemyWon = playerBeasts === 0 && enemyBeasts > 0;
  const draw = playerBeasts === 0 && enemyBeasts === 0;

  if (draw) {
    say('Both covens have gone quiet. The woods call it a draw.');
    showToast('A draw beneath the moon.');
  } else if (playerWon) {
    say('The Hollow Court has no animals left on the field. Your coven claims the moon!');
    showToast('Victory — the Hollow Court is defeated!');
  } else if (enemyWon) {
    say('Your last animal has fallen. The Hollow Court claims the moon.');
    showToast('Defeat — your coven has fallen.');
  }

  showMatchResult(playerWon ? 'win' : enemyWon ? 'loss' : 'draw');
  return true;
}

function showMatchResult(result) {
  const dialog = $('#result-dialog');
  const seal = $('#result-seal');
  const kicker = $('#result-kicker');
  const title = $('#result-title');
  const copy = $('#result-copy');

  dialog.className = `result-dialog result-${result}`;
  if (result === 'win') {
    seal.textContent = '✦'; kicker.textContent = 'A FLORESTA CELEBRA';
    title.textContent = 'Você venceu'; copy.textContent = 'A Corte Oca ficou com zero animais no campo. Seu clã reivindica a lua.';
  } else if (result === 'loss') {
    seal.textContent = '☾'; kicker.textContent = 'O CREPÚSCULO FECHA';
    title.textContent = 'A Corte venceu'; copy.textContent = 'Seu clã ficou sem animais no campo. A noite pertence à Corte Oca.';
  } else {
    seal.textContent = '◌'; kicker.textContent = 'AMBOS O SÁBIO';
    title.textContent = 'Empate'; copy.textContent = 'Os dois clãs caíram ao mesmo tempo. A floresta não escolhe vencedor.';
  }

  if (!dialog.open) dialog.showModal();
}
function maybeEnemyPurchase() {
  if (state.enemyCoins>=2 && Math.random()<.45) {
    state.enemyCoins-=2;
    const id=shuffled(CARDS.map(card=>card.id))[0]; state.enemyDeck.push(id);
    state.history.push(`A moonlit peddler sold the Court a ${byId[id].name}.`);
  }
}
async function endShift() {
  if (state.busy || state.finished) return;
  state.busy=true; state.selected=null; render();

  // Tempo deliberado para confirmar ao jogador que a Corte iniciou o turno.
  await new Promise(resolve=>setTimeout(resolve,650));
  enemyTurn(); render();
  await new Promise(resolve=>setTimeout(resolve,1100));

  await combat();

  // Pequena pausa para que queda e moedas possam ser compreendidos antes do turno acabar.
  await new Promise(resolve=>setTimeout(resolve,650));
  if (!checkWinner()) {
    state.round++;
    draw(state); draw({hand:state.enemyHand,deck:state.enemyDeck}); maybeEnemyPurchase();
    if (!state.hand.length && state.deck.length===0) state.history.push('You have no more beasts to draw.');
    state.busy=false; render();
  } else { state.busy=false; render(); }
}
$('#end-turn').addEventListener('click',endShift);
$('#new-game').addEventListener('click',newGame);
$('#rules-button').addEventListener('click',()=>$('#rules-dialog').showModal());
$('#close-rules').addEventListener('click',()=>$('#rules-dialog').close());
$('#okay-rules').addEventListener('click',()=>$('#rules-dialog').close());
$('#rules-dialog').addEventListener('click',(event)=>{if(event.target===$('#rules-dialog')) $('#rules-dialog').close();});
$('#play-again').addEventListener('click',()=>{$('#result-dialog').close();newGame();});
$('#result-dialog').addEventListener('click',(event)=>{if(event.target===$('#result-dialog')) $('#result-dialog').close();});
$('#log-expand').addEventListener('click',()=>{state.expanded=!state.expanded;render();});
newGame();
