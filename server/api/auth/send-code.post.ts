// Steg 1 i inloggningen: mejlar en engångskod (6 siffror). Svaret är detsamma oavsett om e-posten
// redan har ett konto, så det går inte att använda för att leta efter kunder.
export default defineEventHandler(async (event) => {
  noStore(event)

  const body = await readBody<{ email?: string }>(event)
  const email = normalizeEmail(body?.email)

  if (!email) {
    throw createError({ statusCode: 400, statusMessage: 'Skriv en giltig e-postadress.' })
  }

  const { error } = await useSupabaseAdmin().auth.signInWithOtp({ email, options: { shouldCreateUser: true } })

  if (error) {
    if (error.status === 429 || /rate limit|only request this after|seconds/i.test(error.message)) {
      throw createError({ statusCode: 429, statusMessage: 'Vänta en minut innan du ber om en ny kod.' })
    }

    console.error('[auth] send-code failed', error.status, error.message)
    throw createError({ statusCode: 502, statusMessage: 'Vi kunde inte skicka koden just nu. Försök igen om en stund.' })
  }

  return { ok: true }
})
