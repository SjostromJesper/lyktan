// Ren logik för kontosidan (inga anrop, inga auto-importer) så att den kan testas för sig.
// Används av server/utils/accountOverview.ts och av kontosidans komponenter.
import { TIER_INFO, XP_CONFIG, levelForXp, xpForLevel } from './xpConfig.ts'

export type SkillRow = { id: string, name: string, abbr: string, bg: string, fg: string, xp: number, level: number, xpStart: number, xpNext: number | null, progress: number }

/** Framsteg inom nuvarande level för en XP-summa (används för både kontots level och skills). */
export const progressFor = (xpRaw: number) => {
  const xp = Math.max(0, Number(xpRaw))
  const level = levelForXp(xp)
  const xpStart = xpForLevel(level)
  const xpNext = level >= XP_CONFIG.maxLevel ? null : xpForLevel(level + 1)
  return { xp, level, xpStart, xpNext, progress: xpNext === null ? 1 : (xp - xpStart) / (xpNext - xpStart) }
}

/** Spelen (skills) med medlemmens XP. Arkiverade spel visas bara om medlemmen har XP i dem. */
export const buildSkillRows = (rows: { skill_id: string, skill_name: string, sort: number, xp: number | string, abbr: string, bg: string, fg: string, active: boolean }[]): SkillRow[] =>
  rows
    .filter((r) => r.active || Number(r.xp) > 0)
    .sort((a, b) => a.sort - b.sort)
    .map((r) => ({ id: r.skill_id, name: r.skill_name, abbr: r.abbr || r.skill_name.slice(0, 3).toUpperCase(), bg: r.bg, fg: r.fg, ...progressFor(Number(r.xp)) }))

export type HistoryKind = 'webb' | 'kassa' | 'event' | 'bonus' | 'retur'

const KIND_OF_SOURCE: Record<string, HistoryKind> = { webb: 'webb', kassa: 'kassa', event: 'event', bonus: 'bonus', retur: 'retur', achievement: 'bonus' }
const DEFAULT_TITLE: Record<HistoryKind, string> = { webb: 'Webbköp', kassa: 'Köp i butik', event: 'Event', bonus: 'Bonus', retur: 'Retur' }

export const historyEntry = (e: { id: string, source: string, skill_id: string | null, xp: number, note: string | null, created_at: string }) => {
  const kind = KIND_OF_SOURCE[e.source] ?? 'bonus'
  return { id: e.id, kind, title: e.note?.trim() || DEFAULT_TITLE[kind], skillId: e.skill_id, xp: e.xp, date: e.created_at }
}

/** Medlemskapets status på kontosidan. daysLeft räknas från dagens datum (YYYY-MM-DD). */
export const membershipInfo = (tier: 'litet' | 'stort' | null, expiryDate: string | null, today: string) => {
  if (!tier || !expiryDate) return null
  const days = Math.round((new Date(`${expiryDate}T00:00:00Z`).getTime() - new Date(`${today}T00:00:00Z`).getTime()) / 86400000)
  const daysLeft = Math.max(0, days)
  return {
    tier,
    name: TIER_INFO[tier].name,
    short: TIER_INFO[tier].short,
    perk: TIER_INFO[tier].perk,
    expiryDate,
    daysLeft,
    status: days < 0 ? 'expired' as const : days <= 7 ? 'soon' as const : 'active' as const
  }
}

export type AccountAchievement = {
  id: string, name: string, hint: string, unlocked: boolean, awardedAt: string | null, kind: 'auto' | 'manual' | 'qr'
  rewardXp: number, rewardSkillId: string | null, availableUntil: string | null
  /** Förlopp mot regeln (bara låsta automatiska achievements som går att mäta). */
  progress: { current: number, target: number, unit: string } | null
}

/** En belöning (upplåsning): skillId null = gäller kontots level. */
export type AccountReward = { id: string, skillId: string | null, minLevel: number, name: string, description: string, productTitle: string | null }

/** Svaret från /api/konto/overview (samma form som loadAccountOverview returnerar). */
export type AccountOverview = {
  profile: { firstName: string, lastName: string, email: string | null, phone: string | null, birthYear: number | null, marketingOptIn: boolean, consentAt: string | null }
  skillsXp: number
  skills: SkillRow[]
  qrToken: string
}
