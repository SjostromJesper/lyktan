export default defineEventHandler(async (event) => {
  noStore(event)

  if (getCookie(event, 'lyktan-konto')) {
    const session = await accountSession(event)
    await session.clear()
  }

  return { ok: true }
})
