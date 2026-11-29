import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildIcsEventPayload,
  buildVCardPayload,
  buildWifiQrPayload,
  compileSafeMarkdownToHtml,
  computeArrheniusRateRatio,
  computeBloodPressureMap,
  computeChemicalPercentYield,
  computeCohensD,
  computeConfidenceIntervalMean,
  computeEan13CheckDigit,
  computeFisherRealInterestRate,
  computeHendersonHasselbalch,
  computeLeaseVsBuy,
  computeSweatRateHydration,
  computeThreePhasePower,
  computeTransformerTurnsRatio,
  computeWaccCostOfCapital,
  computeWorldMeetingOverlap,
  convertCsvToMarkdownAndSql,
  convertJsonToml,
  countAndRoundSigFigs,
  encodeCode128BSvg,
  encodeEan13Svg,
  gregorianToJulianDay,
  parseCashflowList,
  parseZipCentralDirectory,
  solveIrrCashflows,
  solveLinearInterpolation,
  solveMatrix3x3,
} from './expandedUtilityHelpers';
import { buildUncompressedZip, computeCrc32Bytes } from './videoPart1Helpers';

test('solveLinearInterpolation computes interpolation and flags extrapolation', () => {
  const interp = solveLinearInterpolation(10, 25, 20, 45, 14);
  assert.equal(interp.slope, 2);
  assert.equal(interp.intercept, 5);
  assert.equal(interp.y, 33);
  assert.equal(interp.isExtrapolation, false);

  const extrap = solveLinearInterpolation(10, 25, 20, 45, 25);
  assert.equal(extrap.y, 55);
  assert.equal(extrap.isExtrapolation, true);
});

test('solveMatrix3x3 computes determinant, trace, exact inverse, and handles singular matrix safely', () => {
  const res = solveMatrix3x3([
    [2, 1, 0],
    [1, 3, 1],
    [0, 1, 2],
  ]);
  assert.equal(res.determinant, 8);
  assert.equal(res.trace, 7);
  assert.equal(res.invertible, true);
  assert.ok(res.inverse);
  // Check A * A^-1 ≈ I diagonal [0][0]
  const id00 = 2 * res.inverse[0][0] + 1 * res.inverse[1][0] + 0 * res.inverse[2][0];
  assert.ok(Math.abs(id00 - 1) < 1e-12);

  const singular = solveMatrix3x3([
    [1, 2, 3],
    [2, 4, 6],
    [7, 8, 9],
  ]);
  assert.equal(singular.determinant, 0);
  assert.equal(singular.invertible, false);
  assert.equal(singular.inverse, undefined);
});

test('countAndRoundSigFigs preserves decimal trailing zeros and rejects malformed inputs', () => {
  const a = countAndRoundSigFigs('0.004520', 3);
  assert.equal(a.valid, true);
  assert.equal(a.sigFigCount, 4);
  assert.equal(a.roundedDecimal, '0.00452');

  const b = countAndRoundSigFigs('1.205e4', 2);
  assert.equal(b.valid, true);
  assert.equal(b.sigFigCount, 4);
  assert.equal(b.roundedDecimal, '12000');

  assert.equal(countAndRoundSigFigs('not-a-number', 3).valid, false);
  assert.equal(countAndRoundSigFigs('', 3).valid, false);
});

test('computeConfidenceIntervalMean and computeCohensD compute exact inferential statistics', () => {
  const ci = computeConfidenceIntervalMean(74.5, 12, 64, '95');
  assert.equal(ci.standardError, 1.5);
  assert.ok(Math.abs(ci.lower - (74.5 - 1.959964 * 1.5)) < 1e-6);
  assert.ok(Math.abs(ci.upper - (74.5 + 1.959964 * 1.5)) < 1e-6);

  const d = computeCohensD(82, 10, 30, 74, 11, 30);
  assert.ok(Math.abs(d.pooledSd - Math.sqrt((29 * 100 + 29 * 121) / 58)) < 1e-12);
  assert.ok(d.cohensD > 0.7 && d.cohensD < 0.8);
  assert.ok(d.hedgesG < d.cohensD);
});

