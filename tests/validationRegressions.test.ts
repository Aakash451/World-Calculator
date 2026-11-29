import { describe, it, expect } from 'vitest';
import { getToolBySlug } from '../src/core/registry';
import { localizeValidationError } from '../src/core/i18n';
import { ToolDefinition, ToolInputs } from '../src/core/types';

function requireTool(id: string): ToolDefinition {
  const tool = getToolBySlug(id);
  if (!tool) throw new Error(`Missing required tool: ${id}`);
  return tool;
}

function assertCleanResult(tool: ToolDefinition, inputs: ToolInputs) {
  const v = tool.validate(inputs);
  expect(v.valid, `Expected valid inputs for ${tool.id}: ${JSON.stringify(v.errors)}`).toBe(true);
  const res = tool.calculate(inputs);
  const serialized = JSON.stringify(res);
  expect(serialized).not.toMatch(/\bNaN\b|\bInfinity\b|\bundefined\b/);
  expect(String(res.primary.value).trim().length).toBeGreaterThan(0);
  return res;
}

function assertRejectedWithLocalizedErrors(tool: ToolDefinition, inputs: ToolInputs, expectedFields?: string[]) {
  const v = tool.validate(inputs);
  expect(v.valid, `Expected rejection for ${tool.id} with inputs ${JSON.stringify(inputs)}`).toBe(false);
  const entries = Object.entries(v.errors).filter(([, msg]) => Boolean(msg));
  expect(entries.length).toBeGreaterThan(0);
  if (expectedFields) {
    for (const f of expectedFields) {
      expect(v.errors[f], `Expected error on field "${f}" for ${tool.id}`).toBeTruthy();
    }
  }
  for (const [, msg] of entries) {
    const hi = localizeValidationError(msg, 'hi');
    expect(hi).toBeTruthy();
    expect(hi).not.toBe(msg);
    expect(/[\u0900-\u097F]/.test(hi!)).toBe(true);
  }
}

