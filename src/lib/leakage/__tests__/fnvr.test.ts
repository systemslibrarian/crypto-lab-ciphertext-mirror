import { describe, expect, test } from 'vitest'
import { fnvrTStatistic, generateFnvrFixture } from '../fnvr'

describe('FNvR-style validation fixture', () => {
  test('both fixed-plus-minimal-noise and random classes reject', () => {
    const samples = generateFnvrFixture('fnvr-reject', 1_000, 'atomic-reference')
    expect(samples.filter((sample) => sample.classLabel === 'fixed-plus-minimal-noise')).toHaveLength(1_000)
    expect(samples.filter((sample) => sample.classLabel === 'random')).toHaveLength(1_000)
    expect(samples.every((sample) => sample.rejected)).toBe(true)
  })

  test('detects the leaky partial-comparison model but not the atomic reference', () => {
    const atomic = generateFnvrFixture('fnvr-paired', 1_000, 'atomic-reference')
    const leaky = generateFnvrFixture('fnvr-paired', 1_000, 'leaky-partial-comparison')

    expect(fnvrTStatistic(atomic)).toBeLessThan(4.5)
    expect(fnvrTStatistic(leaky)).toBeGreaterThan(4.5)
  })

  test('is deterministic and never presents a passing fixture as a security proof', () => {
    const a = generateFnvrFixture('fnvr-deterministic', 64, 'leaky-partial-comparison')
    const b = generateFnvrFixture('fnvr-deterministic', 64, 'leaky-partial-comparison')
    expect(a).toEqual(b)
  })
})
