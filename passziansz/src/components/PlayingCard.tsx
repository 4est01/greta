import type { CSSProperties, DragEvent, KeyboardEvent, MouseEvent } from "react";
import { Club, Diamond, Heart, Spade } from "lucide-react";
import type { Card, Suit } from "../game/solitaire";
import { SUIT_SYMBOLS, isRed } from "../game/solitaire";
import { CARD_THEMES } from "../game/cardThemes";
import type { CardThemeId } from "../game/cardThemes";

export function SuitIcon({ suit, className = "", style }: { suit: Suit; className?: string; style?: CSSProperties }) {
  const props = { className, style, fill: "currentColor", strokeWidth: 1.4, "aria-hidden": true } as const;
  if (suit === "hearts") return <Heart {...props} />;
  if (suit === "diamonds") return <Diamond {...props} />;
  if (suit === "clubs") return <Club {...props} />;
  return <Spade {...props} />;
}

const rankLabel = (rank: number) => ({ 1: "A", 11: "J", 12: "Q", 13: "K" })[rank] ?? String(rank);

type Pip = [number, number, number?];
const PIPS: Record<number, Pip[]> = {
  2: [[50, 21], [50, 79, 180]],
  3: [[50, 20], [50, 50], [50, 80, 180]],
  4: [[29, 22], [71, 22], [29, 78, 180], [71, 78, 180]],
  5: [[29, 21], [71, 21], [50, 50], [29, 79, 180], [71, 79, 180]],
  6: [[29, 20], [71, 20], [29, 50], [71, 50], [29, 80, 180], [71, 80, 180]],
  7: [[29, 19], [71, 19], [50, 35], [29, 51], [71, 51], [29, 81, 180], [71, 81, 180]],
  8: [[29, 19], [71, 19], [50, 35], [29, 50], [71, 50], [50, 65, 180], [29, 81, 180], [71, 81, 180]],
  9: [[29, 18], [71, 18], [29, 39], [71, 39], [50, 50], [29, 61, 180], [71, 61, 180], [29, 82, 180], [71, 82, 180]],
  10: [[29, 17], [71, 17], [50, 30], [29, 39], [71, 39], [29, 61, 180], [71, 61, 180], [50, 70, 180], [29, 83, 180], [71, 83, 180]],
};

function GearRing({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true">
      <g fill="none" stroke="currentColor">
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d="M47 3h6l2 12h-10z" fill="currentColor" transform={`rotate(${i * 30} 50 50)`} />
        ))}
        <circle cx="50" cy="50" r="34" strokeWidth="2" />
        <circle cx="50" cy="50" r="28" strokeWidth="0.8" strokeDasharray="2 3" />
        <circle cx="50" cy="50" r="12" strokeWidth="2" />
      </g>
    </svg>
  );
}

