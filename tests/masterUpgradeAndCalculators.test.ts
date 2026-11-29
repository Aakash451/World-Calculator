import { describe, it, expect } from 'vitest';
import { CATEGORIES, getAllTools, getPublishedTools, getToolById } from '../src/core/registry';
import { PHASE2_HI_ENTRIES } from '../src/core/phase2';
import { checkToolDuplicate, classifyToolKind } from '../src/core/discovery/toolDiscovery';
import { buildEssentialCalcExpansionTools } from '../src/core/phase2/domainEssentialCalcExpansion';
import { buildMissingMediaAndUtilityTools } from '../src/core/phase2/domainMissingMediaAndUtilityTools';

describe('Master Upgrade: 1,321 Registry Integrity, Zero Duplicates, Strict Validation & Hindi Coverage', () => {
  it('registers all 1,321 unique published tools across all 16 categories with zero duplicates', () => {
    const all = getAllTools();
    const published = getPublishedTools();

    expect(all.length).toBe(1321);
    expect(published.length).toBe(1321);

    const ids = new Set(all.map((t) => t.id));
    const slugs = new Set(all.map((t) => t.slug));
    expect(ids.size).toBe(1321);
    expect(slugs.size).toBe(1321);

    for (const cat of CATEGORIES) {
      const catTools = published.filter((t) => t.category === cat.id);
      expect(catTools.length, `Category ${cat.id} must be non-empty`).toBeGreaterThan(0);
    }
  });

  it('verifies all 32 essential calculators and utilities pass duplicate checks, Hindi translation, and validation guards', () => {
    const calcBundle = buildEssentialCalcExpansionTools();
    const utilBundle = buildMissingMediaAndUtilityTools();
    expect(calcBundle.tools.length).toBe(18);
    expect(utilBundle.tools.length).toBe(14);

    const combinedNew = [...calcBundle.tools, ...utilBundle.tools];
    const newIdSet = new Set(combinedNew.map((t) => t.id));
    const allTools = getAllTools();
    const priorTools = allTools.filter((t) => !newIdSet.has(t.id));
    expect(priorTools.length).toBe(1289);

    for (const tool of combinedNew) {
      const dup = checkToolDuplicate(
        {
          id: tool.id,
          slug: tool.slug,
          name: tool.name,
          shortDescription: tool.shortDescription,
          formula: tool.formula,
          category: tool.category,
        },
        priorTools
      );
      expect(dup.duplicate, `Unexpected duplicate clash on ${tool.id}: ${dup.reason}`).toBe(false);

      expect(getToolById(tool.id)).toBeDefined();
      expect(PHASE2_HI_ENTRIES[tool.id]?.name).toBeTruthy();
      expect(PHASE2_HI_ENTRIES[tool.id]?.shortDescription).toBeTruthy();

      const expectedKind = calcBundle.tools.some((c) => c.id === tool.id) ? 'calculator' : 'utility';
      expect(classifyToolKind(tool)).toBe(expectedKind);

      // Verify default inputs produce clean non-NaN/Infinity outputs
      const defaults = Object.fromEntries(tool.inputs.map((inp) => [inp.name, inp.defaultValue]));
      expect(tool.validate(defaults).valid, `Default inputs failed validation on ${tool.id}`).toBe(true);
      const calcOut = tool.calculate(defaults);
      const serialized = JSON.stringify(calcOut);
      expect(serialized).not.toContain('NaN');
      expect(serialized).not.toContain('Infinity');
      expect(serialized).not.toContain('undefined');

      // Verify every tool rejects empty required inputs cleanly
      const emptyInputs: Record<string, string> = {};
      for (const f of tool.inputs) emptyInputs[f.name] = '';
      if (tool.inputs.some((f) => f.required)) {
        expect(tool.validate(emptyInputs).valid, `Expected empty required input rejection on ${tool.id}`).toBe(false);
      }
    }
  });

  it('rejects domain boundary errors cleanly on critical calculators (zero-division, singular systems, systolic<=diastolic)', () => {
    const interp = getToolById('linear-interpolation-calculator')!;
    expect(interp.validate({ x1: 10, y1: 5, x2: 10, y2: 20, x: 12 }).valid).toBe(false);

    const wacc = getToolById('wacc-cost-of-capital-calculator')!;
    expect(wacc.validate({ equity: 0, debt: 0, re: 10, rd: 5, tax: 25 }).valid).toBe(false);

    const bp = getToolById('blood-pressure-map-calculator')!;
    expect(bp.validate({ systolic: 70, diastolic: 90 }).valid).toBe(false);

    const irr = getToolById('irr-cashflow-calculator')!;
    expect(irr.validate({ cashflows: '1000, 2000, 3000' }).valid).toBe(false);
    expect(irr.validate({ cashflows: '-10000, abc, 5000' }).valid).toBe(false);

    const barcode = getToolById('barcode-code128-ean13-generator')!;
    expect(barcode.validate({ symbology: 'ean13', payload: '4006381333939' }).valid).toBe(false);
    expect(barcode.validate({ symbology: 'ean13', payload: '4006381333931' }).valid).toBe(true);
  });
});
