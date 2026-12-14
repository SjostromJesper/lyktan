// Det som ska följa med in i Shopifys kassa: sidans språk och besökarens cookieval.
// Utan språk visas kassan på butikens huvudspråk (engelska). Utan val skickas inget samtycke.
export const checkoutContext = (locale: string, consent: 'granted' | 'denied' | null) => {
  const granted = consent === 'granted'
  return {
    language: locale === 'en' ? 'EN' : 'SV',
    visitorConsent: consent ? { analytics: granted, marketing: granted, saleOfData: granted } : undefined
  }
}