function FrontEngraving({ theme }: { theme: CardThemeId }) {
  if (theme === "chronos") return <GearRing className="front-engraving front-gear" />;

  return (
    <div className={`front-engraving front-engraving-${theme}`} aria-hidden="true">
      <svg viewBox="0 0 100 126" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round">
        {theme === "aether" && (
          <g transform="translate(50 63)">
            <circle r="34" strokeDasharray="1.5 3" />
            <ellipse rx="29" ry="13" />
            <path d="M-27 0c5-15 49-15 54 0-5 15-49 15-54 0Z" />
            <path d="M-8 12v14h16V12M0-12v-27M-5-31 0-40l5 9M-29 0h58M-18-8l-8-7M18-8l8-7" />
            <circle r="3" fill="currentColor" />
          </g>
        )}
        {theme === "nocturne" && (
          <g transform="translate(50 63)">
            <circle r="32" />
            <circle r="25" strokeDasharray="1 2" />
            {Array.from({ length: 12 }, (_, index) => (
              <path key={index} d="M0-22v5" transform={`rotate(${index * 30})`} />
            ))}
            <path d="M0 2 13-13M0 2v-18M-8 28v7M8 28v7M-13 35h26" />
            <circle r="3" fill="currentColor" />
            <path d="M-12-34c-5-5 2-7 0-11M0-34c-5-5 2-7 0-11M12-34c-5-5 2-7 0-11" />
          </g>
        )}
        {theme === "herbal" && (
          <g transform="translate(50 63)">
            <circle r="33" strokeDasharray="1.5 3" />
            <path d="M-7-28h14M-5-28v12L-22 17c-3 7 2 12 9 12h26c7 0 12-5 9-12L5-16v-12M-17 12h34" />
            <path d="M0 10c0-16-2-27-12-36M0 2c1-13 9-22 19-28M0-6c-5-8-11-12-18-14M1-2c6-7 12-10 20-11" />
            <path d="M-12-26c-1-7 4-10 11-9-1 7-5 10-11 9ZM18-31c6-3 10 1 10 7-7 1-10-2-10-7ZM-18-20c-6 0-8 5-6 11 7-1 9-5 6-11ZM16-13c6-3 10 0 10 7-7 1-10-1-10-7Z" />
          </g>
        )}
        {theme === "astral" && (
          <g transform="translate(50 63)">
            <circle r="33" strokeDasharray="1.5 3" />
            <ellipse rx="27" ry="11" transform="rotate(-35)" />
            <ellipse rx="27" ry="11" transform="rotate(35)" />
            <circle r="8" />
            <path d="M0-4c-7-2-8-11-2-16 1 5 5 8 10 8-1 6-4 9-8 8ZM-24-1v-8M-28-5h8M22 21v-8M18 17h8M0-37v-6M-3-40h6" />
            <circle r="2" fill="currentColor" />
          </g>
        )}
      </svg>
    </div>
  );
}

