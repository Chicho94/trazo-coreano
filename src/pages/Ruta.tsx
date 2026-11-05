import { pathUnits, contentIssues, type PathUnit } from '@/content/path';
import { Check, MessageSquare, PenLine, ArrowRight, Sparkles } from 'lucide-react';

interface Props {
  onOpenLesson: (id: string) => void;
}

function UnitNode({ unit, onOpen }: { unit: PathUnit; onOpen: () => void }) {
  const isSuggested = unit.status === 'suggested';
  const isDone = unit.status === 'done';
  const Icon = unit.type === 'grammar' ? PenLine : MessageSquare;

  return (
    <button
      type="button"
      onClick={onOpen}
      className="group relative flex w-full cursor-pointer items-stretch gap-0 text-left transition-transform duration-200 hover:-translate-y-0.5"
      aria-label={`Abrir unidad ${unit.index}: ${unit.title}`}
    >
      {/* Nodo */}
      <div className="flex flex-col items-center">
        <div
          className="flex h-12 w-12 items-center justify-center border transition-colors duration-200"
          style={{
            borderColor: 'var(--line-strong)',
            background: isDone ? 'var(--ink)' : isSuggested ? 'var(--butter)' : 'var(--paper-warm)',
            color: isDone ? 'var(--paper-warm)' : 'var(--ink)',
          }}
        >
          {isDone ? <Check size={18} strokeWidth={2} /> : <Icon size={18} strokeWidth={1.5} />}
        </div>
        <div className="w-px flex-1" style={{ background: 'var(--line-strong)', minHeight: 24 }} />
      </div>

      {/* Ficha */}
      <div
        className="paper-card mb-6 ml-4 flex-1 p-5 transition-colors duration-200 group-hover:bg-[var(--butter-soft)]"
        style={isSuggested ? { borderWidth: 1.5 } : undefined}
      >
        <div className="flex items-baseline justify-between gap-4">
          <span className="eyebrow">
            {unit.type === 'grammar' ? 'Gramática' : 'Conversación'} · {unit.source}
          </span>
          <span className="hand text-lg leading-none" style={{ color: 'var(--ink-3)' }}>
            {String(unit.index).padStart(2, '0')}
          </span>
        </div>
        <div className="mt-2 flex items-baseline gap-3">
          <h3 className="kr text-xl font-semibold leading-snug">
            <span className={unit.type === 'grammar' ? 'hl-mint' : 'hl-blue'}>{unit.titleKr}</span>
          </h3>
          <span className="text-sm" style={{ color: 'var(--ink-2)' }}>{unit.title}</span>
        </div>
        <div className="mono mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px]" style={{ color: 'var(--ink-3)' }}>
          {unit.blocks.map((b) => (
            <span key={b}>· {b}</span>
          ))}
        </div>
        {unit.mastery > 0 && (
          <div className="mt-3 flex items-center gap-3">
            <div className="h-px flex-1" style={{ background: 'var(--line)' }} />
            <span className="mono text-[11px]" style={{ color: 'var(--ink-3)' }}>
              dominio {Math.round(unit.mastery * 100)}%
            </span>
          </div>
        )}
      </div>
    </button>
  );
}

export function Ruta({ onOpenLesson }: Props) {
  const suggested = pathUnits.find((u) => u.status === 'suggested');
  const done = pathUnits.filter((u) => u.status === 'done').length;

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-10 md:px-10">
      <header className="fade-in-up">
        <p className="eyebrow">Tu ruta · Nivel principiante</p>
        <h1 className="mt-3 text-4xl font-light leading-tight tracking-tight md:text-5xl">
          Tu camino, <span className="hand hl-mint" style={{ fontSize: '1.15em' }}>a tu ritmo</span>.
        </h1>
        <p className="mt-4 max-w-md text-base" style={{ color: 'var(--ink-2)' }}>
          Gramática y conversación se turnan como en los libros. Nada se bloquea:
          la ruta sugiere, tú decides.
        </p>
      </header>

      {/* Avisos de contenido (RN-004): lecciones descartadas por formato inválido */}
      {contentIssues.length > 0 && (
        <section
          className="fade-in-up mt-6 border-l-2 p-4"
          style={{ borderColor: 'var(--crimson)', background: 'var(--crimson-soft)' }}
          aria-label="Avisos de contenido"
        >
          <p className="hand text-xl" style={{ color: 'var(--crimson)' }}>
            {contentIssues.length} archivo(s) de lección no se pudieron cargar
          </p>
          <ul className="mono mt-2 space-y-1 text-[11px]" style={{ color: 'var(--ink-2)' }}>
            {contentIssues.slice(0, 5).map((i, n) => (
              <li key={n}>— {i.file}: {i.message}</li>
            ))}
            {contentIssues.length > 5 && <li>— …y {contentIssues.length - 5} más</li>}
          </ul>
        </section>
      )}

      {/* Sugerencia dinámica (RF-003) */}
      {suggested && (
        <section
          className="fade-in-up stagger-1 taped mt-12 border p-6"
          style={{ background: 'var(--butter)', borderColor: 'var(--line-strong)' }}
          aria-label="Sugerencia de hoy"
        >
          <div className="flex items-start gap-4">
            <Sparkles size={20} strokeWidth={1.5} className="mt-1 shrink-0" />
            <div className="flex-1">
              <p className="hand text-2xl leading-none">Sugerido para hoy</p>
              <h2 className="kr mt-1 text-2xl font-semibold">{suggested.titleKr}</h2>
              <p className="mt-1 text-sm" style={{ color: 'var(--ink-2)' }}>{suggested.title}</p>
              <p className="mt-3 border-l-2 pl-3 text-sm leading-relaxed" style={{ borderColor: 'var(--ink)' }}>
                <span className="hand text-lg" style={{ color: 'var(--crimson)' }}>¿Por qué? </span>
                {suggested.reason}
              </p>
              <button
                type="button"
                onClick={() => onOpenLesson(suggested.id)}
                className="btn-ink mt-4"
              >
                Empezar ahora <ArrowRight size={15} strokeWidth={1.5} />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Progreso */}
      <div className="fade-in-up stagger-2 mono mt-8 flex items-center gap-4 text-[12px]" style={{ color: 'var(--ink-3)' }}>
        <span>{done} de {pathUnits.length} unidades</span>
        <div className="h-px flex-1" style={{ background: 'var(--line-strong)' }} />
        <span>{Math.round((done / pathUnits.length) * 100)}%</span>
      </div>

      {/* Camino de unidades */}
      <ol className="fade-in-up stagger-3 mt-6">
        {pathUnits.map((u) => (
          <li key={u.id}>
            <UnitNode unit={u} onOpen={() => onOpenLesson(u.id)} />
          </li>
        ))}
      </ol>

      <p className="mono mt-2 text-center text-[11px]" style={{ color: 'var(--ink-3)' }}>
        {pathUnits.filter((u) => u.type === 'grammar').length} lecciones de gramática +{' '}
        {pathUnits.filter((u) => u.type === 'conversation').length} de conversación cargadas desde tus libros
      </p>
    </div>
  );
}
