import source from './topik-i-vocabulary.json';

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
