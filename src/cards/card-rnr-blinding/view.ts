import { renderCheckboxField, renderSliderField, renderTextField } from '../../components/Field'
import { renderInterpretationBlock } from '../../components/InterpretationBlock'
import { renderPaperMapping } from '../../components/PaperMapping'
import { renderProgressBar } from '../../components/ProgressBar'
import { renderRealityPanel } from '../../components/RealityPanel'
import { renderScholarBadge } from '../../components/ScholarBadge'
import { readingNoteElement } from '../../reading'
import { renderTakeaway } from '../../components/Takeaway'
import { renderTraceViewer } from '../../components/TraceViewer'
import { renderVerdictBanner, type VerdictTone } from '../../components/VerdictBanner'
import { fnvrTStatistic, generateFnvrFixture } from '../../lib/leakage/fnvr'
import { rnrBlindingReality } from './reality'
import { runBlindingSim } from './sim'

function meanAbs(values: number[]): number {
  if (values.length === 0) return 0
  return values.reduce((acc, v) => acc + Math.abs(v), 0) / values.length
}

function renderFnvrValidation(): HTMLElement {
  const atomic = generateFnvrFixture('published-fnvr-fixture', 1_000, 'atomic-reference')
  const leaky = generateFnvrFixture('published-fnvr-fixture', 1_000, 'leaky-partial-comparison')
  const atomicT = fnvrTStatistic(atomic)
  const leakyT = fnvrTStatistic(leaky)

  const section = document.createElement('section')
  section.className = 'output-block fnvr-validation'
  section.id = 'exhibit-fnvr'
  section.setAttribute('data-reading-exhibit', 'fnvr')
  section.innerHTML = `
    <h3 class="card-section-title">FNvR-style regression fixture (<a href="https://eprint.iacr.org/2021/104">Bhasin et al., 2021/104</a>)</h3>
    <p>Both classes — a fixed valid reference plus the smallest modeled change in one random coefficient, and random invalid inputs — produce the same public result: <strong>reject</strong>. With 1,000 paired synthetic samples per class, the atomic-reference model gives |t|=${atomicT.toFixed(2)}; an intentionally leaky partial-comparison model gives |t|=${leakyT.toFixed(2)}. The conventional exploratory threshold shown here is 4.5.</p>
    <p><strong>Scope:</strong> this proves the validation fixture catches its seeded leak. A below-threshold synthetic result does not prove implementation security, and it is not the physical TVLA campaign reported in 2025/181.</p>
  `
  return section
}

type Verdict = { tone: VerdictTone; headline: string; detail: string; nextStep: string }

function verdictForBlinding(
  unblinded: number[],
  blinded: number[],
  unblindedState: string,
  blindedState: string,
  fault: boolean,
): Verdict {
  const ua = meanAbs(unblinded)
  const ba = meanAbs(blinded)
  const ratio = ua > 1e-9 ? ba / ua : 1
  const reduction = ratio < 1 ? `${Math.round((1 - ratio) * 100)}% lower` : `${ratio.toFixed(2)}× higher`

  if (fault && blindedState === 'ABORT' && unblindedState !== 'ABORT') {
    return {
      tone: 'good',
      headline: 'Toy duplicate check caught this injected bit flip',
      detail: `Run B aborted on generic byte-array equality while Run A returned ${unblindedState}. This is not CRT-RNR and does not cover the paper's escaping fault classes.`,
      nextStep: 'Disable fault injection and rerun to compare leakage only, isolating the side-channel benefit.',
    }
  }
  if (ratio < 0.6) {
    return {
      tone: 'good',
      headline: `Toy masked correlation is ${reduction} than unblinded`,
      detail: `Run A → ${unblindedState}, Run B → ${blindedState}. The random mask decorrelates the blinded path's leakage from the secret at this sigma.`,
      nextStep:
        'Raise sigma to test whether the gap survives heavier noise, or enable fault injection to stress integrity.',
    }
  }
  if (ratio < 0.9) {
    return {
      tone: 'warn',
      headline: `Toy masked leakage is ${reduction} than unblinded`,
      detail: `Run A → ${unblindedState}, Run B → ${blindedState}. The defense narrows the correlation but does not eliminate the trend in this run.`,
      nextStep: "Try a different seed to confirm the trend isn't seed-specific, then sweep sigma.",
    }
  }
  return {
    tone: 'neutral',
    headline: 'Both branches show similar leakage correlation in this run',
    detail: `Run A → ${unblindedState}, Run B → ${blindedState}. Relative blinded/unblinded mean correlation is ${ratio.toFixed(2)} — no clear separation here.`,
    nextStep: 'Lower sigma so the unblinded path leaks more strongly and the contrast becomes visible.',
  }
}

