import type { ImageCommand, ResolvedStyleDefinition, StyleDefinition, StyleParamDefinitions, StyleParamValues } from './translation-types';

export function normalizeStyleDefinition(definition: StyleDefinition): ResolvedStyleDefinition {
  return {
    ...definition,
    params: definition.params ?? {},
  };
}

export function resolveStyleParams(
  definition: StyleDefinition,
  overrides: StyleParamValues = {}
): StyleParamValues {
  const normalized = normalizeStyleDefinition(definition);
  const resolved: StyleParamValues = {};

  for (const [key, param] of Object.entries(normalized.params)) {
    resolved[key] = coerceParamValue(param.default, param, overrides[key]);
  }

  for (const [key, value] of Object.entries(overrides)) {
    if (!(key in resolved)) {
      resolved[key] = value;
    }
  }

  return resolved;
}

export function mergeStyleParams(
  definition: StyleDefinition,
  defaults: StyleParamValues,
  overrides: StyleParamValues
): StyleParamValues {
  return resolveStyleParams(definition, { ...defaults, ...overrides });
}

export function validateStyleParams(
  definition: StyleDefinition,
  values: StyleParamValues
): { valid: boolean; errors: string[] } {
  const params = normalizeStyleDefinition(definition).params;
  const errors: string[] = [];

  for (const [key, param] of Object.entries(params)) {
    const value = values[key] ?? param.default;
    if (param.type === 'number' && typeof value !== 'number') {
      errors.push(`${key} must be a number`);
    }
    if (param.type === 'boolean' && typeof value !== 'boolean') {
      errors.push(`${key} must be a boolean`);
    }
    if (param.type === 'string' && typeof value !== 'string') {
      errors.push(`${key} must be a string`);
    }
    if (param.type === 'enum' && param.options && !param.options.includes(String(value))) {
      errors.push(`${key} must be one of ${param.options.join(', ')}`);
    }
  }

  return { valid: errors.length === 0, errors };
}

export function injectParamsIntoPipeline(commands: ImageCommand[], values: StyleParamValues): ImageCommand[] {
  return commands.map((command) => {
    if (command.op === 'oilPaint') {
      const brushStrength = values.brushStrength;
      return typeof brushStrength === 'number'
        ? { ...command, radius: brushStrength }
        : command;
    }
    if (command.op === 'bilateralBlur') {
      const detailPreserve = values.detailPreserve;
      return typeof detailPreserve === 'number'
        ? {
            ...command,
            intensitySigma: detailPreserve,
          }
        : command;
    }
    if (command.op === 'cannyEdge') {
      const edgeStrength = values.edgeStrength;
      return typeof edgeStrength === 'number'
        ? {
            ...command,
            upper: command.upper * edgeStrength,
          }
        : command;
    }
    if (command.op === 'composite') {
      return {
        ...command,
        source: injectParamsIntoPipeline(command.source, values),
      };
    }
    if (command.op === 'clone') {
      return {
        ...command,
        commands: injectParamsIntoPipeline(command.commands, values),
      };
    }
    return command;
  });
}

function coerceParamValue(
  defaultValue: number | boolean | string,
  param: StyleParamDefinitions[string],
  override: unknown
): number | boolean | string {
  if (override === undefined || override === null) {
    return defaultValue;
  }

  if (param.type === 'number') {
    const numeric = Number(override);
    if (Number.isFinite(numeric)) {
      return clamp(numeric, param.min, param.max);
    }
    return defaultValue;
  }

  if (param.type === 'boolean') {
    return Boolean(override);
  }

  const stringValue = String(override);
  if (param.type === 'enum' && param.options?.length && !param.options.includes(stringValue)) {
    return defaultValue;
  }
  return stringValue;
}

function clamp(value: number, min?: number, max?: number): number {
  if (typeof min === 'number' && value < min) return min;
  if (typeof max === 'number' && value > max) return max;
  return value;
}

