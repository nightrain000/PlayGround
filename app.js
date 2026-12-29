const CARDS = [
  {id:'rabbit',name:'Coelho',emoji:'🐇',atk:1,hp:3,silverValue:21,ability:'Ataca para frente',kind:'regular',glow:'#bd9c79'},
  {id:'squirrel',name:'Esquilo',emoji:'🐿️',atk:1,hp:2,silverValue:17,ability:'Ataca para frente',kind:'regular',glow:'#d18e5d'},
  {id:'bird',name:'Pássaro',emoji:'🐦',atk:1,hp:1,silverValue:15,ability:'Ataca para frente',kind:'regular',glow:'#82909b'},
  {id:'dove',name:'Pombo',emoji:'🕊️',atk:0,hp:1,silverValue:20,ability:'Ao morrer, cura o aliado com menos vida',kind:'regular',glow:'#c7ccd0'},
  {id:'goose',name:'Ganso',emoji:'🪿',atk:2,hp:3,silverValue:24,ability:'Ataca para frente',kind:'regular',glow:'#a8a58f'},
  {id:'duck',name:'Pato',emoji:'🦆',atk:1,hp:4,silverValue:22,ability:'Ataca para frente',kind:'regular',glow:'#718778'},
  {id:'rooster',name:'Galo',emoji:'🐓',atk:1,hp:2,silverValue:25,ability:'Ataca para frente; clique nele para dar +1 ataque aos aliados adjacentes',kind:'regular',glow:'#d7a94f'},
  {id:'turtle',name:'Tartaruga',emoji:'🐢',atk:1,hp:6,silverValue:24,ability:'Ataca para frente',kind:'regular',glow:'#788c68'},
  {id:'bee',name:'Abelha',emoji:'🐝',atk:0,hp:1,silverValue:18,ability:'Ataque igual a ⌈abelhas na linha de combate ÷ 2⌉',kind:'regular',glow:'#d9b746'},
  {id:'spider',name:'Aranha',emoji:'🕷️',atk:2,hp:1,silverValue:27,ability:'Ataca para frente e impede movimento lateral do alvo por 2 turnos',kind:'regular',glow:'#82727e'},
  {id:'lizard',name:'Lagartixa',emoji:'🦎',atk:1,hp:2,silverValue:24,ability:'Ao chegar a 0 de vida, muda-se para um lado livre e volta com 1 de vida',kind:'regular',glow:'#78a36f'}
];
const PLAIN_BOSS = {id:'plain-horse',name:'Cavalo da Planície',emoji:'🐴',atk:3,hp:20,ability:'Ataca a menor vida',kind:'boss',glow:'#c5a86d'};
const byId = Object.fromEntries(CARDS.map((card) => [card.id, card]));
const PLAYER_CARD_IDS = ['rabbit', 'bird', 'squirrel'];
const INITIAL_PLAYER_DECK = ['rabbit','rabbit','bird','bird','squirrel','squirrel'];
const SCORE_TO_WIN = 30;
const PHASES_PER_BIOME = 20;
const BIOMES = [
  'Planície', 'Floresta', 'Pântano', 'Deserto', 'Floresta de Pinheiro',
  'Montanhas de Gelo', 'Oceano', 'Profundo Oceano', 'Abismo'
];
const CAMPAIGN_END_PHASE = PHASES_PER_BIOME * BIOMES.length;
const BRIARN_CARD_IDS = ['duck', 'goose', 'dove', 'rooster'];
function makeBriarnPhaseOffsets() {
  const offsetsByBiome = Array.from({ length: BIOMES.length }, () => []);
  const selectedPhases = [];

  for (let biomeIndex = 0; biomeIndex < BIOMES.length; biomeIndex++) {
    const biomeStart = biomeIndex * PHASES_PER_BIOME + 1;
    const encounterCount = 2;
    const candidates = shuffled(
      Array.from({ length: PHASES_PER_BIOME - 1 }, (_, index) => biomeStart + index)
        .filter(phase => selectedPhases.every(selected => Math.abs(phase - selected) >= 4))
        .filter(phase => phase % PHASES_PER_BIOME !== 0)
    );

    if (biomeIndex === 0) {
      candidates.sort((a, b) => (a === biomeStart + 2 ? -1 : b === biomeStart + 2 ? 1 : 0));
    }

    const chosen = [];
    for (const candidate of candidates) {
      if (chosen.every(selected => Math.abs(candidate - selected) >= 4)
        && selectedPhases.every(selected => Math.abs(candidate - selected) >= 4)) {
        chosen.push(candidate);
        if (chosen.length === encounterCount) break;
      }
    }

    if (chosen.length !== encounterCount) {
      throw new Error(`Não foi possível distribuir encontros de Briarn no bioma ${biomeIndex + 1}`);
    }

    selectedPhases.push(...chosen);
    offsetsByBiome[biomeIndex] = chosen
      .map(phase => phase - biomeStart + 1)
      .sort((a, b) => a - b);
  }

  return offsetsByBiome;
}
const ENEMY_CARD_IDS = ['rabbit', 'bird', 'squirrel'];
let state;
let toastTimer;
const $ = (selector) => document.querySelector(selector);

function makeUnit(cardId) { const card = byId[cardId]; return { uid: `${cardId}-${Math.random().toString(36).slice(2,8)}`, card, hp: card.hp, roosterBuff: false, lateralSlow: 0, revived: false }; }
function makeBoss() { return { uid:`plain-horse-${Math.random().toString(36).slice(2,8)}`, card:PLAIN_BOSS, hp:PLAIN_BOSS.hp }; }
function shuffled(items) { const result = [...items]; for (let i = result.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [result[i], result[j]] = [result[j], result[i]]; } return result; }

function getEnemyDeckForPhase(phase) {
  if (phase % PHASES_PER_BIOME === 0) return [];
  if (phase <= 3) return ['bird','bird','squirrel','squirrel','rabbit','rabbit'];

  const deck = ['bird','bird','squirrel','squirrel','rabbit','rabbit'];
  if (phase >= 4) deck.push('duck','duck');
  if (phase >= 6) deck.push('goose','goose');
  if (phase >= 9) deck.push('dove','dove');

  // Depois da introdução inicial, novas espécies continuam aparecendo em ciclos
  // de duas ou três fases, sem alterar as três primeiras batalhas.
  for (let current = 12; current <= phase; current++) {
    if (current % 2 === 0) deck.push(['duck','goose','dove'][((current - 12) / 2) % 3]);
  }
  return deck;
}