export function renderRnrBlindingCardView(): HTMLElement {
  const card = document.createElement('section')
  card.className = 'card-shell'

  const head = document.createElement('div')
  head.className = 'card-head'
  const titleBlock = document.createElement('div')
  titleBlock.innerHTML =
    '<h2>2025/181 context - additive-blinding toy</h2><p>Generic coefficient masking and a duplicate-byte check, not the paper’s mixed-block NTT or CRT-RNR construction.</p>'
  head.append(
    titleBlock,
    renderScholarBadge({
      title: 'Combined blinding Side-Channel and Fault countermeasures for Lattice-Based schemes',
      year: 2025,
      eprintId: '181',
      authorLine: 'Taha, Cam, Duparc, Pelletier, Villegas',
      url: 'https://eprint.iacr.org/2025/181',
    }),
  )

  const setup = document.createElement('div')
  setup.className = 'card-setup'
  let seed = 'mirror-card-3'
  let sigma = 0.6
  let injectFault = false

  const seedInput = document.createElement('input')
  seedInput.value = seed
  seedInput.setAttribute('aria-label', 'Simulation seed')
  seedInput.addEventListener('input', () => {
    seed = seedInput.value
  })

  const sigmaInput = document.createElement('input')
  sigmaInput.type = 'range'
  sigmaInput.min = '0'
  sigmaInput.max = '2'
  sigmaInput.step = '0.05'
  sigmaInput.value = String(sigma)
  sigmaInput.setAttribute('aria-label', 'Noise sigma')
  sigmaInput.addEventListener('input', () => {
    sigma = Number(sigmaInput.value)
  })

  const faultToggle = document.createElement('input')
  faultToggle.type = 'checkbox'
  faultToggle.addEventListener('change', () => {
    injectFault = faultToggle.checked
  })
  const faultWrap = renderCheckboxField('Enable toy single-bit fault injection', faultToggle)

  const run = document.createElement('button')
  run.type = 'button'
  run.className = 'open-btn'
  run.textContent = 'Run blinding replay'

  const runStatus = document.createElement('p')
  runStatus.className = 'run-status'
  runStatus.setAttribute('role', 'status')
  runStatus.setAttribute('aria-live', 'polite')
  runStatus.textContent = 'Ready to run.'

  const progressMount = document.createElement('div')
  progressMount.className = 'output-block progress-mount'
  progressMount.append(renderProgressBar(0, 3))

  const placeholder = document.createElement('section')
  placeholder.className = 'output-block output-placeholder'
  placeholder.innerHTML = `
    <h3 class="card-section-title">Replay output</h3>
    <p>Click <strong>Run blinding replay</strong> to populate this panel. You'll see a verdict banner comparing both branches and the matched A/B CPA correlation curves — unblinded climbing while blinded stays flat.</p>
  `

  const resultMount = document.createElement('div')
  resultMount.className = 'output-mount'
  resultMount.append(placeholder)

  const compareInterpretation = renderInterpretationBlock({
    whatSeeing:
      'Both panes run the same synthetic CPA distinguisher on one ML-KEM base-case product. Run A is unblinded; Run B adds an independent field mask before observing only the low byte.',
    parameterChange:
      'The unblinded toy correlation climbs; the additively masked one stays near zero because the mask is independent of the hypothesis. The fault toggle only demonstrates a duplicate-byte check for one selected bit flip.',
    whyMatters:
      "This illustrates generic additive decorrelation. It does not demonstrate the paper's mixed-block NTT, redundant moduli, CRT consistency check, fixed-versus-random TVLA or fault campaign.",
    notProve:
      'It is not implementation-security evidence. The paper reports TVLA measurements, 1.91×–2.72× end-to-end overhead and 55 effective NTT(u) faults that escaped the CRT-RNR check and reached FO.',
  })

  const mapping = renderPaperMapping({
    paperClaim:
      'A mixed-block NTT blinds twiddle-factor structure, while a CRT redundant-number representation checks consistency across redundant moduli; the measured protection is not universal.',
    demoModels: 'A generic independent additive mask on one product and byte-array equality for one injected bit flip.',
    demoOmits:
      'Mixed-block NTT algebra, redundant moduli, a CRT relation, TVLA power/EM captures, measured overhead and the reported escaping faults.',
  })

  run.addEventListener('click', async () => {
    run.disabled = true
    seedInput.disabled = true
    sigmaInput.disabled = true
    faultToggle.disabled = true
    resultMount.classList.add('is-running')
    resultMount.setAttribute('aria-busy', 'true')
    run.textContent = 'Running replay...'

    try {
      const stages = ['Running unblinded branch...', 'Running blinded branch...', 'Preparing replay results...']
      for (let index = 0; index < stages.length; index += 1) {
        runStatus.textContent = stages[index] ?? 'Running...'
        progressMount.innerHTML = ''
        progressMount.append(renderProgressBar(index + 1, stages.length))
        await new Promise<void>((resolve) => {
          window.setTimeout(() => resolve(), 120)
        })
      }

      const result = runBlindingSim(seed, sigma, injectFault)
      const ua = meanAbs(result.unblindedCorrelation)
      const ba = meanAbs(result.blindedCorrelation)
      const ratio = ua > 1e-9 ? ba / ua : 1

      resultMount.innerHTML = ''
      resultMount.classList.remove('is-running')

      const verdict = verdictForBlinding(
        result.unblindedCorrelation,
        result.blindedCorrelation,
        result.unblindedState,
        result.blindedState,
        injectFault,
      )
      resultMount.append(
        renderVerdictBanner({
          tone: verdict.tone,
          headline: verdict.headline,
          detail: verdict.detail,
          metrics: [
            { label: 'Run A state', value: result.unblindedState },
            { label: 'Run B state', value: result.blindedState },
            { label: 'Mean |corr| Run A', value: ua.toFixed(3) },
            { label: 'Mean |corr| Run B', value: ba.toFixed(3) },
            { label: 'B / A ratio', value: ratio.toFixed(2) },
            { label: 'Sigma / fault', value: `${sigma.toFixed(2)} / ${injectFault ? 'on' : 'off'}` },
          ],
          nextStep: verdict.nextStep,
        }),
      )

      const compare = document.createElement('section')
      compare.className = 'output-block'
      const compareTitle = document.createElement('h3')
      compareTitle.className = 'card-section-title'
      compareTitle.textContent = 'Unblinded vs blinded correlation (matched seed)'
      compare.append(compareTitle)

      const grid = document.createElement('div')
      grid.style.display = 'grid'
      // min(100%, 220px) keeps the two panes side-by-side on wide screens but never forces
      // a column wider than the container (which would scroll horizontally on small phones).
      grid.style.gridTemplateColumns = 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))'
      grid.style.gap = '0.75rem'

      // Shared scale so the blinded curve visibly reads as flat against the unblinded one.
      const corrScale = Math.max(...result.unblindedCorrelation, ...result.blindedCorrelation, 1e-6)

      const left = document.createElement('section')
      left.className = 'compare-pane'
      left.innerHTML = '<h4>Run A — Unblinded</h4>'
      left.append(
        renderTraceViewer(result.unblindedCorrelation, {
          color: 'var(--mirror-crack)',
          fixedMaxAbs: corrScale,
          yLabel: '|corr|',
          xLabel: 'traces →',
          ariaLabel: `Unblinded path: leakage correlation with the secret climbs to ${ua.toFixed(3)} — the key leaks.`,
        }),
      )
      const right = document.createElement('section')
      right.className = 'compare-pane'
      right.innerHTML = '<h4>Run B — Blinded</h4>'
      right.append(
        renderTraceViewer(result.blindedCorrelation, {
          color: 'var(--success)',
          fixedMaxAbs: corrScale,
          yLabel: '|corr|',
          xLabel: 'traces →',
          ariaLabel: `Blinded path: correlation stays near ${ba.toFixed(3)} — the random mask decorrelates the leakage.`,
        }),
      )
      grid.append(left, right)
      compare.append(grid)
      resultMount.append(compare)

      runStatus.textContent = `Replay complete. ${verdict.headline}.`
    } catch (error) {
      console.error('Additive-blinding toy failed', error)
      resultMount.innerHTML =
        '<section class="output-block"><p class="run-status">The replay hit an unexpected error and was halted. Adjust the parameters and run again.</p></section>'
      runStatus.textContent = 'Replay failed. Adjust the parameters and run again.'
    } finally {
      resultMount.classList.remove('is-running')
      resultMount.setAttribute('aria-busy', 'false')
      seedInput.disabled = false
      sigmaInput.disabled = false
      faultToggle.disabled = false
      run.disabled = false
      run.textContent = 'Run blinding replay'
    }
  })

  setup.append(renderTextField('Seed', seedInput), renderSliderField('Noise σ', sigmaInput), faultWrap, run)

  const takeaway = renderTakeaway({
    takeaway:
      "An independent additive mask decorrelates this toy's low-byte leakage. Its duplicate check catches the selected bit flip, but neither mechanism is the paper's CRT-RNR implementation and the result does not cover every fault.",
    experiments: [
      'Run with fault injection off: the unblinded curve climbs while the blinded one stays pinned near zero.',
      'Lower σ to 0.2: the unblinded path leaks even harder, yet blinding still holds flat.',
      'Turn on the toy fault: byte-array equality ABORTs; then read why that is not a universal CRT-RNR result.',
    ],
  })

  card.append(
    head,
    readingNoteElement('rnr-blinding'),
    takeaway,
    setup,
    runStatus,
    progressMount,
    resultMount,
    compareInterpretation,
    renderFnvrValidation(),
    readingNoteElement('fnvr'),
    mapping,
    renderRealityPanel(rnrBlindingReality),
  )
  return card
}
