import { useEffect, useState } from 'react';
import { Ruta } from '@/pages/Ruta';
import { Leccion } from '@/pages/Leccion';
import { Progreso } from '@/pages/Progreso';
import { Palabras } from '@/pages/Palabras';
import { Map, LineChart, PenLine, Palette, Sparkles, ChevronDown, Moon, Leaf, Waves } from 'lucide-react';

type View = 'ruta' | 'leccion' | 'palabras' | 'progreso';

type Theme = 'papel' | 'jugueton' | 'noche' | 'jardin' | 'oceano';

const themes: { id: Theme; label: string; color: string; Icon: typeof Palette }[] = [
  { id: 'papel', label: 'Papel', color: '#f5f2ef', Icon: Palette },
  { id: 'jugueton', label: 'Lúdico', color: '#d9c7ff', Icon: Sparkles },
  { id: 'noche', label: 'Noche', color: '#25263a', Icon: Moon },
  { id: 'jardin', label: 'Jardín', color: '#c8d9c5', Icon: Leaf },
  { id: 'oceano', label: 'Océano', color: '#bddbe8', Icon: Waves },
];
const themeColors: Record<Theme, string> = { papel: '#f5f2ef', jugueton: '#f6f2fc', noche: '#171a29', jardin: '#f1f5eb', oceano: '#eef5f8' };

function readTheme(): Theme {
  try {
    const stored = window.localStorage.getItem('trazo.theme');
    const theme = themes.some((item) => item.id === stored) ? stored as Theme : 'papel';
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColors[theme]);
    return theme;
  } catch {
    return 'papel';
  }
}

function ThemeToggle({ theme, onThemeChange, compact = false }: { theme: Theme; onThemeChange: (theme: Theme) => void; compact?: boolean }) {
  const selectedTheme = themes.find((item) => item.id === theme) ?? themes[0];
  const ThemeIcon = selectedTheme.Icon;
  return (
    <details className={`theme-picker relative ${compact ? 'ml-auto shrink-0' : 'w-full'}`}>
      <summary aria-label={`Tema actual: ${selectedTheme.label}. Elegir tema`} title="Elegir tema" className={`mono flex cursor-pointer list-none items-center border transition-colors [&::-webkit-details-marker]:hidden ${compact ? 'h-9 w-9 justify-center rounded-full sm:h-auto sm:w-auto sm:gap-2 sm:px-3 sm:py-2' : 'w-full gap-3 px-3 py-2.5 text-left text-xs'}`} style={{ borderColor: 'var(--line-strong)', background: 'var(--paper)', color: 'var(--ink)' }}>
        <ThemeIcon size={compact ? 16 : 15} strokeWidth={1.7} />
        <span className={compact ? 'hidden text-[10px] sm:inline' : 'flex-1'}>{compact ? selectedTheme.label : `Tema: ${selectedTheme.label}`}</span>
        {!compact && <span className="text-[10px]" style={{ color: 'var(--ink-2)' }}>elegir</span>}
        {compact && <ChevronDown className="hidden sm:block" size={13} />}
      </summary>
      <div className={`theme-picker-menu absolute z-50 mt-2 rounded-lg border p-1.5 shadow-xl ${compact ? 'right-0 w-40' : 'left-0 w-full'}`} style={{ borderColor: 'var(--line)', background: 'var(--paper-warm)', color: 'var(--ink)' }}>
        {themes.map(({ id, label, color, Icon }) => (
          <button key={id} type="button" aria-pressed={theme === id} onClick={(event) => { onThemeChange(id); event.currentTarget.closest('details')?.removeAttribute('open'); }} className="mono flex w-full cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-xs transition-colors hover:bg-[var(--butter-soft)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1" style={{ color: 'var(--ink)', outlineColor: 'var(--line-strong)' }}>
            <span className="h-3.5 w-3.5 rounded-full border" style={{ background: color, borderColor: 'var(--line)' }} />
            <Icon size={14} strokeWidth={1.7} />
            <span className="flex-1">{label}</span>
            {theme === id && <span aria-hidden="true">✓</span>}
          </button>
        ))}
      </div>
    </details>
  );
}

