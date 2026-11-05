import { useRef, useState } from 'react';
import { Download, Upload, TriangleAlert, DatabaseBackup } from 'lucide-react';
import { progressStore } from '@/engine/progress/store';
import { lessonMastery, useProgress } from '@/engine/progress/useProgress';
import { pathUnits } from '@/content/path';
import { vocabulary } from '@/content/vocabulary';

function downloadJson(filename: string, json: string) {
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function Progreso() {
  const data = useProgress();
  const fileRef = useRef<HTMLInputElement>(null);
  const [importMsg, setImportMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const corrupted = progressStore.hadCorruptedRead();

  const rows = pathUnits.map((u) => ({ unit: u, ...lessonMastery(data, u.id) }));
  const active = rows.filter((r) => r.attempts > 0);
  const totalAttempts = active.reduce((n, r) => n + r.attempts, 0);
  const totalCorrect = active.reduce((n, r) => n + r.correct, 0);
  const wordAttempts = Object.values(data.lessons['topik-vocabulary']?.exercises ?? {});
  const wordsPracticed = wordAttempts.filter((word) => word.correct > 0).length;
  const wordAttemptCount = wordAttempts.reduce((sum, word) => sum + word.attempts, 0);
  const wordCorrectCount = wordAttempts.reduce((sum, word) => sum + word.correct, 0);
  const allAttempts = totalAttempts + wordAttemptCount;
  const allCorrect = totalCorrect + wordCorrectCount;

  const onExport = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    downloadJson(`trazo-progreso-${stamp}.json`, progressStore.export());
  };

  const onImportFile = async (file: File) => {
    try {
      progressStore.import(await file.text());
      setImportMsg({ ok: true, text: `Progreso importado desde «${file.name}».` });
    } catch (e) {
      setImportMsg({ ok: false, text: e instanceof Error ? e.message : 'No se pudo importar el archivo.' });
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-10 md:px-10">
      <header className="fade-in-up">
        <p className="eyebrow">tu cuaderno</p>
        <h1 className="mt-2 text-3xl font-semibold leading-tight md:text-4xl">
          Progreso <span className="hand text-3xl" style={{ color: 'var(--ink-2)' }}>— lo que vas dominando</span>
        </h1>
      </header>

      {/* RN-004: aviso de almacenamiento local */}
      <div
        className="paper-card fade-in-up stagger-1 mt-6 flex items-start gap-3 px-5 py-4"
        style={{ background: 'var(--butter)' }}
      >
        <TriangleAlert size={18} strokeWidth={1.5} className="mt-0.5 shrink-0" style={{ color: 'var(--crimson)' }} />
        <p className="text-sm leading-relaxed">
          Tu progreso <strong>vive solo en este navegador</strong>. Si limpias los datos del sitio se pierde.
          Expórtalo de vez en cuando y guárdalo como respaldo.
        </p>
      </div>

      {/* FL-003: aviso de lectura corrupta */}
      {corrupted && (
        <div className="paper-card fade-in-up mt-4 flex items-start gap-3 px-5 py-4" style={{ borderColor: 'var(--crimson)' }}>
          <DatabaseBackup size={18} strokeWidth={1.5} className="mt-0.5 shrink-0" style={{ color: 'var(--crimson)' }} />
          <p className="text-sm leading-relaxed">
            Encontramos datos de progreso dañados y empezamos de cero para no romper nada.
            Guardamos una copia cruda en el navegador (<span className="mono">trazo.progress.v1.corrupt-backup</span>)
            y, si tienes un respaldo exportado, puedes importarlo abajo.
          </p>
        </div>
      )}

      {/* Resumen */}
      <section className="fade-in-up stagger-2 mt-8">
        <div className="paper-card mb-6 flex flex-wrap items-center justify-between gap-4 px-5 py-4">
          <div>
            <p className="eyebrow">Vocabulario TOPIK</p>
            <p className="mt-1 text-lg font-medium">{wordsPracticed} de {vocabulary.length} palabras practicadas</p>
          </div>
          <span className="mono text-xs" style={{ color: 'var(--ink-2)' }}>
            {wordAttemptCount === 0
              ? 'escribe tu primera palabra para empezar'
              : `${wordCorrectCount} aciertos de ${wordAttemptCount} intentos · ${Math.round((wordCorrectCount / wordAttemptCount) * 100)}%`}
          </span>
        </div>
        <div className="mono flex items-baseline gap-4 text-[12px]" style={{ color: 'var(--ink-3)' }}>
          <span>
            {allAttempts === 0
              ? 'aún no hay intentos registrados — haz una lección para empezar'
              : `${allCorrect} aciertos de ${allAttempts} intentos · ${Math.round((allCorrect / allAttempts) * 100)}%`}
          </span>
        </div>

        <ul className="mt-4 space-y-2">
          {rows.map(({ unit, attempts, correct, mastery }) => (
            <li key={unit.id} className="paper-card flex items-center gap-4 px-4 py-3">
              <span className="mono w-10 text-[11px]" style={{ color: 'var(--ink-3)' }}>
                {unit.id}
              </span>
              <div className="min-w-0 flex-1">
                <p className="kr truncate text-lg">{unit.titleKr}</p>
                <p className="truncate text-sm" style={{ color: 'var(--ink-2)' }}>{unit.title}</p>
              </div>
              <div className="mono shrink-0 text-right text-[12px]" style={{ color: 'var(--ink-2)' }}>
                {attempts === 0 ? (
                  <span style={{ color: 'var(--ink-3)' }}>sin intentos</span>
                ) : (
                  <>
                    <span className="hand text-xl" style={{ color: 'var(--sage-deep)' }}>
                      {Math.round(mastery * 100)}%
                    </span>
                    <br />
                    {correct}/{attempts}
                  </>
                )}
              </div>
              <div className="hidden h-1.5 w-24 shrink-0 overflow-hidden rounded-full sm:block" style={{ background: 'var(--line-strong)' }}>
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${Math.round(mastery * 100)}%`, background: 'var(--sage-deep)' }}
                />
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Respaldo */}
      <section className="fade-in-up stagger-3 mt-10">
        <h2 className="text-xl font-semibold">
          Respaldo <span className="hand text-xl" style={{ color: 'var(--ink-2)' }}>— exportar e importar</span>
        </h2>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" className="btn-ink" onClick={onExport}>
            <Download size={15} strokeWidth={1.5} className="mr-1.5 inline" /> Exportar progreso (JSON)
          </button>
          <button type="button" className="btn-ghost" onClick={() => fileRef.current?.click()}>
            <Upload size={15} strokeWidth={1.5} className="mr-1.5 inline" /> Importar respaldo
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void onImportFile(f);
              e.target.value = '';
            }}
          />
        </div>
        {importMsg && (
          <p className="mono fade-in-up mt-3 text-sm" style={{ color: importMsg.ok ? 'var(--sage-deep)' : 'var(--crimson)' }}>
            {importMsg.ok ? '✓ ' : '✗ '}
            {importMsg.text}
          </p>
        )}
      </section>
    </div>
  );
}
