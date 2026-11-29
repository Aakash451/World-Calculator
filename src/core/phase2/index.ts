import { LocalizedToolEntry, ToolDefinition } from '../types';
import { buildPairwiseConverters } from './pairwiseConverters';
import { buildFinanceBizTools } from './domainFinanceBiz';
import { buildMathScienceTools } from './domainMathScience';
import { buildConstructionEngTools } from './domainConstructionEng';
import { buildHealthFitnessTools } from './domainHealthFitness';
import { buildEverydayEduDateTools } from './domainEverydayEduDate';
import { buildTextUtilityTools } from './domainTextTools';
import { buildColorTools } from './domainColorTools';
import { buildDevWebTools1 } from './domainDevWebTools1';
import { buildDevWebTools2 } from './domainDevWebTools2';
import { buildImageUtilityTools } from './domainImageTools';
import { buildFileUtilityTools } from './domainFileTools';
import { buildExtraCalculators } from './domainExtraCalculators';
import { buildMediaStudioTools } from './domainMediaStudioTools';
import { buildPdfDocTools } from './domainPdfDocTools';
import { buildProductivityAiTools } from './domainProductivityAiTools';
import { buildMediaAndDailyExpansionTools } from './domainMediaAndDailyExpansion';
import { buildVideoPart1Tools } from './domainVideoPart1Tools';
import { buildEssentialCalcExpansionTools } from './domainEssentialCalcExpansion';
import { buildMissingMediaAndUtilityTools } from './domainMissingMediaAndUtilityTools';
import { buildOmniStudioTools } from './domainOmniStudioTools';

interface Phase2Bundle {
  tools: ToolDefinition[];
  hiEntries: Record<string, LocalizedToolEntry>;
}

const bundles: Phase2Bundle[] = [
  buildPairwiseConverters(),
  buildFinanceBizTools(),
  buildMathScienceTools(),
  buildConstructionEngTools(),
  buildHealthFitnessTools(),
  buildEverydayEduDateTools(),
  buildTextUtilityTools(),
  buildColorTools(),
  buildDevWebTools1(),
  buildDevWebTools2(),
  buildImageUtilityTools(),
  buildFileUtilityTools(),
  buildExtraCalculators(),
  buildMediaStudioTools(),
  buildPdfDocTools(),
  buildProductivityAiTools(),
  buildMediaAndDailyExpansionTools(),
  buildVideoPart1Tools(),
  buildEssentialCalcExpansionTools(),
  buildMissingMediaAndUtilityTools(),
  buildOmniStudioTools(),
];

export const PHASE2_TOOLS: ToolDefinition[] = bundles.flatMap((b) => b.tools);

export const PHASE2_HI_ENTRIES: Record<string, LocalizedToolEntry> = Object.assign(
  {},
  ...bundles.map((b) => b.hiEntries)
);
