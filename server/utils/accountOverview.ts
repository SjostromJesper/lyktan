// Allt kontosidan visar, hämtat för en medlem. Tar emot klienten och medlemmen som argument
// (inga auto-importer) så att samma kod kan köras och provas utanför Nuxt.
import type { SupabaseClient } from '@supabase/supabase-js'
import { buildSkillRows } from '../../shared/utils/accountView.ts'

export type OverviewMember = {
  id: string, first_name: string, last_name: string, email: string | null, phone: string | null, birth_year: number | null,
  marketing_opt_in: boolean, consent_at: string | null
}

export const loadAccountOverview = async (supabase: SupabaseClient, member: OverviewMember) => {
  const [skillsRes, skillXpRes, tokenRes] = await Promise.all([
    supabase.from('skills').select('id, name, sort, abbr, bg, fg, active'),
    supabase.from('member_skill_levels').select('skill_id, xp').eq('member_id', member.id),
    supabase.from('members').select('qr_token').eq('id', member.id).single()
  ])

  if (skillsRes.error || skillXpRes.error || tokenRes.error) throw new Error('Kunde inte läsa kontot')

  const xpBySkill = new Map(((skillXpRes.data ?? []) as any[]).map((r) => [r.skill_id as string, Number(r.xp)]))
  const skills = buildSkillRows(((skillsRes.data ?? []) as any[]).map((s) => ({ skill_id: s.id, skill_name: s.name, sort: s.sort, abbr: s.abbr ?? '', bg: s.bg, fg: s.fg, active: s.active !== false, xp: xpBySkill.get(s.id) ?? 0 })))

  return {
    profile: {
      firstName: member.first_name, lastName: member.last_name, email: member.email, phone: member.phone,
      birthYear: member.birth_year, marketingOptIn: member.marketing_opt_in, consentAt: member.consent_at
    },
    skillsXp: skills.reduce((sum, s) => sum + s.xp, 0),
    skills,
    qrToken: (tokenRes.data as any).qr_token as string
  }
}
