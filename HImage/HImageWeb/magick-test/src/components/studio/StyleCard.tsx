import { useEffect, useRef, useState } from 'react';
import type { StyleDefinition } from '../../engine/translation-types';
import { styleStore } from '../../stores/style-store';

type Props = {
  style: StyleDefinition;
  selected: boolean;
  /** L3: hover 1.5s → micro-preview using the user's uploaded image. */
  onHoverPreview?: (style: StyleDefinition, anchor: DOMRect) => void;
  onHoverEnd?: () => void;
};

const HOVER_DELAY_MS = 1500;

export function StyleCard({ style, selected, onHoverPreview, onHoverEnd }: Props) {
  const setStyle = styleStore((s) => s.setStyle);
  const timerRef = useRef<number | null>(null);
  const cardRef = useRef<HTMLButtonElement>(null);
  const [hovering, setHovering] = useState(false);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const clearHoverTimer = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const handleEnter = () => {
    setHovering(true);
    if (!onHoverPreview) return;
    clearHoverTimer();
    timerRef.current = window.setTimeout(() => {
      const rect = cardRef.current?.getBoundingClientRect();
      if (rect) onHoverPreview(style, rect);
    }, HOVER_DELAY_MS);
  };

  const handleLeave = () => {
    setHovering(false);
    clearHoverTimer();
    onHoverEnd?.();
  };

  return (
    <button
      ref={cardRef}
      type="button"
      className={`style-card ${selected ? 'selected' : ''} ${hovering ? 'is-hovering' : ''}`}
      onClick={() => setStyle(style.id)}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      onFocus={handleEnter}
      onBlur={handleLeave}
    >
      <div className="style-card__thumb">
        {style.previewUrl ? (
          <img src={style.previewUrl} alt="" loading="lazy" />
        ) : (
          <span className="style-card__placeholder" aria-hidden>
            ?
          </span>
        )}
      </div>
      <strong>{style.label}</strong>
      <small>{style.id.split(':')[0]}</small>
    </button>
  );
}
