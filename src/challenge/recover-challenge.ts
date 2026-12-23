import { createBudgetedGame, readBytes, type StudentGame } from 'crypto-lab-hidden-bit/experiments'

import { imperfectOracle } from '../lib/leakage/df-oracle'
import { Xoshiro256 } from '../lib/prng/xoshiro256'

export const CHALLENGE_DIMENSION = 8
export const CHALLENGE_BOUND = 2
export const CHALLENGE_ERROR = 0.05
export const CHALLENGE_REPEATS = 11
export const CHALLENGE_THRESHOLDS = [-1, 0, 1, 2] as const
export const CHALLENGE_BUDGET = CHALLENGE_DIMENSION * CHALLENGE_THRESHOLDS.length * CHALLENGE_REPEATS

export interface RecoverPlatform {
  randomBytes(length: number): Uint8Array
}

const webPlatform: RecoverPlatform = {
  randomBytes: (length) => crypto.getRandomValues(new Uint8Array(length)),
}

function freshSeed(platform: RecoverPlatform): bigint {
  const value = platform.randomBytes(8)
  if (!(value instanceof Uint8Array) || value.length !== 8) {
    throw new Error('Random source returned an invalid eight-byte seed.')
  }
  let seed = 0n
  for (const byte of value) seed = (seed << 8n) | BigInt(byte)
  return seed
}

function uniformCoefficient(prng: Xoshiro256): number {
  // 2^32 - 1 is the largest multiple of five below 2^32. Rejecting its
  // single-point tail keeps all five coefficients exactly equiprobable.
  let sample = prng.nextU32()
  while (sample === 0xffffffff) sample = prng.nextU32()
  return -CHALLENGE_BOUND + (sample % 5)
}

function readQuery(argument: unknown): readonly [number, number] {
  if (!Array.isArray(argument) || argument.length !== 2) {
    throw new TypeError('Call compare((index, threshold)).')
  }
  const [index, threshold] = argument as unknown[]
  if (!Number.isInteger(index) || typeof index !== 'number' || index < 0 || index >= CHALLENGE_DIMENSION) {
    throw new TypeError(`compare index must be an integer from 0 through ${CHALLENGE_DIMENSION - 1}.`)
  }
  if (
    !Number.isInteger(threshold) ||
    typeof threshold !== 'number' ||
    !CHALLENGE_THRESHOLDS.includes(threshold as (typeof CHALLENGE_THRESHOLDS)[number])
  ) {
    throw new TypeError('compare threshold must be one of -1, 0, 1 or 2.')
  }
  return [index, threshold]
}

function decodeCandidate(raw: Uint8Array): number[] {
  const candidate = Array.from(raw, (byte) => (byte < 128 ? byte : byte - 256))
  if (candidate.some((coefficient) => coefficient < -CHALLENGE_BOUND || coefficient > CHALLENGE_BOUND)) {
    throw new TypeError(`Every recovered coefficient must be in [-${CHALLENGE_BOUND}, ${CHALLENGE_BOUND}].`)
  }
  return candidate
}

/** Names a wrong return value with the Python word a student knows. */
function pythonKind(value: unknown): string {
  if (typeof value === 'string') return 'a str'
  if (typeof value === 'boolean') return 'a bool'
  if (typeof value === 'number') return 'a number'
  if (value !== null && typeof value === 'object') return 'a dict'
  return 'something else'
}

/** Synthetic per-coefficient noisy comparison game built on the lab's existing
 * binary-channel primitive. It deliberately does not emulate an ML-KEM device. */
export function createRecoverChallenge(platform: RecoverPlatform = webPlatform): StudentGame<Uint8Array> {
  const prng = new Xoshiro256(freshSeed(platform))
  const secret = Array.from({ length: CHALLENGE_DIMENSION }, () => uniformCoefficient(prng))

  return createBudgetedGame({
    budget: CHALLENGE_BUDGET,
    methods: {
      compare: {
        counted: true,
        run(argument) {
          const [index, threshold] = readQuery(argument)
          const honest = secret[index]! >= threshold ? 1 : 0
          return imperfectOracle(honest, CHALLENGE_ERROR, 1, prng).bit
        },
      },
    },
    parseResult(raw) {
      if (!(raw instanceof Uint8Array) && !Array.isArray(raw)) {
        throw new TypeError(
          `recover(oracle) must return bytes, such as bytes([0, 1, 2, 254, 255, 0, 0, 0]), but it returned ${pythonKind(raw)}.`,
        )
      }
      return readBytes(raw, 'recover(oracle)', { exact: CHALLENGE_DIMENSION })
    },
    judge(raw) {
      const candidate = decodeCandidate(raw)
      const won = candidate.every((coefficient, index) => coefficient === secret[index])
      return {
        won,
        title: won ? 'Toy coefficients recovered' : 'Candidate coefficients rejected',
        detail: won
          ? 'All eight signed coefficients exactly match this trial’s fresh synthetic secret.'
          : 'The returned vector does not exactly match the fresh synthetic secret.',
        record: {
          exact_match: won,
          dimension: CHALLENGE_DIMENSION,
          coefficient_bound: CHALLENGE_BOUND,
          query_budget: CHALLENGE_BUDGET,
          repeats_per_threshold: CHALLENGE_REPEATS,
          error_probability: CHALLENGE_ERROR,
        },
      }
    },
  })
}