function CourtArt({ rank, suit }: { rank: number; suit: Suit }) {
  const color = isRed(suit) ? "var(--face-red)" : "var(--face-ink)";
  const title = rank === 13 ? "KIRÁLY" : rank === 12 ? "KIRÁLYNŐ" : "LOVAG";
  return (
    <div className="court-art" style={{ color }} aria-hidden="true">
      <svg viewBox="0 0 100 126">
        <path d="M9 119V41C9 19 27 6 50 6s41 13 41 35v78z" fill="#d8c69f" stroke="currentColor" strokeWidth="1" />
        <path d="M14 114V42c0-18 15-30 36-30s36 12 36 30v72" fill="none" stroke="currentColor" strokeWidth="0.7" strokeDasharray="2 2" />
        <g opacity="0.18" stroke="currentColor" strokeWidth="0.6">
          {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M15 ${35 + i * 9}h70`} />)}
        </g>
        <g transform="translate(50 43)">
          <circle r="26" fill="#b89252" stroke="currentColor" strokeWidth="1.2" />
          <circle r="21" fill="#e8d9b8" stroke="currentColor" strokeWidth="0.8" />
          {Array.from({ length: 10 }, (_, i) => <path key={i} d="M-2-30h4l1 8h-6z" fill="currentColor" transform={`rotate(${i * 36})`} />)}
        </g>
        {rank === 13 && (
          <g stroke="currentColor" strokeLinejoin="round">
            <path d="M30 35l3-20 10 9 7-15 7 15 10-9 3 20z" fill="#c39a50" strokeWidth="1.3" />
            <path d="M32 35h36v5H32z" fill="#c39a50" />
          </g>
        )}
        {rank === 12 && (
          <g stroke="currentColor" strokeLinejoin="round">
            <path d="M31 34l5-15 9 7 5-17 5 17 9-7 5 15z" fill="#c39a50" strokeWidth="1.2" />
            <circle cx="50" cy="8" r="2.5" fill={color} />
          </g>
        )}
        {rank === 11 && (
          <g stroke="currentColor" strokeLinejoin="round">
            <path d="M31 29h38l-5-12H38z" fill="#314f50" strokeWidth="1.2" />
            <path d="M26 29h48v5H26z" fill="#b89252" />
            <path d="M60 16l8-7" fill="none" strokeWidth="2" />
          </g>
        )}
        <path d="M38 42c0-9 24-9 24 0v15c0 10-6 16-12 16S38 67 38 57z" fill="#d9b993" stroke="currentColor" strokeWidth="1" />
        <path d="M38 47c4-2 7-7 8-12 5 7 11 9 17 10" fill="none" stroke="currentColor" strokeWidth="2.5" />
        <g fill="#e7d7b5" stroke="currentColor" strokeWidth="1.4">
          <circle cx="44" cy="52" r="5" /><circle cx="56" cy="52" r="5" />
          <path d="M49 52h2" fill="none" />
        </g>
        <circle cx="44" cy="52" r="1.5" fill="currentColor" /><circle cx="56" cy="52" r="1.5" fill="currentColor" />
        {rank === 13 ? <path d="M42 63q8-8 16 0-8 7-16 0z" fill="currentColor" /> : <path d="M46 64q4 3 8 0" fill="none" stroke="currentColor" />}
        <path d="M25 112c1-24 11-37 25-37s24 13 25 37z" fill={color} stroke="currentColor" strokeWidth="1.2" />
        <path d="M39 78l11 15 11-15 6 34H33z" fill="#e4d3ad" stroke="currentColor" strokeWidth="1" />
        <path d="M45 84h10l-2 19h-6z" fill="#a77a3d" stroke="currentColor" strokeWidth="0.8" />
        <circle cx="50" cy="101" r="5" fill="#c4a05e" stroke="currentColor" />
        <text x="50" y="122" textAnchor="middle" fontSize="5.5" fontFamily="serif" letterSpacing="1.4" fill="currentColor">{title}</text>
        <text x="82" y="105" textAnchor="middle" fontSize="15" fontFamily="serif" fill="currentColor">{SUIT_SYMBOLS[suit]}</text>
      </svg>
    </div>
  );
}

function BackEmblem({ theme }: { theme: CardThemeId }) {
  if (theme === "chronos") {
    return (
      <g>
        {Array.from({ length: 16 }, (_, index) => <path key={index} d="M-2-39h4l2 10h-8z" fill="currentColor" transform={`rotate(${index * 22.5})`} />)}
        <circle r="30" fill="var(--back-field)" stroke="currentColor" strokeWidth="1.2" />
        <circle r="25" fill="none" stroke="currentColor" strokeWidth="0.7" strokeDasharray="1 2" />
        <circle r="18" fill="none" stroke="currentColor" strokeWidth="1" />
        {Array.from({ length: 8 }, (_, index) => <path key={index} d="M0-17V17M-17 0h34" stroke="currentColor" strokeWidth="0.55" transform={`rotate(${index * 22.5})`} />)}
        <circle r="7" fill="var(--back-highlight)" stroke="currentColor" strokeWidth="1" />
        <circle r="2.5" fill="var(--back-field)" />
      </g>
    );
  }

  if (theme === "aether") {
    return (
      <g>
        <circle r="31" fill="var(--back-field)" stroke="currentColor" strokeWidth="1.2" />
        <circle r="26" fill="none" stroke="currentColor" strokeWidth="0.65" strokeDasharray="1 2" />
        <ellipse rx="27" ry="10" fill="none" stroke="currentColor" strokeWidth="0.7" transform="rotate(-28)" />
        <path d="M-24 0c5-13 43-13 48 0-5 13-43 13-48 0Z" fill="var(--back-deep)" stroke="currentColor" strokeWidth="1.4" />
        <path d="M-18 0h36M-7 8v10h14V8M-2 8V-2M2 8V-2M0-11v-15M-5-19 0-26l5 7M-20-5h40" fill="none" stroke="currentColor" strokeWidth="0.8" />
        <path d="M-4 18h8M-18-4l-8-7M18-4l8-7" fill="none" stroke="currentColor" strokeWidth="0.7" />
        <circle r="2.2" fill="var(--back-highlight)" />
        <path d="M-31 0h5M26 0h5M0-31v5M0 26v5" stroke="currentColor" strokeWidth="1.2" />
      </g>
    );
  }

  if (theme === "nocturne") {
    return (
      <g>
        <circle r="31" fill="var(--back-field)" stroke="currentColor" strokeWidth="1.2" />
        <circle r="24" fill="none" stroke="currentColor" strokeWidth="0.8" />
        {Array.from({ length: 12 }, (_, index) => <path key={index} d="M0-22v5" stroke="currentColor" strokeWidth={index % 3 === 0 ? 1 : 0.55} transform={`rotate(${index * 30})`} />)}
        <path d="M0 2 12-13M0 2v-17M-8 25v8M8 25v8M-13 33h26" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        <circle r="3" fill="var(--back-highlight)" stroke="currentColor" strokeWidth="0.8" />
        <path d="M-12-31c-5-5 2-7 0-11M0-31c-5-5 2-7 0-11M12-31c-5-5 2-7 0-11" fill="none" stroke="currentColor" strokeWidth="0.8" />
        <path d="M-27 14h6M21 14h6" stroke="currentColor" strokeWidth="1.2" />
      </g>
    );
  }

  if (theme === "herbal") {
    return (
      <g>
        <circle r="31" fill="var(--back-field)" stroke="currentColor" strokeWidth="1.2" />
        <circle r="26" fill="none" stroke="currentColor" strokeWidth="0.65" strokeDasharray="1 2" />
        <path d="M-5-25h10M-3-25v13L-20 15c-4 8 1 13 9 13h22c8 0 13-5 9-13L3-12v-13" fill="var(--back-deep)" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M-14 12h28M0 10V-8M0 1c-7 0-11-5-10-12 7 0 10 5 10 12ZM0-4c0-9 6-15 14-17 2 9-3 16-14 17ZM-1 4c-5-8-11-12-18-12M2-1c6-7 12-10 19-11" fill="none" stroke="currentColor" strokeWidth="0.9" />
        <path d="M-10-10c-1-6 4-9 10-8-1 6-5 9-10 8ZM14-18c6-2 9 1 9 7-6 1-9-2-9-7Z" fill="var(--back-highlight)" stroke="currentColor" strokeWidth="0.65" />
      </g>
    );
  }

  return (
    <g>
      <circle r="31" fill="var(--back-field)" stroke="currentColor" strokeWidth="1.2" />
      <circle r="26" fill="none" stroke="currentColor" strokeWidth="0.65" strokeDasharray="1 2" />
      <ellipse rx="24" ry="10" fill="none" stroke="currentColor" strokeWidth="0.85" transform="rotate(-35)" />
      <ellipse rx="24" ry="10" fill="none" stroke="currentColor" strokeWidth="0.85" transform="rotate(35)" />
      <circle r="8" fill="var(--back-highlight)" stroke="currentColor" strokeWidth="1" />
      <path d="M-2 4c-7-2-8-11-2-16 1 5 5 8 10 8-1 6-4 9-8 8Z" fill="var(--back-deep)" stroke="currentColor" strokeWidth="0.8" />
      <path d="M-23-2v-8M-27-6h8M22 23v-8M18 19h8M0-34v-6M-3-37h6" stroke="currentColor" strokeWidth="0.8" />
      <circle cx="20" cy="-18" r="2" fill="currentColor" />
      <circle cx="-18" cy="20" r="1.6" fill="currentColor" />
    </g>
  );
}

function CardBack({ theme }: { theme: CardThemeId }) {
  const backLabel = CARD_THEMES.find((item) => item.id === theme)?.backLabel ?? "CHRONOS";
  return (
    <div className="card-back" aria-hidden="true">
      <div className="card-back-inner">
        <svg viewBox="0 0 100 140" className="back-engraving">
          <rect x="4" y="4" width="92" height="132" rx="5" fill="none" stroke="currentColor" strokeWidth="0.8" />
          <rect x="8" y="8" width="84" height="124" rx="3" fill="none" stroke="currentColor" strokeWidth="0.45" strokeDasharray="1.5 2" />
          <path d="M8 30L30 8M70 8l22 22M8 110l22 22M70 132l22-22" stroke="currentColor" strokeWidth="0.7" />
          <g transform="translate(50 64)"><BackEmblem theme={theme} /></g>
          <path d="M21 112h58M28 117h44" stroke="currentColor" strokeWidth="0.55" />
          <text x="50" y="126" textAnchor="middle" fontSize="4.5" fontFamily="serif" letterSpacing="1.2" fill="currentColor">{backLabel}</text>
        </svg>
      </div>
    </div>
  );
}

interface PlayingCardProps {
  card: Card;
  theme?: CardThemeId;
  className?: string;
  style?: CSSProperties;
  selected?: boolean;
  hinted?: boolean;
  dropTarget?: boolean;
  disabled?: boolean;
  draggable?: boolean;
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
  onDoubleClick?: (event: MouseEvent<HTMLButtonElement>) => void;
  onDragStart?: (event: DragEvent<HTMLButtonElement>) => void;
  onDragEnd?: () => void;
  onKeyDown?: (event: KeyboardEvent<HTMLButtonElement>) => void;
}

export default function PlayingCard({
  card,
  theme = "chronos",
  className = "",
  style,
  selected,
  hinted,
  dropTarget,
  disabled,
  draggable,
  onClick,
  onDoubleClick,
  onDragStart,
  onDragEnd,
  onKeyDown,
}: PlayingCardProps) {
  const red = isRed(card.suit);
  return (
    <button
      type="button"
      className={`playing-card card-theme-${theme} ${card.faceUp ? "face-up" : "face-down"} ${red ? "red-suit" : "dark-suit"} ${selected ? "is-selected" : ""} ${hinted ? "is-hinted" : ""} ${dropTarget ? "is-drop-target" : ""} ${className}`}
      style={style}
      aria-label={card.faceUp ? `${rankLabel(card.rank)} ${card.suit}` : "Lefordított kártya"}
      disabled={disabled}
      draggable={draggable && card.faceUp}
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onKeyDown={onKeyDown}
    >
      {card.faceUp ? (
        <div className="card-face">
          <div className="card-corner corner-top">
            <span className="corner-rank">{rankLabel(card.rank)}</span>
            <SuitIcon suit={card.suit} className="corner-suit" />
          </div>
          <div className="card-corner corner-bottom">
            <span className="corner-rank">{rankLabel(card.rank)}</span>
            <SuitIcon suit={card.suit} className="corner-suit" />
          </div>

          <FrontEngraving theme={theme} />
          {card.rank === 1 && (
            <div className="ace-emblem">
              <GearRing className="ace-gear" />
              <SuitIcon suit={card.suit} className="ace-suit" />
              <span className="ace-ornament">✦</span>
            </div>
          )}
          {card.rank >= 2 && card.rank <= 10 && (
            <div className="pip-field" aria-hidden="true">
              {PIPS[card.rank].map(([x, y, rotation], index) => (
                <SuitIcon
                  key={`${x}-${y}-${index}`}
                  suit={card.suit}
                  className="card-pip"
                  style={{ left: `${x}%`, top: `${y}%`, transform: `translate(-50%, -50%) rotate(${rotation ?? 0}deg)` }}
                />
              ))}
            </div>
          )}
          {card.rank > 10 && <CourtArt rank={card.rank} suit={card.suit} />}
          <span className="paper-glint" aria-hidden="true" />
        </div>
      ) : (
        <CardBack theme={theme} />
      )}
    </button>
  );
}