function makeRouteMap(offsetsByBiome = state?.briarnOffsetsByBiome) {
  const routeX = [500, 790, 570, 210, 430, 760, 520, 180, 410, 810, 610, 330, 740, 500, 220, 680, 390, 820, 560, 280];
  const points = Array.from({ length: PHASES_PER_BIOME }, (_, index) => ({
    x: routeX[index],
    y: 35 + index * (930 / (PHASES_PER_BIOME - 1))
  }));

  return {
    points,
    branches: (offsetsByBiome || []).flatMap((offsets, biomeIndex) => offsets.map(offset => ({
      offset,
      biomeIndex,
      fightPhaseOffset: offset - 1,
      shopPhaseOffset: offset
    }))),
    branchFor(absolutePhase) {
      if (!isBriarnPhase(absolutePhase)) return null;
      const offset = ((absolutePhase - 1) % PHASES_PER_BIOME) + 1;
      return { offset, fightPhaseOffset: offset - 1, shopPhaseOffset: offset };
    }
  };
}
function biomeForPhase(phase) {
  return BIOMES[Math.min(Math.floor((phase - 1) / PHASES_PER_BIOME), BIOMES.length - 1)];
}
function briarnPhasesForBiome(biomeStart = 1) {
  const biomeIndex = Math.floor((biomeStart - 1) / PHASES_PER_BIOME);
  return (state?.briarnOffsetsByBiome?.[biomeIndex] || [])
    .map(offset => biomeStart + offset - 1)
    .filter(phase => phase <= CAMPAIGN_END_PHASE);
}
function isBriarnPhase(phase) {
  if (!Number.isInteger(phase) || phase < 1 || phase > CAMPAIGN_END_PHASE || phase % PHASES_PER_BIOME === 0) return false;
  const biomeStart = Math.floor((phase - 1) / PHASES_PER_BIOME) * PHASES_PER_BIOME + 1;
  return briarnPhasesForBiome(biomeStart).includes(phase);
}
function canUnlockBriarn(phase) {
  const firstCampaignPhase = phase === 1 && state.phase === 1 && state.completedPhases.length === 0;
  const previousRouteCleared = state.completedPhases.includes(phase - 1)
    || state.shopVisitedPhases.includes(phase - 1);
  return phase === state.pendingPhase && (firstCampaignPhase || previousRouteCleared);
}
function absolutePhaseIsPending(phase) {
  return phase === state.pendingPhase;
}
function renderBiomeMap() {
  const map = $('#biome-map');
  const title = $('#map-title');
  const copy = $('#map-route-copy');
  if (!map || !state.pendingPhase) return false;
  const start = Math.floor((state.pendingPhase - 1) / PHASES_PER_BIOME) * PHASES_PER_BIOME + 1;
  const pendingIndex = (state.pendingPhase - start);
  const biome = biomeForPhase(state.pendingPhase);
  if (title) title.textContent = `${biome} · fases ${start}–${start + PHASES_PER_BIOME - 1}`;
  if (copy) {
    copy.textContent = isBriarnPhase(state.pendingPhase)
      ? `Bifurcação na fase ${state.pendingPhase}: escolha combate ou visite Briarn. Conclua a fase anterior para desbloquear ambas.`
      : `Clique na fase ${state.pendingPhase} para entrar nela${state.pendingPhase % PHASES_PER_BIOME === 0 ? ' · confronto do cavalo-chefe' : ''}.`;
  }

  const paths = [];
  for (let index = 0; index < PHASES_PER_BIOME - 1; index++) {
    const from = state.routeMap.points[index];
    const to = state.routeMap.points[index + 1];
    const fromPhase = start + index;
    const toPhase = start + index + 1;
    const shopUnlocked = toPhase === state.nextShopPhase
      && state.completedPhases.includes(toPhase - 1);
    const segmentCompleted = shopUnlocked || (
      state.completedPhases.includes(fromPhase)
      && state.completedPhases.includes(toPhase)
    );

    if (isBriarnPhase(toPhase)) {
      const branchBaseY = to.y - 22;
      paths.push(`<path class="map-path branch-trunk ${segmentCompleted ? 'completed' : ''}" d="M ${from.x} ${from.y} L ${to.x} ${branchBaseY}" aria-hidden="true" />`);
      paths.push(`<path class="map-path branch-left ${shopUnlocked ? 'completed' : ''}" d="M ${to.x} ${branchBaseY} L ${to.x - 112} ${to.y + 105}" aria-hidden="true" />`);
      paths.push(`<path class="map-path branch-right ${segmentCompleted ? 'completed' : ''}" d="M ${to.x} ${branchBaseY} L ${to.x + 112} ${to.y + 105}" aria-hidden="true" />`);
    } else if (!isBriarnPhase(fromPhase)) {
      const d = `M ${from.x} ${from.y} L ${to.x} ${to.y}`;
      paths.push(`<path class="map-path ${segmentCompleted ? 'completed' : ''}" d="${d}" aria-hidden="true" />`);
    }
  }
  const dots = state.routeMap.points.map((point, index) => {
    const isBoss = index === PHASES_PER_BIOME - 1;
    const absolutePhase = start + index;
    const isCompleted = state.completedPhases.includes(absolutePhase);
    const isShop = isBriarnPhase(absolutePhase);
    const shopVisited = state.shopVisitedPhases.includes(absolutePhase);
    const shopUnlocked = isShop && canUnlockBriarn(absolutePhase) && !shopVisited;
    const combatAvailable = absolutePhase === state.pendingPhase && (!isShop || shopUnlocked);
    const isAvailable = isShop ? shopUnlocked : combatAvailable;
    const isCleared = isCompleted || absolutePhase < state.pendingPhase || shopVisited;

    if (isShop) {
      const fightLabel = combatAvailable
        ? `<button type="button" class="route-choice fight-choice" data-map-start aria-label="Entrar no combate da fase ${absolutePhase}">⚔<small>Combate</small></button>`
        : `<span class="route-choice route-choice-disabled" aria-label="Combate bloqueado">⚔<small>Combate</small></span>`;
      const shopLabel = shopUnlocked
        ? `<button type="button" class="route-choice shop-choice" data-open-animal-shop aria-label="Visitar a loja de Briarn da fase ${absolutePhase}">♞<small>Briarn</small></button>`
        : `<span class="route-choice route-choice-disabled" aria-label="Loja bloqueada">♞<small>Briarn</small></span>`;
      return `<div class="branch-node ${shopUnlocked ? 'available' : shopVisited ? 'visited' : ''}" style="--map-x:${point.x / 10}%;--map-y:${point.y / 1000 * 100}%" aria-label="Bifurcação de Briarn da fase ${absolutePhase}"><span class="branch-node-seal">${shopVisited ? '✓' : '◆'}</span><div class="branch-path branch-left-path">${shopLabel}</div><div class="branch-path branch-right-path">${fightLabel}</div></div>`;
    }

    const label = isBoss ? '🐴' : '⚔';
    return `<button type="button" class="map-dot ${isBoss ? 'boss-dot' : ''} ${isCleared ? 'cleared' : ''} ${isCompleted ? 'completed-phase' : ''} ${combatAvailable ? 'available' : ''}" style="--map-x:${point.x / 10}%;--map-y:${point.y / 1000 * 100}%" ${combatAvailable ? 'data-map-start aria-label="Entrar na fase ' + absolutePhase + '"' : 'disabled aria-label="Fase ' + absolutePhase + (isBoss ? ', cavalo-chefe' : '') + (isCompleted ? ', concluída' : '') + '"'}>${isCompleted ? '✓' : label}</button>`;
  }).join('');
  void pendingIndex;
  map.innerHTML = `<div class="map-canvas"><svg class="map-lines" viewBox="0 0 1000 1000" preserveAspectRatio="none" role="img" aria-label="Trilha vertical com vinte fases">${paths.join('')}</svg>${dots}</div>`;
  return true;
}
function showBiomeMap() {
  const rendered = renderBiomeMap();
  const dialog = $('#map-dialog');
  if (!dialog || !rendered) return;
  if (!dialog.open) {
    dialog.classList.remove('map-ready');
    dialog.showModal();
    dialog.classList.add('map-opening');
    window.setTimeout(() => {
      dialog.classList.remove('map-opening');
      dialog.classList.add('map-ready');
    }, 900);
  }
}
function newGame() {
  const briarnOffsetsByBiome = makeBriarnPhaseOffsets();
  state = {
    round: 1, phase: 1, playerPlaysThisTurn: 0, playerSacrificesThisTurn: 0, playerLifeCoinTakenThisTurn: false, coins: 0, silverCoins: 0, lifeCoins: 0, enemyCoins: 0, enemySilverCoins: 0, enemyLifeCoins: 0, score: 0, enemyScore: 0, selected: null, sacrificing: false, busy: true, transitioning: true, finished: false,
    completedPhases: [], pendingPhase: 1, nextShopPhase: null, briarnPhases: new Set(), briarnOffsetsByBiome, shopVisitedPhases: [], randomShopsEnabled: true, routeMap: makeRouteMap(briarnOffsetsByBiome), routeIndex: 0,
    player: [null, null, null, null],
    enemy: [null, null, null, null],
    enemyReserve: [null, null, null, null],
    hand: [],
    playerDeckList: [...INITIAL_PLAYER_DECK], deck: shuffled(INITIAL_PLAYER_DECK),
    enemyHand: [],
    enemyDeck: [] ,
    market: shuffled(PLAYER_CARD_IDS)[0], animalShopStock: null, log: ['The lanterns are lit. Choose the first beast to join your side.'], history: [], expanded: false
  };
  if (state.deck.length) state.hand.push(state.deck.pop());
  setupEncounter();
  render();
  showBiomeMap();
}
function countBeasts(board) { return board.filter(Boolean).length; }
function cardInHand(cardId) { return state.hand.includes(cardId); }
function renderUnit(unit, opponent=false, activeBoard=false) {
  if (!unit) return '';
  const card = unit.card;
  const directionLabel = 'para frente';
  const buffed = activeBoard && card.id !== 'rooster' && unit.roosterBuff;
  const buffBadge = buffed ? '<span class="rooster-buff" aria-label="Buffado pelo canto do galo">🐔</span>' : '';
  const slowBadge = unit.lateralSlow > 0 ? `<span class="slow-badge" aria-label="Movimento lateral bloqueado por ${unit.lateralSlow} turnos">🕸 ${unit.lateralSlow}</span>` : '';
  const revivedBadge = unit.revived ? '<span class="revived-badge" aria-label="Lagartixa reviveu">↩</span>' : '';
  const effectiveAtk = buffed ? card.atk + 1 : card.atk;
  return `<div class="unit-card ${opponent?'opponent':''}" style="--glow:${card.glow}" title="${card.name}: ${effectiveAtk} damage, ${unit.hp}/${card.hp} life, attacks ${directionLabel}">
    <span class="card-halo"></span><span class="card-combat-stats"><span class="stat-heart" aria-label="Vida">♥ ${unit.hp}</span><span class="attack-direction" aria-label="Ataque ${directionLabel}">↑</span><span class="stat-claw" aria-label="Dano">⚔ ${effectiveAtk}</span></span><span class="card-art">${card.emoji}</span>
    <span class="card-info"><span class="card-title"><span class="card-name">${card.name}</span>${buffBadge}</span><span class="card-ability">${card.ability}</span></span>
  </div>`;
}
function renderBoard(board, opponent=false) {
  const container = opponent ? $('#enemy-board') : $('#player-board');
  if (!container) return;
  container.innerHTML = board.map((unit,index) => `<button class="lane ${unit?'occupied':'empty'} ${!opponent && state.selected && !unit && !state.busy && !state.finished?'open-target':''} ${!opponent && state.sacrificing && unit?'sacrificable':''}" data-lane="${index}" ${opponent?'disabled':''} aria-label="${opponent?'Opponent':'Your'} lane ${index+1}${unit?`: ${unit.card.name}, ${unit.hp} life`:': empty'}">
    <span class="lane-number">0${index+1}</span>${unit?renderUnit(unit,opponent,true):'<span class="slot-empty">✧</span>'}
  </button>`).join('');
  if (!opponent) container.querySelectorAll('.lane').forEach((lane) => lane.addEventListener('click', () => {
    const laneIndex = Number(lane.dataset.lane);
    if (board[laneIndex]?.card.id === 'rooster') {
      singWithRooster(laneIndex);
      return;
    }
    placeSelected(laneIndex);
  }));
}
function renderEnemyReserve() {
  const container = $('#enemy-reserve-board');
  if (!container) return;
  container.innerHTML = `<span class="reserve-arrow" aria-hidden="true">↓</span>` + state.enemyReserve.map((unit,index) => `<button class="lane reserve-lane ${unit?'occupied':'empty'}" data-reserve-lane="${index}" disabled aria-label="Preparação do oponente ${index+1}${unit?`: ${unit.card.name}`:''}">
    ${unit?renderUnit(unit,true):'<span class="slot-empty">✧</span>'}
  </button>`).join('');
}
function renderHand() {
  const hand = $('#player-hand');
  if (!hand) return;
  hand.innerHTML = state.hand.map((id, index) => {
    const card = byId[id];
    const cannotPlay = state.busy || state.finished || state.playerLifeCoinTakenThisTurn;
    return `<button class="hand-card ${state.selected===index?'selected':''} ${cannotPlay?'unavailable':''}" data-hand="${index}" style="--glow:${card.glow}" aria-label="${card.name}, ${card.atk} attack, ${card.hp} life, ${card.ability}${state.selected===index?', selected':''}${cannotPlay?', indisponível neste turno':''}" ${cannotPlay?'disabled':''}>
      <span class="card-halo"></span><span class="card-combat-stats"><span class="stat-heart" aria-label="Vida">♥ ${card.hp}</span><span class="attack-direction" aria-label="Ataque para frente">↑</span><span class="stat-claw" aria-label="Ataque">⚔ ${card.atk}</span></span><span class="card-art">${card.emoji}</span>
      <span class="card-info"><span class="card-name">${card.name}</span><span class="card-ability">${card.ability}</span></span>
    </button>`;
  }).join('') || '<div class="empty-hand">Sem cartas na mão. Compre uma carta misteriosa por 1 moeda vermelha para adicioná-la à mão.</div>';
  hand.querySelectorAll('.hand-card').forEach((button) => button.addEventListener('click', () => {
    if (state.sacrificing) { state.selected = null; render(); return; }
    const index = Number(button.dataset.hand);
    state.selected = state.selected === index ? null : index;
    render();
  }));
  const handCount = $('#hand-count');
  if (handCount) handCount.textContent = `(${state.hand.length})`;
}
function renderMarket() {
  const market = $('#market-items');
  if (!market) return;
  const buyDisabled = state.lifeCoins < 1 || state.hand.length >= 3 || state.busy || state.finished;
  market.innerHTML = `
    <div class="market-item"><span class="market-art market-mystery" aria-hidden="true">?</span><span><span class="market-name">Carta misteriosa</span><span class="market-stats">Espécie desconhecida</span></span><button class="buy-btn life-buy" data-buy ${buyDisabled?'disabled':''} aria-label="Comprar uma carta misteriosa por 1 moeda vermelha"><b class="life-coin">●</b> 1</button></div>`;
  market.querySelector('[data-buy]')?.addEventListener('click', purchase);
}
function renderAnimalShop() {
  const stock = $('#animal-shop-stock');
  if (!stock) return;
  if (state.animalShopStock === null) {
    state.animalShopStock = shuffled(BRIARN_CARD_IDS).slice(0, 3);
  }
  const silverCount = $('#shop-life-count');
  if (silverCount) silverCount.textContent = state.silverCoins;
  stock.innerHTML = state.animalShopStock.map((cardId, offerIndex) => {
    const card = byId[cardId];
    const buyDisabled = state.silverCoins < card.silverValue || state.finished;
    return `<article class="animal-shop-item" data-offer-index="${offerIndex}" style="--glow:${card.glow}">
      <span class="animal-shop-art">${card.emoji}</span>
      <span class="animal-shop-info"><b>${card.name}</b><small>⚔ ${card.atk} · ♥ ${card.hp}</small><em>${card.ability}</em></span>
      <button type="button" class="animal-buy-btn" data-buy-animal="${cardId}" data-offer-index="${offerIndex}" ${buyDisabled ? 'disabled' : ''} aria-label="Comprar ${card.name} por ${card.silverValue} moedas de prata"><i class="silver-coin">◆</i> ${card.silverValue}</button>
    </article>`;
  }).join('') || '<div class="shop-sold-out">Briarn não tem mais animais à venda hoje.</div>';
  stock.querySelectorAll('[data-buy-animal]').forEach((button) => {
    const offerIndex = Number(button.dataset.offerIndex);
    button.addEventListener('click', () => buyAnimal(button.dataset.buyAnimal, offerIndex));
  });
}
function buyAnimal(cardId, offerIndex) {
  if (!state.animalShopStock || state.animalShopStock[offerIndex] !== cardId) return;
  if (state.finished) return;
  const card = byId[cardId];
  if (!card || state.silverCoins < card.silverValue) return;
  state.silverCoins -= card.silverValue;
  state.playerDeckList.push(cardId);
  state.history.push(`Briarn vendeu ${card.name} a você por ${card.silverValue} moedas de prata. A cópia foi adicionada ao baralho.`);
  render();
  renderAnimalShop();
}
function visitNextShop() {
  const shopPhase = state.pendingPhase;
  if (!shopPhase
    || !isBriarnPhase(shopPhase)
    || !canUnlockBriarn(shopPhase)
    || state.shopVisitedPhases.includes(shopPhase)) return false;

  if (!state.shopVisitedPhases.includes(shopPhase)) {
    state.shopVisitedPhases.push(shopPhase);
  }
  state.briarnPhases.add(shopPhase);

  $('#animal-shop-dialog')?.close();

  state.pendingPhase = shopPhase + 1;
  state.transitioning = true;
  state.busy = true;

  state.nextShopPhase = null;
  state.routeMap = makeRouteMap();
  state.routeIndex = shopPhase % PHASES_PER_BIOME;
  render();
  showBiomeMap();
  return true;
}
function setupEncounter() {
  state.enemy = [null, null, null, null];
  state.enemyReserve = [null, null, null, null];
  state.player = [null, null, null, null];
  state.hand = state.hand.filter(cardId => cardId !== 'bird');
  if (state.hand.length >= 3) state.hand = state.hand.slice(0, 2);
  state.hand.unshift('bird');
  state.playerPlaysThisTurn = 0;
  state.playerSacrificesThisTurn = 0;
  state.playerLifeCoinTakenThisTurn = false;
  state.score = 0;
  state.enemyScore = 0;
  state.round = 1;
  state.lifeCoins = 0;
  state.enemyLifeCoins = 0;

  if (state.phase % PHASES_PER_BIOME === 0) {
    state.enemyDeck = [];
    state.enemyHand = [];
  } else {
    state.enemyDeck = shuffled(getEnemyDeckForPhase(state.phase));
    state.enemyHand = state.enemyDeck.splice(0, 5);
  }

  // O encontro começa com duas criaturas já colocadas na previsão.
  // Elas avançam na primeira rodada de combate inimigo, sem atacar antes disso.
  if (state.phase % PHASES_PER_BIOME !== 0) {
    const initialDeck = shuffled(getEnemyDeckForPhase(state.phase));
    state.enemyHand = initialDeck.splice(0, 5);
    state.enemyDeck = initialDeck;
    const lanes = shuffled([0, 1, 2, 3]).slice(0, 2);
    lanes.forEach(lane => {
      if (!state.enemyHand.length) return;
      const id = state.enemyHand.shift();
      state.enemyReserve[lane] = makeUnit(id);
    });
  } else {
    state.enemyReserve[1] = makeBoss();
  }
}

