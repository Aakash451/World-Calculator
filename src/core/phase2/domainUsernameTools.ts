import { buildTool } from './toolFactory';
import { ToolDefinition } from '../types';
import {
  cleanUsernameHandle,
  convertUsernameCases,
  generateUsernamesByCategory,
  PLATFORM_USERNAME_RULES,
  SocialPlatformId,
  validateUsernameSyntax,
} from './usernameHelpers';

interface UsernameToolSpec {
  id: string;
  name: string;
  hiName: string;
  platform: SocialPlatformId;
  shortDescription: string;
  hiShort: string;
  keywords: string[];
}

const USERNAME_SPECS: UsernameToolSpec[] = [
  { id: 'username-generator', name: 'Username Generator', hiName: 'यूज़रनेम जनरेटर', platform: 'general', shortDescription: 'Generate clean, memorable cross-platform usernames from any seed keyword.', hiShort: 'किसी भी शब्द से साफ़ और यादगार यूज़रनेम आइडिया बनाएँ।', keywords: ['username generator', 'handle ideas'] },
  { id: 'stylish-username-generator', name: 'Stylish Username Generator', hiName: 'स्टाइलिश यूज़रनेम जनरेटर', platform: 'general', shortDescription: 'Create decorative Unicode display names and framed profile handles.', hiShort: 'प्रोफ़ाइल बायो और डिस्प्ले के लिए स्टाइलिश यूनिकोड नाम बनाएँ।', keywords: ['stylish username', 'fancy profile name'] },
  { id: 'gaming-username-generator', name: 'Gaming Username Generator', hiName: 'गेमिंग यूज़रनेम जनरेटर', platform: 'gaming', shortDescription: 'Generate 3–16 character gamertags tailored for FPS, RPG, and esports lobbies.', hiShort: 'FPS और ई-स्पोर्ट्स लॉबी के लिए 3–16 अक्षर के गेमिंग टैग बनाएँ।', keywords: ['gaming username generator', 'gamertag maker'] },
  { id: 'instagram-username-generator', name: 'Instagram Username Generator', hiName: 'Instagram यूज़रनेम जनरेटर', platform: 'instagram', shortDescription: 'Create clean 1–30 char Instagram handles following dot and underscore rules.', hiShort: 'Instagram के डॉट और अंडरस्कोर नियमों के अनुसार हैंडल बनाएँ।', keywords: ['instagram username generator', 'ig handle ideas'] },
  { id: 'youtube-username-generator', name: 'YouTube Channel Username Ideas', hiName: 'YouTube चैनल यूज़रनेम आइडिया', platform: 'youtube', shortDescription: 'Brainstorm unique @handle ideas optimized for YouTube channel search.', hiShort: 'YouTube चैनल के लिए छोटे और खोजने योग्य @handle आइडिया पाएँ।', keywords: ['youtube username ideas', 'channel handle ideas'] },
  { id: 'tiktok-username-generator', name: 'TikTok Username Generator', hiName: 'TikTok यूज़रनेम जनरेटर', platform: 'tiktok', shortDescription: 'Build catchy 2–24 character TikTok handles without trailing periods.', hiShort: 'TikTok के लिए 2–24 अक्षरों वाले आकर्षक यूज़रनेम बनाएँ।', keywords: ['tiktok username generator', 'tiktok handle'] },
  { id: 'facebook-username-generator', name: 'Facebook Username Generator', hiName: 'Facebook यूज़रनेम जनरेटर', platform: 'facebook', shortDescription: 'Create Facebook vanity URL usernames (>=5 chars, alphanumeric & periods only).', hiShort: 'Facebook पेज व प्रोफ़ाइल के लिए मान्य वैनिटी यूज़रनेम बनाएँ।', keywords: ['facebook username generator', 'fb vanity url'] },
  { id: 'twitter-x-username-generator', name: 'X (Twitter) Username Generator', hiName: 'X (Twitter) यूज़रनेम जनरेटर', platform: 'twitter-x', shortDescription: 'Generate strict 4–15 character X handles using letters, numbers, and underscores.', hiShort: 'X (Twitter) की 4–15 अक्षर सीमा में सटीक यूज़रनेम बनाएँ।', keywords: ['twitter username generator', 'x handle generator'] },
  { id: 'business-username-generator', name: 'Business Username Generator', hiName: 'बिज़नेस यूज़रनेम जनरेटर', platform: 'business', shortDescription: 'Create clean company and startup handles consistent across web and social apps.', hiShort: 'कंपनी और स्टार्टअप के लिए एकरूप बिज़नेस हैंडल तैयार करें।', keywords: ['business username', 'company handle generator'] },
  { id: 'brand-name-generator', name: 'Brand Name Generator', hiName: 'ब्रांड नाम जनरेटर', platform: 'business', shortDescription: 'Combine core industry keywords into concise, pronounceable brand names.', hiShort: 'अपने क्षेत्र के कीवर्ड से संक्षिप्त और आकर्षक ब्रांड नाम बनाएँ।', keywords: ['brand name generator', 'startup name ideas'] },
  { id: 'nickname-generator', name: 'Nickname Generator', hiName: 'निकनेम जनरेटर', platform: 'general', shortDescription: 'Generate friendly nicknames and short monikers for friends, gamers, and creators.', hiShort: 'दोस्तों, क्रिएटर्स और ग्रुप चैट के लिए मज़ेदार निकनेम बनाएँ।', keywords: ['nickname generator', 'cool nicknames'] },
  { id: 'random-username-generator', name: 'Random Username Generator', hiName: 'रैंडम यूज़रनेम जनरेटर', platform: 'general', shortDescription: 'Generate random privacy-safe adjective-noun usernames cleanly offline.', hiShort: 'गोपनीयता के लिए रैंडम विशेषण-संज्ञा यूज़रनेम तुरंत बनाएँ।', keywords: ['random username generator', 'anonymous handle'] },
  { id: 'username-availability-helper', name: 'Username Availability Helper', hiName: 'यूज़रनेम उपलब्धता सहायक', platform: 'instagram', shortDescription: 'Check syntax rules across 7 platforms and open official profile links directly to verify availability.', hiShort: 'नियम जाँचें और आधिकारिक प्रोफ़ाइल लिंक खोलकर उपलब्धता की पुष्टि करें।', keywords: ['username availability checker', 'handle lookup links'] },
  { id: 'username-length-checker', name: 'Username Length Checker', hiName: 'यूज़रनेम लंबाई जाँचकर्ता', platform: 'general', shortDescription: 'Compare your handle character length against Instagram, X, YouTube, TikTok, and Facebook.', hiShort: 'Instagram, X, YouTube और Facebook की लंबाई सीमाओं से यूज़रनेम मिलान करें।', keywords: ['username length checker', 'handle char limit'] },
  { id: 'username-rules-validator', name: 'Username Validator', hiName: 'यूज़रनेम वैलिडेटर', platform: 'twitter-x', shortDescription: 'Detect invalid dots, underscores, spaces, or length violations for target social apps.', hiShort: 'सोशल मीडिया हैंडल में अवैध डॉट, स्पेस या अक्षर त्रुटियां पकड़ें।', keywords: ['username validator', 'social handle syntax'] },
  { id: 'username-character-cleaner', name: 'Username Character Cleaner', hiName: 'यूज़रनेम कैरेक्टर क्लीनर', platform: 'general', shortDescription: 'Strip forbidden symbols, emojis, spaces, and double dots to produce clean valid handles.', hiShort: 'अमान्य चिह्न, स्पेस और अतिरिक्त डॉट हटाकर साफ़ यूज़रनेम बनाएँ।', keywords: ['username cleaner', 'sanitize handle'] },
  { id: 'username-case-converter', name: 'Username Case Converter', hiName: 'यूज़रनेम केस कन्वर्टर', platform: 'general', shortDescription: 'Convert handles between lowercase, snake_case, dot.case, kebab-case, and camelCase.', hiShort: 'यूज़रनेम को snake_case, dot.case, camelCase और PascalCase में बदलें।', keywords: ['username case converter', 'snake case handle'] },
  { id: 'username-ideas-generator', name: 'Username Ideas Generator', hiName: 'यूज़रनेम आइडियाज़ जनरेटर', platform: 'general', shortDescription: 'Mix niche words, styles, and suffixes into dozens of clean username concepts.', hiShort: 'अपने विषय और शैली के अनुसार अनेक यूज़रनेम विकल्प पाएँ।', keywords: ['username ideas', 'creative handle ideas'] },
];

