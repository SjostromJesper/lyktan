// Vem är inloggad? Anropas av webbläsaren efter sidladdning (sidorna är cachade på CDN och får
// inte innehålla personlig data). Svarar alltid 200 så att utloggade inte ger fel i konsolen.
export default defineEventHandler(async (event) => {
  noStore(event)

  const member = await getAccount(event)
  if (!member) return { loggedIn: false as const }

  return await accountSummary(member)
})