function render() {
  renderBoard(state.enemy, true); renderEnemyReserve(); renderBoard(state.player, false); renderHand(); renderMarket(); renderAnimalShop();
  if ($('#coin-count')) $('#coin-count').textContent = state.coins;
  if ($('#silver-count')) $('#silver-count').textContent = state.silverCoins;
  if ($('#life-count')) $('#life-count').textContent = state.lifeCoins;
  if ($('#deck-count')) $('#deck-count').textContent = state.deck.length;
  const lifeHandButton = $('#life-hand-button');
  if (lifeHandButton) {
    lifeHandButton.disabled = state.busy || state.finished || state.playerPlaysThisTurn > 0 || state.playerLifeCoinTakenThisTurn;
  }
  if ($('#enemy-coin-count')) $('#enemy-coin-count').textContent = state.enemyCoins;
  if ($('#enemy-silver-count')) $('#enemy-silver-count').textContent = state.enemySilverCoins;
  if ($('#enemy-life-count')) $('#enemy-life-count').textContent = state.enemyLifeCoins;
  if ($('#score-count')) $('#score-count').textContent = state.score;
  if ($('#enemy-score-count')) $('#enemy-score-count').textContent = state.enemyScore;
  const playerScoreLimit = $('#score-count')?.closest('.score-purse')?.querySelector('small');
  const enemyScoreLimit = $('#enemy-score-count')?.closest('.score-purse')?.querySelector('small');
  if (playerScoreLimit) playerScoreLimit.textContent = `/${SCORE_TO_WIN}`;
  if (enemyScoreLimit) enemyScoreLimit.textContent = `/${SCORE_TO_WIN}`;
  $('#score-count')?.closest('.score-purse')?.classList.toggle('score-ready', state.score >= SCORE_TO_WIN);
  $('#enemy-score-count')?.closest('.score-purse')?.classList.toggle('score-ready', state.enemyScore >= SCORE_TO_WIN);
  const biomeIndex = Math.floor((state.phase - 1) / PHASES_PER_BIOME);
  const biome = BIOMES[Math.min(biomeIndex, BIOMES.length - 1)].toLocaleUpperCase('pt-BR');
  const setText = (selector, value) => { const node = $(selector); if (node) node.textContent = value; };
  setText('#biome-label', biome);
  setText('#biome-title', BIOMES[Math.min(biomeIndex, BIOMES.length - 1)]);
  setText('#phase-kicker', `FASE ${String(state.phase).padStart(2,'0')}`);
  setText('#phase-wave-label', state.phase % PHASES_PER_BIOME === 0
    ? `FASE ${String(state.phase).padStart(2,'0')} · CHEFE`
    : `FASE ${String(state.phase).padStart(2,'0')}`);
  setText('#wave-kicker', state.phase % PHASES_PER_BIOME === 0
    ? 'CHEFE · 1 CARTA CONTRA SEU DECK'
    : 'UMA FASE · UM ENCONTRO');
  setText('#enemy-count', `${countBeasts(state.enemy)} BEAST${countBeasts(state.enemy)===1?'':'S'}`);
  setText('#player-count', `${countBeasts(state.player)} BEAST${countBeasts(state.player)===1?'':'S'}`);
  const endTurn = $('#end-turn');
  if (endTurn) {
    endTurn.disabled = state.busy || state.finished;
    endTurn.innerHTML = state.finished ? 'The tale is told' : state.busy ? 'The beasts are stirring…' : 'Encerrar turno <span>→</span>';
  }
  const sacrifice = $('#sacrifice-button');
  if (sacrifice) {
    sacrifice.disabled = state.busy || state.finished || state.playerSacrificesThisTurn >= 1;
    sacrifice.classList.toggle('active', state.sacrificing);
    sacrifice.innerHTML = state.sacrificing ? 'Cancelar <span>×</span>' : 'Sacrificar <span>☠</span>';
  }
  const turnHint = $('#turn-hint');
  if (!turnHint) return;
  turnHint.innerHTML = state.sacrificing
    ? '<span class="hint-dot"></span> Clique em uma criatura sua para sacrificá-la'
    : '<span class="hint-dot"></span> Escolha uma carta e depois uma posição vazia';
}
function say(message) { state.log.push(message); state.history.push(message); if (state.log.length > 1) state.log = state.log.slice(-1); render(); }
function showToast(message) { /* sem texto intermediário */ }
function flashScoreGain(side) {
  const purse = $(`#${side === 'player' ? 'score-count' : 'enemy-score-count'}`).closest('.score-purse');
  purse?.classList.remove('score-gain');
  void purse?.offsetWidth;
  purse?.classList.add('score-gain');
  window.setTimeout(() => purse?.classList.remove('score-gain'), 850);
}
function isBossPhase() {
  return state.phase % PHASES_PER_BIOME === 0;
}

