import type { ReactNode } from "react";
import { X } from "lucide-react";

interface ModalProps {
  title: string;
  eyebrow?: string;
  children: ReactNode;
  onClose: () => void;
  className?: string;
  hideClose?: boolean;
}

export default function Modal({ title, eyebrow, children, onClose, className = "", hideClose = false }: ModalProps) {
  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && !hideClose && onClose()}>
      <section className={`modal-panel ${className}`} role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-rivet rivet-one" /><div className="modal-rivet rivet-two" />
        {!hideClose && (
          <button type="button" className="modal-close icon-button" onClick={onClose} aria-label="Bezárás">
            <X size={19} />
          </button>
        )}
        <header className="modal-header">
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          <h2 id="modal-title">{title}</h2>
          <div className="title-rule"><span /><i>✦</i><span /></div>
        </header>
        {children}
      </section>
    </div>
  );
}
