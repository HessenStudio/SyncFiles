import { createPortal } from 'react-dom';

type Props = {
  url: string | null;
  loading: boolean;
  error: string | null;
  label: string;
  anchor: DOMRect | null;
};

export function StyleHoverPreview({ url, loading, error, label, anchor }: Props) {
  if (!anchor) return null;

  const gap = 12;
  const width = 220;
  const height = 240;
  const spaceRight = window.innerWidth - anchor.right;
  const placeLeft = spaceRight < width + gap && anchor.left > width + gap;
  const left = placeLeft
    ? Math.max(8, anchor.left - width - gap)
    : Math.min(window.innerWidth - width - 8, anchor.right + gap);
  const top = Math.min(
    window.innerHeight - height - 8,
    Math.max(8, anchor.top + anchor.height / 2 - height / 2),
  );

  return createPortal(
    <div
      className="style-hover-preview"
      style={{ left, top, width }}
      role="dialog"
      aria-label={`${label} 微預覽`}
    >
      <header>
        <strong>{label}</strong>
        <span>微預覽</span>
      </header>
      <div className="style-hover-preview__body">
        {loading && !url ? <p className="style-hover-preview__status">渲染中…</p> : null}
        {error ? <p className="style-hover-preview__status is-error">{error}</p> : null}
        {url ? <img src={url} alt={`${label} 微預覽`} /> : null}
      </div>
    </div>,
    document.body,
  );
}
