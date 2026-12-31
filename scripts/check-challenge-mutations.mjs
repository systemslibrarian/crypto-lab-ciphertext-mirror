/** Tier A Challenge mutations. Every mutant builds, changes the production
 * artifact, fails its named owner, and is restored in an isolated copy. */
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const temporary = mkdtempSync(join(tmpdir(), 'ciphertext-mirror-challenge-mutations-'))
const sourceFile = 'src/challenge/recover-challenge.ts'
const testFile = 'src/challenge/recover-challenge.test.ts'
const original = readFileSync(join(root, sourceFile), 'utf8')

const owners = {
  'exact recovery inverted': 'independently reproduces the shared noisy-comparison fixture',
  'every allowed vector accepted': 'rejects a wrong allowed vector rather than accepting query consistency',
  'nine-byte recovery accepted': 'fails closed on malformed, wrong-width and out-of-range recovery values',
  'signed recovery decoding shifted': 'independently reproduces the shared noisy-comparison fixture',
  'coefficient range guard disabled': 'fails closed on malformed, wrong-width and out-of-range recovery values',
  'dimension changed': 'pins the disclosed distribution, noise model and query budget',
  'coefficient bound changed': 'pins the disclosed distribution, noise model and query budget',
  'noise rate changed': 'pins the disclosed distribution, noise model and query budget',
  'majority repetition count changed': 'pins the disclosed distribution, noise model and query budget',
  'allowed threshold set changed': 'pins the disclosed distribution, noise model and query budget',
  'query budget changed': 'pins the disclosed distribution, noise model and query budget',
  'secret distribution narrowed': 'independently reproduces the shared noisy-comparison fixture',
  'comparison boundary shifted': 'independently reproduces the shared noisy-comparison fixture',
  'comparison predicate inverted': 'independently reproduces the shared noisy-comparison fixture',
  'answer availability reduced': 'independently reproduces the shared noisy-comparison fixture',
  'answer noise removed': 'independently reproduces the shared noisy-comparison fixture',
  'query shape ignored': 'fails closed on invalid and excess comparison calls',
  'index validation ignored': 'fails closed on invalid and excess comparison calls',
  'threshold validation ignored': 'fails closed on invalid and excess comparison calls',
  'excess query permitted': 'fails closed on invalid and excess comparison calls',
  'short random seed accepted': 'requires an exact eight-byte random seed from the platform',
  'seed byte placement corrupted': 'independently reproduces the shared noisy-comparison fixture',
  'hidden secret leaked in result record': 'independently reproduces the shared noisy-comparison fixture',
  'Python return type message dropped': 'explains a wrong return type in Python words and accepts a list of byte values',
  'Python type name wrong': 'explains a wrong return type in Python words and accepts a list of byte values',
  'default random source fixed': 'draws every game seed from crypto.getRandomValues',
}

