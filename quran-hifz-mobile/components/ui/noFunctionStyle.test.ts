/// <reference types="node" />
import { readFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';

/**
 * NativeWind's JSX interop (babel jsxImportSource) drops function-valued
 * `style={({ pressed }) => …}` on native: rows lose flexDirection and stack
 * vertically, buttons lose their fill. Web does not reproduce it, so guard the
 * source instead. Use a plain style array + onPressIn/onPressOut state.
 */
function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f: string) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return f === 'node_modules' ? [] : files(p);
    return /\.tsx$/.test(f) && !/\.test\.tsx$/.test(f) ? [p] : [];
  });
}

test('no Pressable uses a function-valued style (NativeWind drops it on native)', () => {
  const offenders = ['app', 'components'].flatMap((d) => files(join(__dirname, '..', '..', d)))
    .filter((f) => readFileSync(f, 'utf8').split('\n').some((l) => /style=\{\s*\(\s*\{\s*pressed/.test(l) && !l.trim().startsWith('//')));
  expect(offenders).toEqual([]);
});
