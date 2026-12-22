import { useCallback, useEffect, useRef, useState } from "react";
import type { DragEvent } from "react";
import {
  BookOpen,
  CalendarDays,
  Check,
  ChevronRight,
  Clock3,
  Cog,
  Hand,
  Layers3,
  Lightbulb,
  MousePointer2,
  Palette,
  Play,
  Plus,
  RotateCcw,
  Shuffle,
  Sparkles,
  Trophy,
  Undo2,
  Volume2,
  VolumeX,
  WandSparkles,
} from "lucide-react";
import Modal from "./components/Modal";
import CardDesignGallery from "./components/CardDesignGallery";
import PlayingCard, { SuitIcon } from "./components/PlayingCard";
import { CARD_THEMES, DEFAULT_CARD_THEME, isCardThemeId } from "./game/cardThemes";
import type { CardThemeId } from "./game/cardThemes";
import {
  SUITS,
  canAutoFinish,
  canMove,
  createGame,
  drawFromStock,
  findHint,
  getCardsAt,
  moveCards,
  nextAutoAction,
  sendToFoundation,
} from "./game/solitaire";
import type {
  CardLocation,
  DrawCount,
  DropTarget,
  GameState,
  MoveHint,
} from "./game/solitaire";

const STORAGE_KEY = "chronos-clockwork-solitaire-v1";
const CARD_GALLERY_SEEN_KEY = "chronos-card-gallery-seen-v1";

type ModalName = "rules" | "new" | "win" | "cards" | null;
type SoundName = "select" | "move" | "draw" | "undo" | "win";

interface Stats {
  played: number;
  wins: number;
  bestTime: number | null;
  bestScore: number;
}

interface SavedGame {
  game: GameState;
  elapsed: number;
  stats: Stats;
  soundOn: boolean;
  cardTheme?: CardThemeId;
}

const emptyStats: Stats = { played: 0, wins: 0, bestTime: null, bestScore: 0 };

function loadSaved(): SavedGame | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as SavedGame;
    const game = saved.game;
    if (!game || game.version !== 1 || !Array.isArray(game.tableau) || game.tableau.length !== 7) return null;
    const cardCount = game.stock.length + game.waste.length
      + game.foundations.reduce((sum, pile) => sum + pile.length, 0)
      + game.tableau.reduce((sum, pile) => sum + pile.length, 0);
    if (cardCount !== 52) return null;
    return {
      ...saved,
      cardTheme: isCardThemeId(saved.cardTheme) ? saved.cardTheme : DEFAULT_CARD_THEME,
      stats: { ...emptyStats, ...saved.stats },
    };
  } catch {
    return null;
  }
}

function initialModal(): ModalName {
  try {
    return sessionStorage.getItem(CARD_GALLERY_SEEN_KEY) === "true" ? null : "cards";
  } catch {
    return "cards";
  }
}

function rememberCardGallery() {
  try {
    sessionStorage.setItem(CARD_GALLERY_SEEN_KEY, "true");
  } catch {
    // The gallery still works if session storage is unavailable.
  }
}

