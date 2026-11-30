// Körs med: node --test server/utils/__tests__/xpCodes.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { claimXpCode } from '../xpCodes.ts'
import { qrTarget } from '../../../shared/utils/qrTarget.ts'

const NOW = new Date('2026-11-30T18:00:00Z')
const CODE = 'abcdefgh23456789'

// Liten låtsasdatabas: en kodrad och xp_events med samma unika regel som riktiga databasen.
const db = (code = {}) => {
  const tables = { xp_codes: [{ id: 'c1', code: CODE, title: 'FNM', skill_id: 'magic', xp: 50, active: true, expires_at: '2026-11-30T20:00:00Z', ...code }], xp_events: [] }
  return {
    tables,
    from: (name) => {
      const filters = []
      const q = {
        select: () => q,
        eq: (k, v) => { filters.push([k, v]); return q },
        maybeSingle: async () => ({ data: tables[name].find((r) => filters.every(([k, v]) => r[k] === v)) ?? null, error: null }),
        insert: async (row) => {
          if (tables[name].some((r) => r.member_id === row.member_id && r.event_ref === row.event_ref)) return { error: { code: '23505', message: 'dup' } }
          tables[name].push({ id: `e${tables[name].length}`, ...row })
          return { error: null }
        }
      }
      return q
    }
  }
}

test('ger XP i spelets skill en gång per konto', async () => {
  const s = db()
  assert.deepEqual(await claimXpCode(s, 'm1', CODE, NOW), { status: 'awarded', title: 'FNM', xp: 50, skillId: 'magic' })
  assert.equal((await claimXpCode(s, 'm1', CODE, NOW)).status, 'already')
  assert.equal((await claimXpCode(s, 'm2', CODE, NOW)).status, 'awarded')
  assert.equal(s.tables.xp_events.length, 2)
  assert.deepEqual([s.tables.xp_events[0].skill_id, s.tables.xp_events[0].source, s.tables.xp_events[0].event_ref], ['magic', 'event', 'qr:c1'])
})

test('utgången eller stängd kod ger inget, men den som redan hämtat får veta det', async () => {
  assert.equal((await claimXpCode(db(), 'm1', CODE, new Date('2026-11-30T20:00:00Z'))).status, 'closed')
  assert.equal((await claimXpCode(db({ active: false }), 'm1', CODE, NOW)).status, 'closed')
  const s = db()
  await claimXpCode(s, 'm1', CODE, NOW)
  assert.equal((await claimXpCode(s, 'm1', CODE, new Date('2026-12-01T10:00:00Z'))).status, 'already')
})

test('okända och felaktiga koder', async () => {
  assert.equal((await claimXpCode(db(), 'm1', 'zzzzzzzzzzzzzzzz', NOW)).status, 'unknown')
  assert.equal((await claimXpCode(db(), 'm1', "' or 1=1 --", NOW)).status, 'unknown')
})

test('bara egna koder följs från skannern', () => {
  assert.equal(qrTarget(`https://butiklyktan.se/xp/${CODE}`), `/xp/${CODE}`)
  assert.equal(qrTarget('https://evil.example/login'), null)
  assert.equal(qrTarget('javascript:alert(1)'), null)
  assert.equal(qrTarget('https://x.se/xp/abc/../../konto'), null)
})