function isBossDefeated() {
  if (!isBossPhase()) return false;
  return !state.enemy.some(unit => unit?.card.id === 'plain-horse')
    && !state.enemyReserve.some(unit => unit?.card.id === 'plain-horse');
}

function checkScoreWinner() {
  if (state.finished) return true;

  if (isBossPhase()) {
    if (isBossDefeated()) {
      if (state.phase >= CAMPAIGN_END_PHASE) {
        state.finished = true;
        showMatchResult('win');
        render();
      } else {
        completePhaseAndAdvance();
      }
      return true;
    }
    return false;
  }

  if (state.score >= SCORE_TO_WIN && state.enemyScore >= SCORE_TO_WIN) {
    state.finished = true;
    showMatchResult('draw');
    render();
    return true;
  }
  if (state.score >= SCORE_TO_WIN) {
    completePhaseAndAdvance();
    return true;
  }
  if (state.enemyScore >= SCORE_TO_WIN) {
    state.finished = true;
    showMatchResult('loss');
    render();
    return true;
  }
  return false;
}
function completePhaseAndAdvance() {
  if (state.transitioning) return;
  state.transitioning = true;
  state.busy = true;
  state.selected = null;
  state.sacrificing = false;

  if (!state.completedPhases.includes(state.phase)) {
    state.completedPhases.push(state.phase);
  }
  state.silverCoins += state.coins;
  state.coins = 0;

  let victory = $('#phase-victory');
  if (!victory) {
    victory = document.createElement('div');
    victory.id = 'phase-victory';
    victory.className = 'phase-victory';
    victory.setAttribute('role', 'status');
    victory.setAttribute('aria-live', 'polite');
    victory.innerHTML = '<span class="phase-victory-seal">✦</span><b>VOCÊ VENCEU</b><small>Conquistou a fase <strong></strong></small><em>0 moedas de prata</em>';
    document.body.appendChild(victory);
  }
  victory.querySelector('small strong').textContent = String(state.phase).padStart(2, '0');
  victory.querySelector('em').textContent = `${state.silverCoins} moedas de prata`;
  victory.classList.remove('visible');
  void victory.offsetWidth;
  victory.classList.add('visible');
  render();

  window.setTimeout(() => {
    victory.classList.remove('visible');
    advanceEncounter();
  }, 1700);
}