function randomSeed() {
  return `C-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function localDateKey() {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function formatTime(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours) return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function sameLocation(a: CardLocation | null, b: CardLocation) {
  if (!a || a.zone !== b.zone) return false;
  if (b.zone === "waste") return true;
  if (b.zone === "foundation") return a.zone === "foundation" && a.pile === b.pile;
  return a.zone === "tableau" && a.pile === b.pile && a.index === b.index;
}

function sameTarget(a: DropTarget | null, b: DropTarget) {
  return !!a && a.zone === b.zone && a.pile === b.pile;
}

export default function App() {
  const [saved] = useState(loadSaved);
  const [game, setGame] = useState<GameState>(() => saved?.game ?? createGame(1, randomSeed()));
  const gameRef = useRef(game);
  const [history, setHistory] = useState<GameState[]>([]);
  const [elapsed, setElapsed] = useState(saved?.elapsed ?? 0);
  const [stats, setStats] = useState<Stats>(() => saved?.stats ?? { ...emptyStats, played: 1 });
  const [soundOn, setSoundOn] = useState(saved?.soundOn ?? true);
  const soundRef = useRef(soundOn);
  soundRef.current = soundOn;
  const audioRef = useRef<AudioContext | null>(null);

  const [selected, setSelected] = useState<CardLocation | null>(null);
  const [hint, setHint] = useState<MoveHint | null>(null);
  const [dropTarget, setDropTarget] = useState<DropTarget | null>(null);
  const draggedRef = useRef<CardLocation | null>(null);
  const [modal, setModal] = useState<ModalName>(initialModal);
  const [cardTheme, setCardTheme] = useState<CardThemeId>(() => saved?.cardTheme ?? DEFAULT_CARD_THEME);
  const [autoPlaying, setAutoPlaying] = useState(false);
  const autoSteps = useRef(0);
  const autoCycleSignature = useRef("");
  const [toast, setToast] = useState<{ text: string; tone: "info" | "error" | "success" } | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  const hintTimer = useRef<number | undefined>(undefined);

  const [pendingDraw, setPendingDraw] = useState<DrawCount>(game.drawCount);
  const [dealMode, setDealMode] = useState<"random" | "daily">("random");

  const showToast = useCallback((text: string, tone: "info" | "error" | "success" = "info") => {
    window.clearTimeout(toastTimer.current);
    setToast({ text, tone });
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const playSound = useCallback((kind: SoundName) => {
    if (!soundRef.current) return;
    try {
      const context = audioRef.current ?? new AudioContext();
      audioRef.current = context;
      if (context.state === "suspended") void context.resume();
      const now = context.currentTime;
      const notes = kind === "win" ? [261.6, 329.6, 392, 523.2] : [kind === "undo" ? 130 : kind === "draw" ? 180 : 220];
      notes.forEach((frequency, index) => {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const start = now + index * (kind === "win" ? 0.11 : 0);
        oscillator.type = kind === "win" ? "sine" : "triangle";
        oscillator.frequency.setValueAtTime(frequency, start);
        if (kind === "move") oscillator.frequency.exponentialRampToValueAtTime(150, start + 0.055);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(kind === "select" ? 0.018 : 0.035, start + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + (kind === "win" ? 0.4 : 0.075));
        oscillator.connect(gain).connect(context.destination);
        oscillator.start(start);
        oscillator.stop(start + (kind === "win" ? 0.42 : 0.08));
      });
    } catch {
      // Audio is an optional enhancement; gameplay stays fully functional without it.
    }
  }, []);

  const commit = useCallback((operation: (current: GameState) => GameState, sound: SoundName = "move") => {
    const previous = gameRef.current;
    const next = operation(previous);
    if (next === previous) return false;
    setHistory((items) => [...items.slice(-99), previous]);
    gameRef.current = next;
    setGame(next);
    setSelected(null);
    setHint(null);
    setDropTarget(null);
    if (next.won && !previous.won) {
      setAutoPlaying(false);
      setModal("win");
      playSound("win");
    } else {
      playSound(sound);
    }
    return true;
  }, [playSound]);

  const attemptMove = useCallback((from: CardLocation, to: DropTarget) => {
    if (!canMove(gameRef.current, from, to)) {
      showToast("Ez a lap nem illeszkedik ide. Figyelj a színre és a sorrendre.", "error");
      playSound("undo");
      return false;
    }
    return commit((current) => moveCards(current, from, to));
  }, [commit, playSound, showToast]);

  const handleDraw = useCallback(() => {
    if (autoPlaying || gameRef.current.won) return;
    if (!gameRef.current.stock.length && !gameRef.current.waste.length) {
      showToast("A talon most üres.", "info");
      return;
    }
    commit((current) => drawFromStock(current), "draw");
  }, [autoPlaying, commit, showToast]);

  const handleUndo = useCallback(() => {
    if (!history.length || autoPlaying) return;
    const wasRecorded = gameRef.current.winRecorded;
    const previous = { ...history[history.length - 1], winRecorded: wasRecorded };
    gameRef.current = previous;
    setGame(previous);
    setHistory((items) => items.slice(0, -1));
    setSelected(null);
    setHint(null);
    setAutoPlaying(false);
    playSound("undo");
    showToast("Az utolsó művelet visszavonva.");
  }, [autoPlaying, history, playSound, showToast]);

  const handleHint = useCallback(() => {
    if (autoPlaying) return;
    const nextHint = findHint(gameRef.current);
    if (!nextHint) {
      showToast("Nincs több közvetlen lépés. Próbálj visszavonni vagy új osztást kérni.", "info");
      return;
    }
    window.clearTimeout(hintTimer.current);
    setHint(nextHint);
    setSelected(null);
    showToast(nextHint.message, "info");
    hintTimer.current = window.setTimeout(() => setHint(null), 4200);
  }, [autoPlaying, showToast]);

  const handleAuto = useCallback(() => {
    if (!canAutoFinish(gameRef.current)) {
      showToast("Az automata akkor indul, amikor minden oszloplap felfedett.", "info");
      return;
    }
    autoSteps.current = 0;
    autoCycleSignature.current = "";
    setSelected(null);
    setHint(null);
    setAutoPlaying(true);
    showToast("A rendezőautomata elindult.", "success");
  }, [showToast]);

  useEffect(() => {
    if (!autoPlaying) return;
    const timer = window.setTimeout(() => {
      const current = gameRef.current;
      if (current.won || autoSteps.current > 400) {
        setAutoPlaying(false);
        return;
      }
      const action = nextAutoAction(current);
      if (!action) {
        setAutoPlaying(false);
        showToast("Az automata megállt; egy lapot kézzel kell áthelyezned.", "info");
        return;
      }
      if (action.type === "draw" && current.stock.length === 0) {
        const signature = `${current.waste.length}:${current.foundations.reduce((sum, pile) => sum + pile.length, 0)}`;
        if (signature === autoCycleSignature.current) {
          setAutoPlaying(false);
          showToast("Az automata nem talál új előrehaladást; vedd kézbe az utolsó lépéseket.", "info");
          return;
        }
        autoCycleSignature.current = signature;
      }
      autoSteps.current += 1;
      if (action.type === "draw") commit((state) => drawFromStock(state, true), "draw");
      else commit((state) => moveCards(state, action.from, action.to), "move");
    }, 145);
    return () => window.clearTimeout(timer);
  }, [autoPlaying, game, commit, showToast]);

  useEffect(() => {
    if (!game.started || game.won || modal) return;
    const timer = window.setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [game.started, game.won, modal]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ game, elapsed, stats, soundOn, cardTheme }));
    } catch {
      // Storage may be unavailable in private browsing; the current session still works.
    }
  }, [game, elapsed, stats, soundOn, cardTheme]);

  useEffect(() => {
    if (!game.won || game.winRecorded) return;
    setStats((current) => ({
      played: current.played,
      wins: current.wins + 1,
      bestTime: current.bestTime === null ? elapsed : Math.min(current.bestTime, elapsed),
      bestScore: Math.max(current.bestScore, game.score),
    }));
    const recorded = { ...gameRef.current, winRecorded: true };
    gameRef.current = recorded;
    setGame(recorded);
    setAutoPlaying(false);
  }, [game.won, game.winRecorded, game.score, elapsed]);

  const closeCardGallery = () => {
    rememberCardGallery();
    setModal(null);
  };

  const chooseCardTheme = (theme: CardThemeId) => {
    setCardTheme(theme);
    rememberCardGallery();
    setModal(null);
    const name = CARD_THEMES.find((item) => item.id === theme)?.name ?? "A pakli";
    showToast(`${name} pakli kiválasztva.`, "success");
  };

  const openNewGame = useCallback(() => {
    setPendingDraw(gameRef.current.drawCount);
    setDealMode("random");
    setAutoPlaying(false);
    setModal("new");
  }, []);

  const startNewGame = () => {
    const daily = dealMode === "daily";
    const seed = daily ? `CHRONOS-DAILY-${localDateKey()}` : randomSeed();
    const next = createGame(pendingDraw, seed, daily);
    gameRef.current = next;
    setGame(next);
    setHistory([]);
    setElapsed(0);
    setSelected(null);
    setHint(null);
    setAutoPlaying(false);
    setStats((current) => ({ ...current, played: current.played + 1 }));
    setModal(null);
    playSound("draw");
    showToast(daily ? "A mai osztás készen áll. Minden alkalommal ugyanaz a szerkezet." : "Új szerkezet felállítva. Sok szerencsét!", "success");
  };

  const changeDrawCount = (drawCount: DrawCount) => {
    if (drawCount === gameRef.current.drawCount) return;
    const next = { ...gameRef.current, drawCount };
    gameRef.current = next;
    setGame(next);
    setPendingDraw(drawCount);
    showToast(drawCount === 1 ? "Egylapos húzás beállítva." : "Hármas húzás beállítva.");
  };

  const handleCardClick = (location: CardLocation) => {
    if (autoPlaying || game.won) return;
    if (selected) {
      if (sameLocation(selected, location)) {
        setSelected(null);
        return;
      }
      if (location.zone !== "waste") {
        const target: DropTarget = location.zone === "tableau"
          ? { zone: "tableau", pile: location.pile }
          : { zone: "foundation", pile: location.pile };
        if (canMove(game, selected, target)) {
          attemptMove(selected, target);
          return;
        }
      }
    }
    if (getCardsAt(game, location).length) {
      setSelected(location);
      setHint(null);
      playSound("select");
    } else {
      setSelected(null);
    }
  };

  const handleDoubleClick = (location: CardLocation) => {
    if (autoPlaying || game.won) return;
    const next = sendToFoundation(gameRef.current, location);
    if (next === gameRef.current) {
      showToast("Ez a lap még nem mehet az alapozóba.", "info");
      return;
    }
    commit((current) => sendToFoundation(current, location));
  };

  const handleTargetClick = (target: DropTarget) => {
    if (!selected || autoPlaying) return;
    attemptMove(selected, target);
  };

  const handleDragStart = (event: DragEvent<HTMLButtonElement>, location: CardLocation) => {
    if (autoPlaying || !getCardsAt(game, location).length) {
      event.preventDefault();
      return;
    }
    draggedRef.current = location;
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", JSON.stringify(location));
    setSelected(location);
  };

  const handleDragOver = (event: DragEvent<HTMLElement>, target: DropTarget) => {
    if (draggedRef.current && canMove(game, draggedRef.current, target)) {
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
      setDropTarget(target);
    }
  };

  const handleDrop = (event: DragEvent<HTMLElement>, target: DropTarget) => {
    event.preventDefault();
    const from = draggedRef.current;
    draggedRef.current = null;
    setDropTarget(null);
    if (from) attemptMove(from, target);
  };

  const handleDragEnd = () => {
    draggedRef.current = null;
    setDropTarget(null);
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (modal) {
          if (modal === "cards") rememberCardGallery();
          setModal(null);
        } else setSelected(null);
        return;
      }
      if (modal || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === " ") {
        event.preventDefault();
        handleDraw();
      } else if (event.key.toLowerCase() === "u") handleUndo();
      else if (event.key.toLowerCase() === "h") handleHint();
      else if (event.key.toLowerCase() === "a") handleAuto();
      else if (event.key.toLowerCase() === "n") openNewGame();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleAuto, handleDraw, handleHint, handleUndo, modal, openNewGame]);

  useEffect(() => () => {
    window.clearTimeout(toastTimer.current);
    window.clearTimeout(hintTimer.current);
  }, []);

  const hintSource = (location: CardLocation) => hint?.type === "move" && sameLocation(hint.from, location);
  const targetClass = (target: DropTarget) => `${sameTarget(dropTarget, target) ? "valid-drop" : ""} ${hint?.type === "move" && sameTarget(hint.to, target) ? "hint-target" : ""}`;
  const dragHandlers = (target: DropTarget) => ({
    onDragOver: (event: DragEvent<HTMLElement>) => handleDragOver(event, target),
    onDrop: (event: DragEvent<HTMLElement>) => handleDrop(event, target),
    onDragLeave: () => setDropTarget(null),
  });

  const dailyLabel = new Intl.DateTimeFormat("hu-HU", { month: "short", day: "numeric" }).format(new Date());
  const allRevealed = canAutoFinish(game);

  return (
    <div className={`game-shell ${autoPlaying ? "auto-running" : ""}`}>
      <div className="ambient-light" aria-hidden="true" />
      <header className="topbar">
        <div className="brand">
          <div className="brand-emblem" aria-hidden="true"><Cog /><span>C</span></div>
          <div>
            <p className="brand-overline">CHRONOS & TÁRSAI</p>
            <h1>AZ IDŐMŰVES</h1>
            <p className="brand-subtitle">MECHANIKUS PASZIÁNSZ <span>•</span> 1888</p>
          </div>
        </div>

        <div className="instrument-cluster" aria-label="Játékállás">
          <div className="instrument">
            <Clock3 size={14} />
            <div><span>ELTELT IDŐ</span><strong>{formatTime(elapsed)}</strong></div>
          </div>
          <div className="instrument">
            <Cog size={14} />
            <div><span>LÉPÉSEK</span><strong>{String(game.moves).padStart(3, "0")}</strong></div>
          </div>
          <div className="instrument score-instrument">
            <Sparkles size={14} />
            <div><span>PONTSZÁM</span><strong>{String(game.score).padStart(4, "0")}</strong></div>
          </div>
        </div>

        <nav className="header-actions" aria-label="Játékmenü">
          <button className="icon-button brass-button" type="button" onClick={() => setSoundOn((value) => !value)} aria-label={soundOn ? "Hang kikapcsolása" : "Hang bekapcsolása"} title={soundOn ? "Hang kikapcsolása" : "Hang bekapcsolása"}>
            {soundOn ? <Volume2 size={19} /> : <VolumeX size={19} />}
          </button>
          <button className="icon-button brass-button rules-button cards-button" type="button" onClick={() => setModal("cards")} aria-label="Kártyadesignok kiválasztása" title="Kártyadesignok kiválasztása">
            <Palette size={19} /><span>Kártyák</span>
          </button>
          <button className="icon-button brass-button rules-button" type="button" onClick={() => setModal("rules")} aria-label="Játékszabályok" title="Játékszabályok">
            <BookOpen size={19} /><span>Szabályok</span>
          </button>
          <button className="primary-button new-game-top" type="button" onClick={openNewGame}>
            <Plus size={18} /><span>Új osztás</span>
          </button>
        </nav>
      </header>

      <main className="game-main">
        <section className="game-console" aria-label="Pasziánsz játéktábla">
          <div className="console-topline">
            <div className="deal-plate">
              <span className={`status-lamp ${game.started ? "active" : ""}`} />
              <div>
                <span>{game.daily ? "NAPI SZERKEZET" : "AKTÍV OSZTÁS"}</span>
                <strong>{game.daily ? dailyLabel : `#${game.seed.slice(-6).toUpperCase()}`}</strong>
              </div>
            </div>

            <div className="draw-selector" aria-label="Húzás módja">
              <span className="control-label">TALON HÚZÁSA</span>
              <div className="segmented-control">
                <button type="button" className={game.drawCount === 1 ? "active" : ""} onClick={() => changeDrawCount(1)} disabled={autoPlaying}>1 LAP</button>
                <button type="button" className={game.drawCount === 3 ? "active" : ""} onClick={() => changeDrawCount(3)} disabled={autoPlaying}>3 LAP</button>
              </div>
            </div>

            <div className="game-controls">
              <button type="button" className="control-button" onClick={handleUndo} disabled={!history.length || autoPlaying} title="Visszavonás (U)">
                <Undo2 size={17} /><span>Visszavonás</span><kbd>U</kbd>
              </button>
              <button type="button" className="control-button" onClick={handleHint} disabled={autoPlaying || game.won} title="Tipp (H)">
                <Lightbulb size={17} /><span>Tipp</span><kbd>H</kbd>
              </button>
              <button type="button" className={`control-button auto-button ${allRevealed ? "ready" : ""}`} onClick={handleAuto} disabled={autoPlaying || game.won} title="Automatikus befejezés (A)">
                <WandSparkles size={17} /><span>{autoPlaying ? "Rendezés…" : "Automata"}</span><kbd>A</kbd>
              </button>
            </div>
          </div>

          <div className="board-wrap">
            <div className="corner-ornament ornament-tl" aria-hidden="true" /><div className="corner-ornament ornament-tr" aria-hidden="true" />
            <div className="board" style={{ pointerEvents: autoPlaying ? "none" : undefined }}>
              <div className="top-piles">
                <div className="pile-with-label">
                  <div className={`pile-slot stock-slot ${hint?.type === "draw" ? "hint-target" : ""}`}>
                    {game.stock.length ? (
                      <>
                        <span className="stock-underlay underlay-two" /><span className="stock-underlay underlay-one" />
                        <PlayingCard card={{ ...game.stock.at(-1)!, faceUp: false }} theme={cardTheme} onClick={handleDraw} />
                        <span className="stock-count">{game.stock.length}</span>
                      </>
                    ) : (
                      <button type="button" className="empty-pile stock-empty" onClick={handleDraw} aria-label="Talon visszafordítása" disabled={!game.waste.length}>
                        <RotateCcw size={27} /><span>{game.waste.length ? "ÚJRA" : "ÜRES"}</span>
                      </button>
                    )}
                  </div>
                  <span className="pile-label">TALON <i>·</i> {game.stock.length}</span>
                </div>

                <div className="pile-with-label waste-column">
                  <div className="pile-slot waste-slot">
                    {!game.waste.length && <div className="empty-pile"><Layers3 size={25} /><span>KILAPOZVA</span></div>}
                    {game.waste.slice(-3).map((card, index, visible) => {
                      const isTop = index === visible.length - 1;
                      const location: CardLocation = { zone: "waste" };
                      return (
                        <PlayingCard
                          key={card.id}
                          card={card}
                          theme={cardTheme}
                          className="waste-card"
                          style={{ left: `calc(${index} * var(--waste-shift))`, zIndex: index + 1 }}
                          selected={isTop && sameLocation(selected, location)}
                          hinted={isTop && hintSource(location)}
                          disabled={!isTop}
                          draggable={isTop}
                          onClick={isTop ? () => handleCardClick(location) : undefined}
                          onDoubleClick={isTop ? () => handleDoubleClick(location) : undefined}
                          onDragStart={isTop ? (event) => handleDragStart(event, location) : undefined}
                          onDragEnd={handleDragEnd}
                        />
                      );
                    })}
                  </div>
                  <span className="pile-label">KILAPOZVA <i>·</i> {game.waste.length}</span>
                </div>

                <div className="foundation-caption" aria-hidden="true"><span>ALAPOZÓ SZEKRÉNYEK</span><i /></div>

                {game.foundations.map((pile, pileIndex) => {
                  const target: DropTarget = { zone: "foundation", pile: pileIndex };
                  const location: CardLocation = { zone: "foundation", pile: pileIndex };
                  const card = pile.at(-1);
                  return (
                    <div className="pile-with-label foundation-column" key={SUITS[pileIndex]}>
                      <div className={`pile-slot foundation-slot ${targetClass(target)}`} {...dragHandlers(target)}>
                        {!card ? (
                          <button type="button" className={`empty-pile foundation-empty ${SUITS[pileIndex] === "hearts" || SUITS[pileIndex] === "diamonds" ? "red-watermark" : ""}`} onClick={() => handleTargetClick(target)} aria-label={`${SUITS[pileIndex]} alapozó`}>
                            <SuitIcon suit={SUITS[pileIndex]} className="foundation-watermark" /><span>A</span>
                          </button>
                        ) : (
                          <PlayingCard
                            card={card}
                            theme={cardTheme}
                            selected={sameLocation(selected, location)}
                            hinted={hintSource(location)}
                            draggable
                            onClick={() => handleCardClick(location)}
                            onDoubleClick={() => setSelected(null)}
                            onDragStart={(event) => handleDragStart(event, location)}
                            onDragEnd={handleDragEnd}
                          />
                        )}
                      </div>
                      <span className="pile-label">{pile.length}/13</span>
                    </div>
                  );
                })}
              </div>

              <div className="tableau" aria-label="Hét játékoszlop">
                {game.tableau.map((pile, pileIndex) => {
                  const target: DropTarget = { zone: "tableau", pile: pileIndex };
                  const faceDownBefore = (index: number) => pile.slice(0, index).filter((card) => !card.faceUp).length;
                  const faceUpBefore = (index: number) => pile.slice(0, index).filter((card) => card.faceUp).length;
                  const downCount = pile.filter((card) => !card.faceUp).length;
                  const upCount = Math.max(0, pile.filter((card) => card.faceUp).length - 1);
                  return (
                    <div
                      className={`tableau-pile ${targetClass(target)}`}
                      key={pileIndex}
                      style={{ height: `calc(var(--card-h) + ${downCount} * var(--down-step) + ${upCount} * var(--up-step))` }}
                      {...dragHandlers(target)}
                    >
                      <button type="button" className="empty-pile tableau-empty" onClick={() => handleTargetClick(target)} disabled={!selected || pile.length > 0} aria-label={`${pileIndex + 1}. üres oszlop`}>
                        <span>K</span><i>CSAK KIRÁLY</i>
                      </button>
                      {pile.map((card, cardIndex) => {
                        const location: CardLocation = { zone: "tableau", pile: pileIndex, index: cardIndex };
                        return (
                          <PlayingCard
                            key={card.id}
                            card={card}
                            theme={cardTheme}
                            className="tableau-card"
                            style={{ top: `calc(${faceDownBefore(cardIndex)} * var(--down-step) + ${faceUpBefore(cardIndex)} * var(--up-step))`, zIndex: cardIndex + 1 }}
                            selected={sameLocation(selected, location)}
                            hinted={hintSource(location)}
                            draggable={card.faceUp}
                            disabled={!card.faceUp}
                            onClick={card.faceUp ? () => handleCardClick(location) : undefined}
                            onDoubleClick={card.faceUp ? () => handleDoubleClick(location) : undefined}
                            onDragStart={card.faceUp ? (event) => handleDragStart(event, location) : undefined}
                            onDragEnd={handleDragEnd}
                          />
                        );
                      })}
                      <span className="column-number" aria-hidden="true">{String(pileIndex + 1).padStart(2, "0")}</span>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="corner-ornament ornament-bl" aria-hidden="true" /><div className="corner-ornament ornament-br" aria-hidden="true" />
          </div>

          <div className="console-statusbar">
            <div className="mechanism-status">
              <span className={`status-lamp ${autoPlaying || allRevealed || game.won ? "active" : ""}`} />
              <span>{game.won ? "A szerkezet tökéletesen jár" : autoPlaying ? "A fogaskerekek rendeznek…" : allRevealed ? "Minden lap felfedve · az automata készen áll" : "Szerkezet üzemkész"}</span>
            </div>
            <p><MousePointer2 size={13} /> Kattints egy lapra, majd a célra <i>•</i> Dupla kattintás: alapozóba <i>•</i> Húzással is mozgatható</p>
            <span className="redeal-count">KÖR: {game.redeals + 1}</span>
          </div>
        </section>

        <footer className="page-footer">
          <span>CHRONOS & TÁRSAI <i>•</i> FINOMMECHANIKAI MŰHELY</span>
          <div>
            <span><Trophy size={13} /> {stats.wins} NYERT JÁTÉK</span>
            <span>LEGBOBB IDŐ: {stats.bestTime === null ? "—" : formatTime(stats.bestTime)}</span>
            <span>REKORD: {stats.bestScore || "—"} PONT</span>
          </div>
        </footer>
      </main>

      {toast && (
        <div className={`game-toast ${toast.tone}`} role="status">
          {toast.tone === "error" ? <Cog size={17} /> : toast.tone === "success" ? <Check size={17} /> : <Lightbulb size={17} />}
          <span>{toast.text}</span>
        </div>
      )}

      {modal === "cards" && (
        <CardDesignGallery activeTheme={cardTheme} onChoose={chooseCardTheme} onClose={closeCardGallery} />
      )}

      {modal === "rules" && (
        <Modal title="A szerkezet működése" eyebrow="HASZNÁLATI UTASÍTÁS · 01" onClose={() => setModal(null)} className="rules-modal">
          <p className="modal-intro">A cél mind az 52 lap az alapozó szekrényekbe rendezése, színenként ásztól királyig.</p>
          <div className="rule-grid">
            <article><span className="rule-number">I.</span><div><h3>A hét oszlop</h3><p>Rakj csökkenő sorrendben, váltakozó piros és sötét színnel. Felfedett, szabályos sorozatot együtt is mozgathatsz.</p></div></article>
            <article><span className="rule-number">II.</span><div><h3>Az alapozók</h3><p>Minden színt ászsal kezdj, majd kettestől királyig építsd. Dupla kattintással egy lap azonnal a helyére kerül.</p></div></article>
            <article><span className="rule-number">III.</span><div><h3>Talon és királyok</h3><p>Kattints a talonra egy vagy három lapért. Üres oszlopba kizárólag király, illetve királlyal kezdődő sorozat kerülhet.</p></div></article>
          </div>
          <div className="controls-guide">
            <h3>KEZELŐSZERVEK</h3>
            <div><span><Hand size={16} /> Húzd a lapot a célra</span><span><MousePointer2 size={16} /> Vagy kattints: lap → cél</span></div>
            <div className="shortcut-row"><span><kbd>Space</kbd> Húzás</span><span><kbd>U</kbd> Visszavonás</span><span><kbd>H</kbd> Tipp</span><span><kbd>A</kbd> Automata</span><span><kbd>N</kbd> Új osztás</span></div>
          </div>
          <button type="button" className="primary-button modal-primary" onClick={() => setModal(null)}>ÉRTEM, INDUL A SZERKEZET <ChevronRight size={17} /></button>
        </Modal>
      )}

      {modal === "new" && (
        <Modal title="Új szerkezet felállítása" eyebrow="OSZTÁSKEZELŐ · 02" onClose={() => setModal(null)} className="new-game-modal">
          {game.started && !game.won && <p className="new-game-warning"><Cog size={16} /> Az aktuális osztás elvész, de a korábbi eredményeid megmaradnak.</p>}
          <div className="option-section">
            <label>A TALON MŰKÖDÉSE</label>
            <div className="option-cards two-options">
              <button type="button" className={pendingDraw === 1 ? "selected" : ""} onClick={() => setPendingDraw(1)}>
                <span className="option-icon"><Layers3 /></span><span><strong>Egylapos húzás</strong><small>Rugalmas, könnyebb tempó</small></span>{pendingDraw === 1 && <Check className="option-check" size={17} />}
              </button>
              <button type="button" className={pendingDraw === 3 ? "selected" : ""} onClick={() => setPendingDraw(3)}>
                <span className="option-icon stacked"><Layers3 /></span><span><strong>Hármas húzás</strong><small>Klasszikus, nagyobb kihívás</small></span>{pendingDraw === 3 && <Check className="option-check" size={17} />}
              </button>
            </div>
          </div>
          <div className="option-section">
            <label>AZ OSZTÁS TÍPUSA</label>
            <div className="option-cards two-options">
              <button type="button" className={dealMode === "random" ? "selected" : ""} onClick={() => setDealMode("random")}>
                <span className="option-icon"><Shuffle /></span><span><strong>Véletlen osztás</strong><small>Minden alkalommal új pakli</small></span>{dealMode === "random" && <Check className="option-check" size={17} />}
              </button>
              <button type="button" className={dealMode === "daily" ? "selected" : ""} onClick={() => setDealMode("daily")}>
                <span className="option-icon"><CalendarDays /></span><span><strong>Napi szerkezet</strong><small>{dailyLabel} · mindig ugyanaz</small></span>{dealMode === "daily" && <Check className="option-check" size={17} />}
              </button>
            </div>
          </div>
          <button type="button" className="primary-button modal-primary" onClick={startNewGame}><Play size={17} fill="currentColor" /> SZERKEZET INDÍTÁSA</button>
        </Modal>
      )}

      {modal === "win" && (
        <Modal title="A szerkezet jár!" eyebrow="TÖKÉLETES MECHANIKA" onClose={() => setModal(null)} className="win-modal">
          <div className="win-gears" aria-hidden="true">{Array.from({ length: 7 }, (_, i) => <Cog key={i} style={{ animationDelay: `${i * -0.7}s` }} />)}</div>
          <div className="trophy-emblem"><Trophy size={38} /><span /></div>
          <p className="win-copy">Mind a négy alapozó a helyére került.<br />Az Időműves műhelye ünnepli a pontosságodat.</p>
          <div className="win-stats">
            <div><span>IDŐ</span><strong>{formatTime(elapsed)}</strong></div>
            <div><span>LÉPÉS</span><strong>{game.moves}</strong></div>
            <div><span>PONT</span><strong>{game.score}</strong></div>
          </div>
          <p className="win-record"><Sparkles size={14} /> Nyert játékok: {stats.wins} · Rekord: {stats.bestScore} pont</p>
          <button type="button" className="primary-button modal-primary" onClick={() => { setModal(null); openNewGame(); }}><Plus size={17} /> ÚJ OSZTÁS KÉRESE</button>
          <button type="button" className="text-button" onClick={() => setModal(null)}>A kész tábla megtekintése</button>
        </Modal>
      )}
    </div>
  );
}
