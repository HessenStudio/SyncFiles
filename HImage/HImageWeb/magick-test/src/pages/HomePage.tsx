import { Link } from 'react-router-dom';
import { HeroSection } from '../components/hero/HeroSection';
import { ArtGeometry } from '../components/hero/ArtGeometry';
import { styleRegistry } from '../styles/registry';

const swatches = ['#C7A476', '#8E6155', '#D4A843', '#2D6A7B', '#A35E50', '#6D6753'];

export function HomePage() {
  return (
    <>
      <div className="hero-wrapper">
        <div className="hero-wrapper__content">
          <HeroSection />
        </div>
        <ArtGeometry />
      </div>
      <section className="featured">
        <div>
          <p className="eyebrow">一點靈感</p>
          <h2>熱門工作台</h2>
        </div>
        <Link to="/explore">探索所有風格 →</Link>
        <div className="style-teasers">
          {styleRegistry.slice(0, 6).map((style, index) => (
            <Link
              key={style.id}
              to="/studio"
              className="style-teaser"
              style={
                {
                  '--swatch': style.previewUrl
                    ? 'transparent'
                    : swatches[index],
                } as React.CSSProperties
              }
            >
              {style.previewUrl ? (
                <img className="style-teaser__img" src={style.previewUrl} alt="" loading="lazy" />
              ) : null}
              <span>{style.label}</span>
              <small>{style.id.split(':')[0]}</small>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
