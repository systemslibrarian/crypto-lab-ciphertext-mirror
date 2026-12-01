/**
 * Fleet-standard page hero: a title block on the left (big name, spec subtitle,
 * one-sentence description) and a "why it matters" box on the right. Structure,
 * sizing, and layout are kept identical across every crypto-lab demo; only the
 * text and the theme-variable mapping in the managed CSS block differ per repo.
 */
export function renderHero(): HTMLElement {
  const header = document.createElement('header')
  header.className = 'cl-hero'
  header.innerHTML = `
    <div class="cl-hero-main">
      <h1 class="cl-hero-title">Ciphertext Mirror</h1>
      <p class="cl-hero-sub">ML-KEM side channels · FIPS 203 · FO transform</p>
      <p class="cl-hero-desc">Explore three paper-inspired teaching models of the re-encryption check in ML-KEM decapsulation. The browser simulates the observations. Known-answer vectors check the deterministic internal operations separately.</p>
    </div>
    <aside class="cl-hero-why" aria-label="Why it matters">
      <span class="cl-hero-why-label">WHY IT MATTERS</span>
      <p class="cl-hero-why-text">ML-KEM is the NIST post-quantum standard now shipping in TLS and messaging. Its math is believed quantum-safe at its standardized parameter sets (no known <em>practical</em> quantum attack; a November 2026 quantum algorithm is only asymptotic), but a real device can still leak the private key through power, timing, or fault behavior — so implementations must defend the mirror, not just trust it.</p>
    </aside>
  `
  return header
}
