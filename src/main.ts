import { renderCardGrid } from './components/CardGrid'
import { renderConceptPrimer } from './components/ConceptPrimer'
import { renderDecapPrimer } from './components/DecapPrimer'
import { FIXTURE_ID, markCurrentExhibit, renderExhibitStrip, STRIP_EXHIBITS } from './components/ExhibitStrip'
import { renderHero } from './components/Hero'
import { renderMaskedComparisonCard } from './cards/card-masked-comparison'
import { renderImperfectDfOracleCard } from './cards/card-imperfect-df-oracle'
import { renderRnrBlindingCard } from './cards/card-rnr-blinding'
import './styles/cards.css'
import './styles/header.css'
import './styles/layout.css'
import './styles/theme.css'

type CardSlug = 'masked-comparison' | 'imperfect-df-oracle' | 'rnr-blinding'

type ReplayContext = {
  title: string
  citation: string
  context: string
  summary: string
}

const replayContextByCard: Record<CardSlug, ReplayContext> = {
  'masked-comparison': {
    title: 'Generic Masking Leakage Toy',
    citation: 'Hermelink et al., ePrint 2024/060',
    context: 'Boolean-share leakage toy, placed beside a paper about masked Δbc comparison leakage.',
    summary:
      'This replay demonstrates correlation trends and trace-effort shifts as masking order and noise settings vary.',
  },
  'imperfect-df-oracle': {
    title: 'Generic Parity-Decoder Toy',
    citation: 'Guo, Nabokov, Johansson, ePrint 2026/070',
    context: 'Synthetic noisy XOR observations, not the paper’s balanced ML-KEM predicate construction.',
    summary:
      'This replay demonstrates a generic recovery trend as error and lab-only availability change; it does not reproduce the paper’s query count.',
  },
  'rnr-blinding': {
    title: 'Additive-Blinding Toy',
    citation: 'Taha et al., ePrint 2025/181',
    context: 'Matched generic A/B leakage model with a duplicate-byte check for one selected fault.',
    summary:
      'This replay does not implement the paper’s mixed-block NTT or redundant-modulus CRT consistency relation.',
  },
}

const root = document.querySelector<HTMLDivElement>('#root')

if (!root) {
  throw new Error('Root mount element not found')
}

const page = document.createElement('div')
page.className = 'page'

const skipLink = document.createElement('a')
skipLink.className = 'skip-link'
skipLink.href = '#app'
skipLink.textContent = 'Skip to main content'

const main = document.createElement('main')
main.id = 'app'
main.tabIndex = -1

page.append(skipLink, main)
root.append(page)

// The Challenge section is built once and kept through every render(), so
// opening or closing a paper replay (or Back/Forward) never throws away a
// student's program or results.
let challengeSection: HTMLElement | undefined
let activeChallengeMount: (() => Promise<void>) | undefined

// The card the page was last drawn for (undefined before the first render), and the exhibit the
// visitor last chose, by a strip link or by opening a replay.
let renderedCard: CardSlug | null | undefined
let chosenExhibit: string | null = null

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function currentCard(): CardSlug | null {
  const params = new URLSearchParams(window.location.search)
  const card = params.get('card')
  if (card === 'masked-comparison' || card === 'imperfect-df-oracle' || card === 'rnr-blinding') {
    return card
  }
  return null
}

function setCard(card: CardSlug | null, scrollToReplay = false): void {
  const url = new URL(window.location.href)
  if (card) {
    url.searchParams.set('card', card)
  } else {
    url.searchParams.delete('card')
  }
  window.history.pushState({}, '', url)
  if (card) chosenExhibit = `exhibit-${card}`
  render(scrollToReplay)
}

function updateStrip(): void {
  const replayOf = renderedCard ? `exhibit-${renderedCard}` : null
  markCurrentExhibit(chosenExhibit ?? replayOf, replayOf)
}

/** The regression fixture sits inside the third paper's replay: open that replay, then go to it. */
function openFixture(): void {
  const url = new URL(window.location.href)
  url.searchParams.set('card', 'rnr-blinding')
  url.hash = FIXTURE_ID
  window.history.pushState({}, '', url)
  chosenExhibit = FIXTURE_ID
  if (renderedCard !== 'rnr-blinding') render()
  const fixture = document.getElementById(FIXTURE_ID)
  fixture?.scrollIntoView({ block: 'start' })
  // The strip was drawn anew with the replay, so keyboard focus moves on to the fixture.
  const heading = fixture?.querySelector<HTMLElement>('h3')
  if (heading) {
    heading.tabIndex = -1
    heading.focus({ preventScroll: true })
  }
  updateStrip()
}

function routeLearningHash(): void {
  if (location.hash === '#student-adversary' || location.hash === '#attack-challenge') {
    history.replaceState(null, '', `${location.pathname}${location.search}#challenge`)
  }
  if (location.hash === '#lecture-reading') {
    history.replaceState(null, '', `${location.pathname}${location.search}#further-reading`)
    document.getElementById('further-reading')?.scrollIntoView({ block: 'start' })
  }
  const target = location.hash.slice(1)
  if (STRIP_EXHIBITS.some((exhibit) => exhibit.id === target)) {
    chosenExhibit = target
    updateStrip()
  }
  if (location.hash === '#challenge' || location.hash.startsWith('#share=')) {
    void activeChallengeMount?.().then(() => {
      if (location.hash === '#challenge') {
        document.querySelector('#challenge')?.scrollIntoView({ block: 'start' })
      }
    })
  }
}

