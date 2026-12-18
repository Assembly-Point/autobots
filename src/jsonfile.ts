import { readFileSync } from 'node:fs';

// Settings files people may edit by hand (keys.json, subscriptions.json). Windows PowerShell 5.1 saves UTF-8 with a
// byte order mark, which JSON.parse refuses, so the mark is dropped before parsing.

const noBom = (s: string) => (s.charCodeAt(0) === 0xfeff ? s.slice(1) : s);

/** The file's JSON object, or `undefined` when the file does not exist. Throws when it exists but cannot be read or is not a JSON object. */
export function readJsonObject(file: string): Record<string, unknown> | undefined {
  let text: string;
  try {
    text = readFileSync(file, 'utf8');
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw e;
  }
  const v: unknown = JSON.parse(noBom(text));
  if (v === null || typeof v !== 'object' || Array.isArray(v)) throw new Error('not a JSON object');
  return v as Record<string, unknown>;
}

/**
 * For a read that is followed by a write of the same file: a broken file must stop the save, or the write would replace
 * everything else the file held (every other provider's key, the saved mail password) with the one change.
 */
export function readForUpdate(file: string, name: string): Record<string, unknown> {
  try {
    return readJsonObject(file) ?? {};
  } catch (e) {
    throw new Error(`${name} could not be read (${(e as Error).message}), so nothing was saved: fix or delete the file, then try again`);
  }
}

/** For display: a missing or broken file reads as empty. */
export function readOrEmpty(file: string): Record<string, unknown> {
  try {
    return readJsonObject(file) ?? {};
  } catch {
    return {};
  }
}
