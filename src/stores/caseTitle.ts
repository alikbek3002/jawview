import type { TFunction } from 'i18next';
import type { JawCase } from '@/types/anatomy';

/** Display name of a case: a translated key (with params) or the name the user gave it. */
export function caseTitle(c: Pick<JawCase, 'title' | 'titleIsKey' | 'titleParams'> | null | undefined, t: TFunction): string {
  if (!c) return '';
  return c.titleIsKey ? String(t(c.title, c.titleParams ?? {})) : c.title;
}
