import { createContext, useCallback, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import zhTW from './zh-TW';
import zhCN from './zh-CN';
import en from './en';
import type { TranslationMap } from './zh-TW';

export type Locale = 'zh-TW' | 'zh-CN' | 'en';

const STORAGE_KEY = 'himage-locale';

const translations: Record<Locale, TranslationMap> = {
  'zh-TW': zhTW,
  'zh-CN': zhCN,
  en,
};

function resolve(obj: unknown, path: string): string {
  const keys = path.split('.');
  let current: unknown = obj;
  for (const key of keys) {
    if (current && typeof current === 'object' && key in current) {
      current = (current as Record<string, unknown>)[key];
    } else {
      return path;
    }
  }
  return typeof current === 'string' ? current : path;
}

function interpolate(text: string, vars?: Record<string, string | number>): string {
  if (!vars) return text;
  return text.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    const val = vars[key];
    return val !== undefined ? String(val) : `{{${key}}}`;
  });
}

type I18nContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (path: string, vars?: Record<string, string | number>) => string;
};

const I18nContext = createContext<I18nContextValue>({
  locale: 'zh-TW',
  setLocale: () => {},
  t: (path: string) => path,
});

export function I18nProvider({ children }: PropsWithChildren) {
  const [locale, setLocaleState] = useState<Locale>(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'zh-TW' || stored === 'zh-CN' || stored === 'en') return stored;
    // Default to browser language
    const lang = navigator.language;
    if (lang.startsWith('zh-CN') || lang.startsWith('zh-Hans')) return 'zh-CN';
    if (lang.startsWith('zh')) return 'zh-TW';
    return 'en';
  });

  const setLocale = useCallback((next: Locale) => {
    localStorage.setItem(STORAGE_KEY, next);
    setLocaleState(next);
  }, []);

  const t = useCallback(
    (path: string, vars?: Record<string, string | number>) => {
      const map = translations[locale];
      const text = resolve(map, path);
      return interpolate(text, vars);
    },
    [locale],
  );

  // Set lang attribute on html element
  useEffect(() => {
    document.documentElement.lang = locale === 'en' ? 'en' : locale === 'zh-CN' ? 'zh-CN' : 'zh-TW';
  }, [locale]);

  return (
    <I18nContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useTranslation() {
  return useContext(I18nContext);
}
