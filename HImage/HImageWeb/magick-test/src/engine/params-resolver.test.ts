import { describe, expect, it } from 'vitest';
import { stylePresets } from './style-presets';
import { injectParamsIntoPipeline, resolveStyleParams, validateStyleParams } from './params-resolver';

describe('params resolver', () => {
  it('resolves and clamps style params', () => {
    const style = stylePresets.find((preset) => preset.id === 'oil:classical');
    expect(style).toBeTruthy();
    const resolved = resolveStyleParams(style!, { brushStrength: 8, detailPreserve: 2 });
    expect(resolved.brushStrength).toBe(8);
    expect(resolved.detailPreserve).toBe(1);
  });

  it('injects brushStrength into the oil paint radius', () => {
    const style = stylePresets.find((preset) => preset.id === 'oil:classical')!;
    const pipeline = injectParamsIntoPipeline(style.pipeline, { brushStrength: 6, detailPreserve: 0.5 });
    const oilPaint = pipeline.find((step) => step.op === 'oilPaint');
    expect(oilPaint?.op).toBe('oilPaint');
    if (oilPaint?.op !== 'oilPaint') return;
    expect(oilPaint.radius).toBe(6);
  });

  it('validates style params', () => {
    const style = stylePresets.find((preset) => preset.id === 'oil:classical')!;
    expect(validateStyleParams(style, { brushStrength: 2 }).valid).toBe(true);
  });
});