describe('Regression Validation Suite — 7 Hardened Calculators', () => {
  it('1. percentage-calculator rejects empty, alphabetic, invalid mode, and zero divisors while handling valid boundaries', () => {
    const tool = requireTool('percentage-calculator');
    assertRejectedWithLocalizedErrors(tool, { mode: 'percentOf', valueA: '', valueB: '' }, ['valueA', 'valueB']);
    assertRejectedWithLocalizedErrors(tool, { mode: 'percentOf', valueA: 'abc', valueB: '100' }, ['valueA']);
    assertRejectedWithLocalizedErrors(tool, { mode: 'whatPercent', valueA: '25', valueB: '0' }, ['valueB']);
    assertRejectedWithLocalizedErrors(tool, { mode: 'percentChange', valueA: '0', valueB: '50' }, ['valueA']);
    assertRejectedWithLocalizedErrors(tool, { mode: 'unknownMode', valueA: '10', valueB: '20' }, ['mode']);

    const zeroPct = assertCleanResult(tool, { mode: 'percentOf', valueA: 0, valueB: 250 });
    expect(zeroPct.primary.value).toBe('0');

    const negChange = assertCleanResult(tool, { mode: 'percentChange', valueA: -50, valueB: -25 });
    expect(negChange.primary.value).toBe('50%');

    const ex = assertCleanResult(tool, { mode: 'percentOf', valueA: 18, valueB: 1200 });
    expect(ex.primary.value).toBe('216');
  });

  it('2. http-status-code-lookup rejects empty, alphabetic, decimal, negative, and out-of-range codes cleanly', () => {
    const tool = requireTool('http-status-code-lookup');
    assertRejectedWithLocalizedErrors(tool, { input: '' }, ['input']);
    assertRejectedWithLocalizedErrors(tool, { input: '   ' }, ['input']);
    assertRejectedWithLocalizedErrors(tool, { input: 'ok' }, ['input']);
    assertRejectedWithLocalizedErrors(tool, { input: '-200' }, ['input']);
    assertRejectedWithLocalizedErrors(tool, { input: '404.5' }, ['input']);
    assertRejectedWithLocalizedErrors(tool, { input: '99' }, ['input']);
    assertRejectedWithLocalizedErrors(tool, { input: '600' }, ['input']);

    const minRes = assertCleanResult(tool, { input: '100' });
    expect(minRes.primary.value).toContain('100');
    const maxRes = assertCleanResult(tool, { input: '599' });
    expect(maxRes.primary.value).toContain('599');
    const stdRes = assertCleanResult(tool, { input: '429' });
    expect(stdRes.primary.value).toBe('429 Too Many Requests');
  });

  it('3. css-fluid-clamp-generator rejects empty, alphabetic, zero/negative sizes, and inverted ranges', () => {
    const tool = requireTool('css-fluid-clamp-generator');
    assertRejectedWithLocalizedErrors(tool, { input: '', extra: '' }, ['input', 'extra']);
    assertRejectedWithLocalizedErrors(tool, { input: 'abc, def', extra: '375, 1280' }, ['input']);
    assertRejectedWithLocalizedErrors(tool, { input: '0, 24', extra: '375, 1280' }, ['input']);
    assertRejectedWithLocalizedErrors(tool, { input: '-12, 24', extra: '375, 1280' }, ['input']);
    assertRejectedWithLocalizedErrors(tool, { input: '32, 16', extra: '375, 1280' }, ['input']);
    assertRejectedWithLocalizedErrors(tool, { input: '16, 28', extra: '1280, 1280' }, ['extra']);
    assertRejectedWithLocalizedErrors(tool, { input: '16, 28', extra: '1280, 375' }, ['extra']);

    const flat = assertCleanResult(tool, { input: '16, 16', extra: '375, 1280' });
    expect(flat.developerPayload?.formattedOutput).toContain('clamp(');
    const std = assertCleanResult(tool, { input: '16, 28', extra: '375, 1280' });
    expect(std.primary.value).toContain('1.00rem');
  });

  it('4. css-grid-track-calculator rejects empty, alphabetic, zero/negative container, non-integer cols, and overflow gaps', () => {
    const tool = requireTool('css-grid-track-calculator');
    assertRejectedWithLocalizedErrors(tool, { input: '' }, ['input']);
    assertRejectedWithLocalizedErrors(tool, { input: 'abc, 4, 24' }, ['input']);
    assertRejectedWithLocalizedErrors(tool, { input: '0, 4, 24' }, ['input']);
    assertRejectedWithLocalizedErrors(tool, { input: '-800, 4, 24' }, ['input']);
    assertRejectedWithLocalizedErrors(tool, { input: '1200, 2.5, 24' }, ['input']);
    assertRejectedWithLocalizedErrors(tool, { input: '1200, 0, 24' }, ['input']);
    assertRejectedWithLocalizedErrors(tool, { input: '1200, 4, -10' }, ['input']);
    assertRejectedWithLocalizedErrors(tool, { input: '100, 4, 40' }, ['input']); // total gaps = 120 >= 100

    const zeroGap = assertCleanResult(tool, { input: '1200, 4, 0' });
    expect(zeroGap.primary.value).toBe('300.00 px');
    const singleCol = assertCleanResult(tool, { input: '360, 1, 0' });
    expect(singleCol.primary.value).toBe('360.00 px');
  });

  it('5. viewport-vw-vh-calculator rejects empty, alphabetic, negative percentages, and invalid screen dims', () => {
    const tool = requireTool('viewport-vw-vh-calculator');
    assertRejectedWithLocalizedErrors(tool, { input: '', extra: '' }, ['input', 'extra']);
    assertRejectedWithLocalizedErrors(tool, { input: 'abc, xyz', extra: '1440, 900' }, ['input']);
    assertRejectedWithLocalizedErrors(tool, { input: '-10vw, 100vh', extra: '1440, 900' }, ['input']);
    assertRejectedWithLocalizedErrors(tool, { input: '50vw, 100vh', extra: '0, 900' }, ['extra']);
    assertRejectedWithLocalizedErrors(tool, { input: '50vw, 100vh', extra: '1440, -900' }, ['extra']);

    const zeroBox = assertCleanResult(tool, { input: '0vw, 0vh', extra: '1440, 900' });
    expect(zeroBox.primary.value).toBe('0.0px × 0.0px');
    const std = assertCleanResult(tool, { input: '50vw, 100vh', extra: '1440, 900' });
    expect(std.primary.value).toBe('720.0px × 900.0px');
  });

  it('6. tcp-udp-port-lookup rejects empty, alphabetic, negative, fractional, and >65535 ports while accepting 0..65535', () => {
    const tool = requireTool('tcp-udp-port-lookup');
    assertRejectedWithLocalizedErrors(tool, { input: '' }, ['input']);
    assertRejectedWithLocalizedErrors(tool, { input: 'https' }, ['input']);
    assertRejectedWithLocalizedErrors(tool, { input: '-1' }, ['input']);
    assertRejectedWithLocalizedErrors(tool, { input: '443.5' }, ['input']);
    assertRejectedWithLocalizedErrors(tool, { input: '65536' }, ['input']);

    const p0 = assertCleanResult(tool, { input: '0' });
    expect(p0.primary.value).toBe('0');
    const pMax = assertCleanResult(tool, { input: '65535' });
    expect(pMax.primary.value).toBe('65535');
    const p443 = assertCleanResult(tool, { input: '443' });
    expect(p443.primary.label).toBe('HTTPS');
    expect(p443.primary.value).toBe('443 (TCP/UDP)');
  });

  it('7. seeded-random-integer rejects empty, alphabetic, float seeds/ranges, inverted min/max, and out-of-range count', () => {
    const tool = requireTool('seeded-random-integer');
    assertRejectedWithLocalizedErrors(tool, { input: '', extra: '' }, ['input', 'extra']);
    assertRejectedWithLocalizedErrors(tool, { input: 'seed', extra: '8, 1, 100' }, ['input']);
    assertRejectedWithLocalizedErrors(tool, { input: '4.2', extra: '8, 1, 100' }, ['input']);
    assertRejectedWithLocalizedErrors(tool, { input: '42', extra: '0, 1, 100' }, ['extra']);
    assertRejectedWithLocalizedErrors(tool, { input: '42', extra: '51, 1, 100' }, ['extra']);
    assertRejectedWithLocalizedErrors(tool, { input: '42', extra: '5, 100, 1' }, ['extra']);
    assertRejectedWithLocalizedErrors(tool, { input: '42', extra: '5, 1.5, 10' }, ['extra']);

    const negSeedMinMaxEqual = assertCleanResult(tool, { input: '-7', extra: '1, 5, 5' });
    expect(negSeedMinMaxEqual.developerPayload?.formattedOutput).toBe('5');
    const std = assertCleanResult(tool, { input: '42', extra: '8, 1, 100' });
    expect(std.developerPayload?.stats[0].value).toBe('8');
  });
});
