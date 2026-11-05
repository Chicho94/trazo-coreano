/**
 * Esquema Zod del contenido (T4 / ADR-002).
 * Fuente de verdad: guia-de-contenido-trazo-v2.md §3–§4.
 * Los campos extra del extractor (titleKr, bookPage, vocabulary, seeAlso…)
 * son opcionales: enriquecen la app pero no rompen la validación.
 */
import { z } from 'zod';

export const exerciseKindSchema = z.enum([
  'hangul-writing',
  'multiple-choice',
  'listening',
  'dialogue-completion',
  'phrase-card',
]);

export const exerciseSchema = z
  .object({
    id: z.string().min(1),
    kind: exerciseKindSchema,
    prompt: z.string().min(1),
    answer: z.string().min(1),
    options: z.array(z.string()).optional(),
    hint: z.string().optional(),
  })
  .superRefine((ex, ctx) => {
    if (ex.kind === 'multiple-choice') {
      if (!ex.options || ex.options.length < 2 || ex.options.length > 6) {
        ctx.addIssue({
          code: 'custom',
          path: ['options'],
          message: `multiple-choice (${ex.id}): options debe tener 2–6 textos`,
        });
      } else if (!ex.options.includes(ex.answer)) {
        ctx.addIssue({
          code: 'custom',
          path: ['answer'],
          message: `multiple-choice (${ex.id}): answer debe aparecer exactamente igual en options`,
        });
      }
    }
  });

export const lessonContentSchema = z.object({
  id: z.string().regex(/^[gc]-\d{3}$/, 'id debe seguir la convención g-### / c-###'),
  type: z.enum(['grammar', 'conversation']),
  title: z.string().min(1),
  level: z.string().min(1),
  prerequisites: z.array(z.string()).default([]),
  source: z.string().min(1),
  // ——— campos de la explicación (gramática) ———
  titleKr: z.string().optional(),
  explanation: z.string().optional(),
  structure: z
    .array(z.object({ kr: z.string(), es: z.string(), glue: z.string(), result: z.string() }))
    .optional(),
  examples: z.array(z.object({ kr: z.string(), es: z.string() })).optional(),
  dialogue: z
    .object({ lines: z.array(z.object({ speaker: z.string(), kr: z.string(), es: z.string() })) })
    .optional(),
  // ——— metadatos del extractor (recomendador T2 / Palabras T5) ———
  bookPage: z.number().optional(),
  audioTrack: z.number().optional(),
  difficulty: z.enum(['basic', 'core', 'advanced']).optional(),
  vocabulary: z
    .array(
      z.object({
        kr: z.string(),
        es: z.string(),
        pos: z.string().optional(),
        fromExample: z.boolean().optional(),
      }),
    )
    .optional(),
  seeAlso: z.array(z.object({ ref: z.string(), note: z.string() })).optional(),
  usageNotes: z.array(z.string()).optional(),
  differenceNote: z.string().optional(),
  // ——— las actividades ———
  items: z.array(exerciseSchema).min(1, 'al menos 1 ejercicio por lección'),
});

export type LessonContent = z.infer<typeof lessonContentSchema>;
export type Exercise = z.infer<typeof exerciseSchema>;
