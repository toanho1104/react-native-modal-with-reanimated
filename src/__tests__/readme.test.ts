export {};
declare const __dirname: string;
type Fs = { readFileSync(p: string, enc: string): string };
const fs = jest.requireActual<Fs>('fs');
const root = `${__dirname}/../..`;
const readme = fs.readFileSync(`${root}/README.md`, 'utf8');
const types = fs.readFileSync(`${root}/src/types.ts`, 'utf8');

const headings = readme
  .split('\n')
  .filter((l) => /^#{1,6}\s/.test(l))
  .map((l) => l.replace(/^#+\s*/, '').toLowerCase());

const hasSection = (re: RegExp) => headings.some((h) => re.test(h));

// Prop names of ReanimatedModalProps, parsed from src/types.ts.
const propNames = (): string[] => {
  const m = /export type ReanimatedModalProps = \{([\s\S]*?)\n\};/.exec(types);
  if (!m || !m[1]) {
    return [];
  }
  return m[1]
    .split('\n')
    .map((l) => /^ {2}([A-Za-z]\w*)\??:/.exec(l)?.[1])
    .filter((n): n is string => Boolean(n));
};

// Lines of the README table rows (| ... |).
const tableRows = readme.split('\n').filter((l) => /^\s*\|/.test(l));

describe('AC6: README', () => {
  it('AC6: the template multiply sample is gone', () => {
    expect(readme).not.toMatch(/multiply/);
  });

  it('AC6: has the required sections', () => {
    const required: [string, RegExp][] = [
      ['Install', /install/],
      ['Quick start', /quick start/],
      ['Ref usage', /ref/],
      ['Controlled', /controlled/],
      ['Props', /props/],
      ['Custom backdrop', /backdrop/],
      ['Keyboard & safe area', /keyboard/],
      ['Example app', /example/],
      ['License', /license/],
    ];
    const missing = required
      .filter(([, re]) => !hasSection(re))
      .map(([name]) => name);
    expect(missing).toEqual([]);
  });

  it('AC6: Install names the peer deps and the Expo command', () => {
    for (const dep of [
      'react-native-reanimated',
      'react-native-worklets',
      'react-native-safe-area-context',
    ]) {
      expect(readme).toContain(dep);
    }
    expect(readme).toMatch(/npx expo install/);
  });

  it('AC6: parses the props from src/types.ts (sanity, incl. easing)', () => {
    const names = propNames();
    expect(names.length).toBeGreaterThanOrEqual(14);
    expect(names).toContain('visible');
    expect(names).toContain('easing');
  });

  it('AC6: every prop appears in a props table row', () => {
    const missing = propNames().filter(
      (name) => !tableRows.some((row) => row.includes(`\`${name}\``))
    );
    expect(missing).toEqual([]);
  });

  it('AC6: Custom backdrop shows renderBackdrop with progress', () => {
    expect(readme).toMatch(/renderBackdrop=\{?\(?\s*progress/);
  });
});
