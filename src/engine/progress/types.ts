/**
 * Persistencia del progreso — trazo v2 (ADR-005, contrato §5 de architecture-v0.1).
 *
 * Esquema versionado v1. Lectura inválida o corrupta → estado inicial + aviso (FL-003).
 */

import { z } from 'zod';

export const PROGRESS_SCHEMA_VERSION = 1;
export const PROGRESS_STORAGE_KEY = 'trazo.progress.v1';

const exerciseRecordSchema = z.object({
  attempts: z.number().int().nonnegative(),
  correct: z.number().int().nonnegative(),
  lastAt: z.string(), // ISO 8601
  lastCorrect: z.boolean(),
});

const lessonRecordSchema = z.object({
  exercises: z.record(z.string(), exerciseRecordSchema),
});

export const progressDataSchema = z.object({
  version: z.literal(PROGRESS_SCHEMA_VERSION),
  createdAt: z.string(),
  updatedAt: z.string(),
  lessons: z.record(z.string(), lessonRecordSchema),
});

export type ExerciseRecord = z.infer<typeof exerciseRecordSchema>;
export type LessonRecord = z.infer<typeof lessonRecordSchema>;
export type ProgressData = z.infer<typeof progressDataSchema>;

export function emptyProgress(now: string = new Date().toISOString()): ProgressData {
  return { version: PROGRESS_SCHEMA_VERSION, createdAt: now, updatedAt: now, lessons: {} };
}

/** Contrato aprobado (architecture §5). Permite futuro swap a servidor. */
export interface ProgressStore {
  getProgress(): ProgressData;
  recordResult(lessonId: string, exerciseId: string, correct: boolean): ProgressData;
  /** JSON serializado y validado, listo para guardar como archivo. */
  export(): string;
  /**
   * Importa un JSON exportado. Lanza Error con mensaje claro si no valida.
   * Reemplaza el progreso actual solo si el JSON es válido.
   */
  import(json: string): ProgressData;
  /** true si la última lectura estaba corrupta y se restauró el estado inicial. */
  hadCorruptedRead(): boolean;
}
