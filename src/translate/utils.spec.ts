import { describe } from 'vitest';
import { equals } from './util';

describe('Translate utils', () => {
  it('should equal works', () => {
    expect(equals({ a: 'test' }, { a: 'test' })).toBe(true);
  });
});
