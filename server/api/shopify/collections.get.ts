export default defineEventHandler(async (event) => {
  setHeader(event, 'cache-control', 'no-store, max-age=0')

  const language = toShopifyLanguage(getQuery(event).lang)

  const data = await shopifyStorefrontGraphql<{
    collections: { nodes: { id: string, handle: string, title: string, image: { url: string, altText: string | null } | null }[] }
  }>(`#graphql
    query Collections($language: LanguageCode!) @inContext(language: $language) {
      collections(first: 20, sortKey: TITLE) {
        nodes {
          id
          handle
          title
          image {
            url
            altText
          }
        }
      }
    }
  `, { language }, { ttl: 600 })

  // Real Shopify collections that must not show up as webshop categories:
  // singelkort has its own section, and förtäring is only sold over the counter.
  const HIDDEN = new Set(['singelkort', 'fortaring'])
  const collections = (data.collections?.nodes ?? []).filter((c) => !HIDDEN.has(c.handle))

  return { collections }
})
