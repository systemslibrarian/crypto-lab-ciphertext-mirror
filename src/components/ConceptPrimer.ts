type GlossaryEntry = { term: string; definition: string }

const GLOSSARY: GlossaryEntry[] = [
  {
    term: 'ML-KEM (Kyber)',
    definition:
      'The NIST post-quantum key-encapsulation standard (FIPS 203). It lets two parties establish a shared secret and is designed to resist known classical and quantum attacks.',
  },
  {
    term: 'Encapsulation / Decapsulation',
    definition:
      'Encapsulation uses the public key to produce a ciphertext and a shared secret; decapsulation uses the private key to recover that shared secret from the ciphertext.',
  },
  {
    term: 'FO transform',
    definition:
      'Fujisaki–Okamoto. After decrypting, the receiver re-encrypts and checks the result matches the ciphertext. This "mirror" rejects malformed ciphertexts — but the comparison itself can leak.',
  },
  {
    term: 'Side channel',
    definition:
      'Information that leaks through physical behavior — power draw, timing, electromagnetic emissions — rather than through the math. Side-channel attacks read secrets from how a device computes, not what it outputs.',
  },
  {
    term: 'CPA (correlation power analysis)',
    definition:
      'An attack that correlates measured leakage against a predicted value for each key guess. The correct guess shows the strongest correlation.',
  },
  {
    term: 'Masking',
    definition:
      'A defense that splits each secret value into d+1 random "shares" whose combination equals the secret. An attacker must combine the leakage of all shares at once, which noise makes exponentially harder.',
  },
  {
    term: 'Masking order (d)',
    definition:
      'The number of extra random shares. Higher order = more shares to combine = more traces needed — but only if there is enough noise.',
  },
  {
    term: 'Noise (σ)',
    definition:
      'The standard deviation of measurement noise on each leakage sample. More noise means the attacker needs more traces to average it away.',
  },
  {
    term: 'Decryption-failure (DF) oracle',
    definition:
      'Any signal that reveals whether a chosen ciphertext decrypted successfully. Repeated queries leak the secret key, even when the signal is noisy or only sometimes available.',
  },
  {
    term: "Paper's CRT-RNR",
    definition:
      'A redundant-number representation uses extra moduli so a CRT consistency relation can expose faults. Taha et al. combine that idea with mixed-block NTT blinding; Card 3 does not implement either construction.',
  },
  {
    term: 'Toy duplicate check',
    definition:
      'Card 3 compares two byte arrays after applying a generic additive mask. It catches the selected bit flip, but it is not the paper’s redundant-modulus CRT check and cannot establish universal fault coverage.',
  },
]

export function renderConceptPrimer(): HTMLElement {
  const details = document.createElement('details')
  details.className = 'concept-primer'

  const summary = document.createElement('summary')
  summary.innerHTML =
    '<span class="concept-primer-badge">New here?</span> Start with the concepts — what these three replays are attacking and defending'
  details.append(summary)

  const body = document.createElement('div')
  body.className = 'concept-primer-body'
  body.innerHTML = `
    <h3>The big picture</h3>
    <p>ML-KEM is the post-quantum standard two computers use to agree on a shared secret. Quantum computers exist today. Fault tolerance controls errors. Q-Day here also requires enough capacity and speed to compromise a real key exchange. ML-KEM runs on ordinary computers and aims to protect that secret even then. But a <em>physical device</em> running that math can still leak the secret through the way it computes — a <strong>side channel</strong>. These three teaching models generate their own observations. Measurements from the papers came from different experimental settings.</p>

    <h3>The "mirror" at the center</h3>
    <p>To stay secure against malformed ciphertexts, ML-KEM decryption uses the <strong>FO transform</strong>: after decrypting, it <em>re-encrypts</em> and compares the result to what it received — a mirror held up to the ciphertext. For a correctly sized ciphertext that fails the comparison, decapsulation returns a fallback secret without a separate failure flag. That comparison is essential, but it touches the secret, so <em>how</em> it is computed can leak. That mirror is the thread connecting all three papers.</p>

    <h3>Two attacks, one defense</h3>
    <ul>
      <li><strong>Card 1 — generic masking toy:</strong> combines leakage across Boolean shares of a synthetic decision bit. The cited paper instead attacks shares of the ciphertext-difference vector Δbc and separately recovers long-term-key information.</li>
      <li><strong>Card 2 — generic parity-decoder toy:</strong> fuses direct bit probes and random XOR checks over 64 synthetic bits. It is not the paper’s balanced ML-KEM predicate construction, and its availability control is a lab extension.</li>
      <li><strong>Card 3 — additive-blinding toy:</strong> compares an unblinded low-byte leakage model with a fresh additive mask and demonstrates byte equality catching one selected fault. It is not the paper’s mixed-block NTT or CRT-RNR implementation.</li>
    </ul>

    <h3>How to read each replay</h3>
    <p>Set the parameters, run it, and read the colored <strong>verdict banner</strong> first — it states the outcome in one line and suggests what to try next. The chart shows the trend; the <strong>Interpretation</strong> and <strong>Reality &amp; limitations</strong> panels tell you exactly what the numbers do and do not mean. Every run is seeded, so the same inputs always reproduce the same result.</p>

    <h3>Glossary</h3>
    <dl class="concept-glossary">
      ${GLOSSARY.map((g) => `<dt>${g.term}</dt><dd>${g.definition}</dd>`).join('')}
    </dl>
  `
  details.append(body)
  return details
}
