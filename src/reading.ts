import {
  withReadingNotes,
  type ReadingData,
  type ReadingPaper,
  type StudentExerciseCard,
} from 'crypto-lab-hidden-bit/experiments'
import readingList from './reading.json'

/** One record of src/reading.json, the page's Further reading list. That list is written into
 * index.html and README.md by scripts/reading-sync.mjs (npm run reading:write). */
export interface ReadingRecord {
  readonly label: string
  readonly citation: string
  readonly doi: string | null
  readonly catalogId: string | null
  readonly checkedUtc: string
  readonly officialSource?: string
  readonly linkLabel?: string
  readonly noDoiReason?: string
  readonly note: string
}

export const READING_LIST: readonly ReadingRecord[] = readingList

/** The paper cards, the replays and the Challenge card point at these sources from inside their own
 * panels: the Further reading entry with this DOI (or official source), under the short name the
 * card's link shows. */
function paperFromList(key: string, short: string): ReadingPaper {
  const record = READING_LIST.find((entry) => (entry.doi ?? entry.officialSource) === key)
  if (!record) throw new Error(`An exhibit cites ${key}, which is not in src/reading.json.`)
  return {
    ...(record.doi ? { doi: record.doi } : { url: record.officialSource }),
    cite: record.citation.replace(/\.$/, ''),
    short,
    library: record.catalogId ?? key,
    checkedUtc: record.checkedUtc,
  }
}

/** Exhibit id to the entries its panel cites, with the panel's own sentence. The same sentences make
 * up those entries' notes in src/reading.json, each after its exhibit's label. */
export const READING_DATA = {
  papers: {
    fips203: paperFromList('10.6028/nist.fips.203', 'NIST FIPS 203 (2024)'),
    maskedComparison: paperFromList('10.1145/3658644.3690339', 'Hermelink et al. (2024)'),
    hybridOracle: paperFromList(
      'https://www.usenix.org/conference/usenixsecurity26/presentation/guo-qian',
      'Guo, Nabokov and Johansson (2026)',
    ),
    combinedBlinding: paperFromList('https://eprint.iacr.org/2025/181', 'Taha et al. (2025)'),
    polynomialComparison: paperFromList('10.46586/tches.v2021.i3.334-359', 'Bhasin et al. (2021)'),
  },
  exhibits: {
    decapsulation: [
      {
        paper: 'fips203',
        why: 'Algorithms 18 and 21 define the re-encryption comparison, implicit-rejection selection and decapsulation input requirements shown by the primer.',
      },
    ],
    'masked-comparison': [
      {
        paper: 'maskedComparison',
        why: 'The targeted masked comparison, trace models, recovery assumptions and countermeasure boundary are the paper context behind this generic leakage replay.',
      },
    ],
    'imperfect-df-oracle': [
      {
        paper: 'hybridOracle',
        why: 'The balanced nonbinary predicates, adaptive linking and belief-propagation recovery explain what the generic parity toy deliberately leaves out.',
      },
    ],
    'rnr-blinding': [
      {
        paper: 'combinedBlinding',
        why: 'The mixed-block NTT and CRT-RNR construction, measured overhead and remaining effective faults are the real countermeasure boundary.',
      },
    ],
    fnvr: [
      {
        paper: 'polynomialComparison',
        why: 'The atomic correction and fixed-versus-random validation method motivate the separate regression fixture without turning it into security proof.',
      },
    ],
    challenge: [
      {
        paper: 'hybridOracle',
        why: 'The paper recovers ML-KEM keys from an imperfect decryption-failure oracle, for example one that answers correctly 95 percent of the time. The Challenge keeps only the noisy answers and asks much simpler questions about one coefficient at a time.',
      },
      {
        paper: 'fips203',
        why: 'In the standard, decapsulation returns either the real shared key or a pseudorandom fallback key and gives no failure signal, so correct ML-KEM does not answer the Challenge’s questions.',
      },
    ],
  },
  labels: {
    decapsulation: 'Decapsulation pipeline primer',
    'masked-comparison': 'Generic masking leakage toy',
    'imperfect-df-oracle': 'Generic parity-decoder toy',
    'rnr-blinding': 'Additive-blinding toy',
    fnvr: 'FNvR-style regression fixture',
    challenge: 'Challenge',
  },
} as const satisfies ReadingData

export function withReading(id: string, card: StudentExerciseCard): StudentExerciseCard {
  return withReadingNotes(READING_DATA, id, card)
}

export function readingNoteElement(id: string): HTMLElement {
  const card = withReadingNotes(READING_DATA, id, {
    construction: '',
    game: '',
    budget: '',
    predict: '',
  })
  const note = document.createElement('aside')
  note.className = 'reading-card-note'
  note.setAttribute('aria-label', 'Source note')
  for (const [index, text] of (card.notes ?? []).entries()) {
    const paragraph = document.createElement('p')
    paragraph.append(document.createTextNode(`${text} `))
    const link = card.links?.[index]
    if (link) {
      const anchor = document.createElement('a')
      anchor.href = link.href
      anchor.textContent = link.label
      paragraph.append(anchor)
    }
    note.append(paragraph)
  }
  return note
}
