/**
 * Contenido de la ruta.
 * Las lecciones (gramática y conversación) se cargan desde
 * src/content/lessons/*.json, validadas con Zod en loader.ts (T4/ADR-002).
 * La conversación de King Sejong 1 (예비편 + U1–U12 + 문화 1–4) se extrajo
 * del libro real a c-001…c-018 en 2026-11-05.
 */
import { lessonContents } from './loader';
import type { Exercise } from './schema';

export type { Exercise };
export { contentIssues } from './loader';

export type UnitType = 'grammar' | 'conversation';
export type UnitStatus = 'done' | 'suggested' | 'available';

export interface PathUnit {
  id: string;
  index: number;
  type: UnitType;
  title: string;
  titleKr: string;
  source: string;        // libro de referencia
  blocks: string[];      // estructuras/temas que cubre
  status: UnitStatus;
  mastery: number;       // 0..1 dominio registrado
  reason?: string;       // por qué se sugiere (RF-003, transparencia)
}

const grammarUnits: PathUnit[] = lessonContents
  .filter((l) => l.type === 'grammar')
  .map((l, i) => ({
    id: l.id,
    index: i + 1,
    type: 'grammar' as const,
    title: l.title,
    titleKr: l.titleKr ?? l.title,
    source: l.source,
    blocks: l.structure ? l.structure.slice(0, 3).map((s) => s.glue) : [],
    status: 'available' as const,
    mastery: 0,
  }));

const conversationUnits: PathUnit[] = lessonContents
  .filter((l) => l.type === 'conversation')
  .map((l, i) => ({
    id: l.id,
    index: grammarUnits.length + i + 1,
    type: 'conversation' as const,
    title: l.title,
    titleKr: l.titleKr ?? l.title,
    source: l.source,
    blocks: l.vocabulary ? l.vocabulary.slice(0, 3).map((v) => v.kr) : [],
    status: 'available' as const,
    mastery: 0,
  }));

export const pathUnits: PathUnit[] = [...grammarUnits, ...conversationUnits];

/** Lección de respaldo (FL-002) si un id no tiene contenido cargado */
export const demoLesson = {
  id: 'g-001',
  title: '이에요 / 예요 — "es / soy / eres"',
  source: 'Grammar in Use · Beginner 01',
  explanation:
    'Es como pegar una calcomanía que dice «es» al final de la palabra. Si la palabra termina en pared (consonante) le pones la grande 이에요; si termina lisa (vocal) le pones la chica 예요. 사과 (manzana) termina lisa → 사과예요 = «es una manzana».',
  structure: [
    { kr: '책', es: 'termina en consonante', glue: '+ 이에요', result: '책이에요.' },
    { kr: '사과', es: 'termina en vocal', glue: '+ 예요', result: '사과예요.' },
  ],
  examples: [
    { kr: '책이에요.', es: 'Es un libro.' },
    { kr: '학생이에요.', es: 'Soy estudiante.' },
    { kr: '의자예요.', es: 'Es una silla.' },
  ],
  exercises: [
    {
      id: 'ex-1', kind: 'hangul-writing',
      prompt: 'Escribe «Es agua» (물 = agua, termina en consonante)',
      answer: '물이에요.',
      hint: 'consonante final → 이에요',
    },
    {
      id: 'ex-2', kind: 'multiple-choice',
      prompt: '사과 ___ → ¿cómo se dice «es una manzana»?',
      answer: '사과예요.',
      options: ['사과이에요.', '사과예요.', '사과입니다.', '사과가.'],
    },
    {
      id: 'ex-3', kind: 'listening',
      prompt: 'Escucha y elige lo que oíste',
      answer: '학생이에요.',
      options: ['학생이에요.', '학교예요.', '선생님이에요.', '책이에요.'],
    },
    {
      id: 'ex-4', kind: 'dialogue-completion',
      prompt: 'Completa el diálogo: —이것은 무엇입니까? —___ (Es un lápiz. 연필 = lápiz)',
      answer: '연필이에요.',
      hint: '연필 termina en consonante',
    },
  ] as Exercise[],
};
