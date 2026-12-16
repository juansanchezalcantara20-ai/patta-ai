import { useState, type ReactNode } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { Activity, BarChart3, BookOpen, ClipboardList, FlaskConical, Home, Languages, Menu, Moon, Settings, Sun, X, Info, GitCompareArrows } from 'lucide-react';
import { Logo } from './Logo';
import { Disclaimer, cx } from './ui';
import { usePrefs } from '@/i18n';

export function Layout({ children }: { children: ReactNode }) {
  const { t, prefs, setPrefs, dark } = usePrefs();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  const bare = loc.pathname.startsWith('/report');
  const nav = [
    { to: '/', icon: Home, label: t('Inicio', 'Home'), end: true },
    { to: '/exercises', icon: Activity, label: t('Ejercicios', 'Exercises') },
    { to: '/dashboard', icon: BarChart3, label: t('Progreso', 'Progress') },
    { to: '/plan', icon: ClipboardList, label: t('Mi plan', 'My plan') },
    { to: '/compare', icon: GitCompareArrows, label: t('Comparar', 'Compare') },
    { to: '/science', icon: FlaskConical, label: t('Ciencia', 'Science') },
    { to: '/about', icon: Info, label: t('Acerca', 'About') },
    { to: '/settings', icon: Settings, label: t('Ajustes', 'Settings') },
  ];
  const linkCls = ({ isActive }: { isActive: boolean }) => cx('flex items-center gap-2 whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-medium', isActive ? 'bg-navy-900 text-white dark:bg-teal-400 dark:text-navy-950' : 'text-ink hover:bg-surface2');
  if (bare) return <main id="main" className="mx-auto max-w-4xl p-4 sm:p-8">{children}</main>;
  return (
    <div className="flex min-h-full flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:rounded-lg focus:bg-surface focus:p-2">{t('Saltar al contenido', 'Skip to content')}</a>
      <header className="no-print sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5">
          <Link to="/" aria-label="ReMotion AI"><Logo /></Link>
          <nav aria-label={t('Principal', 'Main')} className="ml-4 hidden flex-1 items-center gap-1 lg:flex">
            {nav.map((n) => <NavLink key={n.to} to={n.to} end={n.end} className={linkCls}><n.icon size={16} aria-hidden />{n.label}</NavLink>)}
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <button type="button" onClick={() => setPrefs({ lang: prefs.lang === 'es' ? 'en' : 'es' })} className="flex h-11 items-center gap-1 rounded-lg px-2 text-sm font-semibold hover:bg-surface2" aria-label={t('Cambiar a inglés', 'Switch to Spanish')}>
              <Languages size={18} aria-hidden />{prefs.lang.toUpperCase()}
            </button>
            <button type="button" onClick={() => setPrefs({ theme: dark ? 'light' : 'dark' })} className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-surface2" aria-label={dark ? t('Modo claro', 'Light mode') : t('Modo oscuro', 'Dark mode')}>
              {dark ? <Sun size={18} aria-hidden /> : <Moon size={18} aria-hidden />}
            </button>
            <button type="button" onClick={() => setOpen(!open)} className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-surface2 lg:hidden" aria-expanded={open} aria-label={t('Menú', 'Menu')}>
              {open ? <X size={20} aria-hidden /> : <Menu size={20} aria-hidden />}
            </button>
          </div>
        </div>
        {open && (
          <nav aria-label={t('Menú móvil', 'Mobile menu')} className="grid grid-cols-2 gap-1 border-t border-line p-3 lg:hidden">
            {nav.map((n) => <NavLink key={n.to} to={n.to} end={n.end} className={linkCls} onClick={() => setOpen(false)}><n.icon size={16} aria-hidden />{n.label}</NavLink>)}
          </nav>
        )}
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24 lg:pb-10">{children}</main>
      <footer className="no-print border-t border-line px-4 py-5 pb-24 lg:pb-5">
        <div className="mx-auto flex max-w-6xl flex-col gap-2">
          <Disclaimer compact />
          <p className="text-xs text-muted"><BookOpen size={12} className="mr-1 inline" aria-hidden />{t('Código abierto (Apache-2.0). Procesamiento 100% local en tu dispositivo.', 'Open source (Apache-2.0). 100% on-device processing.')}</p>
        </div>
      </footer>
      <nav aria-label={t('Navegación inferior', 'Bottom navigation')} className="no-print fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line bg-surface/95 backdrop-blur lg:hidden" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {nav.slice(0, 4).map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => cx('flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium', isActive ? 'text-accent' : 'text-muted')}>
            {({ isActive }) => (<><n.icon size={20} aria-hidden /><span className={isActive ? 'underline underline-offset-4' : ''}>{n.label}</span></>)}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