const mutations = [
  [
    'exact recovery inverted',
    'const won = candidate.every((coefficient, index) => coefficient === secret[index])',
    'const won = candidate.every((coefficient, index) => coefficient !== secret[index])',
  ],
  [
    'every allowed vector accepted',
    'const won = candidate.every((coefficient, index) => coefficient === secret[index])',
    'const won = candidate.length === CHALLENGE_DIMENSION',
  ],
  [
    'nine-byte recovery accepted',
    "readBytes(raw, 'recover(oracle)', { exact: CHALLENGE_DIMENSION })",
    "readBytes(raw, 'recover(oracle)', { min: CHALLENGE_DIMENSION, max: CHALLENGE_DIMENSION + 1 })",
  ],
  [
    'signed recovery decoding shifted',
    '(byte < 128 ? byte : byte - 256)',
    '(byte < 128 ? byte : byte - 255)',
  ],
  [
    'coefficient range guard disabled',
    'candidate.some((coefficient) => coefficient < -CHALLENGE_BOUND || coefficient > CHALLENGE_BOUND)',
    'candidate.every((coefficient) => coefficient < -CHALLENGE_BOUND || coefficient > CHALLENGE_BOUND)',
  ],
  ['dimension changed', 'export const CHALLENGE_DIMENSION = 8', 'export const CHALLENGE_DIMENSION = 7'],
  ['coefficient bound changed', 'export const CHALLENGE_BOUND = 2', 'export const CHALLENGE_BOUND = 3'],
  ['noise rate changed', 'export const CHALLENGE_ERROR = 0.05', 'export const CHALLENGE_ERROR = 0.1'],
  ['majority repetition count changed', 'export const CHALLENGE_REPEATS = 11', 'export const CHALLENGE_REPEATS = 9'],
  [
    'allowed threshold set changed',
    'export const CHALLENGE_THRESHOLDS = [-1, 0, 1, 2] as const',
    'export const CHALLENGE_THRESHOLDS = [-1, 0, 1, 1] as const',
  ],
  [
    'query budget changed',
    'export const CHALLENGE_BUDGET = CHALLENGE_DIMENSION * CHALLENGE_THRESHOLDS.length * CHALLENGE_REPEATS',
    'export const CHALLENGE_BUDGET = 351',
  ],
  [
    'secret distribution narrowed',
    'return -CHALLENGE_BOUND + (sample % 5)',
    'return -CHALLENGE_BOUND + (sample % 4)',
  ],
  [
    'comparison boundary shifted',
    'const honest = secret[index]! >= threshold ? 1 : 0',
    'const honest = secret[index]! > threshold ? 1 : 0',
  ],
  [
    'comparison predicate inverted',
    'const honest = secret[index]! >= threshold ? 1 : 0',
    'const honest = secret[index]! >= threshold ? 0 : 1',
  ],
  [
    'answer availability reduced',
    'return imperfectOracle(honest, CHALLENGE_ERROR, 1, prng).bit',
    'return imperfectOracle(honest, CHALLENGE_ERROR, 0.5, prng).bit',
  ],
  [
    'answer noise removed',
    'return imperfectOracle(honest, CHALLENGE_ERROR, 1, prng).bit',
    'return imperfectOracle(honest, 0, 1, prng).bit',
  ],
  [
    'query shape ignored',
    "if (!Array.isArray(argument) || argument.length !== 2) {",
    "if (typeof argument === 'symbol') {",
  ],
  [
    'index validation ignored',
    "if (!Number.isInteger(index) || typeof index !== 'number' || index < 0 || index >= CHALLENGE_DIMENSION) {",
    "if (!Number.isInteger(index) || typeof index !== 'number') {",
  ],
  [
    'threshold validation ignored',
    "!Number.isInteger(threshold) ||\n    typeof threshold !== 'number' ||\n    !CHALLENGE_THRESHOLDS.includes(threshold as (typeof CHALLENGE_THRESHOLDS)[number])",
    "!Number.isInteger(threshold) || typeof threshold !== 'number'",
  ],
  [
    'excess query permitted',
    'return createBudgetedGame({\n    budget: CHALLENGE_BUDGET,',
    'return createBudgetedGame({\n    budget: CHALLENGE_BUDGET + 1,',
  ],
  [
    'short random seed accepted',
    'if (!(value instanceof Uint8Array) || value.length !== 8) {',
    'if (value.length < 0) {',
  ],
  [
    'seed byte placement corrupted',
    'seed = (seed << 8n) | BigInt(byte)',
    'seed = (seed << 8n) | (BigInt(byte) << 1n)',
  ],
  [
    'hidden secret leaked in result record',
    'exact_match: won,\n          dimension: CHALLENGE_DIMENSION,',
    'exact_match: won,\n          hidden_secret: secret.slice(),\n          dimension: CHALLENGE_DIMENSION,',
  ],
  [
    'Python return type message dropped',
    'if (!(raw instanceof Uint8Array) && !Array.isArray(raw)) {',
    'if (raw === Symbol.iterator) {',
  ],
  ['Python type name wrong', "if (typeof value === 'boolean') return 'a bool'", "if (typeof value === 'boolean') return 'a number'"],
  [
    'default random source fixed',
    'randomBytes: (length) => crypto.getRandomValues(new Uint8Array(length)),',
    'randomBytes: (length) => new Uint8Array(length),',
  ],
]

