import { useEffect, useMemo, useState } from 'react';
import JSZip from 'jszip';
import { Button } from '../components/shared/Button';
import { useGallery, type GalleryItem } from '../stores/gallery-store';
import { useToast } from '../components/shared/Toast';
import { imageStore } from '../stores/image-store';

export function GalleryPage() {
  const { items, remove, load } = useGallery();
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [lightbox, setLightbox] = useState<GalleryItem | null>(null);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [sourceUrls, setSourceUrls] = useState<Record<string, string>>({});
  const [showSource, setShowSource] = useState(false);
  const setSource = imageStore((state) => state.setSource);

  const filtered = useMemo(
    () =>
      items.filter((item) =>
        item.styleLabel.toLowerCase().includes(query.toLowerCase()),
      ),
    [items, query],
  );

  // Load blob URLs for gallery items and their sources
  useEffect(() => {
    let live = true;
    Promise.all(
      items.map(async (item) => {
        const artifact = await load(item.id);
        return [item.id, artifact?.blob ? URL.createObjectURL(artifact.blob) : null] as const;
      }),
    ).then((entries) => {
      if (live) setUrls(Object.fromEntries(entries.filter((e): e is [string, string] => !!e[1])));
    });

    // Load source image URLs
    Promise.all(
      items.map(async (item) => {
        if (!item.sourceId) return [item.id, null] as const;
        const artifact = await load(item.sourceId);
        return [item.id, artifact?.blob ? URL.createObjectURL(artifact.blob) : null] as const;
      }),
    ).then((entries) => {
      if (live)
        setSourceUrls(Object.fromEntries(entries.filter((e): e is [string, string] => !!e[1])));
    });

    return () => {
      live = false;
    };
  }, [items, load]);

  // Keyboard: Escape to close lightbox
  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLightbox(null);
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);

  const zip = async () => {
    const targets = items.filter((item) => selected.includes(item.id));
    const archive = new JSZip();
    await Promise.all(
      targets.map(async (item, index) =>
        archive.file(
          `himage-${index + 1}.webp`,
          (await load(item.id))!.blob,
        ),
      ),
    );
    const blob = await archive.generateAsync({ type: 'blob' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'himage-gallery.zip';
    link.click();
    toast('正在下載你的作品集。');
  };

  const handleUseInStudio = (item: GalleryItem) => {
    const blob = urls[item.id];
    if (blob) {
      fetch(blob)
        .then((r) => r.blob())
        .then((b) => {
          setSource(new File([b], `gallery-${item.id}.webp`, { type: 'image/webp' }));
        });
    }
  };

  return (
    <div className="gallery">
      <header className="page-heading">
        <div>
          <p className="eyebrow">我的作品集</p>
          <h1>畫廊</h1>
        </div>
        <p>
          {items.length > 0
            ? `${items.length} 幅留存的作品`
            : '記錄你的創作歷程'}
        </p>
      </header>

      <div className="gallery__tools">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="搜尋使用的風格"
          aria-label="搜尋使用的風格"
        />
        {selected.length > 0 && (
          <>
            <Button variant="secondary" onClick={zip}>
              下載 {selected.length} 項
            </Button>
            <Button
              variant="ghost"
              onClick={() =>
                remove(selected).then(() => {
                  setSelected([]);
                  toast('已移除選取的作品。');
                })
              }
            >
              刪除
            </Button>
          </>
        )}
      </div>

      {filtered.length > 0 ? (
        <div className="gallery-grid">
          {filtered.map((item) => (
            <article
              key={item.id}
              className={`gallery-card ${selected.includes(item.id) ? 'is-selected' : ''}`}
            >
              <button
                className="gallery-card__select"
                aria-label="選取作品"
                onClick={() =>
                  setSelected((value) =>
                    value.includes(item.id)
                      ? value.filter((id) => id !== item.id)
                      : [...value, item.id],
                  )
                }
              >
                {selected.includes(item.id) ? '✓' : ''}
              </button>
              <button
                className="gallery-card__image"
                onClick={() => setLightbox(item)}
              >
                {urls[item.id] ? (
                  <img
                    src={urls[item.id]}
                    alt={`${item.styleLabel} 作品`}
                    loading="lazy"
                  />
                ) : (
                  <div className="gallery-card__placeholder">✦</div>
                )}
              </button>
              <div>
                <strong>{item.styleLabel}</strong>
                <small>
                  {new Intl.DateTimeFormat('zh-TW', {
                    dateStyle: 'medium',
                  }).format(item.createdAt)}
                </small>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <div className="empty-state__icon">
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true">
              <rect x="4" y="8" width="40" height="32" rx="4" stroke="currentColor" strokeWidth="2" fill="none" />
              <circle cx="16" cy="20" r="3" stroke="currentColor" strokeWidth="2" />
              <path d="M6 34l10-12 8 8 6-4 12 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <p>還沒有保存的作品。</p>
          <p className="empty-state__hint">回到工作室創作第一幅吧。</p>
        </div>
      )}

      {lightbox && (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightbox(null)}
        >
          <button
            className="lightbox__close"
            onClick={() => setLightbox(null)}
            aria-label="關閉"
          >
            ×
          </button>
          <div className="lightbox__content">
            <div className="lightbox__image-wrapper">
              <img
                src={showSource && sourceUrls[lightbox.id] ? sourceUrls[lightbox.id] : urls[lightbox.id]}
                alt={`${lightbox.styleLabel} 作品大圖`}
              />
              {showSource && (
                <span className="lightbox__badge">原始圖片</span>
              )}
            </div>
            <div className="lightbox__meta">
              <p className="lightbox__label">{lightbox.styleLabel}</p>
              <p className="lightbox__date">
                {new Intl.DateTimeFormat('zh-TW', {
                  dateStyle: 'full',
                }).format(lightbox.createdAt)}
              </p>
              <div className="lightbox__actions">
                {sourceUrls[lightbox.id] && (
                  <Button
                    variant="secondary"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowSource(!showSource);
                    }}
                  >
                    {showSource ? '查看結果' : '查看原圖'}
                  </Button>
                )}
                <Button
                  variant="secondary"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleUseInStudio(lightbox);
                    setLightbox(null);
                    toast('已載入到工作室。');
                  }}
                >
                  在工作室編輯
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
