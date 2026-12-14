import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkoutContext } from '../../../app/utils/checkoutContext.ts'

test('svenska är standard, engelska bara på den engelska sidan', () => {
  assert.equal(checkoutContext('sv', null).language, 'SV')
  assert.equal(checkoutContext('', null).language, 'SV')
  assert.equal(checkoutContext('en', null).language, 'EN')
})

test('inget samtycke skickas innan besökaren har valt', () => {
  assert.equal(checkoutContext('sv', null).visitorConsent, undefined)
})

test('godkänn och neka skickas vidare', () => {
  assert.deepEqual(checkoutContext('sv', 'granted').visitorConsent, { analytics: true, marketing: true, saleOfData: true })
  assert.deepEqual(checkoutContext('sv', 'denied').visitorConsent, { analytics: false, marketing: false, saleOfData: false })
})
