import * as entry from '../index';

describe('library entry (src/index.tsx)', () => {
  it('AC4: exports a VERSION placeholder string', () => {
    expect(typeof entry.VERSION).toBe('string');
    expect(entry.VERSION.length).toBeGreaterThan(0);
  });

  it('AC4: VERSION looks like a semver string', () => {
    expect(entry.VERSION).toMatch(/^\d+\.\d+\.\d+/);
  });

  it('AC4: the template sample export is gone', () => {
    expect((entry as Record<string, unknown>).multiply).toBeUndefined();
  });
});
