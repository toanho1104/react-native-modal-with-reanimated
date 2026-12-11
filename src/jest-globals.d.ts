// Minimal Jest globals. The scaffold has no @types/jest, and importing
// @jest/globals types would pull in @types/node (conflicts with the tests).
interface JestMatchers {
  not: JestMatchers;
  toBe(expected: unknown): void;
  toBeTruthy(): void;
  toBeUndefined(): void;
  toBeGreaterThan(expected: number): void;
  toContain(expected: unknown): void;
  toMatch(expected: string | RegExp): void;
}
declare const jest: { requireActual<T>(moduleName: string): T };
declare const expect: (actual: unknown) => JestMatchers;
declare function describe(name: string, fn: () => void): void;
declare function it(name: string, fn: () => void): void;
declare namespace it {
  function each<T>(
    cases: readonly T[]
  ): (name: string, fn: (value: T) => void) => void;
}
