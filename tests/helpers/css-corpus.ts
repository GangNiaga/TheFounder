import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

/**
 * The CSS corpus the app actually ships, in cascade order.
 *
 * `app/globals.css` is the single global stylesheet; sibling slices live in `app/styles/` and are
 * imported after it in `app/layout.tsx`. Tests read the corpus through here so a slice move never
 * changes what they see: the bytes, and their order, stay identical.
 *
 * `cssFiles()` is the ordered list (globals first, then `app/styles/**\/*.css` sorted by path);
 * `readAllCss()` is that list read and joined with `\n`.
 */

/** Absolute paths of the corpus files, in cascade order. `root` defaults to the repo root. */
export function cssFiles(root: string = process.cwd()): string[] {
  const files = [join(root, 'app', 'globals.css')];
  const styles = join(root, 'app', 'styles');
  if (!existsSync(styles)) return files;

  // Sorted, depth-first: one deterministic order on every platform.
  const walk = (dir: string): void => {
    const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (entry.name.endsWith('.css')) files.push(path);
    }
  };
  walk(styles);
  return files;
}

/** The corpus as one string: `app/globals.css`, then every `app/styles/**\/*.css`, joined with `\n`. */
export function readAllCss(root: string = process.cwd()): string {
  return cssFiles(root)
    .map((file) => readFileSync(file, 'utf8'))
    .join('\n');
}
