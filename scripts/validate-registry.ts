import { getAllTools, validateRegistry } from '../src/core/registry';

function main() {
  const tools = getAllTools();
  const report = validateRegistry(tools);

  console.log(`=== World Calculator Registry Validation ===`);
  console.log(`Total tools:     ${report.totalTools}`);
  console.log(`Published tools: ${report.publishedTools}`);

  // Verify every tool example against actual calculation output
  const exampleErrors: string[] = [];
  for (const tool of tools) {
    for (const ex of tool.examples) {
      const v = tool.validate(ex.inputs);
      if (!v.valid) {
        exampleErrors.push(`[${tool.id}] Example "${ex.title}" failed validation: ${JSON.stringify(v.errors)}`);
        continue;
      }
      const res = tool.calculate(ex.inputs);
      if (tool.id === 'uuid-v4-generator') {
        if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(res.primary.value)) {
          exampleErrors.push(`[${tool.id}] Example "${ex.title}" returned invalid UUIDv4: "${res.primary.value}"`);
        }
      } else if (tool.id !== 'password-generator' && res.primary.value !== ex.finalOutput) {
        exampleErrors.push(
          `[${tool.id}] Example "${ex.title}" mismatch: expected "${ex.finalOutput}", got "${res.primary.value}"`
        );
      }
    }
  }

  const seoTitleSet = new Set<string>();
  const seoDescSet = new Set<string>();
  const canonicalSet = new Set<string>();
  const seoErrors: string[] = [];

  for (const tool of tools) {
    if (!tool.seoTitle?.trim()) seoErrors.push(`[${tool.id}] Empty seoTitle`);
    if (!tool.seoDescription?.trim()) seoErrors.push(`[${tool.id}] Empty seoDescription`);
    if (!tool.canonicalUrl?.trim()) seoErrors.push(`[${tool.id}] Empty canonicalUrl`);
    if (seoTitleSet.has(tool.seoTitle)) seoErrors.push(`[${tool.id}] Duplicate seoTitle: "${tool.seoTitle}"`);
    seoTitleSet.add(tool.seoTitle);
    if (seoDescSet.has(tool.seoDescription)) seoErrors.push(`[${tool.id}] Duplicate seoDescription: "${tool.seoDescription}"`);
    seoDescSet.add(tool.seoDescription);
    if (canonicalSet.has(tool.canonicalUrl)) seoErrors.push(`[${tool.id}] Duplicate canonicalUrl: "${tool.canonicalUrl}"`);
    canonicalSet.add(tool.canonicalUrl);
    if (/omni ?tools ?pro/i.test(`${tool.name} ${tool.seoTitle} ${tool.seoDescription}`)) {
      seoErrors.push(`[${tool.id}] Legacy Omni Tools Pro brand found in SEO metadata`);
    }
  }

  const allErrors = [...report.errors, ...seoErrors, ...exampleErrors];

  if (report.warnings.length > 0) {
    console.log(`\nWarnings (${report.warnings.length}):`);
    for (const w of report.warnings) console.log(`  - ${w}`);
  }

  if (allErrors.length > 0) {
    console.error(`\nErrors (${allErrors.length}):`);
    for (const e of allErrors) console.error(`  ✗ ${e}`);
    process.exit(1);
  }

  console.log(`\n✓ Registry validation passed with 0 errors and all examples verified.`);
}

main();
