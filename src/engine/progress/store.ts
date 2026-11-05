/**
 * Implementación localStorage del contrato ProgressStore.
 * RN-004: el progreso vive en este navegador; la UI lo advierte y ofrece exportación.
 * FL-003: lectura corrupta → estado inicial + aviso; respaldo exportable.
 */

import {
  PROGRESS_STORAGE_KEY,
  emptyProgress,
  progressDataSchema,
  type ProgressData,
  type ProgressStore,
} from './types';

type Listener = () => void;

/** Almacenamiento en memoria para entornos sin localStorage (pruebas, SSR). */
function memoryStorage(): Pick<Storage, 'getItem' | 'setItem'> {
  const map = new Map<string, string>();
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => void map.set(k, String(v)) };
}

export class LocalStorageProgressStore implements ProgressStore {
  private data: ProgressData;
  private corrupted = false;
  private listeners = new Set<Listener>();
  private readonly storage: Pick<Storage, 'getItem' | 'setItem'>;
  private readonly key: string;

  constructor(
    storage: Pick<Storage, 'getItem' | 'setItem'> =
      typeof window !== 'undefined' ? window.localStorage : memoryStorage(),
    key: string = PROGRESS_STORAGE_KEY,
  ) {
    this.storage = storage;
    this.key = key;
    this.data = this.load();
  }

  private load(): ProgressData {
    let raw: string | null = null;
    try {
      raw = this.storage.getItem(this.key);
    } catch {
      // storage inaccesible (modo privado, etc.) → sesión en memoria
      this.corrupted = true;
      return emptyProgress();
    }
    if (raw === null) return emptyProgress();

    const parsed = progressDataSchema.safeParse(safeJson(raw));
    if (!parsed.success) {
      // FL-003: dato corrupto o de versión incompatible → estado inicial + aviso.
      // Conservamos el valor crudo en una clave de respaldo para no destruir datos.
      try {
        this.storage.setItem(this.key + '.corrupt-backup', raw);
      } catch {
        /* si no se puede respaldar, seguimos igualmente con estado inicial */
      }
      this.corrupted = true;
      return emptyProgress();
    }
    return parsed.data;
  }

  private persist(): void {
    try {
      this.storage.setItem(this.key, JSON.stringify(this.data));
    } catch {
      /* sin espacio o sin permiso: el progreso queda en memoria esta sesión */
    }
    this.listeners.forEach((l) => l());
  }

  getProgress(): ProgressData {
    return this.data;
  }

  recordResult(lessonId: string, exerciseId: string, correct: boolean): ProgressData {
    const now = new Date().toISOString();
    const lesson = this.data.lessons[lessonId] ?? { exercises: {} };
    const prev = lesson.exercises[exerciseId] ?? { attempts: 0, correct: 0, lastAt: now, lastCorrect: false };
    lesson.exercises[exerciseId] = {
      attempts: prev.attempts + 1,
      correct: prev.correct + (correct ? 1 : 0),
      lastAt: now,
      lastCorrect: correct,
    };
    this.data = { ...this.data, updatedAt: now, lessons: { ...this.data.lessons, [lessonId]: lesson } };
    this.persist();
    return this.data;
  }

  export(): string {
    return JSON.stringify(this.data, null, 2);
  }

  import(json: string): ProgressData {
    const parsed = progressDataSchema.safeParse(safeJson(json));
    if (!parsed.success) {
      throw new Error('El archivo no es un progreso válido de trazo (esquema v1). No se ha cambiado nada.');
    }
    this.data = parsed.data;
    this.persist();
    return this.data;
  }

  hadCorruptedRead(): boolean {
    return this.corrupted;
  }

  /** Suscripción para React (useSyncExternalStore). */
  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = (): ProgressData => this.data;
}

function safeJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

/** Instancia única de la app. */
export const progressStore = new LocalStorageProgressStore();
