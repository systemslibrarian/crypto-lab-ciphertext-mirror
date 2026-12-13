import { renderSliderField, renderTextField } from '../../components/Field'
import { renderOracleInformation } from '../../components/OracleInformation'
import { renderInterpretationBlock } from '../../components/InterpretationBlock'
import { renderPaperMapping } from '../../components/PaperMapping'
import { renderProgressBar } from '../../components/ProgressBar'
import { renderRealityPanel } from '../../components/RealityPanel'
import { renderScholarBadge } from '../../components/ScholarBadge'
import { readingNoteElement } from '../../reading'
import { renderTakeaway } from '../../components/Takeaway'
import { renderTannerGraph } from '../../components/TannerGraph'
import { renderTraceViewer } from '../../components/TraceViewer'
import { renderVerdictBanner, type VerdictTone } from '../../components/VerdictBanner'
import { imperfectDfReality } from './reality'
import { runDfOracleSim } from './sim'

type Verdict = { tone: VerdictTone; headline: string; detail: string; nextStep: string }

function verdictForDf(recovered: number, avgConfidence: number, pErr: number, alpha: number): Verdict {
  const recPct = (recovered * 100).toFixed(1)
  const confPct = (avgConfidence * 100).toFixed(1)
  if (recovered >= 0.9) {
    return {
      tone: 'bad',
      headline: `Toy decoder inferred ${recPct}% of its 64-bit fixture`,
      detail: `With error rate ${pErr.toFixed(2)} and lab-only availability ${alpha.toFixed(2)}, this generic parity model passed 90% with average confidence ${confPct}%.`,
      nextStep: 'Push pErr above 0.35 or drop availability below 0.20 to find the point where recovery stalls.',
    }
  }
  if (recovered >= 0.6) {
    return {
      tone: 'warn',
      headline: `Toy partial inference — ${recPct}% of bits`,
      detail: `Inference is incomplete (avg confidence ${confPct}%) but above guessing. Generic belief propagation fuses direct bit evidence with random degree-6 parity checks.`,
      nextStep:
        'Lower error rate to model a cleaner channel, or raise availability to confirm the trend keeps climbing.',
    }
  }
  return {
    tone: 'good',
    headline: `Replay stalled — only ${recPct}% recovered`,
    detail: `Avg confidence ${confPct}% means the noisy oracle (pErr=${pErr.toFixed(2)}, availability=${alpha.toFixed(2)}) did not concentrate enough signal in this query budget.`,
    nextStep: 'Drop pErr below 0.10 or raise availability past 0.80 to see the convergence emerge.',
  }
}

function renderNodeStrip(confidence: number[]): HTMLElement {
  const row = document.createElement('div')
  row.className = 'node-strip'
  const strong = confidence.filter((v) => v >= 0.5).length
  row.setAttribute('role', 'img')
  row.setAttribute(
    'aria-label',
    `Per-component confidence across ${confidence.length} secret components: ${strong} are above 50% confidence.`,
  )
  confidence.forEach((value) => {
    const cell = document.createElement('div')
    cell.className = 'node-strip-cell'
    cell.style.background = `color-mix(in oklab, var(--success) ${Math.round(value * 100)}%, var(--surface-alt))`
    cell.title = `confidence ${(value * 100).toFixed(1)}%`
    cell.setAttribute('aria-hidden', 'true')
    row.append(cell)
  })
  return row
}

