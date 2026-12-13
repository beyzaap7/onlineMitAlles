/** Next index in a looping gallery of `count` photos. */
export function stepIndex(current: number, delta: -1 | 1, count: number): number {
  return (current + delta + count) % count;
}
