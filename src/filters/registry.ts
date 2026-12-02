import type { Filter } from "./filter";
import { ContentFilterIdentifier } from "../constants/filters";
import { KeywordFilter } from "./keywords";
import { AI_KEYWORDS } from "../constants/ai-keywords";
import { INFRA_KEYWORDS } from "../constants/infra-keywords";
import { SECURITY_KEYWORDS } from "../constants/security-keywords";
import { DATA_KEYWORDS } from "../constants/data-keywords";
import { FRONTEND_KEYWORDS } from "../constants/frontend-keywords";
import { MOBILE_KEYWORDS } from "../constants/mobile-keywords";

/**
 * Registry mapping ContentFilterIdentifier enums to Filter implementations
 * Add new filters here to extend filtering capabilities
 */
export const filterRegistry: Record<ContentFilterIdentifier, Filter> = {
  [ContentFilterIdentifier.AI]: new KeywordFilter(AI_KEYWORDS),
  [ContentFilterIdentifier.Infra]: new KeywordFilter(INFRA_KEYWORDS),
  [ContentFilterIdentifier.Security]: new KeywordFilter(SECURITY_KEYWORDS),
  [ContentFilterIdentifier.Data]: new KeywordFilter(DATA_KEYWORDS),
  [ContentFilterIdentifier.Frontend]: new KeywordFilter(FRONTEND_KEYWORDS),
  [ContentFilterIdentifier.Mobile]: new KeywordFilter(MOBILE_KEYWORDS),
};
