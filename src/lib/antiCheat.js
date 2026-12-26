/**
 * Client-Side Anti-Cheat & Save Integrity Module.
 * - Detects tampered localStorage saves via signed FNV-1a integrity checksum.
 * - Normalizes Net Worth across all 16 countries into a single EUR (€) standard for fair Leaderboard ranking.
 * - Enforces Point-Buy attribute bounds & total budget server-style inside playerEngine.
 */

import { CURRENCY_SCALES, getCountryById } from '../data/mockDatabase.js';
import { SUB_ATTRIBUTE_KEYS } from '../engine/detailedAttributes.js';

const INTEGRITY_SALT = 'PP_AC_V1_94F2A8C1';

/**
 * Deterministic 64-bit-like hex digest (two 32-bit FNV-1a lanes) for fast synchronous save verification.
 */
function hashString(str) {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= (c + i) & 0xff;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}

/**
 * Extracts tamper-sensitive canonical fields from game state for signing.
 */
function buildIntegrityPayload(state) {
  if (!state || !state.player) return '';
  const p = state.player;
  const det = p.detailed_attributes || {};
  const detSig = SUB_ATTRIBUTE_KEYS.map((k) => `${k}:${Math.round(det[k] ?? 0)}`).join(',');
  const cs = p.career_stats || {};
  const trophies = p.trophies || {};
  const tCount =
    (trophies.club?.length || 0) +
    (trophies.clubTrophies?.length || 0) +
    (trophies.individual?.length || 0) +
    (trophies.individualAwards?.length || 0) +
    (trophies.international?.length || 0) +
    (trophies.internationalTrophies?.length || 0);

  return [
    INTEGRITY_SALT,
    String(p.name || ''),
    Number(p.age) || 15,
    String(p.position || 'ST'),
    String(p.difficulty || 'REALISTIC'),
    Number(state.season) || 1,
    Number(state.week) || 1,
    Math.round(Number(p.money) || 0),
    Math.round(Number(p.followers) || 0),
    Math.round(Number(p.reputation) || 0),
    Number(cs.matches) || 0,
    Number(cs.goals) || 0,
    Number(cs.assists) || 0,
    tCount,
    Boolean(state.isModded) ? 1 : 0,
    detSig,
  ].join('|');
}

export function computeSaveIntegrityHash(state) {
  const payload = buildIntegrityPayload(state);
  if (!payload) return null;
  return hashString(payload);
}

/**
 * Attaches `_acSig` integrity signature to a save object before persisting.
 */
export function signSaveState(state) {
  if (!state || !state.player) return state;
  const sig = computeSaveIntegrityHash(state);
  return {
    ...state,
    _acSig: sig,
  };
}

/**
 * Verifies a loaded save object.
 * - Legacy saves (no `_acSig` yet) are allowed once and will be signed on next save.
 * - Signed saves whose `_acSig` does not match the payload are flagged as tampered (`valid: false`).
 */
export function verifySaveIntegrity(state) {
  if (!state || !state.player) return { valid: true, legacy: false };
  if (!state._acSig) return { valid: true, legacy: true };
  const expected = computeSaveIntegrityHash(state);
  return {
    valid: state._acSig === expected,
    legacy: false,
  };
}

/**
 * Converts a local-currency amount into normalized EUR (€) for fair Global Leaderboard comparison.
 * Base scale in mockDatabase: THB = 1, EUR = 0.025 (1 EUR ≈ 40 THB).
 */
export function normalizeAmountToEur(localAmount, countryId = 'ENG') {
  const amt = Number(localAmount) || 0;
  if (amt <= 0) return 0;
  const country = getCountryById(countryId || 'ENG');
  const localScale = CURRENCY_SCALES[country?.currency] ?? CURRENCY_SCALES[country?.id] ?? 1;
  const eurScale = CURRENCY_SCALES.EUR ?? 0.025;
  if (!localScale || localScale <= 0) return Math.round(amt);
  return Math.max(0, Math.round((amt / localScale) * eurScale));
}

/**
 * Sanitizes and enforces Point-Buy bounds & total budget on 24 detailed attributes during character creation.
 */
export function enforcePointBuyBounds(detailedAttrs, baseDetailedAttrs, maxBudget, minStat = 30, maxStat = 75) {
  const sanitized = {};
  let totalDelta = 0;

  for (const key of SUB_ATTRIBUTE_KEYS) {
    const baseVal = Math.max(minStat, Math.min(maxStat, Math.round(baseDetailedAttrs[key] ?? 45)));
    const rawVal = Math.round(Number(detailedAttrs?.[key] ?? baseVal));
    const clamped = Math.max(minStat, Math.min(maxStat, rawVal));
    sanitized[key] = clamped;
    totalDelta += clamped - baseVal;
  }

  // If total points exceed allowed budget, trim highest over-base stats down until within budget
  let excess = totalDelta - maxBudget;
  if (excess > 0) {
    const overKeys = SUB_ATTRIBUTE_KEYS
      .filter((k) => sanitized[k] > (baseDetailedAttrs[k] ?? minStat))
      .sort((a, b) => (sanitized[b] - (baseDetailedAttrs[b] ?? minStat)) - (sanitized[a] - (baseDetailedAttrs[a] ?? minStat)));

    let idx = 0;
    let guard = 0;
    while (excess > 0 && overKeys.length > 0 && guard < 500) {
      const k = overKeys[idx % overKeys.length];
      const floor = Math.max(minStat, Math.round(baseDetailedAttrs[k] ?? minStat));
      if (sanitized[k] > floor) {
        sanitized[k] -= 1;
        excess -= 1;
      }
      idx += 1;
      guard += 1;
    }
  }

  return sanitized;
}
