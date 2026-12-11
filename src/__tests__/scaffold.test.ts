/* File and config checks for the scaffold (AC1-AC3, AC5-AC7). */
declare const __dirname: string;
type Fs = {
  existsSync(p: string): boolean;
  readFileSync(p: string, enc: string): string;
};
const fs = jest.requireActual<Fs>('fs');
const root = `${__dirname}/../..`;
const read = (rel: string): string => fs.readFileSync(`${root}/${rel}`, 'utf8');
const readJson = (rel: string): any => JSON.parse(read(rel));
const PKGS = [
  'react-native-reanimated',
  'react-native-worklets',
  'react-native-safe-area-context',
];

describe('AC1: root package.json', () => {
  const pkg = readJson('package.json');
  it('AC1: name is react-native-modal-with-reanimated', () => {
    expect(pkg.name).toBe('react-native-modal-with-reanimated');
  });
  it('AC1: author email is toanho1104@gmail.com', () => {
    const a = pkg.author;
    const s = typeof a === 'string' ? a : `${a?.email ?? ''}`;
    expect(s).toContain('toanho1104@gmail.com');
  });
  it.each(PKGS)('AC1: %s is a peerDependency', (name) => {
    expect(pkg.peerDependencies?.[name]).toBeTruthy();
  });
  it.each(PKGS)('AC1: %s is a devDependency', (name) => {
    expect(pkg.devDependencies?.[name]).toBeTruthy();
  });
});

describe('AC2/AC3/AC4/AC5: root scripts exist', () => {
  const scripts = readJson('package.json').scripts ?? {};
  it('AC2: typecheck script runs tsc', () => {
    expect(scripts.typecheck).toMatch(/tsc/);
  });
  it('AC3: lint script runs eslint', () => {
    expect(scripts.lint).toMatch(/eslint/);
  });
  it('AC4: test script runs jest', () => {
    expect(scripts.test).toMatch(/jest/);
  });
  it('AC5: build script (bob) writes to lib/', () => {
    const pkg = readJson('package.json');
    expect(`${scripts.prepare ?? ''} ${scripts.build ?? ''}`).toMatch(
      /bob build/
    );
    expect(JSON.stringify(pkg['react-native-builder-bob'] ?? {})).toContain(
      'lib'
    );
  });
});

describe('AC6: example app', () => {
  it('AC6: example/package.json is an Expo app with Reanimated, worklets', () => {
    const ex = readJson('example/package.json');
    const deps = { ...ex.dependencies, ...ex.devDependencies };
    expect(deps.expo).toBeTruthy();
    expect(deps['react-native-reanimated']).toBeTruthy();
    expect(deps['react-native-worklets']).toBeTruthy();
  });
  it('AC6: example/babel.config.js configures the worklets/reanimated plugin', () => {
    const b = read('example/babel.config.js');
    expect(b).toMatch(
      /react-native-worklets\/plugin|react-native-reanimated\/plugin/
    );
  });
  it('AC6: example imports the library from the workspace', () => {
    const ex = readJson('example/package.json');
    const lib = 'react-native-modal-with-reanimated';
    const linked = ex.dependencies?.[lib] ?? ex.devDependencies?.[lib] ?? '';
    const cfg = `${fs.existsSync(`${root}/example/metro.config.js`) ? read('example/metro.config.js') : ''}${
      fs.existsSync(`${root}/example/tsconfig.json`)
        ? read('example/tsconfig.json')
        : ''
    }${fs.existsSync(`${root}/example/babel.config.js`) ? read('example/babel.config.js') : ''}`;
    expect(linked !== '' || cfg.includes(lib)).toBe(true);
    expect(read('example/src/App.tsx')).toContain(lib);
  });
});

describe('AC7: .gitignore', () => {
  const lines = read('.gitignore')
    .split('\n')
    .map((l) => l.trim());
  const has = (re: RegExp) => lines.some((l) => re.test(l));
  it('AC7: ignores node_modules', () => {
    expect(has(/^\/?(\*\*\/)?node_modules\/?$/)).toBe(true);
  });
  it('AC7: ignores lib/', () => {
    expect(has(/^\/?lib\/?$/)).toBe(true);
  });
  it('AC7: ignores .expo', () => {
    expect(has(/^\/?(\*\*\/)?\.expo\/?$/)).toBe(true);
  });
  it('AC7: ignores build folders', () => {
    expect(has(/^(\/?(\*\*\/)?)(android\/)?build\/?$|^\*\*\/build\/?$/)).toBe(
      true
    );
  });
  it('AC7: does not ignore .maestrokit or .claude', () => {
    expect(has(/^\/?\.maestrokit\/?$/)).toBe(false);
    expect(has(/^\/?\.claude\/?$/)).toBe(false);
  });
});