export function buildUsernameTools(): {
  tools: ToolDefinition[];
  hiEntries: Record<string, { name: string; shortDescription: string }>;
} {
  const tools: ToolDefinition[] = [];
  const hiEntries: Record<string, { name: string; shortDescription: string }> = {};

  for (const spec of USERNAME_SPECS) {
    hiEntries[spec.id] = { name: spec.hiName, shortDescription: spec.hiShort };
    const tool = buildTool({
      id: spec.id,
      name: spec.name,
      category: 'username-tools',
      subcategory: 'Usernames & Handles',
      resultLayout: 'text-utilities',
      shortDescription: spec.shortDescription,
      fullDescription: `${spec.name} operates 100% locally in your browser with documented platform handle constraints and direct official profile lookup links.`,
      purpose: spec.shortDescription,
      whatIsItUsedFor: 'Creating compliant, memorable handles and checking cross-platform naming consistency.',
      whyIsItUseful: 'Prevents rejected sign-ups caused by X 15-char ceilings, Facebook underscore bans, or Instagram trailing-period errors.',
      whoShouldUseIt: 'Creators, startups, gamers, social managers, and new account registrants.',
      howItWorks: 'Applies exact platform regex/length rules and deterministic handle generators locally.',
      howToUseIt: 'Enter a keyword or draft username below, choose a platform rule set, and click Calculate.',
      formula: 'Syntax Validation + Deterministic Handle Synthesis',
      calculationExplanation: `Validates against ${PLATFORM_USERNAME_RULES[spec.platform].ruleSummary}`,
      resultInterpretation: 'Copy any generated handle or open official profile links inside the Username Studio below.',
      inputs: [
        { name: 'seed', label: 'Keyword or Draft Username', type: 'text', defaultValue: 'WorldCalc', required: true },
        { name: 'styleTag', label: 'Style Suffix / Niche', type: 'text', defaultValue: 'Studio', required: true },
        {
          name: 'platform',
          label: 'Target Platform Rules',
          type: 'select',
          defaultValue: spec.platform,
          options: Object.values(PLATFORM_USERNAME_RULES).map((r) => ({ label: r.label, value: r.id })),
        },
      ],
      outputDefinitions: [{ name: 'Username Result', description: 'Generated handles, cleaned handle, or syntax check.' }],
      validate: (inp) =>
        String(inp.seed || '').trim().length > 0
          ? { valid: true, errors: {} }
          : { valid: false, errors: { seed: 'Enter a keyword or username to process.' } },
      calculate: (inp) => {
        const seed = String(inp.seed || 'WorldCalc');
        const tag = String(inp.styleTag || 'Studio');
        const platform = (String(inp.platform || spec.platform) as SocialPlatformId) || 'general';
        const syntax = validateUsernameSyntax(seed, platform);
        const cleaned = cleanUsernameHandle(seed, platform);
        const gen = generateUsernamesByCategory(spec.id, seed, tag, 1);

        let primaryVal = gen.primary;
        let variants = gen.handles.map((h, i) => ({ label: `Option ${i + 1}`, value: h }));

        if (spec.id === 'username-character-cleaner') {
          primaryVal = cleaned;
          variants = [{ label: `Cleaned (${PLATFORM_USERNAME_RULES[platform].label})`, value: cleaned }];
        } else if (spec.id === 'username-case-converter') {
          const cases = convertUsernameCases(seed);
          primaryVal = cases[1].value;
          variants = cases;
        } else if (spec.id === 'username-rules-validator' || spec.id === 'username-availability-helper') {
          primaryVal = syntax.valid ? `Valid Syntax (${syntax.length} chars)` : `${syntax.issues.length} Rule Violation(s)`;
          variants = [
            { label: 'Official Profile Check URL', value: syntax.officialLookupUrl },
            { label: 'Rule Details', value: syntax.issues.join(' ') || PLATFORM_USERNAME_RULES[platform].ruleSummary },
          ];
        } else if (spec.id === 'username-length-checker') {
          const rawLen = seed.trim().replace(/^@+/, '').length;
          primaryVal = `${rawLen} chars`;
          variants = Object.values(PLATFORM_USERNAME_RULES).map((r) => ({
            label: `${r.label} (${r.minLength}–${r.maxLength})`,
            value: rawLen >= r.minLength && rawLen <= r.maxLength ? 'Fits length' : 'Out of range',
          }));
        }

        return {
          layoutCategory: 'text-utilities',
          primary: {
            label: spec.name,
            value: primaryVal,
            subtitle: `${PLATFORM_USERNAME_RULES[platform].label} · ${syntax.valid ? 'Valid format' : 'Check syntax notes'}`,
          },
          secondaryMetrics: [
            { label: 'Cleaned Handle', value: cleaned },
            { label: 'Character Length', value: String(syntax.length) },
            { label: 'Platform Limit', value: `${PLATFORM_USERNAME_RULES[platform].minLength}–${PLATFORM_USERNAME_RULES[platform].maxLength} chars` },
          ],
          formula: `Platform Regex (${PLATFORM_USERNAME_RULES[platform].label})`,
          substitutedFormula: `input="${seed.trim()}", len=${syntax.length}`,
          steps: [{ step: 1, title: `Run ${spec.name}`, expression: platform, result: primaryVal }],
          intermediateValues: [{ label: 'Platform Rule', value: PLATFORM_USERNAME_RULES[platform].ruleSummary }],
          interpretation: 'Click Copy on any handle or test syntax live inside the Username Studio below.',
          roundingNote: 'Live availability across external networks cannot be guaranteed client-side; use official profile links to verify.',
          assumptions: ['Checks public platform handle length and character restrictions.'],
          limitations: ['Reserved trademarks and live signup claim status are only verifiable on each official platform.'],
          textPayload: {
            primaryText: variants.map((v) => v.value).join('\n'),
            variants,
          },
          interactiveWidget: 'username-studio',
          interactivePreset: spec.id,
        };
      },
      exampleInputs: [
        {
          title: 'Creator Handle Check',
          inputs: { seed: 'WorldCalc', styleTag: 'Studio', platform: spec.platform },
          explanation: `Runs ${spec.name} for "WorldCalc" using ${PLATFORM_USERNAME_RULES[spec.platform].label} rules.`,
        },
        {
          title: 'X (Twitter) Short Handle',
          inputs: { seed: 'PixelForge', styleTag: 'HQ', platform: 'twitter-x' },
          explanation: 'Checks strict 4–15 char underscore-only X handle compliance.',
        },
      ],
      benefits: ['Accurate platform-specific rules', 'Honest availability links (never fake green checkmarks)', 'Instant case conversion & cleaning'],
      applications: ['Brand launch consistency', 'Creator rebranding', 'Gamertag creation'],
      limitations: ['Does not scrape external social websites behind CORS or auth walls.'],
      accuracyNotes: ['Regex checks match documented length and symbol rules per platform.'],
      commonMistakes: ['Using underscores in Facebook handles or exceeding 15 chars on X (Twitter).'],
      faqs: [{ question: 'Can this tool tell me for sure if a username is unclaimed?', answer: 'No browser-only tool can query private social databases reliably without API keys. Instead, we check syntax rules accurately and provide direct official profile links so you can confirm in one click.' }],
      relatedTools: ['username-generator', 'username-rules-validator', 'username-character-cleaner'].filter((r) => r !== spec.id),
      keywords: spec.keywords,
    });
    tool.toolKind = 'utility';
    tools.push(tool);
  }

  return { tools, hiEntries };
}
