import {
  renderReadingSection,
  withReadingNotes,
  type ReadingData,
  type StudentExerciseCard,
} from 'crypto-lab-hidden-bit/experiments'

/** Relevant sections were read from the catalog copies before these notes were
 * written. DOI metadata was verified with Crossref on 13 December 2026. */
export const READING_DATA = {
  papers: {
    fips203: {
      doi: '10.6028/nist.fips.203',
      cite: 'National Institute of Standards and Technology (US), “Module-lattice-based key-encapsulation mechanism standard,” Federal Information Processing Standards Publication 203, 2024',
      short: 'NIST FIPS 203 (2024)',
      library: 'CL11489',
      checkedUtc: '2026-12-13',
    },
    maskedComparison: {
      doi: '10.1145/3658644.3690339',
      cite: 'Julius Hermelink, Kai-Chun Ning, Richard Petri and Emanuele Strieder, “The Insecurity of Masked Comparisons: SCAs on ML-KEM’s FO-Transform,” Proceedings of the 2024 ACM SIGSAC Conference on Computer and Communications Security, 2024, pp. 2430–2444',
      short: 'Hermelink et al. (2024)',
      library: 'CL8717',
      checkedUtc: '2026-12-13',
    },
    hybridOracle: {
      url: 'https://www.usenix.org/conference/usenixsecurity26/presentation/guo-qian',
      cite: 'Qian Guo, Denis Nabokov and Thomas Johansson, “Unlocking the True Potential of Decryption Failure Oracles: A Hybrid Adaptive-LDPC Attack on ML-KEM Using Imperfect Oracles,” 35th USENIX Security Symposium, 2026',
      short: 'Guo, Nabokov and Johansson (2026)',
      library: 'CL1207',
      checkedUtc: '2026-12-13',
    },
    combinedBlinding: {
      url: 'https://eprint.iacr.org/2025/181',
      cite: 'Mounir Taha, Julien Cam, Max Duparc, Rémi Pelletier and Diomedes Villegas, “Combined blinding Side-Channel and Fault countermeasures for Lattice-Based schemes,” IACR Cryptology ePrint Archive, Report 2025/181, 2025',
      short: 'Taha et al. (2025)',
      library: 'CL2407',
      checkedUtc: '2026-12-13',
    },
    polynomialComparison: {
      doi: '10.46586/tches.v2021.i3.334-359',
      cite: 'Shivam Bhasin, Jan-Pieter D’Anvers, Daniel Heinz, Thomas Pöppelmann and Michiel Van Beirendonck, “Attacking and Defending Masked Polynomial Comparison for Lattice-Based Cryptography,” IACR Transactions on Cryptographic Hardware and Embedded Systems, 2021(3), 2021, pp. 334–359',
      short: 'Bhasin et al. (2021)',
      library: 'EP2021-0104',
      checkedUtc: '2026-12-13',
    },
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

export function readingSectionMarkup(): string {
  return renderReadingSection(READING_DATA)
}
