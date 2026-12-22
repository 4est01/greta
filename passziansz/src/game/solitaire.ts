export const SUITS = ["spades", "hearts", "clubs", "diamonds"] as const;
export type Suit = (typeof SUITS)[number];
export type DrawCount = 1 | 3;

export interface Card {
  id: string;
  suit: Suit;
  rank: number;
  faceUp: boolean;
}

export interface GameState {
  version: 1;
  stock: Card[];
  waste: Card[];
  foundations: Card[][];
  tableau: Card[][];
  drawCount: DrawCount;
  moves: number;
  score: number;
  redeals: number;
  started: boolean;
  won: boolean;
  winRecorded: boolean;
  seed: string;
  daily: boolean;
}

export type CardLocation =
  | { zone: "waste" }
  | { zone: "tableau"; pile: number; index: number }
  | { zone: "foundation"; pile: number };

export type DropTarget =
  | { zone: "tableau"; pile: number }
  | { zone: "foundation"; pile: number };

export type MoveHint =
  | { type: "move"; from: CardLocation; to: DropTarget; message: string }
  | { type: "draw"; message: string };

export const isRed = (suit: Suit) => suit === "hearts" || suit === "diamonds";

export const SUIT_NAMES: Record<Suit, string> = {
  spades: "pikk",
  hearts: "kőr",
  clubs: "treff",
  diamonds: "káró",
};

export const SUIT_SYMBOLS: Record<Suit, string> = {
  spades: "♠",
  hearts: "♥",
  clubs: "♣",
  diamonds: "♦",
};

export function cardName(card: Card) {
  const ranks: Record<number, string> = { 1: "A", 11: "J", 12: "Q", 13: "K" };
  return `${ranks[card.rank] ?? card.rank}${SUIT_SYMBOLS[card.suit]}`;
}

function hashSeed(value: string) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function seededRandom(seed: string) {
  let value = hashSeed(seed);
  return () => {
    value += 0x6d2b79f5;
    let result = value;
    result = Math.imul(result ^ (result >>> 15), result | 1);
    result ^= result + Math.imul(result ^ (result >>> 7), result | 61);
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
  };
}

export function createGame(drawCount: DrawCount, seed: string, daily = false): GameState {
  const deck: Card[] = SUITS.flatMap((suit) =>
    Array.from({ length: 13 }, (_, index) => ({
      id: `${suit}-${index + 1}`,
      suit,
      rank: index + 1,
      faceUp: false,
    })),
  );

  const random = seededRandom(seed);
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }

  const tableau: Card[][] = Array.from({ length: 7 }, () => []);
  let cursor = 0;
  for (let column = 0; column < 7; column += 1) {
    for (let row = 0; row <= column; row += 1) {
      const card = { ...deck[cursor], faceUp: row === column };
      tableau[column].push(card);
      cursor += 1;
    }
  }

  return {
    version: 1,
    stock: deck.slice(cursor).map((card) => ({ ...card, faceUp: false })),
    waste: [],
    foundations: SUITS.map(() => []),
    tableau,
    drawCount,
    moves: 0,
    score: 0,
    redeals: 0,
    started: false,
    won: false,
    winRecorded: false,
    seed,
    daily,
  };
}

function copyGame(game: GameState): GameState {
  return {
    ...game,
    stock: game.stock.map((card) => ({ ...card })),
    waste: game.waste.map((card) => ({ ...card })),
    foundations: game.foundations.map((pile) => pile.map((card) => ({ ...card }))),
    tableau: game.tableau.map((pile) => pile.map((card) => ({ ...card }))),
  };
}

export function drawFromStock(game: GameState, forceOne = false): GameState {
  if (game.won) return game;
  const next = copyGame(game);

  if (next.stock.length === 0) {
    if (next.waste.length === 0) return game;
    next.stock = next.waste.reverse().map((card) => ({ ...card, faceUp: false }));
    next.waste = [];
    next.redeals += 1;
    next.moves += 1;
    next.started = true;
    return next;
  }

  const amount = Math.min(forceOne ? 1 : next.drawCount, next.stock.length);
  for (let i = 0; i < amount; i += 1) {
    const card = next.stock.pop();
    if (card) next.waste.push({ ...card, faceUp: true });
  }
  next.moves += 1;
  next.started = true;
  return next;
}

export function getCardsAt(game: GameState, location: CardLocation): Card[] {
  if (location.zone === "waste") {
    const card = game.waste.at(-1);
    return card ? [card] : [];
  }
  if (location.zone === "foundation") {
    const pile = game.foundations[location.pile];
    const card = pile?.at(-1);
    return card ? [card] : [];
  }
  const pile = game.tableau[location.pile];
  if (!pile || location.index < 0 || location.index >= pile.length) return [];
  const cards = pile.slice(location.index);
  if (!cards.length || cards.some((card) => !card.faceUp)) return [];
  for (let i = 0; i < cards.length - 1; i += 1) {
    if (cards[i].rank !== cards[i + 1].rank + 1) return [];
    if (isRed(cards[i].suit) === isRed(cards[i + 1].suit)) return [];
  }
  return cards;
}

