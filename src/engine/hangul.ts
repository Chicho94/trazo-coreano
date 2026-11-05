/**
 * Motor Hangul — composición de jamo en sílabas (bloques).
 * Núcleo del ejercicio de escritura (FL-002). Se probará con Vitest
 * antes de la implementación real (ver architecture-v0.1.md §5).
 *
 * Prototipo: implementación funcional de composición L-V-(T).
 */

// Índices Unicode Hangul
const CHO = [
  'ㄱ','ㄲ','ㄴ','ㄷ','ㄸ','ㄹ','ㅁ','ㅂ','ㅃ','ㅅ','ㅆ','ㅇ','ㅈ','ㅉ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ',
];
const JUNG = [
  'ㅏ','ㅐ','ㅑ','ㅒ','ㅓ','ㅔ','ㅕ','ㅖ','ㅗ','ㅘ','ㅙ','ㅚ','ㅛ','ㅜ','ㅝ','ㅞ','ㅟ','ㅠ','ㅡ','ㅢ','ㅣ',
];
const JONG = [
  '','ㄱ','ㄲ','ㄳ','ㄴ','ㄵ','ㄶ','ㄷ','ㄹ','ㄺ','ㄻ','ㄼ','ㄽ','ㄾ','ㄿ','ㅀ','ㅁ','ㅂ','ㅄ','ㅅ','ㅆ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ',
];

// Vocales compuestas: [a, b] -> compuesta
const DOUBLE_JUNG: Record<string, string> = {
  'ㅗㅏ': 'ㅘ', 'ㅗㅐ': 'ㅙ', 'ㅗㅣ': 'ㅚ',
  'ㅜㅓ': 'ㅝ', 'ㅜㅔ': 'ㅞ', 'ㅜㅣ': 'ㅟ',
  'ㅡㅣ': 'ㅢ',
};

// Consonantes finales compuestas
const DOUBLE_JONG: Record<string, string> = {
  'ㄱㅅ': 'ㄳ', 'ㄴㅈ': 'ㄵ', 'ㄴㅎ': 'ㄶ',
  'ㄹㄱ': 'ㄺ', 'ㄹㅁ': 'ㄻ', 'ㄹㅂ': 'ㄼ', 'ㄹㅅ': 'ㄽ',
  'ㄹㅌ': 'ㄾ', 'ㄹㅍ': 'ㄿ', 'ㄹㅎ': 'ㅀ', 'ㅂㅅ': 'ㅄ',
};

// Dobles iniciales
const DOUBLE_CHO: Record<string, string> = {
  'ㄱㄱ': 'ㄲ', 'ㄷㄷ': 'ㄸ', 'ㅂㅂ': 'ㅃ', 'ㅅㅅ': 'ㅆ', 'ㅈㅈ': 'ㅉ',
};

export function isConsonant(ch: string): boolean {
  return CHO.includes(ch);
}
export function isVowel(ch: string): boolean {
  return JUNG.includes(ch);
}

function compose(cho: string, jung: string, jong = ''): string {
  const ci = CHO.indexOf(cho);
  const vi = JUNG.indexOf(jung);
  const ti = JONG.indexOf(jong);
  if (ci < 0 || vi < 0 || ti < 0) return cho + jung + jong;
  return String.fromCharCode(0xac00 + ci * 588 + vi * 28 + ti);
}

/** Estado del compositor: sílabas terminadas + sílaba en curso */
export interface ComposerState {
  done: string;   // texto ya compuesto (string de sílabas)
  lead: string;   // consonante inicial en curso ('' si ninguna)
  vowel: string;  // vocal en curso
  tail: string;   // batchim en curso
}

export const emptyComposer: ComposerState = { done: '', lead: '', vowel: '', tail: '' };

/** Texto visible: lo compuesto + la sílaba en curso */
export function composerText(s: ComposerState): string {
  let cur = '';
  if (s.lead && s.vowel) cur = compose(s.lead, s.vowel, s.tail);
  else if (s.lead) cur = s.lead;
  else if (s.vowel) cur = s.vowel;
  return s.done + cur;
}

function flush(s: ComposerState): ComposerState {
  return { done: composerText(s), lead: '', vowel: '', tail: '' };
}