function Sidebar({ view, onNav, theme, onThemeChange }: { view: View; onNav: (v: View) => void; theme: Theme; onThemeChange: (theme: Theme) => void }) {
  const item = (
    v: View,
    label: string,
    Icon: typeof Map,
    desc: string,
  ) => (
    <button
      type="button"
      onClick={() => onNav(v)}
      className="group flex w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left transition-colors duration-150"
      style={{ background: view === v ? 'var(--butter)' : 'transparent' }}
      aria-current={view === v ? 'page' : undefined}
    >
      <Icon size={16} strokeWidth={1.5} />
      <span className="flex-1">
        <span className="block text-sm font-medium leading-tight">{label}</span>
        <span className="mono block text-[10px]" style={{ color: 'var(--ink-3)' }}>{desc}</span>
      </span>
      <span className="mono flex-1 border-b border-dotted" style={{ borderColor: 'var(--line)', minWidth: 8 }} />
      <span className="mono text-[10px]" style={{ color: 'var(--ink-3)' }}>
        {view === v ? '●' : '○'}
      </span>
    </button>
  );

  return (
    <aside
      className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r md:flex"
      style={{ background: 'var(--paper-warm)', borderColor: 'var(--line-strong)' }}
    >
      <div className="border-b px-5 py-5" style={{ borderColor: 'var(--line-strong)' }}>
        <p className="text-2xl font-light tracking-tight">
          trazo <span className="kr text-base" style={{ color: 'var(--ink-3)' }}>한글</span>
        </p>
        <p className="mono mt-1 text-[10px] uppercase tracking-[0.14em]" style={{ color: 'var(--ink-3)' }}>
          aprende coreano escribiendo
        </p>
        <div className="mt-5"><ThemeToggle theme={theme} onThemeChange={onThemeChange} /></div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto py-4">
        {item('ruta', 'Tu ruta', Map, 'gramática + conversación')}
        {item('palabras', 'Palabras', PenLine, 'practica escribiendo')}
        {item('progreso', 'Progreso', LineChart, 'ruta + vocabulario')}
      </nav>

      <div className="border-t px-5 py-4" style={{ borderColor: 'var(--line-strong)' }}>
        <p className="mono text-[10px] leading-relaxed" style={{ color: 'var(--ink-3)' }}>
          tu progreso vive en este navegador — expórtalo desde Progreso para no perderlo
        </p>
      </div>
    </aside>
  );
}

export default function App() {
  const [view, setView] = useState<View>('ruta');
  const [lessonId, setLessonId] = useState('g-001');
  const [theme, setTheme] = useState<Theme>(readTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColors[theme]);
    try {
      window.localStorage.setItem('trazo.theme', theme);
    } catch {
      // El selector sigue funcionando durante la sesión si el almacenamiento está bloqueado.
    }
  }, [theme]);

  return (
    <div className="min-h-dvh">
      <Sidebar view={view} onNav={setView} theme={theme} onThemeChange={setTheme} />

      {/* Barra superior móvil */}
      <header
        className="sticky top-0 z-20 flex items-center gap-2 border-b px-4 py-3 md:hidden"
        style={{ background: 'var(--paper-warm)', borderColor: 'var(--line-strong)' }}
      >
        <span className="mr-2 text-lg font-light">trazo</span>
        {([
          ['ruta', 'Ruta'],
          ['palabras', 'Palabras'],
          ['progreso', 'Progreso'],
        ] as [View, string][]).map(([v, label]) => (
          <button
            key={v}
            type="button"
            onClick={() => setView(v)}
            className="mono cursor-pointer px-2 py-1 text-xs transition-colors duration-150"
            style={{ background: view === v ? 'var(--butter)' : 'transparent' }}
          >
            {label}
          </button>
        ))}
        <ThemeToggle theme={theme} onThemeChange={setTheme} compact />
      </header>

      <div className="md:pl-64">
        {view === 'ruta' && <Ruta onOpenLesson={(id) => { setLessonId(id); setView('leccion'); }} />}
        {view === 'leccion' && <Leccion lessonId={lessonId} onBack={() => setView('ruta')} />}
        {view === 'palabras' && <Palabras />}
        {view === 'progreso' && <Progreso />}
      </div>
    </div>
  );
}
