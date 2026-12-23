import { describe, expect, it } from 'vitest'

import page from '../index.html?raw'
import readme from '../README.md?raw'
import { READING_DATA, READING_LIST, withReading } from './reading'

const DOI_ORDER = [
  '10.6028/nist.fips.203',
  '10.46586/tches.v2020.i3.307-335',
  '10.1145/3658644.3690339',
  '10.46586/tches.v2023.i1.89-112',
  '10.46586/tches.v2021.i2.37-60',
  '10.46586/tches.v2021.i3.334-359',
]
const PANEL_DOI_ORDER = ['10.6028/nist.fips.203', '10.1145/3658644.3690339', '10.46586/tches.v2021.i3.334-359']
const OFFICIAL_SOURCES = [
  'https://www.usenix.org/conference/usenixsecurity26/presentation/guo-qian',
  'https://eprint.iacr.org/2025/181',
]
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
    expect(READING_LIST.flatMap((record) => (record.doi ? [record.doi] : []))).toEqual(DOI_ORDER)
    expect(READING_LIST.flatMap((record) => record.officialSource ?? [])).toEqual(OFFICIAL_SOURCES)
    expect(Object.values(READING_DATA.papers).flatMap((paper) => ('doi' in paper ? [paper.doi] : []))).toEqual(
      PANEL_DOI_ORDER,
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

  it('builds every Further reading note from the sentences the panels show', () => {
    const labels: Readonly<Record<string, string>> = READING_DATA.labels
    for (const [name, paper] of Object.entries(READING_DATA.papers)) {
      const cited = Object.entries(READING_DATA.exhibits).flatMap(([id, entries]) =>
        entries.filter((entry) => entry.paper === name).map((entry) => ({ label: labels[id], why: entry.why })),
      )
      const record = READING_LIST.find((item) => item.catalogId === paper.library)
      expect(record?.label).toBe(cited.map(({ label }) => label).join(', '))
      expect(record?.note).toBe(cited.map(({ label, why }) => `${label}: ${why}`).join(' '))
    }
  })

  it('lists every source in order in the page section and in the README', () => {
    for (const [file, text] of [
      ['index.html', page],
      ['README.md', readme],
    ] as const) {
      const block = text.slice(
        text.indexOf('<!-- BEGIN GENERATED FURTHER READING -->'),
        text.indexOf('<!-- END GENERATED FURTHER READING -->'),
      )
      const places = READING_LIST.map((record) =>
        block.indexOf(record.doi ? `doi:${record.doi}` : record.officialSource!),
      )
      expect(Math.min(...places), file).toBeGreaterThan(0)
      expect(places, file).toEqual([...places].sort((a, b) => a - b))
    }
  })
})
