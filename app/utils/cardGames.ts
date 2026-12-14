// Classifies a kortspel-collection product by game, from its Shopify tags (the title as
// backup, so a product still lands right if a tag is forgotten). Used to build the
// "Pokémon / Magic / One Piece / …" filter pills on the homepage and the category page.
// Ett nytt spel läggs till här; fliken visas först när det finns en produkt för det.
const CARD_GAMES: [label: string, match: RegExp][] = [
  ['Pokémon', /^pokemon\b/],
  ['Magic: The Gathering', /^(magic\b|mtg\b)/],
  ['One Piece', /^one piece\b/],
  ['Riftbound', /^riftbound\b/],
  ['Cyberpunk', /^cyberpunk\b/],
  ['Sorcery', /^sorcery\b/],
  ['Lorcana', /^(disney )?lorcana\b/],
  ['Star Wars: Unlimited', /^star wars:? unlimited\b/],
  ['Yu-Gi-Oh!', /^yu-?gi-?oh/],
  ['Flesh and Blood', /^flesh (and|&) blood\b/]
]

// "Pokémon" och "pokemon" ska räknas lika.
const plain = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

export const classifyCardGame = (product: { title?: string, tags?: string[] }, fallbackLabel: string): string => {
  const texts = [...(product.tags ?? []), product.title ?? ''].map(plain)
  return CARD_GAMES.find(([, match]) => texts.some((text) => match.test(text)))?.[0] ?? fallbackLabel
}

/** Produkterna per spel: flest först, övriga spel alltid sist. */
export const groupCardGames = <T extends { title?: string, tags?: string[] }>(products: T[], fallbackLabel: string): [string, T[]][] => {
  const groups = new Map<string, T[]>()
  for (const product of products) {
    const label = classifyCardGame(product, fallbackLabel)
    if (!groups.has(label)) groups.set(label, [])
    groups.get(label)!.push(product)
  }
  return [...groups.entries()].sort((a, b) => Number(a[0] === fallbackLabel) - Number(b[0] === fallbackLabel) || b[1].length - a[1].length)
}
