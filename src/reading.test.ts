import { describe, expect, it } from 'vitest'

import { READING_DATA, withReading } from './reading'

const DOI_ORDER = ['10.6028/nist.fips.203', '10.1145/3658644.3690339', '10.46586/tches.v2021.i3.334-359']
const EXHIBIT_IDS = new Set([
  'decapsulation',
  'masked-comparison',
  'imperfect-df-oracle',
  'rnr-blinding',
  'fnvr',
  'challenge',
])

describe('Further reading data', () => {
  it('pins the verified DOI list and official no-DOI records', () => {
    expect(Object.values(READING_DATA.papers).flatMap((paper) => ('doi' in paper ? [paper.doi] : []))).toEqual(
      DOI_ORDER,
    )
    expect(READING_DATA.papers.hybridOracle.url).toBe(
      'https://www.usenix.org/conference/usenixsecurity26/presentation/guo-qian',
    )
    expect(READING_DATA.papers.combinedBlinding.url).toBe('https://eprint.iacr.org/2025/181')
  })

  it('names only real exhibits and keeps card-note prose free of decimal fractions', () => {
    for (const id of Object.keys(READING_DATA.exhibits)) {
      expect(EXHIBIT_IDS.has(id), id).toBe(true)
      const card = withReading(id, { construction: '', game: '', budget: '', predict: '' })
      for (const note of card.notes ?? []) expect(note).not.toMatch(/\b\d+\.\d+\b/)
    }
  })
})
