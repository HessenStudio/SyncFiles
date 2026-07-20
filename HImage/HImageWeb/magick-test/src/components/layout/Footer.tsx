export function Footer() {
  return (
    <footer className="site-footer">
      <span>© {new Date().getFullYear()} HStudio. All rights reserved.</span>
      <div className="site-footer__links">
        <a
          href="https://github.com/HessenStudio/HImage"
          rel="noopener noreferrer nofollow"
          target="_blank"
          aria-label="GitHub 倉庫"
        >
          GitHub
        </a>
        <a
          href="https://x.com/HessenStudio"
          rel="noopener noreferrer nofollow"
          target="_blank"
          aria-label="Twitter / X"
        >
          Twitter
        </a>
      </div>
      <div className="site-footer__credits">
        Powered by ImageMagick · magick-wasm · React · Three.js
      </div>
    </footer>
  );
}
