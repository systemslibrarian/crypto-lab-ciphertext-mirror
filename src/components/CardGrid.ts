import { renderScholarBadge } from './ScholarBadge'
import type { MirrorState, ScholarMeta } from './types'
import { renderMirror } from '../lib/viz/mirror'
import { readingNoteElement } from '../reading'

type CardSlug = 'masked-comparison' | 'imperfect-df-oracle' | 'rnr-blinding'

type CardInfo = {
  slug: CardSlug
  title: string
  hook: string
  mirror: MirrorState
  scholar: ScholarMeta
}

const cards: CardInfo[] = [
  {
    slug: 'masked-comparison',
    title: 'Generic Masking Leakage Toy',
    hook: 'Boolean-share leakage toy; the paper targets the ciphertext-difference vector Δbc.',
    mirror: 'cracked',
    scholar: {
      title: "The Insecurity of Masked Comparisons: SCAs on ML-KEM's FO-Transform",
      year: 2024,
      eprintId: '060',
      authorLine: 'Hermelink et al.',
      url: 'https://eprint.iacr.org/2024/060',
    },
  },
  {
    slug: 'imperfect-df-oracle',
    title: 'Generic Parity-Decoder Toy',
    hook: 'Synthetic 64-bit model; the paper uses balanced predicates over ML-KEM coefficients.',
    mirror: 'clouded',
    scholar: {
      title:
        'Unlocking the True Potential of Decryption Failure Oracles: A Hybrid Adaptive-LDPC Attack on ML-KEM Using Imperfect Oracles',
      year: 2026,
      eprintId: '070',
      authorLine: 'Guo, Nabokov, Johansson',
      url: 'https://eprint.iacr.org/2026/070',
    },
  },
  {
    slug: 'rnr-blinding',
    title: 'Additive-Blinding Toy',
    hook: 'Generic masking and byte equality; the paper evaluates mixed-block NTT and CRT-RNR.',
    mirror: 'hardened',
    scholar: {
      title: 'Combined blinding Side-Channel and Fault countermeasures for Lattice-Based schemes',
      year: 2025,
      eprintId: '181',
      authorLine: 'Taha, Cam, Duparc, Pelletier, Villegas',
      url: 'https://eprint.iacr.org/2025/181',
    },
  },
]

export function renderCardGrid(onOpen: (slug: CardSlug) => void, selected?: CardSlug | null): HTMLElement {
  const section = document.createElement('section')
  section.className = 'card-grid'

  cards.forEach((card) => {
    const article = document.createElement('article')
    article.className = 'paper-card'
    article.id = `exhibit-${card.slug}`
    article.setAttribute('data-card', card.slug)
    article.setAttribute('data-reading-exhibit', card.slug)
    if (selected === card.slug) {
      article.classList.add('paper-card-active')
    }

    const mirror = renderMirror(card.mirror)
    // Decorative state illustration; the hook text already conveys the meaning.
    mirror.setAttribute('aria-hidden', 'true')
    const badge = renderScholarBadge(card.scholar)
    // h3: these cards sit under the "Choose a paper replay" <h2> on the landing page.
    const title = document.createElement('h3')
    title.textContent = card.title
    const hook = document.createElement('p')
    hook.textContent = card.hook
    const button = document.createElement('button')
    button.className = 'open-btn'
    button.type = 'button'
    button.textContent = 'Open replay'
    button.addEventListener('click', () => onOpen(card.slug))

    const top = document.createElement('div')
    top.className = 'paper-card-top'
    top.append(title, hook)

    const meta = document.createElement('div')
    meta.className = 'paper-card-meta'
    meta.append(badge)

    const actions = document.createElement('div')
    actions.className = 'paper-card-actions'
    actions.append(button)

    article.append(top, mirror, meta, readingNoteElement(card.slug), actions)
    section.append(article)
  })

  return section
}