export function canMove(game: GameState, from: CardLocation, to: DropTarget): boolean {
  if (game.won) return false;
  const cards = getCardsAt(game, from);
  if (!cards.length) return false;
  if (from.zone === to.zone && from.pile === to.pile) return false;
  const card = cards[0];

  if (to.zone === "foundation") {
    if (cards.length !== 1) return false;
    const foundation = game.foundations[to.pile];
    if (!foundation || SUITS[to.pile] !== card.suit) return false;
    return card.rank === foundation.length + 1;
  }

  if (from.zone === "tableau" && from.pile === to.pile) return false;
  const destination = game.tableau[to.pile];
  if (!destination) return false;
  const top = destination.at(-1);
  if (!top) return card.rank === 13;
  return top.faceUp && top.rank === card.rank + 1 && isRed(top.suit) !== isRed(card.suit);
}

export function moveCards(game: GameState, from: CardLocation, to: DropTarget): GameState {
  if (!canMove(game, from, to)) return game;
  const moving = getCardsAt(game, from);
  const next = copyGame(game);

  if (from.zone === "waste") {
    next.waste.pop();
  } else if (from.zone === "foundation") {
    next.foundations[from.pile].pop();
  } else {
    next.tableau[from.pile].splice(from.index, moving.length);
  }

  if (to.zone === "foundation") {
    next.foundations[to.pile].push(...moving.map((card) => ({ ...card, faceUp: true })));
    next.score += 10;
  } else {
    next.tableau[to.pile].push(...moving.map((card) => ({ ...card, faceUp: true })));
    if (from.zone === "waste") next.score += 5;
    if (from.zone === "foundation") next.score = Math.max(0, next.score - 15);
  }

  if (from.zone === "tableau") {
    const revealed = next.tableau[from.pile].at(-1);
    if (revealed && !revealed.faceUp) {
      revealed.faceUp = true;
      next.score += 5;
    }
  }

  next.moves += 1;
  next.started = true;
  next.won = next.foundations.every((pile) => pile.length === 13);
  return next;
}

export function sendToFoundation(game: GameState, from: CardLocation): GameState {
  const cards = getCardsAt(game, from);
  if (cards.length !== 1) return game;
  const pile = SUITS.indexOf(cards[0].suit);
  return moveCards(game, from, { zone: "foundation", pile });
}

export function canAutoFinish(game: GameState) {
  return !game.won && game.tableau.every((pile) => pile.every((card) => card.faceUp));
}

export function findHint(game: GameState): MoveHint | null {
  if (game.won) return null;
  const sources: CardLocation[] = [];
  if (game.waste.length) sources.push({ zone: "waste" });
  game.tableau.forEach((pile, pileIndex) => {
    if (pile.length && pile.at(-1)?.faceUp) {
      sources.push({ zone: "tableau", pile: pileIndex, index: pile.length - 1 });
    }
  });

  for (const from of sources) {
    const card = getCardsAt(game, from)[0];
    if (!card) continue;
    const to = { zone: "foundation" as const, pile: SUITS.indexOf(card.suit) };
    if (canMove(game, from, to)) {
      return { type: "move", from, to, message: `${cardName(card)} mehet az alapozóba.` };
    }
  }

  const revealing: Array<{ from: CardLocation; to: DropTarget; card: Card }> = [];
  const regular: Array<{ from: CardLocation; to: DropTarget; card: Card }> = [];
  game.tableau.forEach((pile, pileIndex) => {
    pile.forEach((card, cardIndex) => {
      if (!card.faceUp) return;
      const from: CardLocation = { zone: "tableau", pile: pileIndex, index: cardIndex };
      if (!getCardsAt(game, from).length) return;
      game.tableau.forEach((_, targetIndex) => {
        const to: DropTarget = { zone: "tableau", pile: targetIndex };
        if (!canMove(game, from, to)) return;
        if (cardIndex === 0 && game.tableau[targetIndex].length === 0) return;
        const entry = { from, to, card };
        if (cardIndex > 0 && !pile[cardIndex - 1].faceUp) revealing.push(entry);
        else regular.push(entry);
      });
    });
  });

  const uncovering = revealing[0] ?? regular[0];
  if (uncovering) {
    return {
      type: "move",
      from: uncovering.from,
      to: uncovering.to,
      message: `Mozgasd ide: ${cardName(uncovering.card)}.`,
    };
  }

  if (game.waste.length) {
    const from: CardLocation = { zone: "waste" };
    const card = getCardsAt(game, from)[0];
    for (let pile = 0; pile < 7; pile += 1) {
      const to: DropTarget = { zone: "tableau", pile };
      if (canMove(game, from, to)) {
        return { type: "move", from, to, message: `${cardName(card)} a ${pile + 1}. oszlopba kerülhet.` };
      }
    }
  }

  if (game.stock.length || game.waste.length) {
    return {
      type: "draw",
      message: game.stock.length ? "Húzz a talonból." : "Fordítsd vissza a kilapozott paklit.",
    };
  }

  return null;
}

export function nextAutoAction(game: GameState): MoveHint | null {
  const foundationMove = findHint(game);
  if (foundationMove?.type === "move" && foundationMove.to.zone === "foundation") return foundationMove;

  if (game.waste.length) {
    const from: CardLocation = { zone: "waste" };
    for (let pile = 0; pile < 7; pile += 1) {
      const to: DropTarget = { zone: "tableau", pile };
      if (canMove(game, from, to)) return { type: "move", from, to, message: "Automata rendezés" };
    }
  }
  if (game.stock.length || game.waste.length) return { type: "draw", message: "Automata lapozás" };
  return null;
}