/** Añade un jamo y devuelve el nuevo estado */
export function pushJamo(s: ComposerState, ch: string): ComposerState {
  if (isVowel(ch)) {
    if (!s.lead && !s.vowel) return { ...s, vowel: ch };
    if (s.lead && !s.vowel) return { ...s, vowel: ch };
    if (s.vowel && !s.tail) {
      const comb = DOUBLE_JUNG[s.vowel + ch];
      if (comb) return { ...s, vowel: comb };
      return { ...flush(s), vowel: ch };
    }
    if (s.tail) {
      // La final se desplaza como inicial de la nueva sílaba (ㅂ + ㅏ... 밤+이 → 바미)
      const split = splitTail(s.tail);
      const moved: ComposerState = {
        done: s.done + compose(s.lead, s.vowel, split.left),
        lead: split.right, vowel: ch, tail: '',
      };
      return moved;
    }
    return { ...flush(s), vowel: ch };
  }
  if (isConsonant(ch)) {
    if (!s.lead && !s.vowel) {
      if (s.lead) {
        const comb = DOUBLE_CHO[s.lead + ch];
        if (comb) return { ...s, lead: comb };
      }
      return { ...s, lead: ch };
    }
    if (s.lead && !s.vowel) {
      const comb = DOUBLE_CHO[s.lead + ch];
      if (comb) return { ...s, lead: comb };
      return { ...flush(s), lead: ch };
    }
    if (!s.tail) {
      if (JONG.includes(ch)) return { ...s, tail: ch };
      return { ...flush(s), lead: ch };
    }
    const comb = DOUBLE_JONG[s.tail + ch];
    if (comb) return { ...s, tail: comb };
    return { ...flush(s), lead: ch };
  }
  return s;
}

function splitTail(tail: string): { left: string; right: string } {
  // Final compuesta: la última consonante se mueve como inicial
  const pairs: Record<string, [string, string]> = {
    'ㄳ': ['ㄱ', 'ㅅ'], 'ㄵ': ['ㄴ', 'ㅈ'], 'ㄶ': ['ㄴ', 'ㅎ'],
    'ㄺ': ['ㄹ', 'ㄱ'], 'ㄻ': ['ㄹ', 'ㅁ'], 'ㄼ': ['ㄹ', 'ㅂ'],
    'ㄽ': ['ㄹ', 'ㅅ'], 'ㄾ': ['ㄹ', 'ㅌ'], 'ㄿ': ['ㄹ', 'ㅍ'],
    'ㅀ': ['ㄹ', 'ㅎ'], 'ㅄ': ['ㅂ', 'ㅅ'],
  };
  if (pairs[tail]) return { left: pairs[tail][0], right: pairs[tail][1] };
  return { left: '', right: tail };
}

/** Retroceso: borra el último jamo introducido */
export function popJamo(s: ComposerState): ComposerState {
  if (s.tail) {
    // si era compuesta, quitar la última parte
    const inv = Object.entries(DOUBLE_JONG).find(([, v]) => v === s.tail);
    if (inv) return { ...s, tail: inv[0][0] };
    return { ...s, tail: '' };
  }
  if (s.vowel) {
    const inv = Object.entries(DOUBLE_JUNG).find(([, v]) => v === s.vowel);
    if (inv) return { ...s, vowel: inv[0][0] };
    return { ...s, vowel: '' };
  }
  if (s.lead) {
    const inv = Object.entries(DOUBLE_CHO).find(([, v]) => v === s.lead);
    if (inv) return { ...s, lead: inv[0][0] };
    return { ...s, lead: '' };
  }
  if (s.done) {
    // descomponer la última sílaba para seguir editando
    const last = s.done[s.done.length - 1];
    const code = last.charCodeAt(0);
    if (code >= 0xac00 && code <= 0xd7a3) {
      const off = code - 0xac00;
      const ci = Math.floor(off / 588);
      const vi = Math.floor((off % 588) / 28);
      const ti = off % 28;
      return { done: s.done.slice(0, -1), lead: CHO[ci], vowel: JUNG[vi], tail: JONG[ti] };
    }
    return { ...s, done: s.done.slice(0, -1) };
  }
  return s;
}

/** Normaliza y compara respuesta del usuario con la solución */
function normalize(s: string): string {
  return s
    .normalize('NFC')
    .replace(/[.!?,…·]+/g, '')   // el teclado en pantalla no tiene puntuación
    .replace(/\s+/g, ' ')
    .trim();
}

export function checkAnswer(input: string, answer: string): boolean {
  return normalize(input) === normalize(answer);
}
