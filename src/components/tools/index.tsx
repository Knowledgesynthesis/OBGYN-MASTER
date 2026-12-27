import type { ReactElement } from 'react';
import { TOOLS_PN } from './Pn';
import { TOOLS_EA } from './Ea';
import { TOOLS_HT } from './Ht';
import { TOOLS_MD } from './Md';
import { TOOLS_INFP } from './Infp';
import { TOOLS_FE } from './Fe';
import { TOOLS_PT } from './Pt';
import { TOOLS_PL } from './Pl';
import { TOOLS_LB } from './Lb';
import { TOOLS_PP } from './Pp';
import { TOOLS_CN } from './Cn';
import { TOOLS_GI } from './Gi';
import { TOOLS_CY } from './Cy';
import { TOOLS_EN } from './En';
import { TOOLS_AG } from './Ag';
import { TOOLS_ON } from './On';
import { TOOLS_UR } from './Ur';

/** Every interactive tool, by the key topics use. */
export const TOOLS: Record<string, () => ReactElement> = {
  ...TOOLS_PN, ...TOOLS_EA, ...TOOLS_HT, ...TOOLS_MD, ...TOOLS_INFP, ...TOOLS_FE, ...TOOLS_PT, ...TOOLS_PL, ...TOOLS_LB, ...TOOLS_PP, ...TOOLS_CN, ...TOOLS_GI, ...TOOLS_CY, ...TOOLS_EN, ...TOOLS_AG, ...TOOLS_ON, ...TOOLS_UR,
};
