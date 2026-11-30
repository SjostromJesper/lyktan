// Alla siffror för konton, XP och skills på ett ställe.
// Två XP-spår: KÖP ger kontots level (xp_events.skill_id = null). EVENT (deltagande och vinst) ger XP i
// spelets skill (xp_events.skill_id satt). Samma levelkurva används för båda.
// Levelkurvan och skill-listan finns även i databasen (migration 0052: xp_for_level / level_for_xp och
// tabellen skills). Ändrar du något här, ändra motsvarande där och kör verifieringsskriptet
// admin-panel/supabase/tests/accounts_verify.sql. Adminpanelen har en synkad kopia av den här filen.

export const XP_CONFIG = {
  /** xpFor(L) = curveFactor * L * (L - 1) */
  curveFactor: 50,
  maxLevel: 50,
  /** 1 XP per hel krona (efter rabatt, utan frakt). */
  xpPerKrona: 1,
  event: {
    participationXp: 50,
    /** Bonus-XP till vinnaren av ett event (bara plats 1, inte pallplats). */
    winnerXp: 150
  },
  /** Version av villkoren som kunden godkänner vid kontoskapande (datum då texten senast ändrades). */
  termsVersion: '2026-11-30',
  // TODO: åldersgränsen är inte bestämd. 13 är ett tillfälligt värde.
  ageLimit: 13
} as const

/** Spel (skills) är data i databasen (tabellen skills) och hanteras i Portal 2.0. */
export type SkillId = string

/** XP som krävs för att nå level L. */
export const xpForLevel = (level: number): number => XP_CONFIG.curveFactor * level * (level - 1)

/** Level för en XP-summa (1 till maxLevel). Negativ XP ger level 1. */
export const levelForXp = (xp: number): number => {
  let level = 1
  while (level < XP_CONFIG.maxLevel && xp >= xpForLevel(level + 1)) level++
  return level
}

/** XP kvar till nästa level, eller null vid max level. */
export const xpToNextLevel = (xp: number): number | null => {
  const level = levelForXp(xp)
  return level >= XP_CONFIG.maxLevel ? null : xpForLevel(level + 1) - Math.max(0, xp)
}

/** Texter för medlemskapsnivåerna på kontosidan. */
export const TIER_INFO = {
  stort: { name: 'Stort medlemskap', short: 'Stort', perk: 'Medlemspris på alla spelkvällar, även miniatyrspel.' },
  litet: { name: 'Litet medlemskap', short: 'Litet', perk: 'Medlemspris på ordinarie spelkvällar, till exempel Commander.' }
} as const