function ensureChallenge(): HTMLElement {
  if (challengeSection) return challengeSection
  const challenge = document.createElement('section')
  challenge.id = 'challenge'
  challenge.className = 'challenge-shell'
  challenge.setAttribute('data-reading-exhibit', 'challenge')
  challenge.innerHTML =
    '<h2>Challenge</h2><p>The shared Python workspace loads when this section approaches the viewport.</p>'
  main.append(challenge)
  challengeSection = challenge

  let mounting: Promise<void> | undefined
  const mount = (): Promise<void> => {
    if (mounting) return mounting
    mounting = import('./student-challenge').then(({ mountCiphertextMirrorChallenge }) => {
      challenge.replaceChildren()
      mountCiphertextMirrorChallenge(challenge)
    })
    return mounting
  }
  activeChallengeMount = mount

  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect()
        void mount()
      }
    },
    { rootMargin: '300px 0px' },
  )
  // An observer reports only changes, so a reader who jumps past the Challenge (find in page, or a reload
  // that keeps the place) never brings it near the screen. Watching what follows it loads the panel for them too.
  for (const block of [challenge, ...document.querySelectorAll('#further-reading, .related-demos, .scripture-footer')])
    observer.observe(block)
  return challenge
}

/** Put page content before the Challenge, which always stays last in main. */
function place(...nodes: Node[]): void {
  for (const node of nodes) main.insertBefore(node, challengeSection ?? null)
}

function render(scrollToReplay = false): void {
  for (const node of Array.from(main.childNodes)) {
    if (node !== challengeSection) node.remove()
  }
  const selectedCard = currentCard()
  renderedCard = selectedCard

  place(renderHero())

  const callout = document.createElement('aside')
  callout.className = 'challenge-callout'
  const calloutLink = document.createElement('a')
  calloutLink.href = '#challenge'
  calloutLink.textContent = '🎯 Challenge — write your own attack in Python and measure it →'
  calloutLink.addEventListener('click', () => void activeChallengeMount?.())
  callout.append(calloutLink)
  place(callout, renderExhibitStrip(openFixture))

  const landing = document.createElement('section')
  landing.className = 'landing-shell'
  const landingTitle = document.createElement('h2')
  landingTitle.className = 'landing-title'
  landingTitle.textContent = 'Choose a paper replay'
  const landingHint = document.createElement('p')
  landingHint.className = 'landing-hint'
  landingHint.textContent =
    'Select any card to open the replay workspace below. The selected paper stays highlighted while you run simulations.'

  landing.append(
    landingTitle,
    landingHint,
    // Open the black box at diagram level before the attack cards: the normal
    // decapsulation pipeline the three cards each perturb.
    renderDecapPrimer(),
    renderConceptPrimer(),
    renderCardGrid((slug) => {
      setCard(slug, true)
    }, selectedCard),
  )
  place(landing)

  if (selectedCard) {
    const replayContext = replayContextByCard[selectedCard]

    const replaySection = document.createElement('section')
    replaySection.id = 'replay-lab'
    replaySection.className = 'replay-lab'

    const replayHeader = document.createElement('div')
    replayHeader.className = 'replay-header'

    const replayTitleBlock = document.createElement('div')
    replayTitleBlock.className = 'replay-title-block'
    replayTitleBlock.innerHTML = `
    <p class="replay-kicker">Replay context: selected paper</p>
    <h2>${replayContext.title}</h2>
    <p class="replay-citation">${replayContext.citation}</p>
    <p>${replayContext.context}</p>
    <p>${replayContext.summary}</p>
  `

    const back = document.createElement('button')
    back.type = 'button'
    back.className = 'open-btn replay-close-btn'
    back.textContent = 'Close replay'
    back.addEventListener('click', () => {
      setCard(null)
    })
    replayHeader.append(replayTitleBlock, back)
    replaySection.append(replayHeader)

    if (selectedCard === 'masked-comparison') {
      replaySection.append(renderMaskedComparisonCard())
    }
    if (selectedCard === 'imperfect-df-oracle') {
      replaySection.append(renderImperfectDfOracleCard())
    }
    if (selectedCard === 'rnr-blinding') {
      replaySection.append(renderRnrBlindingCard())
    }

    place(replaySection)
    if (scrollToReplay) {
      replaySection.scrollIntoView({
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        block: 'start',
      })
      // Move keyboard focus into the opened workspace so it is reachable without a mouse.
      const focusTarget = replaySection.querySelector<HTMLElement>('h2')
      if (focusTarget) {
        focusTarget.tabIndex = -1
        focusTarget.focus({ preventScroll: true })
      }
    }
  }

  ensureChallenge()
  updateStrip()
  document.documentElement.setAttribute('data-app-ready', 'true')
}

window.addEventListener('popstate', () => {
  // A strip link also fires popstate; only a change of replay needs the page drawn again.
  if (currentCard() !== renderedCard) render(false)
})
window.addEventListener('hashchange', routeLearningHash)
render()
routeLearningHash()

// The exhibits are drawn after the page loads, so a shared link to one could not land on it by itself.
if (location.hash.startsWith('#exhibit-')) {
  document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: 'start' })
}

let stripFrame = 0
window.addEventListener(
  'scroll',
  () => {
    if (stripFrame) return
    stripFrame = window.requestAnimationFrame(() => {
      stripFrame = 0
      updateStrip()
    })
  },
  { passive: true },
)