test('IRR, WACC, Lease vs Buy, and Fisher real rate produce verified financial results', () => {
  const parsedBad = parseCashflowList('100, 200, 300');
  assert.equal(parsedBad.valid, false);
  const parsedGood = parseCashflowList('-10000, 3500, 4200, 5000');
  assert.equal(parsedGood.valid, true);

  const irr = solveIrrCashflows(parsedGood.cashflows);
  assert.equal(irr.converged, true);
  assert.ok(Math.abs(irr.npvAtIrr) < 1e-5);
  assert.ok(irr.irrPct > 11 && irr.irrPct < 13);
  assert.equal(irr.netProfit, 2700);

  const wacc = computeWaccCostOfCapital(600000, 400000, 11, 6, 25);
  assert.equal(wacc.totalCapital, 1000000);
  assert.equal(wacc.afterTaxDebtPct, 4.5);
  assert.ok(Math.abs(wacc.waccPct - 8.4) < 1e-9);

  const lvb = computeLeaseVsBuy(35000, 5000, 6.5, 36, 21000, 440, 3000);
  assert.equal(lvb.recommendation, 'Buy');
  assert.ok(lvb.buyNetCost < lvb.leaseTotalCost);

  const fisher = computeFisherRealInterestRate(8.5, 5.2);
  assert.ok(Math.abs(fisher.approxRealPct - 3.3) < 1e-9);
  assert.ok(Math.abs(fisher.exactRealPct - ((1.085 / 1.052 - 1) * 100)) < 1e-9);
});

test('World meeting overlap and Gregorian-to-Julian astronomical converter work accurately', () => {
  const overlap = computeWorldMeetingOverlap(0, 1, 5.5);
  assert.equal(overlap.overlapHours, 3.5);
  assert.deepEqual(overlap.utcWindows, ['09:00–12:30 UTC']);

  const j2000 = gregorianToJulianDay('2000-01-01');
  assert.equal(j2000.valid, true);
  assert.equal(j2000.jd, 2451544.5);
  assert.equal(j2000.mjd, 51544.0);
  assert.equal(j2000.weekday, 'Saturday');
  assert.equal(j2000.dayOfYear, 1);

  assert.equal(gregorianToJulianDay('2025-02-30').valid, false);
});

test('Health, Chemistry, and Electrical Engineering calculators match physical formulas', () => {
  const bp = computeBloodPressureMap(118, 76);
  assert.equal(bp.mapMmHg, 90);
  assert.equal(bp.pulsePressure, 42);
  assert.equal(bp.category, 'Normal (<120 / <80)');

  const sweat = computeSweatRateHydration(72.0, 71.1, 500, 60);
  assert.ok(Math.abs(sweat.totalSweatLossMl - 1400) < 1e-6);
  assert.ok(Math.abs(sweat.sweatRateLPerHr - 1.4) < 1e-6);
  assert.ok(Math.abs(sweat.rehydrationTargetMl - 1350) < 1e-6);

  const buffer = computeHendersonHasselbalch(7.21, 0.05, 0.05);
  assert.equal(buffer.ph, 7.21);
  assert.equal(buffer.poh, 6.79);
  assert.equal(buffer.acidFractionPct, 50);

  const yieldRes = computeChemicalPercentYield(12.5, 9.8);
  assert.ok(Math.abs(yieldRes.percentYield - 78.4) < 1e-9);

  const arrh = computeArrheniusRateRatio(55, 25, 35);
  assert.ok(arrh.rateRatioK2OverK1 > 2.0 && arrh.rateRatioK2OverK1 < 2.2);

  const xfmr = computeTransformerTurnsRatio(230, 1000, 100, 2.5);
  assert.equal(xfmr.turnsRatio, 10);
  assert.equal(xfmr.secondaryVoltage, 23);
  assert.equal(xfmr.primaryCurrent, 0.25);
  assert.equal(xfmr.mode, 'Step-Down');

  const ac3 = computeThreePhasePower(400, 25, 0.85);
  assert.ok(Math.abs(ac3.apparentPowerKva - (Math.sqrt(3) * 400 * 25) / 1000) < 1e-9);
  assert.ok(Math.abs(ac3.realPowerKw - ac3.apparentPowerKva * 0.85) < 1e-9);
});

