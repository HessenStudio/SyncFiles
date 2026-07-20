import { useCallback, useMemo, useRef, useState } from 'react';
import { styleCategories, styleRegistry } from '../../styles/registry';
import { StyleCard } from './StyleCard';
import { StyleHoverPreview } from './StyleHoverPreview';
import { styleStore } from '../../stores/style-store';
import { imageStore } from '../../stores/image-store';
import { useMagickPreviewEngine } from '../../hooks/useMagickPreviewEngine';
import type { StyleDefinition } from '../../engine/translation-types';

export function StylePicker() {
  const [category, setCategory] = useState('all');
  const selectedId = styleStore((state) => state.selectedId);
  const source = imageStore((state) => state.source);
  const sourceUrl = imageStore((state) => state.sourceUrl);
  const preview = useMagickPreviewEngine();

  const [hoverStyle, setHoverStyle] = useState<StyleDefinition | null>(null);
  const [hoverAnchor, setHoverAnchor] = useState<DOMRect | null>(null);
  const [hoverUrl, setHoverUrl] = useState<string | null>(null);
  const [hoverLoading, setHoverLoading] = useState(false);
  const [hoverError, setHoverError] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  const styles = useMemo(
    () =>
      category === 'all'
        ? styleRegistry
        : styleRegistry.filter((style) =>
            styleCategories
              .find((item) => item.id === category)
              ?.groups.some((group) => style.id.startsWith(`${group}:`)),
          ),
    [category],
  );

  const cacheKeyFor = useCallback(
    (styleId: string) => `${sourceUrl ?? 'nosource'}::${styleId}`,
    [sourceUrl],
  );

  const handleHoverPreview = useCallback(
    async (style: StyleDefinition, anchor: DOMRect) => {
      if (!source || !preview.ready) return;

      const requestId = ++requestIdRef.current;
      setHoverStyle(style);
      setHoverAnchor(anchor);
      setHoverError(null);

      const key = cacheKeyFor(style.id);
      const cached = preview.getCached(key);
      if (cached) {
        setHoverUrl(cached);
        setHoverLoading(false);
        return;
      }

      setHoverUrl(null);
      setHoverLoading(true);
      try {
        const url = await preview.runMicro(style, source, key);
        if (requestId !== requestIdRef.current) return;
        setHoverUrl(url);
      } catch (error) {
        if (requestId !== requestIdRef.current) return;
        setHoverError(error instanceof Error ? error.message : String(error));
      } finally {
        if (requestId === requestIdRef.current) setHoverLoading(false);
      }
    },
    [source, preview, cacheKeyFor],
  );

  const handleHoverEnd = useCallback(() => {
    requestIdRef.current += 1;
    setHoverStyle(null);
    setHoverAnchor(null);
    setHoverUrl(null);
    setHoverLoading(false);
    setHoverError(null);
  }, []);

  return (
    <section className="panel">
      <div className="panel__head">
        <div>
          <p className="eyebrow">調色盤</p>
          <h2>選擇風格</h2>
        </div>
        <span>{styles.length} 種</span>
      </div>
      <div className="tabs" role="tablist">
        <button className={category === 'all' ? 'active' : ''} onClick={() => setCategory('all')}>
          全部
        </button>
        {styleCategories.map((item) => (
          <button
            key={item.id}
            className={category === item.id ? 'active' : ''}
            onClick={() => setCategory(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="style-grid">
        {styles.map((style) => (
          <StyleCard
            key={style.id}
            style={style}
            selected={selectedId === style.id}
            onHoverPreview={source ? handleHoverPreview : undefined}
            onHoverEnd={handleHoverEnd}
          />
        ))}
      </div>
      {hoverStyle ? (
        <StyleHoverPreview
          url={hoverUrl}
          loading={hoverLoading}
          error={hoverError}
          label={hoverStyle.label}
          anchor={hoverAnchor}
        />
      ) : null}
    </section>
  );
}