function showPhasePopup(phase) {
  let popup = $('#phase-popup');
  if (!popup) {
    popup = document.createElement('div');
    popup.id = 'phase-popup';
    popup.className = 'phase-popup';
    popup.setAttribute('role', 'status');
    popup.setAttribute('aria-live', 'polite');
    document.body.appendChild(popup);
  }
  popup.textContent = `fase ${phase}`;
  popup.classList.remove('visible');
  void popup.offsetWidth;
  popup.classList.add('visible');
  window.clearTimeout(popup.hideTimer);
  popup.hideTimer = window.setTimeout(() => popup.classList.remove('visible'), 1800);
}
function singWithRooster(lane) {
  if (state.busy || state.finished) return;
  const unit = state.player[lane];
  if (!unit || unit.card.id !== 'rooster') return;

  let buffed = 0;
  [-1, 1].forEach(offset => {
    const ally = state.player[lane + offset];
    if (ally && ally.card.id !== 'rooster' && !ally.roosterBuff) {
      ally.roosterBuff = true;
      buffed++;
    }
  });

  showToast(buffed
    ? `O Galo cantou: ${buffed} aliado${buffed > 1 ? 's receberam' : ' recebeu'} +1 ataque.`
    : 'O canto do Galo não encontrou aliados adjacentes novos.');
  render();
}
function placeSelected(lane) {
  if (state.busy || state.finished) return;
  if (state.sacrificing) {
    if (state.playerSacrificesThisTurn >= 1) { showToast('Você já sacrificou uma criatura neste turno.'); state.sacrificing = false; render(); return; }
    if (!state.player[lane]) { showToast('Selecione uma criatura no tabuleiro.'); return; }
    state.player[lane] = null;
    state.lifeCoins++;
    state.playerSacrificesThisTurn++;
    state.sacrificing = false;
    state.history.push('Você sacrificou uma criatura e ganhou 1 moeda da vida.');
    render();
    return;
  }
  if (state.playerLifeCoinTakenThisTurn) {
    showToast('Você já pegou uma moeda da vida neste turno.');
    return;
  }
  if (state.player[lane]) { showToast('That lane is already occupied.'); return; }
  if (state.selected === null || !state.hand[state.selected]) { showToast('Choose a beast from your hand first.'); return; }
  const [cardId] = state.hand.splice(state.selected, 1);
  state.player[lane] = makeUnit(cardId);
  state.playerPlaysThisTurn++;
  state.selected = null;
  render();
}
function purchase() {
  if (state.lifeCoins < 1 || state.hand.length >= 3 || state.busy || state.finished) return;
  const purchasedId = PLAYER_CARD_IDS.includes(state.market) ? state.market : shuffled(PLAYER_CARD_IDS)[0];
  const purchased = byId[purchasedId];
  state.lifeCoins -= 1;
  state.playerDeckList.push(purchasedId);
  state.hand.push(purchasedId);
  state.market = shuffled(PLAYER_CARD_IDS)[0];
  state.history.push(`Você comprou uma carta misteriosa: ${purchased.name} entrou na sua mão e no baralho.`);
  render();
}
function draw(player) {
  if (player.deck && player.deck.length) {
    player.hand.push(player.deck.pop());
  }
}
function drawEnemyAfterRound() {
  draw({ hand: state.enemyHand, deck: state.enemyDeck });
}
function targetLane(attacker, lane, otherBoard) {
  if (otherBoard[lane]) return lane;
  return null;
}
function chooseEnemyPlay() {
  const open = state.enemyReserve.map((unit,index)=>unit?null:index).filter(index=>index!==null);
  if (!open.length || !state.enemyHand.length) return null;
  const cardOrder = state.enemyHand.map((id,index)=>({id,index,card:byId[id]})).sort((a,b)=> (b.card.atk*1.2+b.card.hp*.4)-(a.card.atk*1.2+a.card.hp*.4));
  const pick = cardOrder[0];
  const desired = open.map(index=>({index, score:(state.player[index]?4:0)+(state.player[index]?.card.atk||0)*.4+Math.random()})).sort((a,b)=>b.score-a.score)[0].index;
  return {handIndex:pick.index,lane:desired};
}
function bossTurn() {
  const bossLane = state.enemy.findIndex(unit => unit?.card.id === 'plain-horse');
  if (bossLane < 0) return;

  const boss = state.enemy[bossLane];
  const targets = state.player
    .map((unit, lane) => unit ? {unit, lane, hp: unit.hp} : null)
    .filter(Boolean)
    .sort((a,b) => a.hp - b.hp);

  if (targets.length) {
    const safestLane = targets[0].lane;
    if (safestLane !== bossLane && !state.enemy[safestLane]) {
      state.enemy[bossLane] = null;
      state.enemy[safestLane] = boss;
    }
  } else {
    const open = state.enemy.map((unit, lane) => unit ? null : lane).filter(lane => lane !== null);
    if (open.length) {
      const lateral = open.map(lane => ({lane, distance: Math.abs(lane - bossLane)}))
        .sort((a,b) => b.distance - a.distance)[0].lane;
      state.enemy[bossLane] = null;
      state.enemy[lateral] = boss;
    }
  }
}

