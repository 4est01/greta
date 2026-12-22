import { ArrowRight, Check, Sparkles } from "lucide-react";
import Modal from "./Modal";
import PlayingCard from "./PlayingCard";
import { CARD_THEMES } from "../game/cardThemes";
import type { CardThemeId } from "../game/cardThemes";
import type { Card } from "../game/solitaire";

interface CardDesignGalleryProps {
  activeTheme: CardThemeId;
  onChoose: (theme: CardThemeId) => void;
  onClose: () => void;
}

const PREVIEW_FRONT: Card = { id: "design-preview-eight", suit: "hearts", rank: 8, faceUp: true };
const PREVIEW_BACK: Card = { id: "design-preview-back", suit: "spades", rank: 1, faceUp: false };

export default function CardDesignGallery({ activeTheme, onChoose, onClose }: CardDesignGalleryProps) {
  return (
    <Modal
      title="Válassz steampunk paklit"
      eyebrow="ÖTVÖS KÁRTYAKOLLEKCIÓ · 5 STÍLUS"
      onClose={onClose}
      className="card-design-gallery-modal"
    >
      <p className="card-design-intro">
        Mindegyik változat saját előlapot és hátlapot kapott. Válassz egyet — a játékállásod közben megmarad.
      </p>
      <div className="card-design-grid">
        {CARD_THEMES.map((theme, index) => {
          const active = theme.id === activeTheme;
          return (
            <article className={`card-design-tile ${active ? "is-active" : ""}`} key={theme.id}>
              <div className="card-design-heading">
                <span className="card-design-index">0{index + 1}</span>
                <div className="card-design-titles">
                  <h3>{theme.name}</h3>
                  <span>{theme.descriptor}</span>
                </div>
                {active && <span className="card-design-active"><Check size={11} /> AKTÍV</span>}
              </div>
              <p className="card-design-description">{theme.description}</p>
              <div className="card-design-samples" aria-label={`${theme.name}: hátlap- és előlapminta`}>
                <div className="card-design-sample">
                  <div className="skin-card-frame">
                    <PlayingCard card={PREVIEW_BACK} theme={theme.id} disabled />
                  </div>
                  <span>HÁTLAP</span>
                </div>
                <div className="card-design-sample">
                  <div className="skin-card-frame">
                    <PlayingCard card={PREVIEW_FRONT} theme={theme.id} disabled />
                  </div>
                  <span>ELŐLAP · 8♥</span>
                </div>
              </div>
              <div className="card-design-bottom">
                <div className="card-design-swatches" aria-label="Színpaletta">
                  {theme.swatches.map((color) => <span key={color} style={{ backgroundColor: color }} />)}
                </div>
                <button
                  type="button"
                  className="card-design-select"
                  onClick={() => onChoose(theme.id)}
                  disabled={active}
                >
                  {active ? <>JELENLEG AKTÍV <Check size={13} /></> : <>EZT A PAKLIT KÉREM <ArrowRight size={13} /></>}
                </button>
              </div>
            </article>
          );
        })}
      </div>
      <p className="card-design-footnote"><Sparkles size={14} /> A választott grafika mind az 52 lapra érvényes, és elmentődik ezen az eszközön.</p>
    </Modal>
  );
}
