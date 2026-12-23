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
  label: 'Recover the coefficients',
  description: 'Find all eight secret coefficients exactly, using the noisy yes-or-no answers of compare.',
  inputHint:
    'Return exactly eight bytes, one per coefficient, in index order 0 to 7. Write each coefficient c as c & 0xFF: -2 becomes 254, -1 becomes 255, and 0, 1 and 2 stay the same.',
  apiHint:
    'compare((index, threshold)) returns 1 if secret[index] >= threshold and 0 if not, but each answer is flipped with probability 5 percent. index is 0 to 7; threshold is -1, 0, 1 or 2. At most 352 calls in one game.',
  metric: {
    kind: 'recovery',
    explanation:
      'Success is the share of fresh games in which all eight returned coefficients equal the secret. A random guess wins 1 game in 390,625 (5 to the power 8). Asking each (index, threshold) question once and trusting every answer wins only about 1 game in 5.',
  },
  card: withReading('challenge', {
    construction:
      'Eight secret coefficients, each -2, -1, 0, 1 or 2 with equal chance. An oracle answers the question "is secret[index] >= threshold?" and flips each answer independently with probability 5 percent.',
    game: 'Your program asks compare questions and then returns eight bytes. It wins only if all eight coefficients are exactly right.',
    budget: 'At most 352 calls to compare in one game. Call number 353 ends the run as an error.',
    predict:
      'If you ask the same question 11 times and keep the answer that comes more often, how often is that answer wrong? How many of 10 games do you expect to win?',
  }),
  starter: 'async function attack(_oracle) { return new Uint8Array(8); }',
  python: {
    starter,
    apiHint:
      'def recover(oracle) -> bytes: call oracle.compare((index, threshold)), which returns a noisy 0 or 1. Return eight bytes, one per coefficient (c & 0xFF).',
  },
  worked: {
    source: 'async function attack(_oracle) { return new Uint8Array(8); }',
    pythonSource: solution,
    title: 'Ask every question 11 times and keep the majority',
    prediction:
      'One 11-answer majority is wrong only when 6 or more of the 11 answers flip: probability about 0.0000058, or 6 in a million. All 32 majorities are right with probability about 99.98 percent, so the program should win all or nearly all of 10 games.',
    explanation:
      'A coefficient c passes exactly the thresholds that are at most c, so the number of passed thresholds tells you c: for example, c = 1 passes -1, 0 and 1, and -2 + 3 = 1. One noisy answer is wrong 5 percent of the time, and with 32 answers per game that spoils about 4 games in 5. The flips are independent, so asking the same question 11 times and keeping the majority makes each answer almost always right. This oracle is much simpler than the balanced questions about many ML-KEM coefficients in the cited paper.',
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
    goal: 'Write a Python program that finds eight secret numbers from noisy yes-or-no answers, and measure how often it gets all eight right.',
    intro:
      'The game hides eight secret coefficients, each a whole number from -2 to 2. The oracle answers one yes-or-no question at a time: is this coefficient at least this threshold? Each answer is wrong with probability 5 percent, so your program must find every coefficient exactly even though some answers are wrong. This is a teaching oracle: a correct ML-KEM implementation does not answer such questions.',
    rules:
      'Each game draws eight new secret coefficients, each equally likely to be -2, -1, 0, 1 or 2, and new random noise. compare((index, threshold)) takes an index from 0 to 7 and a threshold of -1, 0, 1 or 2, and you may call it at most 352 times in one game. Return eight bytes, one per coefficient; you win only if all eight are exactly right. A wrong call, a wrong return value, an exception or a game longer than 4 seconds ends the run as an error, never as a win.',
    runtimeHint:
      'Each game runs your program again with a fresh Python namespace and a fresh game. Python runs in a separate worker. A game that takes longer than 4 seconds is stopped, and the next Run starts clean.',
    traceHint:
      'The record shows only your compare calls and their noisy 0 or 1 answers. It never shows the secret coefficients or the noise.',
    languages: ['python'],
    classroom: {
      title: 'A classroom experiment',
      steps: [
        'Before running, compute how often an 11-answer majority is wrong when each answer flips independently with probability 5 percent.',
        'Ask about all four thresholds of every coefficient, and stay within 352 calls.',
        'Turn the number of thresholds a coefficient passes into a value from -2 to 2.',
        'Run once with one answer per question and once with 11 answers, and compare both win rates with the random-guess rate of 1 in 390,625.',
      ],
      handIn:
        'Your Python program, your prediction, the exported experiment JSON with the number of wins and its Wilson interval, and one sentence on why this toy oracle is not what correct ML-KEM decapsulation gives out.',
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