function advanceEnemyReserve() {
  for (let lane = 0; lane < 4; lane++) {
    const reserveUnit = state.enemyReserve[lane];
    if (!reserveUnit) continue;

    if (state.enemy[lane]) continue;

    state.enemy[lane] = reserveUnit;
    state.enemyReserve[lane] = null;
  }
}

function enemyTurn() {
  if (state.phase % PHASES_PER_BIOME === 0) {
    if (state.enemyReserve.every(unit => !unit) && state.enemy.every(unit => !unit)) {
      state.enemyReserve[1] = makeBoss();
    }
    if (state.round > 1) bossTurn();
    return;
  }

  // Na primeira rodada, as cartas já estavam na previsão no início da fase;
  // neste momento o tabuleiro avança sem criar previsões adicionais.
  if (state.round === 1) return;

  const freeReserveLanes = state.enemyReserve
    .map((unit, lane) => unit ? null : lane)
    .filter(lane => lane !== null);
  if (!freeReserveLanes.length) return;

  if (!state.enemyHand.length && state.enemyDeck.length) {
    state.enemyHand = state.enemyDeck.splice(0, 5);
  }
  if (!state.enemyHand.length) return;

  const lane = freeReserveLanes[Math.floor(Math.random() * freeReserveLanes.length)];
  const handIndex = Math.floor(Math.random() * state.enemyHand.length);
  const [id] = state.enemyHand.splice(handIndex, 1);
  state.enemyReserve[lane] = makeUnit(id);
}
async function combat(attackerSide) {
  const damage = Array(4).fill(0);
  const attackers = attackerSide === 'player' ? state.player : state.enemy;
  const targets = attackerSide === 'player' ? state.enemy : state.player;

  for (let lane = 0; lane < 4; lane++) {
    const attacker = attackers[lane];
    if (!attacker) continue;
    let attackDamage = attacker.card.atk + (attacker.roosterBuff ? 1 : 0);
    if (attacker.card.id === 'bee') {
      const combatLane = attackerSide === 'player' ? state.player : state.enemy;
      const bees = combatLane.filter(unit => unit?.card.id === 'bee').length;
      attackDamage = Math.ceil(bees / 2);
    }

    const target = targetLane(attacker, lane, targets);
    if (target !== null) {
      damage[target] += attackDamage;
      if (attacker.card.id === 'spider' && targets[target]) {
        targets[target].lateralSlow = 2;
      }
    } else {
      const laneNode = attackerSide === 'player'
        ? $('#enemy-board').querySelector(`[data-lane="${lane}"]`)
        : $('#player-board').querySelector(`[data-lane="${lane}"]`);
      if (attackerSide === 'player') {
        state.coins++;
        state.score = Math.min(SCORE_TO_WIN, state.score + 1);
        laneNode?.classList.add('coin-earned');
        laneNode?.insertAdjacentHTML('beforeend', '<span class="coin-pop" aria-hidden="true"><b class="gold-coin">●</b><em>+1</em></span>');
        flashScoreGain('player');
        window.setTimeout(() => laneNode?.classList.remove('coin-earned'), 900);
        window.setTimeout(() => laneNode?.querySelector('.coin-pop')?.remove(), 1100);
      } else {
        state.enemyCoins++;
        state.enemyScore = Math.min(SCORE_TO_WIN, state.enemyScore + 1);
        laneNode?.classList.add('coin-earned');
        laneNode?.insertAdjacentHTML('beforeend', '<span class="coin-pop" aria-hidden="true"><b class="gold-coin">●</b><em>+1</em></span>');
        flashScoreGain('enemy');
        window.setTimeout(() => laneNode?.classList.remove('coin-earned'), 900);
        window.setTimeout(() => laneNode?.querySelector('.coin-pop')?.remove(), 1100);
      }
      if (checkScoreWinner()) {
        render();
        return;
      }
    }
  }

  if (!damage.some(Boolean)) {
    render();
    await new Promise(resolve => setTimeout(resolve, 260));
    return;
  }

  const battlefield = $('.battlefield');
  battlefield?.classList.add('turn-active');

  for (let lane = 0; lane < 4; lane++) {
    if (damage[lane] <= 0) continue;

    const targetUnit = targets[lane];
    if (targetUnit) {
      targetUnit.hp -= damage[lane];
    }

    if (attackerSide === 'player') {
      const attackerLane = $('#player-board').querySelector(`[data-lane="${lane}"]`);
      attackerLane?.querySelector('.unit-card')?.classList.add('attacking');
      const targetLaneNode = $('#enemy-board').querySelector(`[data-lane="${lane}"]`);
      const targetCard = targetLaneNode?.querySelector('.unit-card');
      targetCard?.classList.add('hit');
      const heart = targetCard?.querySelector('.stat-heart');
      if (heart && targetUnit) heart.innerHTML = `♥ ${targetUnit.hp}`;
      targetLaneNode?.insertAdjacentHTML('beforeend', `<span class="damage-pop damage-enemy">−${damage[lane]}</span>`);
    } else {
      const attackerLane = $('#enemy-board').querySelector(`[data-lane="${lane}"]`);
      attackerLane?.querySelector('.unit-card')?.classList.add('attacking');
      const targetLaneNode = $('#player-board').querySelector(`[data-lane="${lane}"]`);
      const targetCard = targetLaneNode?.querySelector('.unit-card');
      targetCard?.classList.add('hit');
      const heart = targetCard?.querySelector('.stat-heart');
      if (heart && targetUnit) heart.innerHTML = `♥ ${targetUnit.hp}`;
      targetLaneNode?.insertAdjacentHTML('beforeend', `<span class="damage-pop damage-player">−${damage[lane]}</span>`);
    }

    await new Promise(resolve => setTimeout(resolve, 520));
  }

  const fallen = [];
  targets.forEach((unit, index) => {
    if (!unit) return;
    if (unit.hp <= 0) fallen.push(index);
  });

  fallen.forEach(index => {
    const board = attackerSide === 'player' ? '#enemy-board' : '#player-board';
    const lane = $(board).querySelector(`[data-lane="${index}"]`);
    lane?.querySelector('.unit-card')?.classList.add('fallen');
  });

  await new Promise(resolve => setTimeout(resolve, 760));
  battlefield?.classList.remove('turn-active');

  fallen.forEach(index => {
    if (attackerSide === 'player') {
      const fallenUnit = state.enemy[index];
      if (fallenUnit?.card.id === 'lizard') {
        const openLane = [index - 1, index + 1].find(lane => lane >= 0 && lane < 4 && !state.enemy[lane]);
        if (openLane !== undefined) {
          fallenUnit.hp = 1;
          fallenUnit.revived = true;
          state.enemy[index] = null;
          state.enemy[openLane] = fallenUnit;
          return;
        }
      }
      state.enemy[index] = null;
      if (fallenUnit?.card.id === 'dove') healLowestHp(state.enemy);
      else if (fallenUnit?.card.id === 'lizard') {
        const laneNode = $('#enemy-board').querySelector(`[data-lane="${index}"]`);
        laneNode?.insertAdjacentHTML('beforeend', '<span class="death-marker" aria-label="Derrotada">💀</span>');
      }
      state.coins += 2;
      state.score = Math.min(SCORE_TO_WIN, state.score + 1);
      flashScoreGain('player');
    } else {
      const fallenUnit = state.player[index];
      if (fallenUnit?.card.id === 'lizard') {
        const openLane = [index - 1, index + 1].find(lane => lane >= 0 && lane < 4 && !state.player[lane]);
        if (openLane !== undefined) {
          fallenUnit.hp = 1;
          fallenUnit.revived = true;
          state.player[index] = null;
          state.player[openLane] = fallenUnit;
          return;
        }
      }
      state.player[index] = null;
      if (fallenUnit?.card.id === 'dove') healLowestHp(state.player);
      else if (fallenUnit?.card.id === 'lizard') {
        const laneNode = $('#player-board').querySelector(`[data-lane="${index}"]`);
        laneNode?.insertAdjacentHTML('beforeend', '<span class="death-marker" aria-label="Derrotada">💀</span>');
      }
      state.enemyLifeCoins++;
      state.enemyScore = Math.min(SCORE_TO_WIN, state.enemyScore + 1);
      flashScoreGain('enemy');
    }
  });
  render();
  checkScoreWinner();
}

