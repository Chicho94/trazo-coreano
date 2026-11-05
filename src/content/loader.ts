/**
 * Cargador de lecciones (T4).
 * Importa todos los JSON de src/content/lessons/, los valida con Zod y
 * recoge los errores: la app arranca siempre; los contenidos inválidos se
 * descartan con un aviso (espíritu RN-004: nada se rompe en silencio).
 */
import { lessonContentSchema, type LessonContent } from './schema';

interface LessonModule {
  default?: unknown;
}

const files = import.meta.glob<LessonModule>('./lessons/*.json', { eager: true });

export interface ContentIssue {
  file: string;
  message: string;
}

const lessons: LessonContent[] = [];
const issues: ContentIssue[] = [];

for (const [path, mod] of Object.entries(files)) {
  const file = path.split('/').pop() ?? path;
  const raw = mod?.default ?? mod;
  const result = lessonContentSchema.safeParse(raw);
  if (result.success) {
    if (lessons.some((l) => l.id === result.data.id)) {
      issues.push({ file, message: `id duplicado: ${result.data.id}` });
    } else {
      lessons.push(result.data);
    }
  } else {
    for (const issue of result.error.issues) {
      issues.push({ file, message: `${issue.path.join('.') || '(raíz)'}: ${issue.message}` });
    }
  }
}

/** Lecciones válidas, ordenadas por id */
export const lessonContents: LessonContent[] = lessons.sort((a, b) =>
  a.id.localeCompare(b.id, 'es', { numeric: true }),
);

/** Avisos de contenido inválido (RN-004) */
export const contentIssues: ContentIssue[] = issues;

export function getLesson(id: string): LessonContent | undefined {
  return lessonContents.find((l) => l.id === id);
}
