import test from 'node:test'
import assert from 'node:assert/strict'
import { classifyCardGame, groupCardGames } from '../../../app/utils/cardGames.ts'

const of = (tags, title = '') => classifyCardGame({ tags, title }, 'Övrigt')

test('spel känns igen på tagg, även med é', () => {
  assert.equal(of(['Pokémon', 'Pokémon TCG']), 'Pokémon')
  assert.equal(of(['MTG']), 'Magic: The Gathering')
  assert.equal(of(['One Piece Card Game']), 'One Piece')
  assert.equal(of(['League of Legends', 'Riftbound']), 'Riftbound')
  assert.equal(of(['Cyberpunk TCG']), 'Cyberpunk')
  assert.equal(of(['Sorcery: Contested Realm']), 'Sorcery')
})

test('titeln räcker om taggen saknas, annars övrigt', () => {
  assert.equal(of([], 'Riftbound: Radiance – Booster Pack'), 'Riftbound')
  assert.equal(of(['familjespel', 'svenska'], 'Jaipur'), 'Övrigt')
  assert.equal(of(['magical girls'], 'Något annat'), 'Övrigt')
})

test('flest först, övrigt alltid sist', () => {
  const products = [{ title: 'Jaipur' }, { title: 'Dobble' }, { title: 'Skull' }, { title: 'Riftbound: A' }, { title: 'Pokémon TCG: A' }, { title: 'Pokémon TCG: B' }]
  assert.deepEqual(groupCardGames(products, 'Övrigt').map(([label, list]) => [label, list.length]), [['Pokémon', 2], ['Riftbound', 1], ['Övrigt', 3]])
})