function healLowestHp(board) {
  let target = null;

  board.forEach((unit, lane) => {
    if (!unit || unit.hp <= 0) return;

    if (!target
      || unit.hp < target.unit.hp
      || (unit.hp === target.unit.hp && lane < target.lane)) {
      target = {unit, lane};
    }
  });

  if (!target) return false;

  const maxHp = target.unit.card.hp;
  if (target.unit.hp >= maxHp) return false;

  target.unit.hp = Math.min(maxHp, target.unit.hp + 1);
  return true;
}

function advanceEncounter() {
  if (state.phase >= CAMPAIGN_END_PHASE) {
    state.transitioning = false;
    state.busy = false;
    state.finished = true;
    render();
    showMatchResult('win');
    return;
  }

  state.pendingPhase = state.phase + 1;
  state.nextShopPhase = isBriarnPhase(state.pendingPhase) ? state.pendingPhase : null;
  if (state.phase % PHASES_PER_BIOME === 0) {
    state.routeMap = makeRouteMap();
    state.routeIndex = -1;
  } else {
    state.routeMap = makeRouteMap();
    state.routeIndex = -1;
  }
  state.transitioning = true;
  state.busy = true;
  state.selected = null;
  state.sacrificing = false;
  render();
  showBiomeMap();
}
function chooseMapRoute() {
  if (!state.pendingPhase || !state.transitioning) return;
  if (!$('#map-dialog').classList.contains('map-ready')) return;
  state.phase = state.pendingPhase;
  state.pendingPhase = null;
  state.routeIndex = (state.phase - 1) % PHASES_PER_BIOME;
  $('#map-dialog').close();
  state.round = 1;
  state.selected = null;
  state.sacrificing = false;
  state.transitioning = false;
  state.busy = false;
  state.player = [null, null, null, null];
  state.enemy = [null, null, null, null];
  state.enemyReserve = [null, null, null, null];
  state.coins = 0;
  state.lifeCoins = 0;
  state.enemyLifeCoins = 0;
  state.score = 0;
  state.enemyScore = 0;
  state.hand = [];
  state.deck = shuffled(state.playerDeckList);
  if (state.deck.length) state.hand.push(state.deck.pop());
  setupEncounter();
  say(state.phase % PHASES_PER_BIOME === 0
    ? 'Um chefe entrou no campo. Derrote-o para avançar ao próximo bioma.'
    : `Você avançou para a fase ${state.phase}.`);
  showPhasePopup(state.phase);
  render();
}

function checkWinner() {
  return checkScoreWinner();
}
function checkPlayerTurnEnd() {
  return checkScoreWinner();
}

function checkPostEnemyCombat() {
  return checkScoreWinner();
}

