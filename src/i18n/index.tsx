import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { L10n, Lang, UserPreferences } from '@/types';
import { DEFAULT_FILTER } from '@/engine/pose/filters';
import { DEFAULT_WEIGHTS } from '@/engine/scoring/mqs';
import { QUALITY_DEFAULTS } from '@/engine/quality/quality';
import { setUnitLang } from '@/engine/biomechanics/signals';

const KEY = 'remotion.prefs.v1';
export const DEFAULT_PREFS: UserPreferences = {
  lang: 'es', theme: 'system', onboarded: false, consentAt: null, sound: false, model: 'full',
  filter: DEFAULT_FILTER, keepVideos: false, defaultSide: 'right', scoreWeights: DEFAULT_WEIGHTS, minVisibility: QUALITY_DEFAULTS.minVisibility, countdownS: 5,
};

function load(): UserPreferences {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch { /* corrupted or unavailable storage → defaults */ }
  const nav = typeof navigator !== 'undefined' ? navigator.language : 'es';
  return { ...DEFAULT_PREFS, lang: nav.toLowerCase().startsWith('en') ? 'en' : 'es' };
}

interface Ctx { prefs: UserPreferences; setPrefs: (p: Partial<UserPreferences>) => void; t: (es: string, en: string) => string; l: (v: L10n) => string; dark: boolean }
const PrefsCtx = createContext<Ctx | null>(null);

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [prefs, set] = useState<UserPreferences>(load);
  const [sysDark, setSysDark] = useState(() => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false);
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    const h = (e: MediaQueryListEvent) => setSysDark(e.matches);
    mq?.addEventListener('change', h);
    return () => mq?.removeEventListener('change', h);
  }, []);
  const dark = prefs.theme === 'dark' || (prefs.theme === 'system' && sysDark);
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.lang = prefs.lang;
  }, [dark, prefs.lang]);
  const setPrefs = useCallback((p: Partial<UserPreferences>) => set((old) => {
    const next = { ...old, ...p };
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode */ }
    return next;
  }), []);
  setUnitLang(prefs.lang);
  const value = useMemo<Ctx>(() => ({
    prefs, setPrefs, dark,
    t: (es: string, en: string) => (prefs.lang === 'en' ? en : es),
    l: (v: L10n) => v[prefs.lang as Lang],
  }), [prefs, setPrefs, dark]);
  return <PrefsCtx.Provider value={value}>{children}</PrefsCtx.Provider>;
}

export function usePrefs(): Ctx {
  const c = useContext(PrefsCtx);
  if (!c) throw new Error('PrefsProvider missing');
  return c;
}
