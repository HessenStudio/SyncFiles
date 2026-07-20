export function AboutPage() {
  return (
    <article className="prose">
      <p className="eyebrow">關於 HImage</p>
      <h1>一座在瀏覽器裡的畫室。</h1>
      <p>
        HImage 以 ImageMagick WebAssembly 驅動，所有圖片處理都在你的裝置上完成。
        上傳的影像不會被送往伺服器。
      </p>
      <p>
        從古典油畫到圖像化實驗，每個風格都保留了可調整的個性，
        讓你用自己的節奏重新觀看照片。
      </p>
      <h2>技術棧</h2>
      <p>
        本項目使用 <a href="https://imagemagick.org" rel="noopener noreferrer nofollow" target="_blank">ImageMagick</a>{' '}
        的 WebAssembly 編譯版本{' '}
        <a href="https://github.com/dlemstra/magick-wasm" rel="noopener noreferrer nofollow" target="_blank">magick-wasm</a>{' '}
        實現圖片處理核心，前端基於{' '}
        <a href="https://react.dev" rel="noopener noreferrer nofollow" target="_blank">React</a>{' '}
        與{' '}
        <a href="https://www.typescriptlang.org" rel="noopener noreferrer nofollow" target="_blank">TypeScript</a>{' '}
        構建。3D 可視化使用{' '}
        <a href="https://threejs.org" rel="noopener noreferrer nofollow" target="_blank">Three.js</a>。
      </p>
    </article>
  );
}
