import test from 'node:test';
import assert from 'node:assert/strict';
import { computeTypingMetrics, findKeyForChar, getDailyChallengeText, TYPING_LESSONS } from './typingMasterHelpers';
import {
  analyzeYoutubeHashtagsText,
  auditYoutubeSeo,
  cleanYoutubeHandle,
  formatYoutubeChapters,
  runYoutubeCreatorUtility,
} from './youtubeCreatorHelpers';
import { buildDocxZipBytes, parseDocxXmlToBlocks, readZipTextEntries } from './pdfWordHelpers';
import {
  buildWhatsappChatLink,
  formatWhatsappMarkdown,
  generateStylishTextVariants,
  normalizeWhatsappPhone,
  validateWhatsappGroupInviteUrl,
} from './whatsappHelpers';
import {
  cleanUsernameHandle,
  convertUsernameCases,
  generateUsernamesByCategory,
  validateUsernameSyntax,
} from './usernameHelpers';

test('Typing Master metrics, key lookup & daily challenge are deterministic', () => {
  const m = computeTypingMetrics('hello world', 'hello worlx', 30);
  assert.equal(m.correctChars, 10);
  assert.equal(m.errorChars, 1);
  assert.equal(m.grossWpm, 4);
  assert.equal(m.accuracyPct, 90.9);
  assert.equal(m.weakKeys[0].char, 'd');

  const shiftKey = findKeyForChar('A');
  assert.equal(shiftKey.key?.id, 'KeyA');
  assert.equal(shiftKey.needsShift, true);

  assert.ok(TYPING_LESSONS.some((l) => l.id === 'hindi'));
  assert.ok(getDailyChallengeText(new Date('2026-11-30T10:00:00Z')).length > 20);
});

test('YouTube Creator utilities enforce 500-char tags, 00:00 chapters & SEO audit', () => {
  assert.equal(cleanYoutubeHandle('World Calc!!'), '@worldcalc');
  const ch = formatYoutubeChapters('00:00 Intro\n01:30 Setup\n04:00 Demo');
  assert.equal(ch.chapterCount, 3);
  assert.equal(ch.validStartsAtZero, true);
  assert.equal(ch.warnings.length, 0);

  const hash = analyzeYoutubeHashtagsText('#Tech #Tech #Shorts #Tutorials');
  assert.equal(hash.uniqueCount, 3);
  assert.equal(hash.duplicateCount, 1);

  const seo = auditYoutubeSeo({
    title: 'How to Master TypeScript Testing in 2026',
    description: 'Learn TypeScript testing step by step. 00:00 Intro\n01:15 Setup\n03:00 Demo\n' + 'x'.repeat(220) + ' #TypeScript',
    tagsCsv: 'typescript, testing, vitest, node test, tutorial',
    keyword: 'typescript',
  });
  assert.ok(seo.score >= 85);

  const ytOut = runYoutubeCreatorUtility('youtube-title-generator', {
    topic: 'React Performance',
    niche: 'Web Dev',
    audience: 'Developers',
    handle: '@devlab',
    secondaryText: '',
  });
  assert.ok(ytOut.outputText.includes('React Performance'));
});

test('Word (.docx) PKZIP writer & OOXML parser round-trips paragraphs cleanly', async () => {
  const bytes = buildDocxZipBytes('Quarterly Summary', ['First paragraph with & symbols <ok>.', 'Second line item.']);
  assert.equal(bytes[0], 0x50); // 'P'
  assert.equal(bytes[1], 0x4b); // 'K'

  const entries = await readZipTextEntries(bytes);
  const docXml = entries.get('word/document.xml');
  assert.ok(docXml && docXml.includes('Quarterly Summary'));

  const blocks = parseDocxXmlToBlocks(docXml!);
  assert.equal(blocks.length, 3);
  assert.equal(blocks[0].text, 'Quarterly Summary');
  assert.equal(blocks[1].text, 'First paragraph with & symbols <ok>.');
});

test('WhatsApp phone normalizer, wa.me builder, markdown & invite validator behave strictly', () => {
  const phone = normalizeWhatsappPhone('91', '098765 43210');
  assert.equal(phone.valid, true);
  assert.equal(phone.e164Digits, '919876543210');

  const url = buildWhatsappChatLink(phone.e164Digits, 'Hello Store!');
  assert.equal(url, 'https://wa.me/919876543210?text=Hello%20Store!');

  assert.equal(formatWhatsappMarkdown('Sale', 'bold'), '*Sale*');
  assert.ok(generateStylishTextVariants('Hi')[0].value.length >= 2);

  assert.equal(validateWhatsappGroupInviteUrl('https://google.com').valid, false);
  assert.equal(validateWhatsappGroupInviteUrl('https://chat.whatsapp.com/AbCdEfGhIjKlMnOpQrStUv').valid, true);
});

test('Username platform rules, cleaner, and case converters follow exact specs', () => {
  assert.equal(validateUsernameSyntax('ab', 'twitter-x').valid, false);
  assert.equal(validateUsernameSyntax('valid_user99', 'twitter-x').valid, true);
  assert.equal(validateUsernameSyntax('bad_underscore', 'facebook').valid, false);
  assert.equal(cleanUsernameHandle('My Cool Handle!!', 'twitter-x'), 'my_cool_handle');

  const cases = convertUsernameCases('WorldCalc Pro');
  assert.equal(cases.find((c) => c.label === 'snake_case')?.value, 'world_calc_pro');

  const gen = generateUsernamesByCategory('gaming-username-generator', 'Falcon', 'Pro', 1);
  assert.ok(gen.handles.length >= 5);
});
