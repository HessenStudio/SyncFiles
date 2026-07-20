import { NavLink } from 'react-router-dom';
import { useTranslation, type Locale } from '../../i18n/index';

const locales: { value: Locale; label: string }[] = [
  { value: 'en', label: 'EN' },
  { value: 'zh-TW', label: '繁中' },
  { value: 'zh-CN', label: '简中' },
];

export function Header() {
  const { t, locale, setLocale } = useTranslation();

  const links: [string, string][] = [
    ['/', t('nav.home')],
    ['/studio', t('nav.studio')],
    ['/explore', t('nav.explore')],
    ['/gallery', t('nav.gallery')],
    ['/about', t('nav.about')],
  ];

  return (
    <header className="site-header">
      <NavLink to="/" className="brand" aria-label="HImage">
        <span>H</span>Image
      </NavLink>
      <nav aria-label={t('nav.home')}>
        {links.map(([to, label]) => (
          <NavLink key={to} to={to} end={to === '/'}>
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="locale-switcher">
        {locales.map((item) => (
          <button
            key={item.value}
            className={`locale-btn${locale === item.value ? ' locale-btn--active' : ''}`}
            onClick={() => setLocale(item.value)}
            aria-label={item.label}
          >
            {item.label}
          </button>
        ))}
      </div>
    </header>
  );
}
