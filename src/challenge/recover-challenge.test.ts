import { afterEach, describe, expect, it, vi } from 'vitest'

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
    expect(() => createRecoverChallenge(seededPlatform()).parseResult('00')).toThrow(/must return bytes/)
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

  it('explains a wrong return type in Python words and accepts a list of byte values', () => {
    const game = (): ReturnType<typeof createRecoverChallenge> => createRecoverChallenge(seededPlatform())
    const text = 'recover(oracle) must return bytes, such as bytes([0, 1, 2, 254, 255, 0, 0, 0]), but it returned'
    expect(() => game().parseResult('00')).toThrow(`${text} a str.`)
    expect(() => game().parseResult(true)).toThrow(`${text} a bool.`)
    expect(() => game().parseResult(7)).toThrow(`${text} a number.`)
    expect(() => game().parseResult({ coefficients: [] })).toThrow(`${text} a dict.`)
    // The page cannot tell a Python list of numbers or a bytearray from bytes; the kit accepts both too.
    expect(game().parseResult(Array.from(encodedSecret))).toEqual(encodedSecret)
    expect(() => game().parseResult([254, -2, 0, 0, 0, 0, 0, 0])).toThrow(
      'recover(oracle): byte 1 is not a whole number from 0 to 255.',
    )
  })

  it('counts a call against the budget before it checks the argument, as the kit does', async () => {
    const game = createRecoverChallenge(seededPlatform())
    for (let query = 0; query < CHALLENGE_BUDGET; query += 1) await game.oracles.compare!([0, 0])
    await expect(game.oracles.compare!(['not', 'a query'])).rejects.toThrow(
      'Over budget: this game allows 352 oracle calls, and your program made call number 353 (oracle.compare).',
    )
  })
})

describe('Ciphertext Mirror recovery randomness', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('draws every game seed from crypto.getRandomValues', async () => {
    const spy = vi.spyOn(globalThis.crypto, 'getRandomValues')
    const first = createRecoverChallenge()
    const second = createRecoverChallenge()
    expect(spy).toHaveBeenCalledTimes(2)
    for (const [array] of spy.mock.calls) expect((array as Uint8Array).length).toBe(8)
    // Two fresh games answer the same 64 questions differently (equal by chance: about 2^-50).
    const answers = async (game: typeof first): Promise<number[]> => {
      const out: number[] = []
      for (let index = 0; index < 8; index += 1) {
        for (const threshold of CHALLENGE_THRESHOLDS) {
          out.push(
            Number(await game.oracles.compare!([index, threshold])),
            Number(await game.oracles.compare!([index, threshold])),
          )
        }
      }
      return out
    }
    expect(await answers(first)).not.toEqual(await answers(second))
  })
})

describe('Ciphertext Mirror recovery: the idea decides the result', () => {
  async function play(votes: number): Promise<boolean> {
    const game = createRecoverChallenge()
    const recovered = new Uint8Array(CHALLENGE_DIMENSION)
    for (let index = 0; index < CHALLENGE_DIMENSION; index += 1) {
      let passed = 0
      for (const threshold of CHALLENGE_THRESHOLDS) {
        let ones = 0
        for (let vote = 0; vote < votes; vote += 1) ones += Number(await game.oracles.compare!([index, threshold]))
        if (2 * ones > votes) passed += 1
      }
      recovered[index] = (-CHALLENGE_BOUND + passed) & 0xff
    }
    return (await game.finish(game.parseResult(recovered))).won
  }

  it('wins fresh games with 11-answer majorities and mostly loses with one answer per question', async () => {
    // Theory: an 11-answer majority is wrong with probability 5.8e-6, so 100 games lose
    // more than once with probability 1.7e-4. One answer per question wins about 20.2%
    // of games; 150 games win more than 60 with probability 9e-9, fewer than 10 with 9e-7.
    let majority = 0
    for (let game = 0; game < 100; game += 1) majority += Number(await play(11))
    expect(majority).toBeGreaterThanOrEqual(99)
    let single = 0
    for (let game = 0; game < 150; game += 1) single += Number(await play(1))
    expect(single).toBeLessThanOrEqual(60)
    expect(single).toBeGreaterThanOrEqual(10)
  }, 60_000)
})
