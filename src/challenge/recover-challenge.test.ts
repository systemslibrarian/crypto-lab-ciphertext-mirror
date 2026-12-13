import { describe, expect, it } from 'vitest'

import fixture from '../../python/fixtures/comparison-vectors.json'
import {
  CHALLENGE_BOUND,
  CHALLENGE_BUDGET,
  CHALLENGE_DIMENSION,
  CHALLENGE_ERROR,
  CHALLENGE_REPEATS,
  CHALLENGE_THRESHOLDS,
  createRecoverChallenge,
  type RecoverPlatform,
} from './recover-challenge'

const seededPlatform = (): RecoverPlatform => ({
  randomBytes(length) {
    expect(length).toBe(8)
    return Uint8Array.from(fixture.seed_hex.match(/../g)!.map((byte) => Number.parseInt(byte, 16)))
  },
})

const encodedSecret = Uint8Array.from(fixture.secret, (coefficient) => coefficient & 0xff)

describe('Ciphertext Mirror recovery challenger', () => {
  it('independently reproduces the shared noisy-comparison fixture', async () => {
    const game = createRecoverChallenge(seededPlatform())
    for (const query of fixture.queries) {
      expect(await game.oracles.compare!(query.input)).toBe(query.output)
    }
    const outcome = await game.finish(game.parseResult(encodedSecret))
    expect(outcome.won).toBe(true)
    expect(outcome.record).toEqual({
      exact_match: true,
      dimension: 8,
      coefficient_bound: 2,
      query_budget: 352,
      repeats_per_threshold: 11,
      error_probability: 0.05,
    })
  })

  it('pins the disclosed distribution, noise model and query budget', () => {
    expect(CHALLENGE_DIMENSION).toBe(8)
    expect(CHALLENGE_BOUND).toBe(2)
    expect(CHALLENGE_ERROR).toBe(0.05)
    expect(CHALLENGE_REPEATS).toBe(11)
    expect(CHALLENGE_THRESHOLDS).toEqual([-1, 0, 1, 2])
    expect(CHALLENGE_BUDGET).toBe(352)
  })

  it('rejects a wrong allowed vector rather than accepting query consistency', async () => {
    const wrong = encodedSecret.slice()
    wrong[0] = (fixture.secret[0] === 2 ? -2 : fixture.secret[0]! + 1) & 0xff
    const game = createRecoverChallenge(seededPlatform())
    expect((await game.finish(game.parseResult(wrong))).won).toBe(false)
  })

  it('fails closed on malformed, wrong-width and out-of-range recovery values', async () => {
    expect(() => createRecoverChallenge(seededPlatform()).parseResult('00')).toThrow(/byte array/)
    expect(() => createRecoverChallenge(seededPlatform()).parseResult(new Uint8Array(7))).toThrow(/exactly 8 bytes/)
    expect(() => createRecoverChallenge(seededPlatform()).parseResult(new Uint8Array(9))).toThrow(/exactly 8 bytes/)
    await expect(
      createRecoverChallenge(seededPlatform()).finish(Uint8Array.of(3, 0, 0, 0, 0, 0, 0, 0)),
    ).rejects.toThrow(/\[-2, 2\]/)
  })

  it('fails closed on invalid and excess comparison calls', async () => {
    for (const invalidArgument of [null, [0], [0, 3], [-1, 0], [8, 0], [0.5, 0]]) {
      const invalid = createRecoverChallenge(seededPlatform())
      await expect(invalid.oracles.compare!(invalidArgument)).rejects.toThrow(/compare/)
      await expect(invalid.oracles.compare!([0, 0])).rejects.toThrow(/game has ended/)
    }
    const excess = createRecoverChallenge(seededPlatform())
    for (let query = 0; query < CHALLENGE_BUDGET; query += 1) {
      await excess.oracles.compare!([query % 8, -1])
    }
    await expect(excess.oracles.compare!([0, -1])).rejects.toThrow(/Over budget/)
  })

  it('requires an exact eight-byte random seed from the platform', () => {
    expect(() => createRecoverChallenge({ randomBytes: () => new Uint8Array(7) })).toThrow(/eight-byte seed/)
  })
})
