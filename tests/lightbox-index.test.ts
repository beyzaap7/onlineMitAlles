import { describe, expect, it } from 'vitest';
import { stepIndex } from '../src/lib/lightbox-index';

describe('stepIndex', () => {
  it('wraps backwards from the first photo to the last', () => {
    expect(stepIndex(0, -1, 5)).toBe(4);
  });
  it('wraps forwards from the last photo to the first', () => {
    expect(stepIndex(4, 1, 5)).toBe(0);
  });
  it('moves one step in the middle', () => {
    expect(stepIndex(2, 1, 5)).toBe(3);
    expect(stepIndex(2, -1, 5)).toBe(1);
  });
});
