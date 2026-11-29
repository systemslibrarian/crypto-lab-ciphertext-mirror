import { seedToBigInt, Xoshiro256 } from '../prng/xoshiro256'

export type FnvRClass = 'fixed-plus-minimal-noise' | 'random'
export type FnvRMode = 'atomic-reference' | 'leaky-partial-comparison'

export type FnvRSample = {
  classLabel: FnvRClass
  /** Both input classes must reach the same public rejection result. */
  rejected: true
  /** Synthetic observation used only to validate whether the two classes separate. */
  leakage: number
}

function boxMuller(prng: Xoshiro256): number {
  const u1 = Math.max(prng.nextFloat(), 1e-12)
  const u2 = prng.nextFloat()
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2)
}

/**
 * Fixed-plus-noise-versus-random (FNvR-style) validation fixture inspired by
 * Bhasin et al. (2021/104).
 *
 * The two classes stand for (a) a fixed valid reference with the smallest modeled noise
 * change in one random coefficient and (b) random invalid inputs. Both resulting classes
 * always reject.
 * Paired base noise makes the atomic-reference model deliberately indistinguishable,
 * while the leaky partial-comparison model adds a class-dependent intermediate signal.
 * This is a regression fixture for the test method, not a physical TVLA measurement and
 * not evidence that an implementation is secure.
 */
export function generateFnvrFixture(seedText: string, pairs: number, mode: FnvRMode): FnvRSample[] {
  const prng = new Xoshiro256(seedToBigInt(seedText))
  const samples: FnvRSample[] = []

  for (let i = 0; i < pairs; i += 1) {
    // Consume a coefficient selector so the fixed class represents a one-coefficient
    // minimal perturbation. The fixture does not construct or expose an attack ciphertext.
    prng.nextU32()
    const baseNoise = boxMuller(prng)
    const classSignal = mode === 'leaky-partial-comparison' ? 0.65 : 0

    samples.push({
      classLabel: 'fixed-plus-minimal-noise',
      rejected: true,
      leakage: baseNoise + classSignal,
    })
    samples.push({
      classLabel: 'random',
      rejected: true,
      leakage: baseNoise - classSignal,
    })
  }

  return samples
}

/** Absolute Welch t statistic for two independent sample sets. */
export function absoluteWelchT(a: number[], b: number[]): number {
  if (a.length < 2 || b.length < 2) return 0
  const mean = (values: number[]): number => values.reduce((sum, value) => sum + value, 0) / values.length
  const variance = (values: number[], center: number): number =>
    values.reduce((sum, value) => sum + (value - center) ** 2, 0) / (values.length - 1)

  const meanA = mean(a)
  const meanB = mean(b)
  const denominator = Math.sqrt(variance(a, meanA) / a.length + variance(b, meanB) / b.length)
  return denominator === 0 ? 0 : Math.abs((meanA - meanB) / denominator)
}

export function fnvrTStatistic(samples: FnvRSample[]): number {
  const fixed = samples.filter((sample) => sample.classLabel === 'fixed-plus-minimal-noise')
  const random = samples.filter((sample) => sample.classLabel === 'random')
  return absoluteWelchT(
    fixed.map((sample) => sample.leakage),
    random.map((sample) => sample.leakage),
  )
}
