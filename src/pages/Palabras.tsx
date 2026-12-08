import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ChevronDown, Headphones, Search, RotateCcw } from 'lucide-react';
import { vocabulary, vocabularyCategories, categoryLabel, studyUnits, sejongVocabulary, sejongUnits } from '@/content/vocabulary';
import type { VocabularyCollection, VocabularyWord } from '@/content/vocabulary';
import { HangulKeyboard, composerText, emptyComposer } from '@/components/HangulKeyboard';
import type { ComposerState } from '@/engine/hangul';
import { checkAnswer } from '@/engine/hangul';
import { progressStore } from '@/engine/progress/store';
import { useProgress } from '@/engine/progress/useProgress';

type Feedback = 'idle' | 'correct' | 'wrong';
const TOPIK_PROGRESS_ID = 'topik-vocabulary';
const SEJONG_PROGRESS_ID = 'sejong-vocabulary';

interface CollectionOption {
  id: VocabularyCollection;
  label: string;
  family: 'topik' | 'sejong';
  words: VocabularyWord[];
  units: { id: string; label: string; words: number }[];
}

const collections: CollectionOption[] = [
  ...([1, 2] as const).map((level) => ({
    id: `topik-${level}` as VocabularyCollection,
    label: `TOPIK ${level}`,
    family: 'topik' as const,
    words: vocabulary.filter((word) => word.level === level),
    units: studyUnits.filter((item) => item.level === level)
      .map((item) => ({ id: item.id, label: `TOPIK ${item.level} · unidad ${item.id.split('-')[2]}`, words: item.words })),
  })),
  ...([1, 2] as const).map((book) => ({
    id: `sejong-${book}` as VocabularyCollection,
    label: `King Sejong ${book}`,
    family: 'sejong' as const,
    words: sejongVocabulary[book],
    units: sejongUnits.filter((item) => item.book === book)
      .map((item) => ({ id: item.id, label: `${item.label} · ${item.title}`, words: item.words })),
  })),
];

const sejongTotal = sejongVocabulary[1].length + sejongVocabulary[2].length;
const unitLabel = (option: CollectionOption, unitId: string) =>
  option.family === 'topik' ? unitId.replace('topik-', 'unidad ') : option.units.find((item) => item.id === unitId)?.label ?? '';

