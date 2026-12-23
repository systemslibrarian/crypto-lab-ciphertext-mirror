import { expect, test } from '@playwright/test'

const LINKS = [
  ['doi:10.6028/nist.fips.203', 'https://doi.org/10.6028/nist.fips.203'],
  [
    'doi:10.46586/tches.v2020.i3.307-335',
    'https://doi.org/10.46586/tches.v2020.i3.307-335',
  ],
  ['doi:10.1145/3658644.3690339', 'https://doi.org/10.1145/3658644.3690339'],
  [
    'Official source (no DOI)',
    'https://www.usenix.org/conference/usenixsecurity26/presentation/guo-qian',
  ],
  [
    'doi:10.46586/tches.v2023.i1.89-112',
    'https://doi.org/10.46586/tches.v2023.i1.89-112',
  ],
  ['Official source (no DOI)', 'https://eprint.iacr.org/2025/181'],
  [
    'doi:10.46586/tches.v2021.i2.37-60',
    'https://doi.org/10.46586/tches.v2021.i2.37-60',
  ],
  [
    'doi:10.46586/tches.v2021.i3.334-359',
    'https://doi.org/10.46586/tches.v2021.i3.334-359',
  ],
] as const

for (const [label, target] of [
  ['Demo', '.'],
  ['Full-lab replay', '.?card=imperfect-df-oracle'],
] as const) {
  test(`Further reading is visible outside main in ${label}`, async ({ page }) => {
    await page.goto(target)
    const section = page.locator('#further-reading')
    await expect(section.getByRole('heading', { name: 'Further reading' })).toBeVisible()
    expect(await section.evaluate((node) => node.closest('main') === null)).toBe(true)
    const links = section.locator('a')
    await expect(links).toHaveCount(LINKS.length)
    for (const [index, [text, href]] of LINKS.entries()) {
      await expect(links.nth(index)).toHaveText(text)
      await expect(links.nth(index)).toHaveAttribute('href', href)
    }
    await expect(section.locator('li')).toHaveCount(8)
    await expect(page.locator('#lecture-reading, .lecture-reading')).toHaveCount(0)
  })
}

test('paper cards render their source notes from the pinned reading data', async ({ page }) => {
  await page.goto('.')
  await expect(
    page.locator('[data-card="masked-comparison"] .reading-card-note a'),
  ).toHaveAttribute('href', 'https://doi.org/10.1145/3658644.3690339')
  await expect(
    page.locator('[data-card="imperfect-df-oracle"] .reading-card-note a'),
  ).toHaveAttribute(
    'href',
    'https://www.usenix.org/conference/usenixsecurity26/presentation/guo-qian',
  )
  await expect(page.locator('[data-card="rnr-blinding"] .reading-card-note a')).toHaveAttribute(
    'href',
    'https://eprint.iacr.org/2025/181',
  )
})

test('every reading exhibit identifier resolves in its applicable view', async ({ page }) => {
  await page.goto('.?card=rnr-blinding')
  for (const id of [
    'decapsulation',
    'masked-comparison',
    'imperfect-df-oracle',
    'rnr-blinding',
    'fnvr',
    'challenge',
  ]) {
    await expect(page.locator(`[data-reading-exhibit="${id}"]`).first()).toBeAttached()
  }
})
