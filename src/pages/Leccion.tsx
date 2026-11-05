import { useMemo, useState } from 'react';
import { demoLesson, pathUnits } from '@/content/path';
import { getLesson } from '@/content/loader';
import type { Exercise } from '@/content/schema';
import {
  emptyComposer,
  type ComposerState,
  composerText,
  checkAnswer,
} from '@/engine/hangul';
import { HangulKeyboard } from '@/components/HangulKeyboard';
import { progressStore } from '@/engine/progress/store';
import { Volume2, ArrowLeft, ArrowRight, Lightbulb, RotateCcw } from 'lucide-react';

interface Props {
  lessonId: string;
  onBack: () => void;
}

function speak(kr: string) {
  if (!('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(kr);
  u.lang = 'ko-KR';
  const voice = window.speechSynthesis.getVoices().find((v) => v.lang.startsWith('ko'));
  if (voice) u.voice = voice;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}

type Feedback = 'idle' | 'correct' | 'wrong';

function WritingExercise({ ex, onResult }: { ex: Exercise; onResult: (ok: boolean) => void }) {
  const [state, setState] = useState<ComposerState>(emptyComposer);
  const [fb, setFb] = useState<Feedback>('idle');
  const [showHint, setShowHint] = useState(false);
  const text = composerText(state);

  const submit = () => {
    if (!text.trim()) return;
    const ok = checkAnswer(text, ex.answer);
    setFb(ok ? 'correct' : 'wrong');
    onResult(ok);
  };

  return (
    <div>
      <p className="text-lg leading-relaxed">{ex.prompt}</p>
      <div
        className="paper-card mt-5 flex min-h-16 items-center justify-center px-6 py-4"
        style={{
          borderColor: fb === 'correct' ? 'var(--sage-deep)' : fb === 'wrong' ? 'var(--crimson)' : 'var(--line-strong)',
          borderWidth: fb === 'idle' ? 1 : 1.5,
        }}
      >
        <span className="kr text-3xl tracking-wide">
          {text || <span style={{ color: 'var(--ink-3)' }}>toca las teclas para escribir…</span>}
        </span>
      </div>
      {fb !== 'idle' && (
        <p
          className="mono fade-in-up mt-3 text-sm"
          style={{ color: fb === 'correct' ? 'var(--sage-deep)' : 'var(--crimson)' }}
        >
          {fb === 'correct'
            ? '✓ Correcto — ' + ex.answer
            : '✗ Casi — la respuesta es ' + ex.answer}
        </p>
      )}
      <div className="mt-6">
        <HangulKeyboard state={state} onChange={(s) => { setState(s); setFb('idle'); }} onSubmit={submit} />
      </div>
      <div className="mt-4 flex items-center justify-between">
        {ex.hint ? (
          <button type="button" className="link-prefix" onClick={() => setShowHint(!showHint)}>
            <Lightbulb size={14} className="mr-1 inline" /> pista
          </button>
        ) : <span />}
        <button type="button" className="link-prefix" onClick={() => { setState(emptyComposer); setFb('idle'); }}>
          <RotateCcw size={13} className="mr-1 inline" /> limpiar
        </button>
      </div>
      {showHint && (
        <p className="mono fade-in-up mt-2 text-sm" style={{ color: 'var(--ink-2)' }}>→ {ex.hint}</p>
      )}
    </div>
  );
}

function ChoiceExercise({ ex, onResult, listening }: { ex: Exercise; onResult: (ok: boolean) => void; listening?: boolean }) {
  const [picked, setPicked] = useState<string | null>(null);
  const pick = (opt: string) => {
    if (picked) return;
    setPicked(opt);
    onResult(opt === ex.answer);
  };
  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <p className="text-lg leading-relaxed">{ex.prompt}</p>
        {listening && (
          <button
            type="button"
            onClick={() => speak(ex.answer)}
            className="btn-ghost shrink-0"
            aria-label="escuchar"
          >
            <Volume2 size={16} strokeWidth={1.5} /> escuchar
          </button>
        )}
      </div>
      <div className="mt-5 grid gap-2 sm:grid-cols-2">
        {ex.options?.map((opt, i) => {
          const isPicked = picked === opt;
          const isRight = picked !== null && opt === ex.answer;
          return (
            <button
              key={opt}
              type="button"
              onClick={() => pick(opt)}
              disabled={picked !== null}
              className="paper-card kr fade-in-up flex items-center gap-3 px-4 py-3 text-left text-lg transition-all duration-200 enabled:cursor-pointer enabled:hover:-translate-y-0.5 enabled:hover:bg-[var(--butter)] disabled:opacity-90"
              style={{
                animationDelay: `${i * 60}ms`,
                borderColor: isRight ? 'var(--sage-deep)' : isPicked ? 'var(--crimson)' : 'var(--line-strong)',
                background: isRight ? 'var(--sage)' : isPicked ? 'var(--crimson-soft)' : undefined,
              }}
            >
              <span className="mono text-[11px]" style={{ color: 'var(--ink-3)' }}>{String.fromCharCode(97 + i)}.</span>
              {opt}
            </button>
          );
        })}
      </div>
      {picked && (
        <p
          className="mono fade-in-up mt-3 text-sm"
          style={{ color: picked === ex.answer ? 'var(--sage-deep)' : 'var(--crimson)' }}
        >
          {picked === ex.answer ? '✓ Correcto' : '✗ Era ' + ex.answer}
        </p>
      )}
    </div>
  );
}

export function Leccion({ lessonId, onBack }: Props) {
  const [step, setStep] = useState(0); // 0 = explicación, 1..n = ejercicios
  const [results, setResults] = useState<boolean[]>([]);

  // Contenido real cargado desde src/content/lessons/; si el id no tiene
  // lección (p. ej. unidades de conversación aún sin contenido), FL-002 demo.
  const loaded = getLesson(lessonId);
  const lesson = loaded
    ? {
        id: loaded.id,
        title: loaded.title,
        titleKr: loaded.titleKr ?? loaded.title,
        source: loaded.source,
        explanation: loaded.explanation ?? '',
        structure: loaded.structure ?? [],
        examples: loaded.examples ?? [],
        items: loaded.items,
      }
    : {
        id: demoLesson.id,
        title: demoLesson.title,
        titleKr: '이에요 / 예요',
        source: demoLesson.source,
        explanation: demoLesson.explanation,
        structure: demoLesson.structure,
        examples: demoLesson.examples,
        items: demoLesson.exercises,
      };

  const ex: Exercise | undefined = lesson.items[step - 1];
  const total = lesson.items.length;
  const finished = step > total;
  const score = useMemo(() => results.filter(Boolean).length, [results]);

  // Persiste cada resultado (RF-007) además del marcador en pantalla
  const record = (ok: boolean) => {
    if (!ex) return;
    progressStore.recordResult(lesson.id, ex.id, ok);
    setResults((r) => [...r, ok]);
  };

  // RN-001: la ruta propone, no bloquea — las unidades sin contenido aún
  // abren la lección de demostración para no cerrar la puerta al alumno.
  const isFallback = !loaded;
  const unit = pathUnits.find((u) => u.id === lessonId);

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-10 md:px-10">
      <button type="button" onClick={onBack} className="link-prefix fade-in-up">
        <ArrowLeft size={14} className="mr-1 inline" /> volver a la ruta
      </button>

      <header className="fade-in-up stagger-1 mt-6">
        <p className="eyebrow">{lesson.source}</p>
        <h1 className="kr mt-2 text-3xl font-semibold leading-tight md:text-4xl">
          <span className="hl-mint">{lesson.titleKr}</span>
        </h1>
        {unit && (
          <p className="hand mt-2 text-2xl" style={{ color: 'var(--ink-2)' }}>
            {lesson.title}
          </p>
        )}
        {isFallback && (
          <p className="mono fade-in-up mt-2 text-[11px]" style={{ color: 'var(--ink-3)' }}>
            esta unidad aún no tiene contenido propio — mostrando la lección de muestra (FL-002)
          </p>
        )}
      </header>

      {/* Progreso de la lección */}
      <div className="mono fade-in-up stagger-2 mt-6 flex items-center gap-3 text-[11px]" style={{ color: 'var(--ink-3)' }}>
        <span>{step === 0 ? 'explicación' : finished ? 'fin' : `ejercicio ${step} de ${total}`}</span>
        <div className="flex gap-1">
          {Array.from({ length: total + 1 }).map((_, i) => (
            <span
              key={i}
              className="inline-block h-1 w-8"
              style={{
                background: i < step ? 'var(--ink)' : i === step ? 'var(--butter)' : 'var(--line)',
                outline: '1px solid var(--line-strong)',
              }}
            />
          ))}
        </div>
      </div>

      <main className="mt-8">
        {step === 0 && (
          <section className="fade-in-up">
            {/* Apunte de estudio: explicación con resaltadores */}
            {lesson.explanation && (
              <div className="paper-card taped mt-4 p-6">
                <p className="hand text-2xl leading-none" style={{ color: 'var(--sage-deep)' }}>
                  ¿cómo funciona?
                </p>
                <p className="mt-3 max-w-prose text-lg leading-relaxed">{lesson.explanation}</p>
              </div>
            )}

            {lesson.structure.length > 0 && (
            <div className="mt-8 space-y-3">
              {lesson.structure.map((s, i) => (
                <div
                  key={s.kr}
                  className="paper-card fade-in-up flex flex-wrap items-baseline gap-x-3 px-5 py-4"
                  style={{ animationDelay: `${i * 80}ms` }}
                >
                  <span className="hand text-xl leading-none" style={{ color: 'var(--ink-3)' }}>
                    {i + 1}.
                  </span>
                  <span className="kr text-2xl font-semibold">{s.kr}</span>
                  <span className="mono text-[11px]" style={{ color: 'var(--ink-3)' }}>{s.es}</span>
                  <span className={`kr text-2xl font-semibold ${i === 0 ? 'hl-blue' : 'hl-pink'}`}>{s.glue}</span>
                  <span className="mono" style={{ color: 'var(--ink-3)' }}>→</span>
                  <span className="kr hl-mint text-2xl font-semibold">{s.result}</span>
                </div>
              ))}
            </div>
            )}

            {lesson.examples.length > 0 && (
            <div className="mt-8">
              <p className="hand mb-3 text-2xl leading-none" style={{ color: 'var(--sage-deep)' }}>
                escucha los ejemplos
              </p>
              <ul className="space-y-2">
                {lesson.examples.map((e, i) => (
                  <li
                    key={e.kr}
                    className="paper-card fade-in-up flex items-center justify-between gap-4 px-5 py-3"
                    style={{ animationDelay: `${i * 80}ms` }}
                  >
                    <div className="flex items-baseline gap-4">
                      <span className="kr text-xl">{e.kr}</span>
                      <span className="text-sm" style={{ color: 'var(--ink-2)' }}>{e.es}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => speak(e.kr)}
                      className="mono flex cursor-pointer items-center gap-2 text-xs transition-colors duration-150 hover:bg-[var(--butter)] px-2 py-1"
                      aria-label={`escuchar ${e.kr}`}
                    >
                      <Volume2 size={15} strokeWidth={1.5} /> escuchar
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            )}

            <button type="button" className="btn-ink mt-8" onClick={() => setStep(1)}>
              A practicar <ArrowRight size={15} strokeWidth={1.5} />
            </button>
          </section>
        )}

        {ex && !finished && (
          <section key={ex.id} className="fade-in-up">
            {ex.kind === 'hangul-writing' || ex.kind === 'dialogue-completion' ? (
              <WritingExercise
                ex={ex}
                onResult={(ok) => record(ok)}
              />
            ) : (
              <ChoiceExercise
                ex={ex}
                listening={ex.kind === 'listening'}
                onResult={(ok) => record(ok)}
              />
            )}
            <div className="mt-8 flex justify-end">
              <button type="button" className="btn-ink" onClick={() => setStep(step + 1)}>
                {step === total ? 'Ver resultado' : 'Siguiente'} <ArrowRight size={15} strokeWidth={1.5} />
              </button>
            </div>
          </section>
        )}

        {finished && (
          <section className="fade-in-up paper-card p-8 text-center">
            <p className="hand text-3xl" style={{ color: 'var(--sage-deep)' }}>¡lección completada!</p>
            <p className="kr mt-4 text-6xl font-light">
              <span className="hl-green">{score}</span><span style={{ color: 'var(--ink-3)' }}>/{total}</span>
            </p>
            <p className="mt-3 text-base" style={{ color: 'var(--ink-2)' }}>
              {score === total
                ? 'Perfecto. La ruta ya registró tu dominio de esta estructura.'
                : 'Bien. La ruta te sugerirá repasar esta estructura en unos días.'}
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <button type="button" className="btn-ghost" onClick={() => { setStep(0); setResults([]); }}>
                repetir lección
              </button>
              <button type="button" className="btn-ink" onClick={onBack}>
                volver a la ruta <ArrowRight size={15} strokeWidth={1.5} />
              </button>
            </div>
          </section>
        )}
      </main>

      <p className="mono mt-10 text-center text-[11px]" style={{ color: 'var(--ink-3)' }}>
        {isFallback ? 'prototipo · lección de demostración (FL-002)' : lesson.source}
      </p>
    </div>
  );
}