function run(command, args) {
  return spawnSync(command, args, {
    cwd: temporary,
    encoding: 'utf8',
    timeout: 600_000,
    maxBuffer: 32 * 1024 * 1024,
  })
}

function requirePass(command, args, label) {
  const result = run(command, args)
  if (result.error || result.status !== 0) {
    throw new Error(`${label}\n${result.stdout}\n${result.stderr}`)
  }
  return result
}

function artifactHash() {
  const dist = join(temporary, 'dist')
  const files = []
  const walk = (directory) => {
    for (const entry of readdirSync(directory).sort()) {
      const path = join(directory, entry)
      if (statSync(path).isDirectory()) walk(path)
      else files.push(path)
    }
  }
  walk(dist)
  const hash = createHash('sha256')
  for (const file of files) {
    hash.update(relative(dist, file))
    hash.update(readFileSync(file))
  }
  return hash.digest('hex')
}

const build = () => {
  requirePass('npm', ['run', 'build'], 'production build failed')
  return artifactHash()
}
const test = () => run('npx', ['vitest', 'run', testFile])
const restore = () => writeFileSync(join(temporary, sourceFile), original)
const skipped = new Set([
  '.git',
  'node_modules',
  'dist',
  'coverage',
  'test-results',
  'playwright-report',
  'mutation-logs',
  '__pycache__',
])
const evidence = {
  recordedAt: new Date().toISOString(),
  baselinePassed: false,
  baselineArtifactSha256: '',
  sourceSha256: createHash('sha256').update(original).digest('hex'),
  mutations: [],
  restored: false,
  restoredArtifactSha256: '',
  allKilled: false,
}

try {
  cpSync(root, temporary, {
    recursive: true,
    filter: (path) => !skipped.has(relative(root, path).split(/[\\/]/)[0]),
  })
  symlinkSync(join(root, 'node_modules'), join(temporary, 'node_modules'), 'dir')
  const baselineTest = test()
  if (baselineTest.status !== 0) {
    throw new Error(`baseline focused test failed\n${baselineTest.stdout}\n${baselineTest.stderr}`)
  }
  evidence.baselinePassed = true
  evidence.baselineArtifactSha256 = build()
  for (const [name, before, after] of mutations) {
    restore()
    const current = readFileSync(join(temporary, sourceFile), 'utf8')
    if (current.split(before).length !== 2) {
      throw new Error(`${name}: mutation anchor must occur exactly once`)
    }
    writeFileSync(join(temporary, sourceFile), current.replace(before, after))
    const mutantArtifactSha256 = build()
    if (mutantArtifactSha256 === evidence.baselineArtifactSha256) {
      throw new Error(`${name}: production artifact did not change`)
    }
    const result = test()
    const output = (result.stdout + result.stderr).replace(/\x1b\[[0-9;]*m/g, '')
    const owner = owners[name]
    if (result.status === 0 || !output.includes(owner) || !/AssertionError|expected|promise rejected/.test(output)) {
      throw new Error(`${name}: named owner did not kill the mutant\n${output}`)
    }
    evidence.mutations.push({ name, owner, mutantArtifactSha256, killed: true })
    console.log(`KILLED: ${name} (${owner}).`)
  }
  restore()
  const restoredTest = test()
  evidence.restoredArtifactSha256 = build()
  evidence.restored =
    restoredTest.status === 0 &&
    evidence.restoredArtifactSha256 === evidence.baselineArtifactSha256 &&
    readFileSync(join(temporary, sourceFile), 'utf8') === original &&
    readFileSync(join(root, sourceFile), 'utf8') === original
  if (!evidence.restored) {
    throw new Error('restoration did not return the exact source, artifact and passing test')
  }
  evidence.allKilled = evidence.mutations.length === mutations.length
  console.log(`All ${mutations.length} Challenge mutations were killed; exact artifact and focused tests restored.`)
  writeFileSync(join(root, 'mutation-evidence-challenge.json'), `${JSON.stringify(evidence, null, 2)}\n`)
} finally {
  rmSync(temporary, { recursive: true, force: true })
}
