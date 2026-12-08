import source from './topik-i-vocabulary.json';
import { lessonContents } from './loader';

export interface VocabularyWord {
  korean: string;
  writing: string;
  spanish: string;
  level: 1 | 2;
  type: string;
  typeLabel: string;
  frequency: number | null;
  courseLevels: number[];
  numeral: string | null;
  irregular: string | null;
  category: string;
  unit: string;
}

export const vocabulary = source as VocabularyWord[];

export const vocabularyCategories = [
  ['personas', 'Personas y relaciones'], ['comida', 'Comida y bebida'],
  ['hogar', 'Hogar y objetos'], ['naturaleza', 'Naturaleza y clima'],
  ['lugares', 'Lugares y ciudad'], ['transporte', 'Transporte y viajes'],
  ['tiempo', 'Tiempo y calendario'], ['educacion', 'Educación y estudio'],
  ['trabajo', 'Trabajo y profesiones'], ['salud', 'Cuerpo y salud'],
  ['ropa', 'Ropa y apariencia'], ['cultura', 'Cultura y ocio'],
  ['dinero', 'Dinero y compras'], ['numeros', 'Números y cantidades'],
  ['comunicacion', 'Comunicación y lenguaje'], ['sociedad', 'Sociedad y comunidad'],
  ['acciones', 'Acciones'], ['cualidades', 'Cualidades y estados'],
  ['conceptos', 'Conceptos y expresiones'],
] as const;

export const categoryLabel = (id: string) =>
  vocabularyCategories.find(([categoryId]) => categoryId === id)?.[1] ?? 'Otras palabras';

export const studyUnits = [1, 2].flatMap((level) =>
  [...new Set(vocabulary.filter((word) => word.level === level).map((word) => word.unit))]
    .map((id) => ({
      id,
      level: level as 1 | 2,
      words: vocabulary.filter((word) => word.unit === id).length,
    })),
);

// ── King Sejong ────────────────────────────────────────────────────────────
// El vocabulario de King Sejong 1 y 2 sale de las lecciones de conversación
// (c-001…c-036). Cada lección del libro es una unidad de estudio.
export type VocabularyCollection = 'topik-1' | 'topik-2' | 'sejong-1' | 'sejong-2';

export interface SejongUnit {
  id: string;
  book: 1 | 2;
  label: string;
  title: string;
  words: number;
}

const topikByKorean = new Map(vocabulary.map((word) => [word.korean, word]));

const sejongLessons = lessonContents.filter((lesson) =>
  lesson.type === 'conversation' && /^King Sejong [12]\b/.test(lesson.source));

const sejongBook = (source: string): 1 | 2 => (source.startsWith('King Sejong 2') ? 2 : 1);
const sejongUnitLabel = (source: string) => source.split('·')[1]?.trim() ?? source;

function buildSejongVocabulary(book: 1 | 2): VocabularyWord[] {
  const seen = new Set<string>();
  const words: VocabularyWord[] = [];
  for (const lesson of sejongLessons.filter((item) => sejongBook(item.source) === book)) {
    for (const entry of lesson.vocabulary ?? []) {
      const korean = entry.kr.trim();
      if (!korean || seen.has(korean)) continue;
      seen.add(korean);
      const topik = topikByKorean.get(korean);
      const isPhrase = /[\s?]/.test(korean);
      words.push({
        korean,
        writing: korean.replace(/[?!.]+$/, ''),
        spanish: entry.es,
        level: book,
        type: topik?.type ?? (isPhrase ? 'ex' : 'other'),
        typeLabel: topik?.typeLabel ?? (isPhrase ? 'Expresiones' : 'Vocabulario del libro'),
        frequency: topik?.frequency ?? null,
        courseLevels: [],
        numeral: topik?.numeral ?? null,
        irregular: topik?.irregular ?? null,
        category: topik?.category ?? 'conceptos',
        unit: lesson.id,
      });
    }
  }
  return words;
}

export const sejongVocabulary: Record<1 | 2, VocabularyWord[]> = {
  1: buildSejongVocabulary(1),
  2: buildSejongVocabulary(2),
};

export const sejongUnits: SejongUnit[] = sejongLessons
  .map((lesson) => {
    const book = sejongBook(lesson.source);
    return {
      id: lesson.id,
      book,
      label: sejongUnitLabel(lesson.source),
      title: lesson.title,
      words: sejongVocabulary[book].filter((word) => word.unit === lesson.id).length,
    };
  })
  .filter((unit) => unit.words > 0);
