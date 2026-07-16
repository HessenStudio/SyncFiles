import { describe, expect, it } from 'vitest';
import { CompositeOperator } from '@imagemagick/magick-wasm';
import { describePipeline, translateCommands } from './command-translator';

describe('command translator', () => {
  it('expands statistic median into supported fallback commands', () => {
    const result = translateCommands([{ op: 'statistic', kind: 'Median', width: 7, height: 7 }]);
    expect(result.warnings).toHaveLength(1);
    expect(result.commands).toEqual([
      { op: 'morphology', method: expect.anything(), kernel: expect.anything(), args: '7x7' },
      { op: 'bilateralBlur', width: 0, height: 7, spatialSigma: 3.5 },
    ]);
  });

  it('preserves nested composite and clone commands', () => {
    const result = translateCommands([
      {
        op: 'composite',
        compose: CompositeOperator.Multiply,
        source: [{ op: 'clone', commands: [{ op: 'grayscale' }] }],
      },
    ]);

    expect(result.commands[0].op).toBe('composite');
    if (result.commands[0].op !== 'composite') return;
    expect(result.commands[0].source[0].op).toBe('clone');
  });

  it('describes a pipeline in readable text', () => {
    expect(describePipeline([{ op: 'resize', width: 100, height: 80 }])).toEqual(['resize 100x80']);
  });
});

