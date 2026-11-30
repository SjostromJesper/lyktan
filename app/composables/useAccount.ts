// Vem är inloggad? Hämtas i webbläsaren (och vid SSR av kontosidorna) från /api/konto/me.
// Sidor som cachas på CDN (startsidan, butiken …) får aldrig rendera personlig data på servern.
export type AccountInfo = {
  loggedIn: true
  firstName: string
  lastName: string
  email: string | null
  phone: string | null
  birthYear: number | null
  marketingOptIn: boolean
  needsProfile: boolean
}

export const useAccount = () => {
  const account = useState<AccountInfo | null>('account', () => null)
  const loaded = useState('account-loaded', () => false)
  const requestFetch = useRequestFetch()

  const refresh = async () => {
    try {
      const res = await requestFetch<AccountInfo | { loggedIn: false }>('/api/konto/me')
      account.value = res.loggedIn ? res : null
    } catch {
      account.value = null
    } finally {
      loaded.value = true
    }
  }

  const logout = async () => {
    await $fetch('/api/auth/logout', { method: 'POST' })
    account.value = null
    await navigateTo('/')
  }

  return { account, loaded, loggedIn: computed(() => account.value !== null), refresh, logout }
}
