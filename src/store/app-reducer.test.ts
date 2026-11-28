import { describe, expect, it } from 'vitest';
import { createSeedData } from '@/data/seed';
import { appReducer } from './app-reducer';

describe('app reducer', () => {
  it('deletes a vendor and cascades its assessments', () => {
    const state = createSeedData();
    const vendor = state.vendors[0];
    const before = state.assessments.length;
    const next = appReducer(state, { type: 'vendor/delete', vendorId: vendor.id });

    expect(next.vendors.some((item) => item.id === vendor.id)).toBe(false);
    expect(next.assessments.some((item) => item.vendorId === vendor.id)).toBe(false);
    expect(next.assessments.length).toBeLessThan(before);
  });

  it('refuses assessments for missing vendors', () => {
    const state = createSeedData();
    const assessment = { ...state.assessments[0], id: 'asm-new', vendorId: 'missing' };
    expect(appReducer(state, { type: 'assessment/add', assessment })).toBe(state);
  });

  it('updates and deletes assessments', () => {
    const state = createSeedData();
    const assessment = { ...state.assessments[0], id: 'asm-new' };
    const added = appReducer(state, { type: 'assessment/add', assessment });
    expect(added.assessments).toHaveLength(state.assessments.length + 1);

    const removed = appReducer(added, { type: 'assessment/delete', assessmentId: 'asm-new' });
    expect(removed.assessments).toHaveLength(state.assessments.length);
  });

  it('merges preference changes', () => {
    const state = createSeedData();
    const next = appReducer(state, {
      type: 'preferences/update',
      changes: { pageSize: 25 },
    });

    expect(next.preferences.pageSize).toBe(25);
    expect(next.preferences.monitoringCapacity).toBe(state.preferences.monitoringCapacity);
  });

  it('replaces state on reset', () => {
    const state = createSeedData();
    const reset = createSeedData();
    reset.vendors = reset.vendors.slice(0, 1);
    expect(appReducer(state, { type: 'data/reset', data: reset })).toBe(reset);
  });
});
