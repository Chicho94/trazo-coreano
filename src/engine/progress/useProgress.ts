/** Hook React sobre el ProgressStore (sin librería de estado: useSyncExternalStore). */

import { useSyncExternalStore } from 'react';
import { progressStore } from './store';
import type { ProgressData } from './types';

export function useProgress(): ProgressData {
  return useSyncExternalStore(progressStore.subscribe, progressStore.getSnapshot);
}

/** Dominio simple de una lección: aciertos / intentos (0 si sin intentos). */
export function lessonMastery(data: ProgressData, lessonId: string): { attempts: number; correct: number; mastery: number } {
  const lesson = data.lessons[lessonId];
  if (!lesson) return { attempts: 0, correct: 0, mastery: 0 };
  let attempts = 0;
  let correct = 0;
  for (const ex of Object.values(lesson.exercises)) {
    attempts += ex.attempts;
    correct += ex.correct;
  }
  return { attempts, correct, mastery: attempts === 0 ? 0 : correct / attempts };
}
