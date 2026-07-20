import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { styleRegistry } from '../styles/registry';

export function ExplorePage() {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const styles = useMemo(
    () =>
      styleRegistry.filter((style) =>
        `${style.label} ${style.id}`.toLowerCase().includes(query.toLowerCase()),
      ),
    [query],
  );

  const handleClick = (styleId: string) => {
    navigate('/studio', { state: { styleId } });
  };

  return (
    <div className="explore">
      <header className="page-heading">
        <div>
          <p className="eyebrow">看看顏料</p>
          <h1>探索風格</h1>
        </div>
        <p>
          {styles.length} 種風格 · 以相同照片測試每一種觀看方式
        </p>
      </header>
      <div className="explore__tools">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="搜尋風格、媒材或關鍵字"
        />
      </div>
      <div className="explore-grid explore-grid--4">
        {styles.map((style, index) => (
          <button
            key={style.id}
            className="explore-card"
            onClick={() => handleClick(style.id)}
            style={{ '--i': index } as React.CSSProperties}
          >
            <div
              className="explore-card__media"
              style={
                style.previewUrl
                  ? undefined
                  : ({ '--hue': `${(index * 43) % 360}` } as React.CSSProperties)
              }
            >
              {style.previewUrl ? (
                <img src={style.previewUrl} alt={`${style.label} 示例`} loading="lazy" />
              ) : (
                <span>H</span>
              )}
            </div>
            <section>
              <strong>{style.label}</strong>
              <small>{style.id.split(':')[0]} · 點選在工作室套用</small>
            </section>
          </button>
        ))}
      </div>
    </div>
  );
}
