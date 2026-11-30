import type { H3Event } from 'h3'
import type { SupabaseClient, User } from '@supabase/supabase-js'

// Kundkonton: inloggning med engångskod via Supabase Auth, men sessionen är vår egen krypterade
// httpOnly-cookie. Webbläsaren pratar aldrig direkt med Supabase; all datahantering sker här med
// service role, och varje fråga filtrerar på den inloggade medlemmen.

export type AccountMember = {
  id: string
  first_name: string
  last_name: string
  email: string | null
  phone: string | null
  birth_year: number | null
  status: 'pending' | 'active'
  consent_at: string | null
  marketing_opt_in: boolean
  tier: 'litet' | 'stort' | null
  expiry_date: string | null
  auth_user_id: string | null
}

const MEMBER_COLUMNS = 'id, first_name, last_name, email, phone, birth_year, status, consent_at, marketing_opt_in, tier, expiry_date, auth_user_id'
const SESSION_COOKIE = 'lyktan-konto'

export const noStore = (event: H3Event) => setResponseHeader(event, 'cache-control', 'no-store, max-age=0')

export const normalizeEmail = (value: unknown): string | null => {
  const email = String(value ?? '').trim().toLowerCase()
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? email : null
}

export const accountSession = (event: H3Event) => {
  const password = useRuntimeConfig(event).sessionPassword as string

  if (!password || password.length < 32) {
    throw createError({ statusCode: 500, statusMessage: 'NUXT_SESSION_PASSWORD saknas (minst 32 tecken)' })
  }

  return useSession<{ userId?: string, memberId?: string }>(event, {
    name: SESSION_COOKIE,
    password,
    maxAge: 60 * 60 * 24 * 30,
    cookie: { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/' }
  })
}

/** True när medlemmen behöver fylla i uppgifter och godkänna villkoren. */
export const needsProfile = (member: AccountMember) => member.status === 'pending' || !member.consent_at

/**
 * Hittar medlemsraden för en nyss verifierad Supabase-användare.
 * 1) redan kopplad via auth_user_id, 2) befintlig rad med samma (verifierade) e-post kopplas ihop,
 * 3) annars skapas en ny väntande rad. Telefonnummer används ALDRIG för koppling.
 */
export const findOrLinkMember = async (supabase: SupabaseClient, user: User): Promise<AccountMember> => {
  const email = String(user.email ?? '').toLowerCase()

  const selectBy = async (column: 'auth_user_id' | 'email', value: string) => {
    const { data, error } = await supabase.from('members').select(MEMBER_COLUMNS).eq(column, value).maybeSingle()
    if (error) throw createError({ statusCode: 500, statusMessage: 'Kunde inte läsa kontot' })
    return data as AccountMember | null
  }

  const linked = await selectBy('auth_user_id', user.id)
  if (linked) return linked

  const sameEmail = await selectBy('email', email)

  if (sameEmail) {
    if (sameEmail.auth_user_id && sameEmail.auth_user_id !== user.id) {
      throw createError({ statusCode: 409, statusMessage: 'Den här e-postadressen är redan kopplad till ett annat konto. Kontakta butiken.' })
    }

    // Villkoret auth_user_id is null gör att två samtidiga inloggningar inte kan ta samma rad.
    const { data, error } = await supabase
      .from('members')
      .update({ auth_user_id: user.id })
      .eq('id', sameEmail.id)
      .is('auth_user_id', null)
      .select(MEMBER_COLUMNS)
      .maybeSingle()

    if (error) throw createError({ statusCode: 500, statusMessage: 'Kunde inte koppla kontot' })
    if (data) return data as AccountMember
    return (await selectBy('auth_user_id', user.id)) ?? sameEmail
  }

  const { data, error } = await supabase
    .from('members')
    .insert({ first_name: '', last_name: '', email, auth_user_id: user.id, status: 'pending' })
    .select(MEMBER_COLUMNS)
    .single()

  if (error) {
    // Två samtidiga första inloggningar: den andra hittar raden som den första skapade.
    if ((error as any).code === '23505') {
      const again = (await selectBy('auth_user_id', user.id)) ?? (await selectBy('email', email))
      if (again) return again
    }
    throw createError({ statusCode: 500, statusMessage: 'Kunde inte skapa kontot' })
  }

  return data as AccountMember
}

/** Den inloggade medlemmen, eller null (utan att kasta) om ingen är inloggad. */
export const getAccount = async (event: H3Event): Promise<AccountMember | null> => {
  if (!getCookie(event, SESSION_COOKIE)) return null

  const session = await accountSession(event)
  const { userId, memberId } = session.data

  if (!userId || !memberId) return null

  const { data } = await useSupabaseAdmin().from('members').select(MEMBER_COLUMNS).eq('id', memberId).eq('auth_user_id', userId).maybeSingle()

  if (!data) {
    await session.clear()
    return null
  }

  return data as AccountMember
}

export const requireAccount = async (event: H3Event): Promise<AccountMember> => {
  const member = await getAccount(event)
  if (!member) throw createError({ statusCode: 401, statusMessage: 'Du är inte inloggad' })
  return member
}

/** Det klienten får se om det egna kontot. */
export const accountSummary = (member: AccountMember) => ({
  loggedIn: true as const,
  firstName: member.first_name,
  lastName: member.last_name,
  email: member.email,
  phone: member.phone,
  birthYear: member.birth_year,
  marketingOptIn: member.marketing_opt_in,
  needsProfile: needsProfile(member)
})
