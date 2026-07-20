import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CompareSlider } from '../components/studio/CompareSlider';
import { ParametersPanel } from '../components/studio/ParametersPanel';
import { StylePicker } from '../components/studio/StylePicker';
import { Button } from '../components/shared/Button';
import { useToast } from '../components/shared/Toast';
import { imageStore } from '../stores/image-store';
import { styleStore } from '../stores/style-store';
import { getStyleById } from '../styles/registry';
import { useMagickEngine } from '../hooks/useMagickEngine';
import { useGallery } from '../stores/gallery-store';

export function StudioPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const engine = useMagickEngine();
  const { ready, run, progress } = engine;
  const gallery = useGallery();

  const source = imageStore((state) => state.source);
  const sourceUrl = imageStore((state) => state.sourceUrl);
  const result = imageStore((state) => state.result);
  const resultUrl = imageStore((state) => state.resultUrl);
  const setResult = imageStore((state) => state.setResult);

  const selectedId = styleStore((state) => state.selectedId);
  const params = styleStore((state) => state.params);
  const setStyle = styleStore((state) => state.setStyle);

  const [running, setRunning] = useState(false);
  const runTokenRef = useRef(0);
  const style = getStyleById(selectedId)!;

  useEffect(() => {
    if (!source) navigate('/');
  }, [source, navigate]);

  // Handle style selection from navigation state (e.g. from Explore page)
  useEffect(() => {
    const styleId = (location.state as { styleId?: string } | null)?.styleId;
    if (styleId && getStyleById(styleId)) {
      setStyle(styleId);
      // Clear the state so it doesn't re-trigger
      window.history.replaceState({}, document.title);
    }
  }, [location.state, setStyle]);

  // L2: selecting a style (or changing params) triggers full-resolution processing.
  useEffect(() => {
    if (!source || !ready || !style) return;

    const token = ++runTokenRef.current;
    const timer = window.setTimeout(async () => {
      setRunning(true);
      try {
        const response = await run({
          image: source,
          style,
          params,
          postprocess: [
            { op: 'set', key: 'quality', value: 86 },
            { op: 'strip' },
          ],
          outputFormat: 'webp',
        });
        if (token !== runTokenRef.current) return;
        setResult(response.blob);
        toast(response.warnings.length ? '完成，部分指令使用替代效果。' : '你的新作品已完成。');
      } catch (error) {
        if (token !== runTokenRef.current) return;
        toast(`處理失敗：${String(error)}`);
      } finally {
        if (token === runTokenRef.current) setRunning(false);
      }
    }, 280);

    return () => {
      window.clearTimeout(timer);
    };
  }, [selectedId, params, source, ready, run, style, setResult, toast]);

  if (!source || !sourceUrl) return null;

  const download = () => {
    if (!resultUrl) return;
    const link = document.createElement('a');
    link.href = resultUrl;
    link.download = `himage-${style.id.replace(':', '-')}.webp`;
    link.click();
  };

  return (
    <div className="studio">
      <div className="studio__top">
        <div>
          <p className="eyebrow">你的工作台</p>
          <h1>{style.label}</h1>
        </div>
        <Link to="/">← 換一張圖片</Link>
      </div>
      <div className="studio__grid">
        <aside className="studio__controls" aria-label="風格與參數">
          <StylePicker />
          <ParametersPanel />
          {running && (
            <div className="process-row">
              <span>正在為你繪製{progress !== null && typeof progress === 'number' && progress > 0 ? ` (${Math.round(progress * 100)}%)` : '…'}</span>
            </div>
          )}
        </aside>
        <section className="studio__preview-panel" aria-label="作品比較">
          {resultUrl ? (
            <section className="result">
              <div className="result__head">
                <p className="eyebrow">完成作品</p>
                <h2>拉動滑桿，細看改變</h2>
              </div>
              <CompareSlider original={sourceUrl} result={resultUrl} />
              <div className="result__actions">
                <Button variant="secondary" onClick={download}>
                  下載 WebP
                </Button>
                <Button
                  variant="secondary"
                  onClick={() =>
                    navigator.clipboard
                      .write([new ClipboardItem({ [result!.type]: result! })])
                      .then(() => toast('已複製到剪貼簿。'))
                  }
                >
                  複製
                </Button>
                <Button
                  onClick={() =>
                    gallery
                      .add(source, result!, style.id, style.label)
                      .then(() => toast('已加入你的畫廊。'))
                  }
                >
                  存入畫廊
                </Button>
              </div>
            </section>
          ) : (
            <section className="result result--empty">
              <span>✦</span>
              <p>{running ? '正在為你繪製…' : '選好風格後，開始把照片變成作品。'}</p>
            </section>
          )}
        </section>
      </div>
    </div>
  );
}
