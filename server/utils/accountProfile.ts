import type { SupabaseClient } from '@supabase/supabase-js'

export type ProfileInput = { firstName: string, lastName: string, phone: string, birthYear: number }

/** Validerar uppgifterna från "Lite om dig" och "Mina uppgifter". Kastar 400 med ett svenskt meddelande. */
export const parseProfile = (body: any): ProfileInput => {
  const firstName = String(body?.firstName ?? '').trim().replace(/\s+/g, ' ')
  const lastName = String(body?.lastName ?? '').trim().replace(/\s+/g, ' ')
  const phone = String(body?.phone ?? '').trim()
  const birthYear = Number(body?.birthYear)
  const thisYear = new Date().getUTCFullYear()

  if (!firstName || firstName.length > 60) throw createError({ statusCode: 400, statusMessage: 'Skriv ditt förnamn.' })
  if (!lastName || lastName.length > 60) throw createError({ statusCode: 400, statusMessage: 'Skriv ditt efternamn.' })

  const digits = phone.replace(/\D/g, '')
  if (digits.length < 7 || digits.length > 15 || phone.length > 30) {
    throw createError({ statusCode: 400, statusMessage: 'Skriv ett giltigt mobilnummer.' })
  }

  if (!Number.isInteger(birthYear) || birthYear < 1900 || birthYear > thisYear) {
    throw createError({ statusCode: 400, statusMessage: 'Skriv födelseår med fyra siffror.' })
  }

  return { firstName, lastName, phone, birthYear }
}

/**
 * Numret används för att hitta kunder i kassan och i bokningar, så det får bara tillhöra en medlem.
 * Det kopplas aldrig till något annat konto automatiskt, eftersom numret inte är verifierat.
 * Jämförelsen sker på siffrorna, så "070-000 00 00" och "0700000000" räknas som samma nummer.
 */
export const assertPhoneFree = async (supabase: SupabaseClient, phone: string, memberId: string) => {
  const normalize = (p: string) => p.replace(/\D/g, '').replace(/^(00)?46/, '0')
  const wanted = normalize(phone)

  const { data, error } = await supabase.from('members').select('id, phone').not('phone', 'is', null).neq('id', memberId)
  if (error) throw createError({ statusCode: 500, statusMessage: 'Kunde inte spara uppgifterna.' })

  if ((data ?? []).some((m: any) => normalize(String(m.phone)) === wanted)) {
    throw createError({ statusCode: 409, statusMessage: 'Det numret går inte att använda här. Kontakta butiken så hjälper vi dig.' })
  }
}