function showMatchResult(result) {
  const dialog = $('#result-dialog');
  if (!dialog) return;
  const seal = $('#result-seal');
  const kicker = $('#result-kicker');
  const title = $('#result-title');
  const copy = $('#result-copy');

  dialog.className = `result-dialog result-${result}`;
  if (result === 'win') {
    if (seal) seal.textContent = '✦';
    if (kicker) kicker.textContent = 'CAMPANHA CONCLUÍDA';
    if (title) title.textContent = 'Você venceu';
    if (copy) copy.textContent = 'Você venceu a fase 180 e concluiu toda a campanha. Todos os biomas foram atravessados.';
  } else if (result === 'loss') {
    if (seal) seal.textContent = '☾';
    if (kicker) kicker.textContent = 'O CREPÚSCULO FECHA';
    if (title) title.textContent = 'A Corte venceu';
    if (copy) copy.textContent = 'Seu clã ficou sem animais no campo. A noite pertence à Corte Oca.';
  } else {
    if (seal) seal.textContent = '◌';
    if (kicker) kicker.textContent = 'QUEDA COMPARTILHADA';
    if (title) title.textContent = 'Empate';
    if (copy) copy.textContent = 'Os dois clãs caíram ao mesmo tempo. A floresta não escolhe vencedor.';
  }

  if (!dialog.open) dialog.showModal();
}
function maybeEnemyPurchase() {
  if (state.enemyCoins>=3 && Math.random()<.45) {
    state.enemyCoins-=3;
    const deckForPhase = getEnemyDeckForPhase(state.phase);
    if (!deckForPhase.length) return;
    const id = deckForPhase[Math.floor(Math.random() * deckForPhase.length)];
    state.enemyDeck.push(id);
    state.history.push(`The Hollow Court added a ${byId[id].name} to its deck.`);
  }
}
async function endShift() {
  if (state.busy || state.finished) return;
  if (checkPlayerTurnEnd()) return;
  state.busy = true;
  state.selected = null;
  render();

  try {
    await combat('player');
    if (checkWinner()) {
      if (!state.transitioning) state.busy = false;
      render();
      return;
    }

    await new Promise(resolve => setTimeout(resolve, 260));

    advanceEnemyReserve();
    render();
    await new Promise(resolve => setTimeout(resolve, 260));

    enemyTurn();
    render();
    await new Promise(resolve => setTimeout(resolve, 420));

    await combat('enemy');

    await new Promise(resolve => setTimeout(resolve, 260));
    if (checkPostEnemyCombat()) return;

    state.round++;
    state.playerPlaysThisTurn = 0;
    state.playerSacrificesThisTurn = 0;
    state.playerLifeCoinTakenThisTurn = false;
    drawEnemyAfterRound();
    maybeEnemyPurchase();
  } catch (error) {
    console.error('Falha ao encerrar o turno:', error);
  } finally {
    if (!state.transitioning && !state.finished) state.busy = false;
    if (state.finished) state.busy = false;
    render();
  }
}
const biomeMap = $('#biome-map');
if (biomeMap) {
  biomeMap.addEventListener('click', (event) => {
    const shopTarget = event.target.closest('[data-open-animal-shop]');
    if (shopTarget) {
      event.preventDefault();
      const shopPhase = state.pendingPhase;
      if (!shopPhase
        || !isBriarnPhase(shopPhase)
        || !canUnlockBriarn(shopPhase)
        || state.shopVisitedPhases.includes(shopPhase)) return;
      state.nextShopPhase = shopPhase;
      renderAnimalShop();
      $('#animal-shop-dialog')?.showModal();
      return;
    }
    const target = event.target.closest('[data-map-start]');
    if (target) chooseMapRoute();
  });
  biomeMap.addEventListener('keydown', (event) => {
    if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('[data-map-start]')) {
      event.preventDefault();
      chooseMapRoute();
    }
  });
}
$('#map-dialog')?.addEventListener('cancel', (event) => event.preventDefault());
$('#close-animal-shop')?.addEventListener('click', () => {
  if (!visitNextShop()) $('#animal-shop-dialog')?.close();
});
$('#animal-shop-dialog')?.addEventListener('cancel', (event) => {
  event.preventDefault();
  if (!visitNextShop()) $('#animal-shop-dialog')?.close();
});
$('#animal-shop-dialog')?.addEventListener('click', (event) => {
  if (event.target === $('#animal-shop-dialog') && !visitNextShop()) $('#animal-shop-dialog')?.close();
});
$('#end-turn')?.addEventListener('click',endShift);
$('#life-hand-button')?.addEventListener('click',()=>{
  if (state.busy || state.finished || state.playerPlaysThisTurn > 0 || state.playerLifeCoinTakenThisTurn) return;
  state.lifeCoins++;
  state.playerLifeCoinTakenThisTurn = true;
  state.selected = null;
  state.history.push('Você pegou 1 moeda da vida neste turno.');
  render();
});
$('#sacrifice-button')?.addEventListener('click',()=>{
  if (state.busy || state.finished || state.playerSacrificesThisTurn >= 1) return;
  state.sacrificing = !state.sacrificing;
  if (state.sacrificing) state.selected = null;
  render();
});
$('#deck-button')?.addEventListener('click',()=>{
  const list = $('#deck-list');
  if (list) {
    list.innerHTML = state.deck.length
      ? state.deck.map(cardId => {
          const card = byId[cardId];
          return card ? `<div class="deck-card"><span>${card.emoji}</span><b>${card.name}</b></div>` : '';
        }).join('')
      : '<p class="deck-empty">Seu baralho está vazio.</p>';
  }
  if ($('#deck-count')) $('#deck-count').textContent = String(state.deck.length);
  $('#deck-dialog')?.showModal();
});
$('#close-deck')?.addEventListener('click',()=>$('#deck-dialog')?.close());
$('#close-deck-button')?.addEventListener('click',()=>$('#deck-dialog')?.close());
$('#new-game')?.addEventListener('click',newGame);
$('#rules-button')?.addEventListener('click',()=>$('#rules-dialog')?.showModal());
$('#close-rules')?.addEventListener('click',()=>$('#rules-dialog')?.close());
$('#okay-rules')?.addEventListener('click',()=>$('#rules-dialog')?.close());
$('#rules-dialog')?.addEventListener('click',(event)=>{if(event.target===$('#rules-dialog')) $('#rules-dialog')?.close();});
$('#play-again')?.addEventListener('click',()=>{$('#result-dialog')?.close();newGame();});
$('#result-dialog')?.addEventListener('click',(event)=>{if(event.target===$('#result-dialog')) $('#result-dialog')?.close();});

function showTitleScreen() {
  const title = $('#title-screen');
  const bestiary = $('#bestiary-screen');
  const game = $('#game-shell');
  if (title) title.hidden = false;
  if (bestiary) bestiary.hidden = true;
  if (game) game.hidden = true;
}

$('#title-play')?.addEventListener('click',()=>{
  const title = $('#title-screen');
  const bestiary = $('#bestiary-screen');
  const game = $('#game-shell');
  if (title) title.hidden = true;
  if (bestiary) bestiary.hidden = true;
  if (game) game.hidden = false;
  newGame();
});
$('#title-bestiary')?.addEventListener('click',()=>{
  const title = $('#title-screen');
  const bestiary = $('#bestiary-screen');
  if (title) title.hidden = true;
  if (bestiary) bestiary.hidden = false;
});
$('#bestiary-back')?.addEventListener('click',showTitleScreen);
$('#title-exit')?.addEventListener('click',()=>{
  try {
    window.close();
  } catch (_) {}
  showTitleScreen();
});

showTitleScreen();
