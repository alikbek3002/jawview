import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
// cwd = project root (vitest runs from there; jsdom env makes import.meta.url non-file)

/**
 * Every locale file in en/ must exist in ru/ and kg/ with exactly the same key set.
 * Reads the folder at test time, so namespace files added later are covered automatically.
 */

const LOCALES = join(process.cwd(), 'src', 'i18n', 'locales');
const OTHER = ['ru', 'kg'];

function keys(obj: unknown, prefix = ''): string[] {
  if (obj === null || typeof obj !== 'object' || Array.isArray(obj)) return [prefix];
  return Object.entries(obj as Record<string, unknown>).flatMap(([k, v]) => keys(v, prefix ? `${prefix}.${k}` : k));
}

const read = (lang: string, file: string) => JSON.parse(readFileSync(join(LOCALES, lang, file), 'utf8')) as unknown;

const enFiles = readdirSync(join(LOCALES, 'en')).filter((f) => f.endsWith('.json'));

describe('i18n locale parity', () => {
  it('has at least the common and anatomy namespaces', () => {
    expect(enFiles).toEqual(expect.arrayContaining(['common.json', 'anatomy.json']));
  });

  for (const lang of OTHER) {
    it(`${lang} has no namespace files that en lacks`, () => {
      const files = readdirSync(join(LOCALES, lang)).filter((f) => f.endsWith('.json'));
      expect(files.filter((f) => !enFiles.includes(f))).toEqual([]);
    });
  }

  for (const file of enFiles) {
    const en = keys(read('en', file)).sort();
    for (const lang of OTHER) {
      it(`${lang}/${file} has the same keys as en/${file}`, () => {
        expect(existsSync(join(LOCALES, lang, file)), `${lang}/${file} missing`).toBe(true);
        const other = keys(read(lang, file)).sort();
        expect({ missing: en.filter((k) => !other.includes(k)), extra: other.filter((k) => !en.includes(k)) }).toEqual({
          missing: [],
          extra: [],
        });
      });
    }
  }
});
