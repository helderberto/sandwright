import { createSlot } from './slot.ts';

describe('createSlot', () => {
  it('holds nothing until it is filled, then the last value', () => {
    const slot = createSlot<number>();
    expect(slot.get()).toBeUndefined();

    slot.set(1);
    slot.set(2);

    expect(slot.get()).toBe(2);
  });

  it('keeps each slot apart', () => {
    const first = createSlot<string>();
    const second = createSlot<string>();

    first.set('a');

    expect(second.get()).toBeUndefined();
  });
});
