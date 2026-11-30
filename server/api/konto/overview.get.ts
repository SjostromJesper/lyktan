// Allt kontosidan visar: level, skills, medlemskap, QR-token, achievements, historik och bokningar.
export default defineEventHandler(async (event) => {
  noStore(event)

  const member = await requireAccount(event)

  try {
    return await loadAccountOverview(useSupabaseAdmin(), member)
  } catch (err) {
    console.error('[konto] overview failed', (err as Error).message)
    throw createError({ statusCode: 500, statusMessage: 'Kunde inte hämta ditt konto just nu.' })
  }
})
