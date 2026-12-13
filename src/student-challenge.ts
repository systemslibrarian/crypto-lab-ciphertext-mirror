import 'crypto-lab-hidden-bit/experiments/style.css'
import { mountStudentWorkspace, type StudentExercise, type StudentWorkspace } from 'crypto-lab-hidden-bit/experiments'

import starter from '../python/starters/recover.py?raw'
import solution from '../python/solutions/majority_recover.py?raw'
import { createRecoverChallenge } from './challenge/recover-challenge'
import { withReading } from './reading'

export const PYTHON_STARTER = starter
export const PYTHON_MAJORITY_RECOVERY = solution

const exercise: StudentExercise<Uint8Array> = {
  id: 'noisy-coefficient-recovery',
  label: 'Recover the noisy synthetic coefficients',
  description:
    'Use repeated noisy threshold comparisons to recover all eight signed coefficients of a fresh synthetic secret.',
  inputHint:
    'Return exactly eight bytes. Each byte is one signed coefficient in two’s-complement order and must decode to an integer from -2 through 2.',
  apiHint:
    'def recover(oracle) returns eight raw bytes. compare((index, threshold)) accepts index 0 through 7 and threshold -1, 0, 1 or 2. It may be called at most 352 times.',
  metric: {
    kind: 'recovery',
    explanation:
      'Recovery success is the fraction of fresh synthetic games whose returned vector exactly equals the sampled secret. An allowed vector chosen uniformly at random succeeds with probability 1/390,625.',
  },
  card: withReading('challenge', {
    construction:
      'Eight independent coefficients from -2 through 2 with a disclosed synthetic threshold oracle whose answers flip independently five percent of the time',
    game: 'Repeat each allowed comparison, majority vote, and recover the exact fresh coefficient vector.',
    budget: 'At most 352 comparison calls: eleven answers for each of four thresholds on each of eight coefficients.',
    predict:
      'One eleven-vote majority is wrong with probability 0.000005801345058593751; all 32 majorities are correct with probability 0.9998143736503373.',
  }),
  starter: 'async function attack(_oracle) { return new Uint8Array(8); }',
  python: {
    starter,
    apiHint:
      'def recover(oracle) -> bytes calls compare((index, threshold)). Return eight two’s-complement coefficient bytes.',
  },
  worked: {
    source: 'async function attack(_oracle) { return new Uint8Array(8); }',
    pythonSource: solution,
    title: 'Majority vote every allowed coefficient threshold',
    prediction:
      'About 99.9814% probability that all 32 threshold majorities are correct under independent five-percent flips.',
    explanation:
      'The program asks every threshold eleven times, keeps its majority answer, and counts how many thresholds each coefficient passes. The browser separately checks exact equality with the fresh hidden vector. This disclosed scalar oracle is much simpler than the cited paper’s balanced nonbinary ML-KEM predicates.',
  },
  createGame: () => createRecoverChallenge(),
}

export function mountCiphertextMirrorChallenge(panel: HTMLElement): StudentWorkspace {
  panel.classList.add('student-workspace')
  panel.setAttribute('aria-label', 'Challenge')
  return mountStudentWorkspace(panel, {
    exercises: [exercise],
    kind: 'Recover',
    level: 'Advanced',
    heading: 'Challenge',
    kicker: 'STUDENT-WRITTEN PYTHON',
    goal: 'Write a noisy-oracle attack in Python and measure exact recovery of a fresh synthetic coefficient vector.',
    intro:
      'Each answer says whether one hidden coefficient crosses a chosen threshold, but some answers are flipped. Your program must turn repeated observations into a reliable vector, then the checker compares it with the fresh secret. The experiment makes noise reduction measurable without claiming that correct ML-KEM exposes this teaching oracle.',
    rules:
      'Every trial samples eight fresh coefficients uniformly from -2 through 2 and fresh independent five-percent answer noise. The comparison oracle accepts only the four stated thresholds and at most 352 calls. Return eight two’s-complement bytes; only exact secret equality wins. Invalid calls, malformed returns, exceptions and timeouts fail closed.',
    runtimeHint:
      'Every trial receives a fresh Python namespace and game. Python runs in an isolated worker with an external deadline; a timeout terminates it and a later Run starts clean.',
    traceHint:
      'The transcript contains only the comparison inputs and noisy one-bit answers. It never exports the sampled coefficient vector or runtime randomness.',
    languages: ['python'],
    classroom: {
      title: 'A classroom experiment',
      steps: [
        'Predict the error of an eleven-answer majority when each answer flips independently five percent of the time.',
        'Query all four thresholds for every coefficient without exceeding 352 calls.',
        'Convert the number of passed thresholds into a coefficient from -2 through 2.',
        'Compare exact recoveries with the one-in-390,625 random-vector baseline.',
      ],
      handIn:
        'Submit your Python program, prediction, completed run identifier, successes and Wilson interval, plus one sentence separating this scalar toy oracle from ML-KEM decapsulation.',
    },
    defaultTrials: 10,
    maxTrials: 100,
    pythonKit: {
      href: 'ciphertext-mirror-python-kit.zip',
      label: 'Download the Python kit',
    },
    exportFilename: 'ciphertext-mirror-recovery-experiment.json',
  })
}
