import { useCallback, useEffect, useState } from 'react';

export function CompareSlider({ original, result }: { original: string; result: string }) {
  const [position, setPosition] = useState(50);
  const [isDragging, setIsDragging] = useState(false);

  // Track dragging state visually
  const handleChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setPosition(Number(event.target.value));
  }, []);

  // Smooth animation when using arrow keys
  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      // Only respond when focus is within the compare container
      const target = event.target as HTMLElement;
      if (!target.closest('.compare')) return;
      event.preventDefault();
      let newPosition = position;
      if (event.key === 'ArrowLeft') {
        newPosition = Math.max(0, position - 2);
      } else if (event.key === 'ArrowRight') {
        newPosition = Math.min(100, position + 2);
      }
      if (newPosition !== position) {
        setPosition(newPosition);
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [position]);

  return (
    <div
      className="compare"
      style={
        {
          '--position': `${position}%`,
          '--handle-scale': isDragging ? '1.15' : '1',
        } as React.CSSProperties
      }
      role="slider"
      aria-label="調整原圖與結果的比較位置"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={position}
      tabIndex={0}
    >
      <img src={result} alt="藝術化結果" />
      <div className="compare__original" data-testid="compare-overlay">
        <img src={original} alt="原始圖片" />
      </div>
      <input
        data-testid="compare-slider"
        aria-label="拖動比較"
        type="range"
        min="0"
        max="100"
        value={position}
        onChange={handleChange}
        onMouseDown={() => setIsDragging(true)}
        onMouseUp={() => setIsDragging(false)}
        onMouseLeave={() => setIsDragging(false)}
        onTouchStart={() => setIsDragging(true)}
        onTouchEnd={() => setIsDragging(false)}
      />
      <button
        className="compare__handle"
        aria-hidden="true"
        tabIndex={-1}
      >
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path d="M4 10h12M10 4v12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <circle cx="10" cy="10" r="2" fill="currentColor" />
        </svg>
      </button>
      <div className="compare__label compare__label--before">原圖</div>
      <div className="compare__label">結果</div>
    </div>
  );
}
