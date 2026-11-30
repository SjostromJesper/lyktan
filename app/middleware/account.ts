// Skyddar /konto: utloggade skickas till inloggningen, och den som inte fyllt i sina uppgifter
// eller godkänt villkoren skickas till det steget.
export default defineNuxtRouteMiddleware(async () => {
  const { account, refresh } = useAccount()
  await refresh()

  if (!account.value) return navigateTo('/logga-in')
  if (account.value.needsProfile) return navigateTo({ path: '/logga-in', query: { steg: 'profil' } })
})