test('EAN-13, Code 128-B, Wi-Fi/vCard/ICS, CSV/SQL, JSON/TOML, Safe Markdown & ZIP inspector work accurately', () => {
  assert.equal(computeEan13CheckDigit('400638133393'), 1);
  const eanOk = encodeEan13Svg('400638133393');
  assert.equal(eanOk.valid, true);
  assert.equal(eanOk.ean13, '4006381333931');
  assert.equal(eanOk.bits?.length, 95);
  assert.ok(eanOk.svg?.includes('<svg'));

  assert.equal(encodeEan13Svg('4006381333939').valid, false);

  const c128 = encodeCode128BSvg('WORLD-2026');
  assert.equal(c128.valid, true);
  assert.ok(c128.svg?.includes('WORLD-2026'));
  assert.equal(encodeCode128BSvg('©BAD').valid, false);

  const wifi = buildWifiQrPayload({ ssid: 'Home;Net', password: 'pw\\1', encryption: 'WPA', hidden: false });
  assert.equal(wifi.valid, true);
  assert.ok(wifi.payload.includes('WIFI:T:WPA;S:Home\\;Net;P:pw\\\\1;H:false;;'));

  const vcf = buildVCardPayload({
    fullName: 'Ada Lovelace',
    phone: '+44123',
    email: 'ada@example.org',
    organization: 'Analytical Engines',
    title: 'Mathematician',
    url: 'https://example.org',
  });
  assert.equal(vcf.valid, true);
  assert.ok(vcf.payload.includes('FN:Ada Lovelace'));

  const ics = buildIcsEventPayload({
    summary: 'Launch',
    startIsoLocal: '2026-12-01T10:00:00Z',
    durationMinutes: 45,
    location: 'Lab',
    description: 'Sync',
  });
  assert.equal(ics.valid, true);
  assert.ok(ics.payload.includes('BEGIN:VEVENT'));

  const csv = convertCsvToMarkdownAndSql('id,name,note\n1,"Alice","O\'Brien"', 'users');
  assert.equal(csv.valid, true);
  assert.ok(csv.markdown.includes('| id | name | note |'));
  assert.ok(csv.sql.includes("INSERT INTO \"users\""));
  assert.ok(csv.sql.includes("'O''Brien'"));

  const toml2Json = convertJsonToml('port = 3000\n[db]\nwal = true\ntags = ["a", "b"]', 'toml-to-json');
  assert.equal(toml2Json.valid, true);
  const parsedToml = JSON.parse(toml2Json.output);
  assert.equal(parsedToml.port, 3000);
  assert.equal(parsedToml.db.wal, true);

  const json2Toml = convertJsonToml('{"name":"wc","build":{"minify":true}}', 'json-to-toml');
  assert.equal(json2Toml.valid, true);
  assert.ok(json2Toml.output.includes('[build]'));
  assert.ok(json2Toml.output.includes('minify = true'));

  // XSS sanitization test in Markdown->HTML
  const md = compileSafeMarkdownToHtml('# Hi <script>alert(1)</script>\n\n[bad](javascript:alert(1)) & [ok](https://example.org)');
  assert.equal(md.headingCount, 1);
  assert.equal(md.html.includes('<script>'), false);
  assert.ok(md.html.includes('&lt;script&gt;'));
  assert.equal(md.html.includes('href="javascript:'), false);
  assert.ok(md.html.includes('href="https://example.org"'));

  // PKZIP create & central directory parse round-trip
  const samplePayload = new TextEncoder().encode('hello world calculator zip payload');
  const zipBytes = buildUncompressedZip([{ name: 'notes/readme.txt', data: samplePayload }]);
  const parsedZip = parseZipCentralDirectory(zipBytes);
  assert.equal(parsedZip.valid, true);
  assert.equal(parsedZip.entries.length, 1);
  assert.equal(parsedZip.entries[0].name, 'notes/readme.txt');
  assert.equal(parsedZip.entries[0].uncompressedSize, samplePayload.length);
  assert.equal(
    parsedZip.entries[0].crc32Hex,
    computeCrc32Bytes(samplePayload).toString(16).toUpperCase().padStart(8, '0')
  );
});
