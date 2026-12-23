/**
 * The exhibit strip: one numbered link per exhibit, the Challenge last. The same strip sits under
 * the Challenge callout in every crypto-lab demo; only the exhibits differ per repo.
 */
export type StripExhibit = { id: string; title: string; href: string }

/** The regression fixture is drawn inside the third paper's replay, so its link opens that replay. */
export const FIXTURE_ID = 'exhibit-fnvr'

export const STRIP_EXHIBITS: readonly StripExhibit[] = [
  { id: 'exhibit-decapsulation', title: 'Decapsulation Pipeline Primer', href: '#exhibit-decapsulation' },
  { id: 'exhibit-masked-comparison', title: 'Generic Masking Leakage Toy', href: '#exhibit-masked-comparison' },
  { id: 'exhibit-imperfect-df-oracle', title: 'Generic Parity-Decoder Toy', href: '#exhibit-imperfect-df-oracle' },
  { id: 'exhibit-rnr-blinding', title: 'Additive-Blinding Toy', href: '#exhibit-rnr-blinding' },
  { id: FIXTURE_ID, title: 'FNvR-Style Regression Fixture', href: `?card=rnr-blinding#${FIXTURE_ID}` },
  { id: 'challenge', title: 'Challenge', href: '#challenge' },
]

export function renderExhibitStrip(onOpenFixture: () => void): HTMLElement {
  const nav = document.createElement('nav')
  nav.className = 'exhibit-strip'
  nav.setAttribute('aria-label', 'Exhibits')
  const list = document.createElement('ol')
  list.setAttribute('role', 'list')

  STRIP_EXHIBITS.forEach((exhibit, index) => {
    const link = document.createElement('a')
    link.className = 'exhibit-strip-item'
    link.href = exhibit.href
    link.dataset.exhibit = exhibit.id
    const num = document.createElement('span')
    num.className = 'exhibit-strip-num'
    num.setAttribute('aria-hidden', 'true')
    num.textContent = String(index + 1).padStart(2, '0')
    link.append(num, ` ${exhibit.title}`)
    if (exhibit.id === FIXTURE_ID) {
      // Open the replay in place: following the link would reload the page and drop a student's program.
      link.addEventListener('click', (event) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        onOpenFixture()
      })
    }
    const item = document.createElement('li')
    item.append(link)
    list.append(item)
  })

  nav.append(list)
  return nav
}

/**
 * Mark the exhibit being read: the last one whose top has passed just under the sticky top bar.
 * An open replay counts as the exhibit of its paper card (`replayOf`). The three paper cards share
 * one row on a desktop, so among exhibits that start level the one last `chosen` wins.
 */
export function markCurrentExhibit(chosen: string | null, replayOf: string | null): void {
  const line = (document.querySelector('.cl-topbar')?.getBoundingClientRect().bottom ?? 0) + 48
  const passed: { id: string; top: number }[] = []
  const add = (id: string, element: Element | null): void => {
    const top = element?.getBoundingClientRect().top
    if (top !== undefined && top <= line) passed.push({ id, top })
  }
  for (const { id } of STRIP_EXHIBITS) {
    // The replay workspace stands between the paper cards and the fixture inside it.
    if (id === FIXTURE_ID && replayOf) add(replayOf, document.getElementById('replay-lab'))
    add(id, document.getElementById(id))
  }
  const last = passed.at(-1)
  const level = last ? passed.filter((entry) => Math.abs(entry.top - last.top) <= 2) : []
  const current = (level.find((entry) => entry.id === chosen) ?? level[0])?.id
  document.querySelectorAll<HTMLAnchorElement>('.exhibit-strip-item').forEach((link) => {
    if (link.dataset.exhibit === current) link.setAttribute('aria-current', 'true')
    else link.removeAttribute('aria-current')
  })
}
