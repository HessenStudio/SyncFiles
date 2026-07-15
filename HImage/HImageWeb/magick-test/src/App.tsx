import { useState, useEffect, useCallback } from 'react';
import {
  initMagickEngine,
  readImageFromBlob,
  writeImageToBlob,
  preprocessImage,
  MagickFormat,
} from './engine/magick-bridge';

type TestResult = {
  name: string;
  status: 'pending' | 'running' | 'pass' | 'fail';
  message?: string;
  outputUrl?: string;
  durationMs?: number;
};

function App() {
  const [engineStatus, setEngineStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [engineError, setEngineError] = useState<string | null>(null);
  const [tests, setTests] = useState<TestResult[]>([]);
  const [currentTest, setCurrentTest] = useState<string | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [processedUrl, setProcessedUrl] = useState<string | null>(null);
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);

  // Initialize magick-wasm on mount
  useEffect(() => {
    initMagickEngine()
      .then(() => setEngineStatus('ready'))
      .catch((err) => {
        setEngineStatus('error');
        setEngineError(err.message || String(err));
      });
  }, []);

  // Run a single test
  const runTest = useCallback(async (test: TestResult, testFn: () => Promise<{ message?: string; outputUrl?: string }>) => {
    const start = performance.now();
    setCurrentTest(test.name);
    setTests(prev => prev.map(t => t.name === test.name ? { ...t, status: 'running' as const } : t));

    try {
      const result = await testFn();
      const duration = Math.round(performance.now() - start);
      setTests(prev => prev.map(t =>
        t.name === test.name
          ? { ...t, status: 'pass' as const, message: result.message, outputUrl: result.outputUrl, durationMs: duration }
          : t
      ));
    } catch (err) {
      const duration = Math.round(performance.now() - start);
      setTests(prev => prev.map(t =>
        t.name === test.name
          ? { ...t, status: 'fail' as const, message: String(err), durationMs: duration }
          : t
      ));
    } finally {
      setCurrentTest(null);
    }
  }, []);

  // Run all basic API tests
  const runBasicTests = useCallback(async () => {
    const basicTests: TestResult[] = [
      { name: 'Create image from color', status: 'pending' },
      { name: 'Read image from Blob', status: 'pending' },
      { name: 'autoOrient', status: 'pending' },
      { name: 'resize', status: 'pending' },
      { name: 'blur', status: 'pending' },
      { name: 'modulate', status: 'pending' },
      { name: 'gamma', status: 'pending' },
      { name: 'cannyEdge', status: 'pending' },
      { name: 'oilPaint', status: 'pending' },
      { name: 'negate + threshold', status: 'pending' },
      { name: 'addNoise', status: 'pending' },
      { name: 'morphology Dilate', status: 'pending' },
      { name: 'composite Multiply', status: 'pending' },
      { name: 'composite Overlay', status: 'pending' },
      { name: 'composite SoftLight', status: 'pending' },
      { name: 'composite HardLight', status: 'pending' },
      { name: 'composite ColorDodge', status: 'pending' },
      { name: 'bilateralBlur', status: 'pending' },
      { name: 'contrastStretch', status: 'pending' },
      { name: 'sigmoidalContrast', status: 'pending' },
      { name: 'vignette', status: 'pending' },
      { name: 'Write WebP', status: 'pending' },
      { name: 'Write JPEG', status: 'pending' },
    ];

    setTests(basicTests);

    // Create a test image (100x100 red square) for consistent testing
    const canvas = document.createElement('canvas');
    canvas.width = 100;
    canvas.height = 100;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#cc3333';
    ctx.fillRect(0, 0, 100, 100);
    ctx.fillStyle = '#3366cc';
    ctx.fillRect(25, 25, 50, 50);
    const testBlob = await new Promise<Blob>(resolve => canvas.toBlob(b => resolve(b!), 'image/png'));

    // Test 1: Create image from color
    await runTest(basicTests[0], async () => {
      const { MagickColor, MagickImage: MI } = await import('@imagemagick/magick-wasm');
      const img = MI.create(new MagickColor('#ff6600'), 50, 50);
      const blob = await writeImageToBlob(img, MagickFormat.Png);
      const url = URL.createObjectURL(blob);
      return { message: `Created 50x50 orange image`, outputUrl: url };
    });

    // Test 2: Read image from Blob
    await runTest(basicTests[1], async () => {
      const img = await readImageFromBlob(testBlob);
      const { width, height } = img;
      img.dispose();
      return { message: `Read ${width}x${height} image` };
    });

    // Test 3: autoOrient
    await runTest(basicTests[2], async () => {
      const img = await readImageFromBlob(testBlob);
      img.autoOrient();
      const blob = await writeImageToBlob(img, MagickFormat.Png);
      const url = URL.createObjectURL(blob);
      return { message: 'autoOrient applied', outputUrl: url };
    });

    // Test 4: resize
    await runTest(basicTests[3], async () => {
      const img = await readImageFromBlob(testBlob);
      img.resize(50, 50);
      const blob = await writeImageToBlob(img, MagickFormat.Png);
      const url = URL.createObjectURL(blob);
      return { message: 'Resized 100x100 → 50x50', outputUrl: url };
    });

    // Test 5: blur
    await runTest(basicTests[4], async () => {
      const img = await readImageFromBlob(testBlob);
      img.blur(0, 5);
      const blob = await writeImageToBlob(img, MagickFormat.Png);
      const url = URL.createObjectURL(blob);
      return { message: 'Blur 0x5 applied', outputUrl: url };
    });

    // Test 6: modulate
    await runTest(basicTests[5], async () => {
      const img = await readImageFromBlob(testBlob);
      img.modulate(new (await import('@imagemagick/magick-wasm')).Percentage(110), new (await import('@imagemagick/magick-wasm')).Percentage(150), new (await import('@imagemagick/magick-wasm')).Percentage(100));
      const blob = await writeImageToBlob(img, MagickFormat.Png);
      const url = URL.createObjectURL(blob);
      return { message: 'Modulate 110,150,100', outputUrl: url };
    });

    // Test 7: gamma
    await runTest(basicTests[6], async () => {
      const img = await readImageFromBlob(testBlob);
      img.gammaCorrect(1.5);
      const blob = await writeImageToBlob(img, MagickFormat.Png);
      const url = URL.createObjectURL(blob);
      return { message: 'Gamma 1.5 applied', outputUrl: url };
    });

    // Test 8: cannyEdge
    await runTest(basicTests[7], async () => {
      const img = await readImageFromBlob(testBlob);
      const { Percentage } = await import('@imagemagick/magick-wasm');
      img.cannyEdge(0, 1, new Percentage(10), new Percentage(30));
      const blob = await writeImageToBlob(img, MagickFormat.Png);
      const url = URL.createObjectURL(blob);
      return { message: 'Canny edge detection applied', outputUrl: url };
    });

    // Test 9: oilPaint
    await runTest(basicTests[8], async () => {
      const img = await readImageFromBlob(testBlob);
      img.oilPaint(3);
      const blob = await writeImageToBlob(img, MagickFormat.Png);
      const url = URL.createObjectURL(blob);
      return { message: 'OilPaint radius=3 applied', outputUrl: url };
    });

    // Test 10: negate + threshold
    await runTest(basicTests[9], async () => {
      const img = await readImageFromBlob(testBlob);
      img.negate();
      const { Percentage } = await import('@imagemagick/magick-wasm');
      img.threshold(new Percentage(50));
      const blob = await writeImageToBlob(img, MagickFormat.Png);
      const url = URL.createObjectURL(blob);
      return { message: 'Negate + threshold 50%', outputUrl: url };
    });

    // Test 11: addNoise
    await runTest(basicTests[10], async () => {
      const img = await readImageFromBlob(testBlob);
      const { NoiseType } = await import('@imagemagick/magick-wasm');
      img.addNoise(NoiseType.Gaussian, 0.3);
      const blob = await writeImageToBlob(img, MagickFormat.Png);
      const url = URL.createObjectURL(blob);
      return { message: 'Gaussian noise (attenuate 0.3)', outputUrl: url };
    });

    // Test 12: morphology Dilate
    await runTest(basicTests[11], async () => {
      const img = await readImageFromBlob(testBlob);
      const { MorphologyMethod, Kernel, MorphologySettings } = await import('@imagemagick/magick-wasm');
      img.morphology(new MorphologySettings(MorphologyMethod.Dilate, Kernel.Disk, '1.5'));
      const blob = await writeImageToBlob(img, MagickFormat.Png);
      const url = URL.createObjectURL(blob);
      return { message: 'Dilate Disk:1.5', outputUrl: url };
    });

    // Test 13: composite Multiply
    await runTest(basicTests[12], async () => {
      const img = await readImageFromBlob(testBlob);
      const { MagickColor, MagickImage: MI, CompositeOperator: CO } = await import('@imagemagick/magick-wasm');
      const overlay = MI.create(new MagickColor('#ffffff'), img.width, img.height);
      // Add a pattern
      overlay.backgroundColor = new MagickColor('#000000');
      img.composite(overlay, CO.Multiply);
      overlay.dispose();
      const blob = await writeImageToBlob(img, MagickFormat.Png);
      const url = URL.createObjectURL(blob);
      return { message: 'Composite Multiply with white overlay', outputUrl: url };
    });

    // Test 14: composite Overlay (key for many HImageTools styles!)
    await runTest(basicTests[13], async () => {
      const img = await readImageFromBlob(testBlob);
      const { CompositeOperator: CO } = await import('@imagemagick/magick-wasm');
      img.clone(clone => {
        clone.blur(0, 15);
        img.composite(clone, CO.Overlay);
      });
      const blob = await writeImageToBlob(img, MagickFormat.Png);
      const url = URL.createObjectURL(blob);
      return { message: 'Clone → Blur → Composite Overlay (oil pattern)', outputUrl: url };
    });

    // Test 15: composite SoftLight
    await runTest(basicTests[14], async () => {
      const img = await readImageFromBlob(testBlob);
      const { MagickColor, MagickImage: MI, CompositeOperator: CO } = await import('@imagemagick/magick-wasm');
      const shade = MI.create(new MagickColor('#888888'), img.width, img.height);
      img.composite(shade, CO.SoftLight);
      shade.dispose();
      const blob = await writeImageToBlob(img, MagickFormat.Png);
      const url = URL.createObjectURL(blob);
      return { message: 'SoftLight composite', outputUrl: url };
    });

    // Test 16: composite HardLight
    await runTest(basicTests[15], async () => {
      const img = await readImageFromBlob(testBlob);
      const { MagickColor, MagickImage: MI, CompositeOperator: CO } = await import('@imagemagick/magick-wasm');
      const hl = MI.create(new MagickColor('#aaaaaa'), img.width, img.height);
      img.composite(hl, CO.HardLight);
      hl.dispose();
      const blob = await writeImageToBlob(img, MagickFormat.Png);
      const url = URL.createObjectURL(blob);
      return { message: 'HardLight composite', outputUrl: url };
    });

    // Test 17: composite ColorDodge (key for sketch style!)
    await runTest(basicTests[16], async () => {
      const img = await readImageFromBlob(testBlob);
      const { CompositeOperator: CO } = await import('@imagemagick/magick-wasm');
      img.clone(clone => {
        clone.negate();
        clone.gaussianBlur(0, 6);
        img.composite(clone, CO.ColorDodge);
      });
      const blob = await writeImageToBlob(img, MagickFormat.Png);
      const url = URL.createObjectURL(blob);
      return { message: 'ColorDodge sketch pattern (critical!)', outputUrl: url };
    });

    // Test 18: bilateralBlur
    await runTest(basicTests[17], async () => {
      const img = await readImageFromBlob(testBlob);
      img.bilateralBlur(0, 12);
      const blob = await writeImageToBlob(img, MagickFormat.Png);
      const url = URL.createObjectURL(blob);
      return { message: 'BilateralBlur 0x12', outputUrl: url };
    });

    // Test 19: contrastStretch
    await runTest(basicTests[18], async () => {
      const img = await readImageFromBlob(testBlob);
      const { Percentage } = await import('@imagemagick/magick-wasm');
      img.contrastStretch(new Percentage(1), new Percentage(1));
      const blob = await writeImageToBlob(img, MagickFormat.Png);
      const url = URL.createObjectURL(blob);
      return { message: 'Contrast-stretch 1%x1%', outputUrl: url };
    });

    // Test 20: sigmoidalContrast
    await runTest(basicTests[19], async () => {
      const img = await readImageFromBlob(testBlob);
      const { Percentage } = await import('@imagemagick/magick-wasm');
      img.sigmoidalContrast(6, new Percentage(55));
      const blob = await writeImageToBlob(img, MagickFormat.Png);
      const url = URL.createObjectURL(blob);
      return { message: 'Sigmoidal-contrast 6,55%', outputUrl: url };
    });

    // Test 21: vignette
    await runTest(basicTests[20], async () => {
      const img = await readImageFromBlob(testBlob);
      img.vignette(0, 0, 10, 10);
      const blob = await writeImageToBlob(img, MagickFormat.Png);
      const url = URL.createObjectURL(blob);
      return { message: 'Vignette applied', outputUrl: url };
    });

    // Test 22: Write WebP
    await runTest(basicTests[21], async () => {
      const img = await readImageFromBlob(testBlob);
      img.strip();
      img.quality = 80;
      const blob = await writeImageToBlob(img, MagickFormat.WebP, 80);
      const url = URL.createObjectURL(blob);
      return { message: `WebP output: ${(blob.size / 1024).toFixed(1)}KB`, outputUrl: url };
    });

    // Test 23: Write JPEG
    await runTest(basicTests[22], async () => {
      const img = await readImageFromBlob(testBlob);
      img.quality = 92;
      const blob = await writeImageToBlob(img, MagickFormat.Jpeg, 92);
      const url = URL.createObjectURL(blob);
      return { message: `JPEG output: ${(blob.size / 1024).toFixed(1)}KB`, outputUrl: url };
    });
  }, [runTest]);

  // Handle file upload and preprocess
  const handleFileUpload = useCallback(async (file: File) => {
    setUploadedFile(file);
    setOriginalUrl(URL.createObjectURL(file));
    setProcessedUrl(null);

    try {
      const img = await readImageFromBlob(file);
      preprocessImage(img);
      // Get the dimensions after preprocess
      const msg = `Preprocessed: ${img.width}x${img.height} (original: file)`;
      console.log(msg);

      const blob = await writeImageToBlob(img, MagickFormat.WebP, 85);
      const url = URL.createObjectURL(blob);
      setProcessedUrl(url);
    } catch (err) {
      console.error('Preprocess error:', err);
    }
  }, []);

  // Handle drag & drop
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && /\.(jpg|jpeg|png|webp|tiff)$/i.test(file.name)) {
      handleFileUpload(file);
    }
  }, [handleFileUpload]);

  // Count test results
  const passCount = tests.filter(t => t.status === 'pass').length;
  const failCount = tests.filter(t => t.status === 'fail').length;
  const runCount = tests.filter(t => t.status === 'pass' || t.status === 'fail').length;

  return (
    <div style={{ maxWidth: 960, margin: '0 auto', padding: 24, fontFamily: 'system-ui, sans-serif' }}>
      <header style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>🧪 HImageWeb Phase 0: magick-wasm 可行性驗證</h1>
        <p style={{ color: '#666', marginTop: 8 }}>
          測試 ImageMagick WebAssembly 核心 API 的可用性與兼容性
        </p>
      </header>

      {/* Engine Status */}
      <section style={{
        background: '#f8f9fa', borderRadius: 8, padding: 16, marginBottom: 24,
        border: '1px solid #e0e0e0'
      }}>
        <h2 style={{ fontSize: 16, margin: '0 0 8px 0' }}>引擎狀態</h2>
        {engineStatus === 'loading' && (
          <div style={{ color: '#e67e22' }}>
            ⏳ 正在加載 magick-wasm (約 15MB WASM 文件)...
          </div>
        )}
        {engineStatus === 'ready' && (
          <div style={{ color: '#27ae60' }}>
            ✅ magick-wasm 已就緒
          </div>
        )}
        {engineStatus === 'error' && (
          <div style={{ color: '#c0392b' }}>
            ❌ 初始化失敗: {engineError}
            <p style={{ fontSize: 13, marginTop: 8 }}>
              請確保 Vite 開發服務器已設置 Cross-Origin-Embedder-Policy: require-corp 標頭。
            </p>
          </div>
        )}
      </section>

      {/* Basic API Tests */}
      <section style={{
        background: '#f8f9fa', borderRadius: 8, padding: 16, marginBottom: 24,
        border: '1px solid #e0e0e0'
      }}>
        <h2 style={{ fontSize: 16, margin: '0 0 8px 0' }}>
          核心 API 測試 ({runCount}/{tests.length})
          {runCount > 0 && (
            <span style={{ marginLeft: 12, fontSize: 14 }}>
              <span style={{ color: '#27ae60' }}>✅ {passCount}</span>
              {' '}
              {failCount > 0 && <span style={{ color: '#c0392b' }}>❌ {failCount}</span>}
            </span>
          )}
        </h2>

        <button
          onClick={runBasicTests}
          disabled={engineStatus !== 'ready' || currentTest !== null}
          style={{
            padding: '8px 16px', marginBottom: 12,
            background: engineStatus === 'ready' ? '#2C2416' : '#ccc',
            color: 'white', border: 'none', borderRadius: 6,
            cursor: engineStatus === 'ready' ? 'pointer' : 'not-allowed',
            fontSize: 14,
          }}
        >
          {tests.length === 0 ? '▶ 執行全部 API 測試' : '🔄 重新執行測試'}
        </button>

        {tests.length > 0 && (
          <div style={{ fontSize: 13, maxHeight: 400, overflowY: 'auto' }}>
            {tests.map((test, i) => (
              <div key={test.name} style={{
                padding: '6px 8px',
                marginBottom: 2,
                borderRadius: 4,
                background: test.status === 'running' ? '#fff3cd'
                  : test.status === 'pass' ? '#d4edda'
                  : test.status === 'fail' ? '#f8d7da'
                  : '#f0f0f0',
                display: 'flex', alignItems: 'center', gap: 8,
              }}>
                <span style={{ fontWeight: 600, minWidth: 28 }}>
                  {test.status === 'running' ? '⏳'
                    : test.status === 'pass' ? '✅'
                    : test.status === 'fail' ? '❌'
                    : `${i + 1}.`}
                </span>
                <span style={{ flex: 1 }}>{test.name}</span>
                {test.message && (
                  <span style={{ color: '#666', fontSize: 12 }}>{test.message}</span>
                )}
                {test.durationMs && (
                  <span style={{ color: '#999', fontSize: 11 }}>{test.durationMs}ms</span>
                )}
                {test.outputUrl && (
                  <a href={test.outputUrl} target="_blank" rel="noopener"
                    style={{ color: '#2D6A7B', fontSize: 12 }}>查看</a>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Image Upload & Preprocess Test */}
      <section style={{
        background: '#f8f9fa', borderRadius: 8, padding: 16, marginBottom: 24,
        border: '1px solid #e0e0e0'
      }}>
        <h2 style={{ fontSize: 16, margin: '0 0 8px 0' }}>預處理管線測試</h2>
        <p style={{ fontSize: 13, color: '#666', margin: '0 0 12px 0' }}>
          上傳圖片測試 autoOrient → resize(1920x1080 max) → sRGB → depth 8 → strip 管線
        </p>

        <div
          onDrop={handleDrop}
          onDragOver={e => e.preventDefault()}
          style={{
            border: '2px dashed #C84B31',
            borderRadius: 8,
            padding: 32,
            textAlign: 'center',
            marginBottom: 16,
            cursor: 'pointer',
            background: '#faf8f5',
          }}
        >
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/tiff"
            onChange={e => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
            style={{ display: 'none' }}
            id="file-input"
          />
          <label htmlFor="file-input" style={{ cursor: 'pointer' }}>
            <div style={{ fontSize: 20, marginBottom: 8 }}>📁</div>
            <div>拖拽圖片到此，或點擊選擇文件</div>
            <div style={{ fontSize: 12, color: '#999', marginTop: 4 }}>支援 JPG / PNG / WebP / TIFF</div>
          </label>
        </div>

        {uploadedFile && (
          <div>
            <div style={{ fontSize: 13, marginBottom: 12 }}>
              📄 {uploadedFile.name} ({(uploadedFile.size / 1024).toFixed(1)} KB)
            </div>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              {originalUrl && (
                <div>
                  <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>原始圖片</div>
                  <img src={originalUrl} alt="Original"
                    style={{ maxWidth: 300, maxHeight: 200, borderRadius: 4, border: '1px solid #ddd' }} />
                </div>
              )}
              {processedUrl && (
                <div>
                  <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>預處理後 (WebP Q85)</div>
                  <img src={processedUrl} alt="Processed"
                    style={{ maxWidth: 300, maxHeight: 200, borderRadius: 4, border: '1px solid #ddd' }} />
                </div>
              )}
              {!processedUrl && (
                <div style={{ fontSize: 13, color: '#e67e22' }}>⏳ 處理中...</div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Summary */}
      <section style={{
        background: runCount === tests.length ? (failCount === 0 ? '#d4edda' : '#f8d7da') : '#f8f9fa',
        borderRadius: 8, padding: 16,
        border: '1px solid #e0e0e0',
      }}>
        <h2 style={{ fontSize: 16, margin: '0 0 8px 0' }}>總結</h2>
        {runCount === 0 && (
          <p style={{ fontSize: 13, color: '#666' }}>尚未執行測試。點擊上方按鈕開始。</p>
        )}
        {runCount > 0 && runCount < tests.length && (
          <p style={{ fontSize: 13, color: '#e67e22' }}>測試進行中 ({runCount}/{tests.length})...</p>
        )}
        {runCount === tests.length && failCount === 0 && (
          <div style={{ fontSize: 13, color: '#27ae60' }}>
            <strong>🎉 全部 {tests.length} 項核心 API 測試通過！</strong><br />
            magick-wasm 的基礎 API 覆蓋率良好，可以進入風格驗證階段。
          </div>
        )}
        {runCount === tests.length && failCount > 0 && (
          <div style={{ fontSize: 13, color: '#c0392b' }}>
            <strong>⚠️ {failCount}/{tests.length} 項測試失敗</strong><br />
            失敗項目需要進一步研究替代方案或等待 magick-wasm 更新。
          </div>
        )}
        <div style={{ marginTop: 12, fontSize: 12, color: '#999' }}>
          <strong>已知需驗證的高風險操作：</strong> statistic (Median/Mode)、shade、ordered-dither、swirl、implode
        </div>
      </section>
    </div>
  );
}

export default App;
