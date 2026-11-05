/**
 * Pruebas del esquema de contenido (T4) — reglas de guia-de-contenido-trazo-v2.md
 */
import { describe, it, expect } from 'vitest';
import { lessonContentSchema, exerciseSchema } from './schema';
import { lessonContents, contentIssues, getLesson } from './loader';

const baseLesson = {
  id: 'g-999',
  type: 'grammar',
  title: '테스트 — lección de prueba',
  level: 'beginner',
  prerequisites: [],
  source: 'Grammar in Use · Beginner U99-01',
  items: [
    { id: 'ex-1', kind: 'hangul-writing', prompt: 'Escribe x', answer: '가.' },
  ],
};

describe('exerciseSchema', () => {
  it('acepta un ejercicio de opción múltiple válido (answer ∈ options)', () => {
    const r = exerciseSchema.safeParse({
      id: 'ex-1', kind: 'multiple-choice', prompt: 'p',
      answer: '가.', options: ['가.', '나.'],
    });
    expect(r.success).toBe(true);
  });

  it('rechaza opción múltiple cuya answer no está en options', () => {
    const r = exerciseSchema.safeParse({
      id: 'ex-1', kind: 'multiple-choice', prompt: 'p',
      answer: '가.', options: ['나.', '다.'],
    });
    expect(r.success).toBe(false);
  });

  it('rechaza options fuera de rango 2–6', () => {
    const r = exerciseSchema.safeParse({
      id: 'ex-1', kind: 'multiple-choice', prompt: 'p',
      answer: '가.', options: ['가.'],
    });
    expect(r.success).toBe(false);
  });

  it('rechaza kinds no soportados por la app', () => {
    const r = exerciseSchema.safeParse({
      id: 'ex-1', kind: 'fill-blank', prompt: 'p', answer: '가.',
    });
    expect(r.success).toBe(false);
  });
});

describe('lessonContentSchema', () => {
  it('acepta una lección mínima válida', () => {
    expect(lessonContentSchema.safeParse(baseLesson).success).toBe(true);
  });

  it('exige la convención de id g-### / c-###', () => {
    const r = lessonContentSchema.safeParse({ ...baseLesson, id: 'gr-01' });
    expect(r.success).toBe(false);
  });

  it('exige al menos 1 ejercicio', () => {
    const r = lessonContentSchema.safeParse({ ...baseLesson, items: [] });
    expect(r.success).toBe(false);
  });
});

describe('loader (lecciones reales de todo el Beginner + King Sejong 1 y 2)', () => {
  it('carga las 148 lecciones (112 gramática + 36 conversación) sin avisos', () => {
    expect(lessonContents.length).toBe(148);
    expect(contentIssues.length).toBe(0);
  });

  it('incluye las 36 lecciones de conversación c-001…c-036 (King Sejong 1 y 2)', () => {
    const conv = lessonContents.filter((l) => l.type === 'conversation');
    expect(conv.length).toBe(36);
    expect(conv.map((l) => l.id)).toEqual(
      Array.from({ length: 36 }, (_, i) => `c-${String(i + 1).padStart(3, '0')}`),
    );
  });

  it('incluye las 6 lecciones de U1 (tiempos verbales)', () => {
    const u1 = lessonContents.filter((l) => l.source.includes('U1-'));
    expect(u1.map((l) => l.id)).toEqual(['g-006', 'g-007', 'g-008', 'g-009', 'g-010', 'g-011']);
  });

  it('todas las lecciones tienen 3–6 ejercicios mezclando ≥2 tipos', () => {
    for (const l of lessonContents) {
      expect(l.items.length).toBeGreaterThanOrEqual(3);
      expect(l.items.length).toBeLessThanOrEqual(6);
      expect(new Set(l.items.map((i) => i.kind)).size).toBeGreaterThanOrEqual(2);
    }
  });

  it('getLesson encuentra g-001 (이다) y no encuentra ids inexistentes', () => {
    expect(getLesson('g-001')?.titleKr).toContain('이다');
    expect(getLesson('g-999')).toBeUndefined();
  });
});
