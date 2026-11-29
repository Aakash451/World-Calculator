import { describe, it, expect } from 'vitest';
import { evaluateExpression } from '../src/core/mathParser';

describe('Safe Mathematical Expression Parser', () => {
  it('evaluates basic arithmetic and PEMDAS precedence', () => {
    const res = evaluateExpression('2 + 3 * 4 - 6 / 2');
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.value).toBe(11);
  });

  it('handles nested parentheses and implicit multiplication', () => {
    const res = evaluateExpression('2(3 + 4(1 + 1))');
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.value).toBe(22);
  });

  it('handles right-associative powers and square roots', () => {
    const powRes = evaluateExpression('2^3^2');
    expect(powRes.ok).toBe(true);
    if (powRes.ok) expect(powRes.value).toBe(512);

    const sqrtRes = evaluateExpression('25 * 4 + sqrt(16)');
    expect(sqrtRes.ok).toBe(true);
    if (sqrtRes.ok) expect(sqrtRes.value).toBe(104);
  });

  it('evaluates calculator-style percentages', () => {
    const res1 = evaluateExpression('200 + 10%');
    expect(res1.ok).toBe(true);
    if (res1.ok) expect(res1.value).toBe(220);

    const res2 = evaluateExpression('50% * 80');
    expect(res2.ok).toBe(true);
    if (res2.ok) expect(res2.value).toBe(40);
  });

  it('supports trigonometry in DEG and RAD modes cleanly', () => {
    const degSin = evaluateExpression('sin(30)', { angleMode: 'deg' });
    expect(degSin.ok).toBe(true);
    if (degSin.ok) expect(degSin.value).toBe(0.5);

    const degCos = evaluateExpression('cos(90)', { angleMode: 'deg' });
    expect(degCos.ok).toBe(true);
    if (degCos.ok) expect(degCos.value).toBe(0);

    const radCos = evaluateExpression('cos(pi)', { angleMode: 'rad' });
    expect(radCos.ok).toBe(true);
    if (radCos.ok) expect(radCos.value).toBe(-1);
  });

  it('supports logarithms, constants, and factorials', () => {
    const res = evaluateExpression('log(1000) + ln(e^2) + 5!');
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.value).toBe(125);
  });

  it('rejects division by zero, negative sqrt, and unsafe strings safely', () => {
    expect(evaluateExpression('10 / 0').ok).toBe(false);
    expect(evaluateExpression('sqrt(-4)').ok).toBe(false);
    expect(evaluateExpression('process.exit(1)').ok).toBe(false);
    expect(evaluateExpression('(2 + 3').ok).toBe(false);
    expect(evaluateExpression('').ok).toBe(false);
  });
});
