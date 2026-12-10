import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { en, type Dictionary, type TranslationKey } from './i18n/en';
import { ar } from './i18n/ar';

export type Lang = 'en' | 'ar';
export type Dir = 'ltr' | 'rtl';

const dictionaries: Record<Lang, Dictionary> = { en, ar };
const STORAGE_KEY = 'makhzan.lang';

function readLang(): Lang {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'ar' || stored === 'en') return stored;
  } catch {
    /* storage can be unavailable in private modes */
  }
  return 'en';
}

function interpolate(template: string, vars?: Record<string, string | number>): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}

export interface I18nValue {
  lang: Lang;
  dir: Dir;
  locale: string;
  setLang(lang: Lang): void;
  toggleLang(): void;
  t(key: TranslationKey, vars?: Record<string, string | number>): string;
  /** Numbers in the reader's format, always with Latin digits. */
  num(value: number, options?: Intl.NumberFormatOptions): string;
  money(value: number): string;
  date(iso: string): string;
  dateTime(iso: string): string;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readLang);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('lang', lang);
    root.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      /* ignore */
    }
  }, [lang]);

  const setLang = useCallback((next: Lang) => setLangState(next), []);

  const value = useMemo<I18nValue>(() => {
    const dict = dictionaries[lang];
    const locale = lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US';

    const t = (key: TranslationKey, vars?: Record<string, string | number>): string =>
      interpolate(dict[key] ?? en[key] ?? key, vars);

    const num = (input: number, options?: Intl.NumberFormatOptions): string =>
      new Intl.NumberFormat(locale, options).format(input);

    /* The currency code stays after the number in both languages: a symbol
       such as E£ reorders badly inside an RTL line. */
    const money = (input: number): string =>
      `${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(input)} EGP`;

    const date = (iso: string): string =>
      new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }).format(
        new Date(iso),
      );

    const dateTime = (iso: string): string =>
      new Intl.DateTimeFormat(locale, {
        day: 'numeric',
        month: 'short',
        hour: 'numeric',
        minute: '2-digit',
      }).format(new Date(iso));

    return {
      lang,
      dir: lang === 'ar' ? 'rtl' : 'ltr',
      locale,
      setLang,
      toggleLang: () => setLangState((current) => (current === 'en' ? 'ar' : 'en')),
      t,
      num,
      money,
      date,
      dateTime,
    };
  }, [lang, setLang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const context = useContext(I18nContext);
  if (!context) throw new Error('useI18n must be used inside I18nProvider');
  return context;
}

export type { TranslationKey };
