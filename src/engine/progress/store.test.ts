/**
 * Pruebas del ProgressStore (FL-003, contrato §5 de architecture-v0.1):
 * corrupción de storage, registro de resultados, export/import, versión.
 */

import { describe, expect, it } from 'vitest';
import { LocalStorageProgressStore } from './store';
import { emptyProgress, PROGRESS_STORAGE_KEY } from './types';

function fakeStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, String(v)),
    dump: () => Object.fromEntries(map),
  };
}

describe('ProgressStore v1', () => {
  it('empieza vacío cuando no hay nada guardado', () => {
    const store = new LocalStorageProgressStore(fakeStorage());
    expect(store.getProgress().lessons).toEqual({});
    expect(store.hadCorruptedRead()).toBe(false);
  });

  it('recordResult acumula intentos y aciertos por lección y ejercicio', () => {
    const store = new LocalStorageProgressStore(fakeStorage());
    store.recordResult('g-001', 'ex-1', true);
    store.recordResult('g-001', 'ex-1', false);
    store.recordResult('g-001', 'ex-2', true);
    const ex1 = store.getProgress().lessons['g-001'].exercises['ex-1'];
    expect(ex1.attempts).toBe(2);
    expect(ex1.correct).toBe(1);
    expect(ex1.lastCorrect).toBe(false);
    expect(store.getProgress().lessons['g-001'].exercises['ex-2'].correct).toBe(1);
  });

  it('persiste en storage y sobrevive a una nueva instancia', () => {
    const storage = fakeStorage();
    new LocalStorageProgressStore(storage).recordResult('c-002', 'ex-1', true);
    const reload = new LocalStorageProgressStore(storage);
    expect(reload.getProgress().lessons['c-002'].exercises['ex-1'].correct).toBe(1);
    expect(reload.hadCorruptedRead()).toBe(false);
  });

  it('FL-003: JSON corrupto → estado inicial, aviso y respaldo crudo', () => {
    const storage = fakeStorage({ [PROGRESS_STORAGE_KEY]: '{no es json válido' });
    const store = new LocalStorageProgressStore(storage);
    expect(store.getProgress()).toEqual(expect.objectContaining({ lessons: {} }));
    expect(store.hadCorruptedRead()).toBe(true);
    expect(storage.dump()[PROGRESS_STORAGE_KEY + '.corrupt-backup']).toBe('{no es json válido');
  });

  it('FL-003: versión incompatible → estado inicial con aviso', () => {
    const legacy = JSON.stringify({ version: 0, progreso: 'viejo' });
    const store = new LocalStorageProgressStore(fakeStorage({ [PROGRESS_STORAGE_KEY]: legacy }));
    expect(store.getProgress().lessons).toEqual({});
    expect(store.hadCorruptedRead()).toBe(true);
  });

  it('export → import restaura exactamente el mismo progreso', () => {
    const a = new LocalStorageProgressStore(fakeStorage());
    a.recordResult('g-001', 'ex-1', true);
    a.recordResult('c-002', 'ex-3', false);
    const json = a.export();
    const b = new LocalStorageProgressStore(fakeStorage());
    expect(b.import(json)).toEqual(a.getProgress());
    expect(new LocalStorageProgressStore(fakeStorage()).getProgress().lessons).toEqual({});
    expect(b.getProgress()).toEqual(a.getProgress());
  });

  it('import rechaza JSON inválido sin tocar el progreso actual', () => {
    const store = new LocalStorageProgressStore(fakeStorage());
    store.recordResult('g-001', 'ex-1', true);
    expect(() => store.import('{"version":99}')).toThrow(/esquema v1/);
    expect(store.getProgress().lessons['g-001'].exercises['ex-1'].correct).toBe(1);
  });

  it('emptyProgress usa el esquema v1', () => {
    expect(emptyProgress().version).toBe(1);
  });
});