function speak(text: string) {
  if (!('speechSynthesis' in window)) return;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'ko-KR';
  utterance.rate = 0.85;
  const koreanVoice = window.speechSynthesis.getVoices().find((voice) => voice.lang.startsWith('ko'));
  if (koreanVoice) utterance.voice = koreanVoice;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

export function Palabras() {
  const progress = useProgress();
  const [collectionId, setCollectionId] = useState<VocabularyCollection>('topik-1');
  const [category, setCategory] = useState('all');
  const [unit, setUnit] = useState('all');
  const [query, setQuery] = useState('');
  const [currentId, setCurrentId] = useState(vocabulary[0]?.korean ?? '');
  const [composer, setComposer] = useState<ComposerState>(emptyComposer);
  const [feedback, setFeedback] = useState<Feedback>('idle');
  const [showAnswer, setShowAnswer] = useState(false);
  const [explorerOpen, setExplorerOpen] = useState(false);

  const collection = collections.find((item) => item.id === collectionId) ?? collections[0];
  const isSejong = collection.family === 'sejong';
  const progressId = isSejong ? SEJONG_PROGRESS_ID : TOPIK_PROGRESS_ID;
  const familyTotal = isSejong ? sejongTotal : vocabulary.length;
  const completed = progress.lessons[progressId]?.exercises ?? {};
  const completeCount = isSejong
    ? [...sejongVocabulary[1], ...sejongVocabulary[2]].filter((word) => (completed[word.korean]?.correct ?? 0) > 0).length
    : vocabulary.filter((word) => (completed[word.korean]?.correct ?? 0) > 0).length;
  const visibleWords = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('es');
    return collection.words.filter((word) =>
      (category === 'all' || word.category === category)
      && (unit === 'all' || word.unit === unit)
      && (!normalizedQuery || `${word.korean} ${word.spanish}`.toLocaleLowerCase('es').includes(normalizedQuery)),
    );
  }, [collection, category, unit, query]);

  const current = visibleWords.find((word) => word.korean === currentId) ?? visibleWords[0];
  const composerValue = composerText(composer);
  const currentIndex = current ? visibleWords.indexOf(current) : -1;
  const categoryOptions = vocabularyCategories
    .map(([id, label]) => ({ id, label, count: collection.words.filter((word) => word.category === id).length }))
    .filter((item) => item.count > 0);
  const unitOptions = collection.units;

  useEffect(() => {
    setComposer(emptyComposer);
    setFeedback('idle');
    setShowAnswer(false);
  }, [current?.korean]);

  const openWord = (word: VocabularyWord, closeExplorer = true) => {
    setCurrentId(word.korean);
    setComposer(emptyComposer);
    setFeedback('idle');
    setShowAnswer(false);
    if (closeExplorer) setExplorerOpen(false);
  };

  const selectCollection = (next: VocabularyCollection) => {
    setCollectionId(next);
    setCategory('all');
    setUnit('all');
    setQuery('');
    const nextWord = collections.find((item) => item.id === next)?.words[0];
    if (nextWord) openWord(nextWord, false);
  };

  const check = () => {
    if (!current || !composerValue.trim()) return;
    const correct = checkAnswer(composerValue, current.writing);
    setFeedback(correct ? 'correct' : 'wrong');
    if (correct) setShowAnswer(true);
    progressStore.recordResult(progressId, current.korean, correct);
  };

  const move = (direction: -1 | 1) => {
    if (!visibleWords.length) return;
    const nextIndex = (currentIndex + direction + visibleWords.length) % visibleWords.length;
    openWord(visibleWords[nextIndex]);
  };

  const filterCategory = (next: string) => {
    setCategory(next);
    setUnit('all');
    setQuery('');
  };

  const filterUnit = (next: string) => {
    setUnit(next);
    setCategory('all');
    setQuery('');
  };

  return (
    <main className="mx-auto min-h-[calc(100dvh-57px)] w-full max-w-5xl px-5 py-7 sm:px-8 md:min-h-dvh md:px-10 md:py-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Tu vocabulario {isSejong ? 'King Sejong' : 'TOPIK'}</p>
            <h1 className="mt-2 text-3xl font-light leading-tight md:text-4xl">Aprende una palabra <span className="hand hl-mint">al escribirla</span>.</h1>
            <p className="mt-2 text-sm" style={{ color: 'var(--ink-2)' }}>Lee el significado, escucha el sonido y forma el Hangul.</p>
          </div>
          <div className="min-w-44 sm:text-right">
            <p className="mono text-xs" style={{ color: 'var(--ink-2)' }}>{completeCount} de {familyTotal} practicadas</p>
            <div className="mt-2 h-1 w-full sm:ml-auto sm:max-w-44" style={{ background: 'var(--line)' }}>
              <div className="h-full transition-[width] duration-300" style={{ background: 'var(--sage-deep)', width: `${familyTotal ? (completeCount / familyTotal) * 100 : 0}%` }} />
            </div>
          </div>
      </header>

      <section className="mt-6 flex flex-wrap items-center justify-between gap-3" aria-label="Seleccionar nivel y explorar palabras">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Agrupar palabras por nivel">
            {(['topik', 'sejong'] as const).map((family) => (
              <div key={family} className="inline-flex border" style={{ borderColor: 'var(--line-strong)' }} role="group" aria-label={family === 'topik' ? 'Nivel TOPIK' : 'Libro King Sejong'}>
                {collections.filter((item) => item.family === family).map((item, index) => (
                  <button key={item.id} type="button" onClick={() => selectCollection(item.id)} aria-pressed={collectionId === item.id}
                    className="mono cursor-pointer px-4 py-2 text-xs transition-colors focus-visible:outline-2"
                    style={{ background: collectionId === item.id ? 'var(--butter)' : 'var(--paper-warm)', borderRight: index === 0 ? '1px solid var(--line-strong)' : undefined }}>
                    {item.label}<span className="ml-1 opacity-60">· {item.words.length}</span>
                  </button>
                ))}
              </div>
            ))}
          </div>
          <button type="button" onClick={() => setExplorerOpen((open) => !open)} aria-expanded={explorerOpen} aria-controls="word-explorer"
            className="btn-ghost" style={explorerOpen ? { background: 'var(--butter)' } : undefined}>
            <Search size={14} />
            {explorerOpen ? 'Ocultar vocabulario' : 'Explorar vocabulario'}
            <span className="mono text-[10px]" style={{ color: 'var(--ink-3)' }}>{visibleWords.length}</span>
            <ChevronDown size={14} className={`transition-transform duration-200 ${explorerOpen ? 'rotate-180' : ''}`} />
          </button>
      </section>

      <section id="word-explorer" hidden={!explorerOpen} className="fade-in-up mt-3 border p-4 sm:p-5" style={{ background: 'var(--paper-warm)', borderColor: 'var(--line)' }} aria-label="Explorador de vocabulario">
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(12rem,0.8fr)_minmax(12rem,0.8fr)]">
            <label className="flex min-w-0 items-center gap-2 border px-3" style={{ borderColor: 'var(--line-strong)', background: 'var(--paper)' }}>
              <Search size={14} className="shrink-0" style={{ color: 'var(--ink-3)' }} />
              <span className="sr-only">Buscar palabra</span>
              <input id="word-search" className="mono min-w-0 flex-1 bg-transparent py-2 text-xs outline-none placeholder:opacity-60" value={query} onChange={(event) => { setQuery(event.target.value); setCategory('all'); setUnit('all'); }} placeholder="Coreano o español" />
            </label>
            <label className="sr-only" htmlFor="word-category">Categoría</label>
            <select id="word-category" className="mono min-w-0 border bg-transparent px-3 py-2 text-xs" style={{ borderColor: 'var(--line-strong)' }} value={category} onChange={(event) => filterCategory(event.target.value)}>
              <option value="all">Todas las categorías</option>
              {categoryOptions.map((item) => <option key={item.id} value={item.id}>{item.label} · {item.count}</option>)}
            </select>
            <label className="sr-only" htmlFor="word-unit">Unidad</label>
            <select id="word-unit" className="mono min-w-0 border bg-transparent px-3 py-2 text-xs" style={{ borderColor: 'var(--line-strong)' }} value={unit} onChange={(event) => filterUnit(event.target.value)}>
              <option value="all">Todas las unidades</option>
              {unitOptions.map((item) => <option key={item.id} value={item.id}>{item.label} · {item.words}</option>)}
            </select>
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-3">
            <p className="eyebrow">{visibleWords.length} palabras en esta selección</p>
            <p className="mono hidden text-[10px] sm:block" style={{ color: 'var(--ink-3)' }}>Selecciona una para practicarla</p>
          </div>
          <div className="mt-2 grid max-h-52 grid-cols-1 gap-x-3 overflow-y-auto border-t pt-2 sm:grid-cols-2" style={{ borderColor: 'var(--line)' }}>
            {visibleWords.slice(0, query ? 120 : 72).map((word) => {
              const isComplete = (completed[word.korean]?.correct ?? 0) > 0;
              return (
                <button key={word.korean} type="button" onClick={() => openWord(word)} aria-current={current.korean === word.korean ? 'true' : undefined}
                  className="flex min-w-0 cursor-pointer items-center gap-2 px-2 py-1.5 text-left transition-colors hover:bg-[var(--butter-soft)]"
                  style={{ background: current.korean === word.korean ? 'var(--butter)' : undefined }}>
                  <span className="kr min-w-14 text-base">{word.writing}</span>
                  <span className="min-w-0 flex-1 truncate text-xs" style={{ color: 'var(--ink-2)' }}>{word.spanish}</span>
                  {isComplete && <Check size={13} aria-label="practicada" style={{ color: 'var(--sage-deep)' }} />}
                </button>
              );
            })}
            {visibleWords.length > (query ? 120 : 72) && <p className="mono px-2 py-2 text-[10px]" style={{ color: 'var(--ink-3)' }}>Refina la búsqueda para ver más resultados.</p>}
            {visibleWords.length === 0 && <p className="mono px-2 py-3 text-xs" style={{ color: 'var(--ink-3)' }}>No hay coincidencias. Prueba otra búsqueda o categoría.</p>}
          </div>
      </section>

      {current ? <>
        <p className="eyebrow mt-5">{collection.label} · {categoryLabel(current.category)} · {String(currentIndex + 1).padStart(2, '0')} / {visibleWords.length}</p>
        <section className="paper-card mt-6 p-5 sm:p-7" aria-label="Práctica de vocabulario">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="eyebrow">Escribe en coreano</p>
                  <p className="mt-2 text-2xl font-medium">{current.spanish}</p>
                  <p className="mono mt-1 text-xs" style={{ color: 'var(--ink-3)' }}>{current.typeLabel} · {current.writing.length} {current.writing.length === 1 ? 'bloque' : 'bloques'} de Hangul</p>
                </div>
                <button type="button" className="btn-ghost" onClick={() => speak(current.writing)} aria-label={`Escuchar pronunciación de ${current.spanish}`}><Headphones size={15} /> Escuchar</button>
              </div>

              <div className="mt-6 border-b-2 px-3 py-4 text-center" style={{ borderColor: feedback === 'correct' ? 'var(--sage-deep)' : feedback === 'wrong' ? 'var(--crimson)' : 'var(--line-strong)', background: 'var(--paper)' }} aria-live="polite">
                <span className="kr text-4xl tracking-wide sm:text-5xl">{composerValue || <span className="text-2xl" style={{ color: 'var(--ink-3)' }}>tu respuesta</span>}</span>
              </div>

              {(feedback !== 'idle' || showAnswer) && <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm" role="status" style={{ color: feedback === 'correct' ? 'var(--sage-deep)' : feedback === 'wrong' ? 'var(--crimson)' : 'var(--ink-2)' }}>
                <span>{feedback === 'correct' ? '¡Correcto! La palabra ya quedó registrada.' : feedback === 'wrong' ? 'Todavía no coincide. Revisa el orden y vuelve a intentarlo.' : 'Respuesta:'}</span>
                {showAnswer && <span className="kr text-lg" style={{ color: 'var(--ink)' }}>{current.writing}</span>}
              </div>}

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <button type="button" className="link-prefix" onClick={() => setShowAnswer((shown) => !shown)}>{showAnswer ? 'Ocultar respuesta' : 'Ver respuesta'}</button>
                <button type="button" className="btn-ghost" onClick={() => { setComposer(emptyComposer); setFeedback('idle'); setShowAnswer(false); }}><RotateCcw size={13} /> Borrar</button>
              </div>

              <div className="mt-4 border-t pt-5" style={{ borderColor: 'var(--line)' }}>
                <HangulKeyboard state={composer} onChange={(next) => { setComposer(next); setFeedback('idle'); }} onSubmit={check} />
              </div>
        </section>

        <footer className="mt-4 flex items-center justify-between gap-3">
          <button type="button" className="btn-ghost disabled:cursor-not-allowed disabled:opacity-40" onClick={() => move(-1)} disabled={currentIndex <= 0}><ArrowLeft size={14} /> Anterior</button>
          <span className="mono hidden text-center text-[10px] sm:block" style={{ color: 'var(--ink-3)' }}>{unitLabel(collection, current.unit)}</span>
          <button type="button" className="btn-ink" onClick={() => move(1)}>{currentIndex === visibleWords.length - 1 ? 'Volver al inicio' : 'Siguiente'} <ArrowRight size={14} /></button>
        </footer>
      </> : <section className="paper-card mt-16 p-8 text-center">
        <h1 className="text-2xl font-medium">No encontramos palabras</h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--ink-2)' }}>Prueba con otra búsqueda o cambia los filtros.</p>
        <button type="button" className="btn-ghost mt-4" onClick={() => { setQuery(''); setCategory('all'); setUnit('all'); }}>Mostrar todas las palabras</button>
      </section>}
    </main>
  );
}
