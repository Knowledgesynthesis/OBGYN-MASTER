import type { SelfTest } from './types';
import { TESTS as pn } from './pn';
import { TESTS as ea } from './ea';
import { TESTS as ht } from './ht';
import { TESTS as md } from './md';
import { TESTS as infp } from './infp';
import { TESTS as fe } from './fe';
import { TESTS as pt } from './pt';
import { TESTS as pl } from './pl';
import { TESTS as lb } from './lb';
import { TESTS as pp } from './pp';
import { TESTS as cn } from './cn';
import { TESTS as gi } from './gi';
import { TESTS as cy } from './cy';
import { TESTS as en } from './en';
import { TESTS as ag } from './ag';
import { TESTS as on } from './on';
import { TESTS as ur } from './ur';

export type { SelfTest };
/** Hand-worked numbers every formula must reproduce; run by scripts/check-content.ts before each build. */
export const SELF_TESTS: SelfTest[] = [...pn, ...ea, ...ht, ...md, ...infp, ...fe, ...pt, ...pl, ...lb, ...pp, ...cn, ...gi, ...cy, ...en, ...ag, ...on, ...ur];
