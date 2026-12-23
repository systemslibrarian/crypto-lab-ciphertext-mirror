/**
 * @vitest-environment jsdom
 *
 * The exhibit strip on the real page: index.html's own body with src/main.ts drawn into it. JSDOM has
 * no layout, so the test that needs positions gives each exhibit a stated top.
 */
import axe from 'axe-core'
import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import indexHtml from '../../index.html?raw'

const TITLES = [
  'Decapsulation Pipeline Primer',
  'Generic Masking Leakage Toy',
  'Generic Parity-Decoder Toy',
  'Additive-Blinding Toy',
  'FNvR-Style Regression Fixture',
  'Challenge',
]

const links = (): HTMLAnchorElement[] => Array.from(document.querySelectorAll('.exhibit-strip a'))
const link = (title: string): HTMLAnchorElement => links().find((item) => item.textContent?.endsWith(title))!
const current = (): string[] =>
  links()
    .filter((item) => item.getAttribute('aria-current') === 'true')
    .map((item) => item.dataset.exhibit!)

/** Put each exhibit's top (in px from the top of the window) where a layout would, then scroll. */
async function scrollWith(tops: Record<string, number>): Promise<void> {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const bar = this.classList.contains('cl-topbar')
    const top = bar ? 0 : (tops[this.id] ?? 9_999)
    return { top, bottom: top + (bar ? 62 : 10) } as DOMRect
  })
  window.dispatchEvent(new Event('scroll'))
  await new Promise((resolve) => window.requestAnimationFrame(resolve))
}

beforeAll(async () => {
  const parsed = new DOMParser().parseFromString(indexHtml, 'text/html')
  parsed.querySelectorAll('script').forEach((script) => script.remove())
  document.documentElement.lang = 'en'
  document.title = parsed.title
  document.body.innerHTML = parsed.body.innerHTML
  window.matchMedia = (() => ({ matches: true })) as unknown as typeof window.matchMedia
  Element.prototype.scrollIntoView = vi.fn()
  globalThis.IntersectionObserver = class {
    observe(): void {}
    disconnect(): void {}
  } as unknown as typeof IntersectionObserver
  await import('../main')
})

beforeEach(() => {
  vi.restoreAllMocks()
  Element.prototype.scrollIntoView = vi.fn()
})

describe('page order and exhibit strip', () => {
  test('the page runs hero, callout, strip, exhibits, Challenge, Further reading, Related demos, verse', () => {
    const main = document.querySelector('main')!
    expect(Array.from(main.children).map((child) => child.id || child.className)).toEqual([
      'cl-hero',
      'challenge-callout',
      'exhibit-strip',
      'landing-shell',
      'challenge',
    ])
    const column = document.querySelector('.page-column')!
    expect(column.contains(main)).toBe(true)
    expect(Array.from(column.children).map((child) => child.id || child.className)).toEqual([
      'root',
      'further-reading',
      'related-demos',
      'scripture-footer',
    ])
    expect(column.lastElementChild!.textContent!.trim()).toBe(
      'So whether you eat or drink or whatever you do, do it all for the glory of God. — 1 Corinthians 10:31',
    )
  })

  test('numbers every exhibit, hides the numbers from names, and has no structural violations', async () => {
    expect(links().map((item) => item.textContent)).toEqual(TITLES.map((title, i) => `0${i + 1} ${title}`))
    for (const item of links()) {
      expect(item.querySelector('.exhibit-strip-num')!.getAttribute('aria-hidden')).toBe('true')
    }
    const results = await axe.run(document.body, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
      rules: { 'color-contrast': { enabled: false } },
    })
    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })

  test('every link reaches its exhibit; the fixture link opens the replay that holds it', () => {
    for (const item of links()) {
      if (item.dataset.exhibit === 'exhibit-fnvr') continue
      expect(item.search, item.textContent!).toBe('')
      expect(document.getElementById(item.hash.slice(1)), item.textContent!).not.toBeNull()
    }
    expect(document.getElementById('exhibit-fnvr')).toBeNull()
    const challenge = document.getElementById('challenge')
    link('FNvR-Style Regression Fixture').click()
    expect(window.location.search + window.location.hash).toBe('?card=rnr-blinding#exhibit-fnvr')
    expect(document.getElementById('replay-lab')!.contains(document.getElementById('exhibit-fnvr'))).toBe(true)
    expect(document.activeElement).toBe(document.querySelector('#exhibit-fnvr h3'))
    // The Challenge panel, and a student's program in it, is the same element as before.
    expect(document.getElementById('challenge')).toBe(challenge)
  })

  test('a strip link leaves an open replay and its results in place', () => {
    const replay = document.getElementById('replay-lab')
    expect(replay).not.toBeNull()
    window.history.pushState({}, '', `${window.location.search}#exhibit-decapsulation`)
    window.dispatchEvent(new PopStateEvent('popstate'))
    expect(document.getElementById('replay-lab')).toBe(replay)
  })

  test('marks the exhibit being read, one at a time', async () => {
    await scrollWith({ 'exhibit-decapsulation': 400 })
    expect(current()).toEqual([])
    await scrollWith({ 'exhibit-decapsulation': 80 })
    expect(current()).toEqual(['exhibit-decapsulation'])
    const row = { 'exhibit-masked-comparison': 80, 'exhibit-imperfect-df-oracle': 80, 'exhibit-rnr-blinding': 80 }
    // The three cards share a row on a desktop: the chosen one is marked.
    window.history.replaceState({}, '', `${window.location.search}#exhibit-imperfect-df-oracle`)
    window.dispatchEvent(new HashChangeEvent('hashchange'))
    await scrollWith({ 'exhibit-decapsulation': -900, ...row })
    expect(current()).toEqual(['exhibit-imperfect-df-oracle'])
    // On a phone they are stacked, and the last one passed is marked.
    await scrollWith({
      'exhibit-decapsulation': -1500,
      'exhibit-masked-comparison': -500,
      'exhibit-imperfect-df-oracle': 90,
      'exhibit-rnr-blinding': 700,
    })
    expect(current()).toEqual(['exhibit-imperfect-df-oracle'])
    const above = {
      'exhibit-decapsulation': -2000,
      'exhibit-masked-comparison': -900,
      'exhibit-imperfect-df-oracle': -900,
      'exhibit-rnr-blinding': -900,
    }
    // The open replay belongs to the third card, and the fixture in it is an exhibit of its own.
    await scrollWith({ ...above, 'replay-lab': 60 })
    expect(current()).toEqual(['exhibit-rnr-blinding'])
    await scrollWith({ ...above, 'replay-lab': -800, 'exhibit-fnvr': 80 })
    expect(current()).toEqual(['exhibit-fnvr'])
    await scrollWith({ ...above, 'replay-lab': -1800, 'exhibit-fnvr': -700, challenge: 96 })
    expect(current()).toEqual(['challenge'])
  })

  test('the old Further reading anchor still leads to the section', () => {
    window.history.replaceState({}, '', '#lecture-reading')
    window.dispatchEvent(new HashChangeEvent('hashchange'))
    expect(window.location.hash).toBe('#further-reading')
    expect(vi.mocked(Element.prototype.scrollIntoView).mock.contexts).toEqual([
      document.getElementById('further-reading'),
    ])
  })
})