export function renderImperfectDfOracleCardView(): HTMLElement {
  const card = document.createElement('section')
  card.className = 'card-shell'

  const head = document.createElement('div')
  head.className = 'card-head'
  const titleBlock = document.createElement('div')
  titleBlock.innerHTML =
    '<h2>2026/070 context - generic parity-decoder toy</h2><p>Synthetic direct-bit and random-XOR observations, not the paper’s balanced ML-KEM predicate construction.</p>'
  head.append(
    titleBlock,
    renderScholarBadge({
      title:
        'Unlocking the True Potential of Decryption Failure Oracles: A Hybrid Adaptive-LDPC Attack on ML-KEM Using Imperfect Oracles',
      year: 2026,
      eprintId: '070',
      authorLine: 'Guo, Nabokov, Johansson',
      url: 'https://eprint.iacr.org/2026/070',
    }),
  )

  const setup = document.createElement('div')
  setup.className = 'card-setup'
  let seed = 'mirror-card-2'
  let pErr = 0.2
  let alpha = 0.5

  const seedInput = document.createElement('input')
  seedInput.value = seed
  seedInput.setAttribute('aria-label', 'Simulation seed')
  seedInput.addEventListener('input', () => {
    seed = seedInput.value
  })

  const pErrInput = document.createElement('input')
  pErrInput.type = 'range'
  pErrInput.min = '0'
  pErrInput.max = '0.49'
  pErrInput.step = '0.01'
  pErrInput.value = String(pErr)
  pErrInput.setAttribute('aria-label', 'Oracle error rate')
  pErrInput.addEventListener('input', () => {
    pErr = Number(pErrInput.value)
  })

  const alphaInput = document.createElement('input')
  alphaInput.type = 'range'
  alphaInput.min = '0.05'
  alphaInput.max = '1'
  alphaInput.step = '0.01'
  alphaInput.value = String(alpha)
  alphaInput.setAttribute('aria-label', 'Lab-only answer availability')
  alphaInput.addEventListener('input', () => {
    alpha = Number(alphaInput.value)
  })

  const run = document.createElement('button')
  run.type = 'button'
  run.className = 'open-btn'
  run.textContent = 'Run oracle replay'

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
    <p>Click <strong>Run oracle replay</strong> to populate this panel. You'll get a verdict banner with the recovered fraction, the convergence curve, and a per-component confidence strip.</p>
  `

  const resultMount = document.createElement('div')
  resultMount.className = 'output-mount'
  resultMount.append(placeholder)

  const chartInterpretation = renderInterpretationBlock({
    whatSeeing:
      'The curve tracks a synthetic 64-bit fixture. Queries split between direct bit observations and random degree-6 parity checks; a generic sum-product decoder fuses both into a marginal belief per bit.',
    parameterChange:
      "Raising the error rate shrinks each answer's log-likelihood weight, so the toy curve climbs more slowly and plateaus lower. The availability control is a lab extension that drops answers; it is not the paper's binary-symmetric-oracle accuracy parameter.",
    whyMatters:
      "It demonstrates a generic sum-product mechanism. The paper's efficiency instead comes from balanced predicates over non-binary ML-KEM coefficients, full-rotation geometry and adaptive linking.",
    notProve:
      "It does not replay the paper's decoder or chosen-ciphertext construction, and its 180-query binary result must not be compared with the paper's 2,950-query ML-KEM-768 result.",
  })

  const mapping = renderPaperMapping({
    paperClaim:
      'Balanced multi-coefficient predicates, full rotations and adaptive LDPC decoding recover ML-KEM-768 in about 2,950 queries at 95% oracle accuracy under the paper’s model.',
    demoModels:
      'A synthetic 64-bit bitstring, direct bit probes, random degree-6 XOR checks and generic sum-product belief propagation. Availability is an added experiment.',
    demoOmits:
      "Balanced predicates over centered-binomial ML-KEM coefficients, full-rotation encodings, adaptive linking, the paper's ciphertext construction, and its GoFetch measurement pipeline.",
  })

  run.addEventListener('click', async () => {
    run.disabled = true
    seedInput.disabled = true
    pErrInput.disabled = true
    alphaInput.disabled = true
    resultMount.classList.add('is-running')
    resultMount.setAttribute('aria-busy', 'true')
    run.textContent = 'Running replay...'

    try {
      const stages = [
        'Sampling oracle queries...',
        'Running belief-propagation decoder...',
        'Preparing replay results...',
      ]
      for (let index = 0; index < stages.length; index += 1) {
        runStatus.textContent = stages[index] ?? 'Running...'
        progressMount.innerHTML = ''
        progressMount.append(renderProgressBar(index + 1, stages.length))
        await new Promise<void>((resolve) => {
          window.setTimeout(() => resolve(), 120)
        })
      }

      const budget = 180
      const result = runDfOracleSim(seed, pErr, alpha, budget)
      const finalRecovered = result.recoveredOverQueries[result.recoveredOverQueries.length - 1] ?? 0
      const confidences = result.variables.map((v) => v.confidence)
      const avgConfidence = confidences.reduce((a, b) => a + b, 0) / Math.max(1, confidences.length)

      resultMount.innerHTML = ''
      resultMount.classList.remove('is-running')

      const verdict = verdictForDf(finalRecovered, avgConfidence, pErr, alpha)
      resultMount.append(
        renderVerdictBanner({
          tone: verdict.tone,
          headline: verdict.headline,
          detail: verdict.detail,
          metrics: [
            { label: 'Toy bits inferred', value: `${(finalRecovered * 100).toFixed(1)}%` },
            { label: 'Avg confidence', value: `${(avgConfidence * 100).toFixed(1)}%` },
            { label: 'Queries used', value: budget.toString() },
            { label: 'Toy pErr / availability', value: `${pErr.toFixed(2)} / ${alpha.toFixed(2)}` },
          ],
          nextStep: verdict.nextStep,
        }),
      )

      const chartCard = document.createElement('section')
      chartCard.className = 'output-block'
      const chartTitle = document.createElement('h3')
      chartTitle.className = 'card-section-title'
      chartTitle.textContent = 'Toy bits inferred over query count'
      chartCard.append(
        chartTitle,
        renderTraceViewer(result.recoveredOverQueries, {
          color: 'var(--mirror-cloud)',
          fixedMaxAbs: 1,
          yLabel: 'recovered',
          xLabel: 'queries →',
          ariaLabel: `Toy bits inferred rises to ${(finalRecovered * 100).toFixed(1)}% over ${budget} synthetic queries at error ${pErr.toFixed(2)} and lab-only availability ${alpha.toFixed(2)}.`,
        }),
      )
      resultMount.append(chartCard)

      const stripCard = document.createElement('section')
      stripCard.className = 'output-block'
      const stripTitle = document.createElement('h3')
      stripTitle.className = 'card-section-title'
      stripTitle.textContent = 'Per-component confidence (brighter = stronger inference)'
      stripCard.append(stripTitle, renderNodeStrip(confidences))
      resultMount.append(stripCard)

      runStatus.textContent = `Replay complete. ${verdict.headline}.`
    } catch (error) {
      console.error('Imperfect DF-oracle replay failed', error)
      resultMount.innerHTML =
        '<section class="output-block"><p class="run-status">The replay hit an unexpected error and was halted. Adjust the parameters and run again.</p></section>'
      runStatus.textContent = 'Replay failed. Adjust the parameters and run again.'
    } finally {
      resultMount.classList.remove('is-running')
      resultMount.setAttribute('aria-busy', 'false')
      seedInput.disabled = false
      pErrInput.disabled = false
      alphaInput.disabled = false
      run.disabled = false
      run.textContent = 'Run oracle replay'
    }
  })

  setup.append(
    renderTextField('Seed', seedInput),
    renderSliderField('Oracle error rate', pErrInput),
    renderSliderField('Lab-only answer availability', alphaInput),
    run,
  )

  const takeaway = renderTakeaway({
    takeaway:
      "This generic parity toy shows how noisy answers can be fused. It is not the paper's ML-KEM query construction or decoder, and the availability control is a lab extension.",
    experiments: [
      'Start at error 0.20 / availability 0.50 and run: recovery still climbs despite an unreliable oracle.',
      'Push error past 0.40 (near a coin flip): the LDPC checks slow the collapse, but near 0.50 the signal finally drowns.',
      'Drop availability to 0.10 but keep error low: fewer answers may still leak, but this finite budget need not recover the secret.',
    ],
  })

  card.append(
    head,
    readingNoteElement('imperfect-df-oracle'),
    takeaway,
    // Mechanism, before the run controls: the toy Tanner graph shows *how* parity checks
    // repair a wrong guess — the one thing the recovery curve below asserts but cannot show.
    renderTannerGraph(),
    setup,
    runStatus,
    progressMount,
    resultMount,
    chartInterpretation,
    renderOracleInformation(),
    mapping,
    renderRealityPanel(imperfectDfReality),
  )
  return card
}
