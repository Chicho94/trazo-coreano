import { useEffect } from 'react';
import {
  type ComposerState,
  pushJamo,
  popJamo,
  composerText,
  emptyComposer,
} from '@/engine/hangul';
import { Delete, CornerDownLeft } from 'lucide-react';

const ROWS: string[][] = [
  ['ㅂ','ㅈ','ㄷ','ㄱ','ㅅ','ㅛ','ㅕ','ㅑ','ㅐ','ㅔ'],
  ['ㅁ','ㄴ','ㅇ','ㄹ','ㅎ','ㅗ','ㅓ','ㅏ','ㅣ'],
  ['ㅋ','ㅌ','ㅊ','ㅍ','ㅠ','ㅜ','ㅡ'],
];

const LABELS: Record<string, string> = {
  'ㅂ':'Q','ㅈ':'W','ㄷ':'E','ㄱ':'R','ㅅ':'T','ㅛ':'Y','ㅕ':'U','ㅑ':'I','ㅐ':'O','ㅔ':'P',
  'ㅁ':'A','ㄴ':'S','ㅇ':'D','ㄹ':'F','ㅎ':'G','ㅗ':'H','ㅓ':'J','ㅏ':'K','ㅣ':'L',
  'ㅋ':'Z','ㅌ':'X','ㅊ':'C','ㅍ':'V','ㅠ':'B','ㅜ':'N','ㅡ':'M',
};

interface Props {
  state: ComposerState;
  onChange: (s: ComposerState) => void;
  onSubmit: () => void;
}

/* Teclado físico: QWERTY → jamo (distribución 2-set estándar) */
const KEY_TO_JAMO: Record<string, string> = {};
for (const [jamo, latin] of Object.entries(LABELS)) {
  KEY_TO_JAMO[latin.toLowerCase()] = jamo;
}
/* Con Shift: consonantes dobles y vocales compuestas con y */
const SHIFT_JAMO: Record<string, string> = {
  q: 'ㅃ', w: 'ㅉ', e: 'ㄸ', r: 'ㄲ', t: 'ㅆ', o: 'ㅒ', p: 'ㅖ',
};

export function HangulKeyboard({ state, onChange, onSubmit }: Props) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        onSubmit();
        return;
      }
      if (e.key === 'Backspace') {
        e.preventDefault();
        onChange(popJamo(state));
        return;
      }
      if (e.key === ' ') {
        e.preventDefault();
        onChange({ done: composerText(state) + ' ', lead: '', vowel: '', tail: '' });
        return;
      }
      const k = e.key.toLowerCase();
      const jamo = e.shiftKey ? SHIFT_JAMO[k] ?? KEY_TO_JAMO[k] : KEY_TO_JAMO[k];
      if (jamo) {
        e.preventDefault();
        onChange(pushJamo(state, jamo));
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [state, onChange, onSubmit]);

  return (
    <div className="w-full select-none">
      <div className="flex flex-col items-center gap-1.5">
        {ROWS.map((row, i) => (
          <div key={i} className="flex w-full justify-center gap-1 sm:gap-1.5" style={{ paddingLeft: i * 14 }}>
            {row.map((j) => (
              <button
                key={j}
                type="button"
                onClick={() => onChange(pushJamo(state, j))}
                className="kr paper-card flex h-11 min-w-0 max-w-11 flex-1 flex-col items-center justify-center text-lg transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[var(--butter)] active:translate-y-0 cursor-pointer sm:h-12"
                aria-label={`letra ${j}`}
              >
                <span>{j}</span>
                <span className="mono text-[9px]" style={{ color: 'var(--ink-3)' }}>
                  {LABELS[j]}
                </span>
              </button>
            ))}
            {i === 2 && (
              <button
                type="button"
                onClick={() => onChange(popJamo(state))}
                className="paper-card flex h-12 w-14 items-center justify-center transition-colors duration-150 hover:bg-[var(--butter)] cursor-pointer"
                aria-label="borrar letra"
              >
                <Delete size={17} strokeWidth={1.5} />
              </button>
            )}
          </div>
        ))}
        <div className="flex gap-1.5" style={{ paddingLeft: 14 }}>
          <button
            type="button"
            onClick={() =>
              onChange({ done: composerText(state) + ' ', lead: '', vowel: '', tail: '' })
            }
            className="paper-card mono h-12 w-48 text-xs transition-colors duration-150 hover:bg-[var(--butter)] cursor-pointer"
          >
            espacio
          </button>
          <button
            type="button"
            onClick={onSubmit}
            className="flex h-12 w-14 items-center justify-center transition-colors duration-150 cursor-pointer"
            style={{ background: 'var(--ink)', color: 'var(--paper-warm)' }}
            aria-label="comprobar"
          >
            <CornerDownLeft size={17} strokeWidth={1.5} />
          </button>
        </div>
      </div>
      <p className="mono mt-3 text-center text-[11px]" style={{ color: 'var(--ink-3)' }}>
        puedes escribir con tu teclado físico (Q=ㅂ, W=ㅈ…) · espacio separa palabras · ⌫ borra · Enter comprueba
      </p>
    </div>
  );
}

export { emptyComposer, composerText };
