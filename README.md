# crypto-lab-ciphertext-mirror

## What It Is

This demo is a browser-based educational replay centered on ML-KEM decapsulation behavior, including the K-PKE flow and the FO re-encryption comparison path. The cryptographic core implements the **deterministic internal ML-KEM algorithms in FIPS 203 §6** — Keccak/SHA-3, the matrix generation, the ML-KEM NTT, CBD sampling, compression, and the Fujisaki–Okamoto transform — written in inspectable TypeScript and **validated byte-for-byte against the official NIST known-answer vectors** for ML-KEM-512/768/1024. On top of that core, the three cards run _simulated_ side-channel leakage, oracle, and blinding experiments to illustrate how the cited attacks and defenses behave. It is intended for mechanism understanding; the core is written for teaching, not constant-time hardened or CAVP-certified, so it is not for real-world deployment or attack tooling.

The final **Challenge** asks students to write their own Python recovery program against a disclosed synthetic noisy threshold oracle. Every trial samples a fresh eight-coefficient secret and independent answer noise; only exact recovery wins. This scalar teaching game is intentionally simpler than the cited balanced nonbinary ML-KEM predicates and does not claim that correct ML-KEM exposes such an oracle.

To make the mechanisms visible rather than merely asserted, the lab opens with a labeled **decapsulation pipeline primer** (ciphertext → decrypt → re-encrypt → compare → select the real or fallback shared secret). Each card then labels the boundary between its synthetic teaching model and the cited paper. Card 1 animates a generic Boolean-share trace with Hamming-weight-plus-noise leakage and a product distinguisher; its fixture bits are not ML-KEM key material or the paper's Δbc target. Card 2 renders a toy Tanner graph over 64 synthetic bits; it is not the paper's balanced non-binary predicate construction. Card 3 compares generic additive masking with an unblinded low-byte leakage model and uses byte equality for one selected fault; it is not the paper's mixed-block NTT or CRT-RNR implementation.

## Exhibits

1. **Decapsulation pipeline primer** — the normal ML-KEM decapsulation flow all three cards perturb, with each card's attack/defense pinned to its stage; links the sibling kyber-vault demo for the full implementation.
2. **Card 1 — generic masking leakage toy (2024/060 context):** step-by-step share→leak→combine mechanism strip and per-order scaled teaching estimates. Hermelink et al. instead target Boolean shares of the ciphertext-difference vector Δbc, classify decryption failure versus success, and use a separate long-term-key recovery stage.
3. **Card 2 — generic parity-decoder toy (2026/070 context):** noisy direct bit observations and random degree-6 XOR checks over a synthetic 64-bit string. Guo et al. instead use balanced predicates over non-binary ML-KEM coefficients, full rotations, and adaptive linking; their 2,950-query ML-KEM-768 result at 95% oracle accuracy is not transferable to this toy. The toy's answer-availability control is a lab-only extension.
4. **Card 3 — additive-blinding toy (2025/181 context):** matched low-byte CPA models plus a duplicate-byte check for one selected bit flip. Taha et al. evaluate mixed-block NTT blinding, redundant-modulus CRT consistency, fixed-versus-random TVLA, 1.91×–2.72× end-to-end overhead, and a fault campaign in which 55 effective NTT(u) faults escaped the CRT-RNR check and reached the FO transform.
5. **FNvR-style regression fixture (2021/104 method):** fixed-plus-minimal-noise and random invalid classes both reject; the seeded test detects an intentionally leaky partial-comparison model but not an atomic reference model. This validates the test fixture, not implementation security.
6. **Challenge — noisy coefficient recovery:** write `def recover(oracle) -> bytes:` in Python, use at most 352 synthetic threshold comparisons, and measure exact recovery across fresh secrets. The downloadable dependency-free kit mirrors the browser game.

The browser derives its demonstration inputs from a text seed to make a run repeatable. The public interfaces in FIPS 203 §7 specify random generation for KeyGen and Encaps, input checks, and handling of sensitive intermediates. Matching internal test vectors covers the tested computations. It does not validate the browser as a cryptographic module. [FIPS 203, §§6–7](https://doi.org/10.6028/NIST.FIPS.203).

## When to Use It

- Use this when teaching ML-KEM attack and defense mechanisms in a controlled browser lab.
  It provides deterministic seeded runs and side-by-side visual outputs that make mechanism differences easier to observe.
- Use this when you need to inspect FO comparison and replay logic directly in source code.
  The implementation is local TypeScript, so instrumentation points are visible and editable.
- Use this when demonstrating how noise and oracle quality affect recovery trends.
  The UI exposes parameters like noise sigma and oracle error/availability so sensitivity can be explored interactively.
- Do NOT use this as production cryptography or security assurance evidence — it is a teaching demo that models synthetic conditions and does not certify security behavior on real hardware.

## Live Demo

**[systemslibrarian.github.io/crypto-lab-ciphertext-mirror](https://systemslibrarian.github.io/crypto-lab-ciphertext-mirror/)**

The live demo lets you open three paper-context teaching models and run simulations directly in the browser. You can change the seeded run value, noise sigma, oracle error rate, and the lab-only answer-availability control, then observe the resulting charts. The interface explains mechanisms and evidence boundaries; it is not a deployment attack tool.

Replay workflow highlights:

- Selecting `Open replay` highlights the chosen paper and moves focus to a replay workspace with paper title, citation, and scope summary.
- Replay runs expose visible execution state (sampling, confidence estimation, and result preparation) before output is shown.
- Each output includes a structured interpretation layer and an explicit limitation statement, not only raw traces or status labels.
- A compact paper-to-demo mapping is included per replay (`Paper claim`, `This demo models`, `This demo omits`).
- Comparison views are available where applicable: Run A vs Run B in masked comparison and unblinded vs blinded A/B in the blinding replay.
- Mechanism views make the how visible, not just the outcome: an animated synthetic share→leak→combine strip and a step-through generic Tanner-graph belief-propagation decoder, both computed by the same toy models the summary charts measure.

## What Can Go Wrong

- **Key-generation leakage outside these decapsulation replays:** [Jahandideh, ePrint 2026/2137 (September 22, 2026)](https://eprint.iacr.org/2026/2137) reports single-trace CBD/NTT power leakage on optimized `pqm4` ML-KEM key generation (ARM Cortex-M4), with a reduced estimated lattice-attack cost for ML-KEM-768. None of the three cards models this key-generation measurement or reproduces its recovery estimates; a decapsulation-only view does not cover the whole ML-KEM implementation attack surface.
- A non-constant-time ML-KEM decapsulation can leak through timing or power side channels; the FO re-encryption comparison and decoder steps are classic leakage points that simulated attacks like these target.
- A decapsulation that reveals whether re-encryption matched — a plaintext-checking oracle — can be queried to recover the secret key over many chosen ciphertexts; the FO transform's implicit rejection must not leak this distinction.
- An **incomplete FO comparison** can accept a changed ciphertext tail even without a timing or power leak. [Das, ePrint 2026/1682](https://eprint.iacr.org/2026/1682) (preprint, 15 August 2026) reports partial recovery of the 2048 secret coefficients of ML-KEM-1024 from affected wolfSSL binaries: Table 1 reports 98.0% at 400 ciphertexts for native x86-64 AVX2 and 98.5% at 600 for ARM64 NEON under QEMU; the compressed kyber-py reference model recovers all 2048 at about 1300 ciphertexts under idealized ±q/64 measurement noise. Those model counts are optimistic. The attack assumes a reused key and a constructed plaintext-checking oracle, and §6.2 requires all 10^5–10^6 decapsulation queries to target that same key; ciphertext counts are not query counts. The exported keypair scores recovery and is not attack input. The paper argues that long-lived HPKE static recipients and KEMTLS keys may make such queries reachable, less so with frequent rotation, but does not demonstrate a deployed protocol path. The pipeline primer links a separate eight-byte full-vs-truncated comparison illustration in KEM Trap; neither lab reproduces that recovery or implicates correctly implemented ML-KEM.
- Decoder behavior that depends on secret data (e.g., correction patterns) can give an attacker information; belief-propagation / LDPC-style decoders are sensitive to such leakage.
- Treating simulated, seeded results as physical-device evidence: the experiments model mechanisms, not measured trace budgets or real break costs.
- Reusing or mishandling randomness/NTT state outside a hardened implementation can break the security assumptions the FIPS 203 design relies on.
- Repeating a noisy observation helps only when the answers are informative and the assumed error model is justified. Majority-vote gains in the Challenge require independent flips; correlated physical traces need a different analysis.

**Research extension:** [Das, ePrint 2026/2239](https://eprint.iacr.org/2026/2239.pdf) (preprint, September 27, 2026) extends the earlier tail-comparison case: full key recovery is reported for ML-KEM-512/768/1024 with a single unverified ciphertext **v coordinate**, against deliberately faulty comparison simulations built on kyber-py. The identifiability theorem depends on a stated regularity assumption; recovery costs are empirical and key-dependent. An unchecked u coordinate is not covered by that single-v result. This lab does not reproduce the recovery or show a break of correctly implemented ML-KEM.

## Real-World Usage

- ML-KEM (FIPS 203, derived from CRYSTALS-Kyber) is the primary NIST post-quantum key-encapsulation standard for establishing shared secrets.
- It is being deployed in hybrid key exchange (e.g., X25519+ML-KEM) in TLS and other transport protocols as part of post-quantum migration.
- The FO transform shown here is the standard technique for turning a CPA-secure PKE into a CCA-secure KEM, used across lattice and code-based KEMs.
- Constant-time, leakage-resistant ML-KEM implementations are an active engineering concern precisely because of the side-channel and oracle classes this demo illustrates.

## How to Run Locally

```bash
git clone https://github.com/systemslibrarian/crypto-lab-ciphertext-mirror
cd crypto-lab-ciphertext-mirror
npm install
npm run dev
```

No environment variables are required.

## Reality & Limitations

- The ML-KEM core is real and NIST-KAT-validated; the **side-channel, oracle, and fault
  experiments layered on top are seeded simulations**, not physical measurements.
- It does not claim exploit success rates, trace budgets, or break costs on physical devices.
- The card models use genuine Boolean-share arithmetic, generic sum-product decoding, and
  an ML-KEM NTT base-case product, but they do not implement the cited papers' attacks or
  countermeasure constructions. Their counts and conclusions stay inside each stated toy.

## Why this demo is trustworthy

- The cryptographic core passes the official FIPS 203 known-answer vectors for all three
  parameter sets (KeyGen, Encaps, Decaps, implicit rejection) — see `kat.test.ts`.
- Keccak is validated against the FIPS 202 SHA-3 / SHAKE example values.
- Every card includes a paper citation, a simulation mapping, and an explicit omission list.
- The code is inspectable TypeScript with deterministic seeds for reproducible replays, and
  the UI separates evidence from interpretation and from non-claims.
- **What the page renders is gated too** (`e2e/claims.spec.ts`, run in CI with the axe scan):
  the production build is driven in Chromium and every summary number is re-derived from the
  chart it summarizes — the "best order"/"best estimate"/"average" metrics against the bars,
  the masking mechanism strip's tiles against their own arithmetic (XOR of the shares equals
  the decision bit, each leak equals its Hamming weight plus its noise, the distinguisher
  equals the product of the leaks), the DF-oracle confidence strip against its own summary
  count, and the blinding card's reduction percentage against its own B/A ratio. The
  Takeaway panels' promises are checked as written (at σ=0.20 the four masking orders stay
  within 3× of each other; at σ=1.5 d=3 costs over 1000× d=0), as are the limit and defense
  paths: a coin-flip oracle stalls at chance, and an injected fault leaves the unblinded
  branch TAMPERED while the blinded branch ABORTs.

The Challenge and the page around it add 10 game unit checks, 4 reading unit checks and 6 page-order and exhibit-strip checks to the existing core suite, and 18 dependency-free Python-kit checks (`npm run test:python`, also run by `npm test` and `npm run test:coverage`). Browser tests cover the shared panel identity and order, the worked solution, the control without repeated answers and a fixed vector, stale-result lifecycle, duplicate runs, runtime-load failure, student exceptions, wrong return types, timeouts, sharing, both legacy anchors, a program that survives opening and closing a paper replay, the Challenge link landing below the sticky top bar, Further reading, and desktop/narrow accessibility against the production build.

## Python Challenge kit

The program receives an oracle with one method, `compare((index, threshold))`. It
answers "is `secret[index] >= threshold`?" for one of eight secret coefficients
(each -2 to 2) and flips each answer independently with probability 5 percent.
A game allows 352 calls and 4 seconds. The program returns eight bytes, one per
coefficient (`c & 0xFF`), and wins only if all eight are exactly right.
Predicted results: the worked solution (11 answers per question, majority vote)
wins about 99.98 percent of games; the same program with one answer per question
wins about 20 percent; a random guess wins 1 game in 390,625.

The panel downloads `ciphertext-mirror-python-kit.zip`, containing `oracle.py`,
`run_game.py`, `starters/`, `solutions/`, fixtures, tests, and the helper
functions the page also uses. `run_game.py` runs the program in a separate Python
process, so it reaches the game only through `compare`. Run it with the Python
standard library (3.10 or newer):

```bash
cd python
python3 run_game.py solutions/majority_recover.py --trials 20
python3 -m unittest discover -s tests -v
```

## Publishing

`npm run deploy` requests the existing `deploy-pages.yml` workflow for the current remote `main`. That workflow runs this lab's verification gates before publishing its Pages artifact. A successful request means the run was queued; check the workflow and public site separately to confirm publication. GitHub CLI authentication and workflow-dispatch access are required. Local `dist` files are not uploaded by this command.

## Further Reading

<!-- BEGIN GENERATED FURTHER READING -->

The research papers and specifications behind this lab: where each construction comes from, the attacks and analyses that test it, and the standards it follows. Each note says what that source adds to this lab.

- **Decapsulation pipeline primer, Challenge.** National Institute of Standards and Technology (US), “Module-lattice-based key-encapsulation mechanism standard,” Federal Information Processing Standards Publication 203, 2024. [doi:10.6028/nist.fips.203](https://doi.org/10.6028/nist.fips.203). Decapsulation pipeline primer: Algorithms 18 and 21 define the re-encryption comparison, implicit-rejection selection and decapsulation input requirements shown by the primer. Challenge: In the standard, decapsulation returns either the real shared key or a pseudorandom fallback key and gives no failure signal, so correct ML-KEM does not answer the Challenge’s questions.
- **Plaintext-checking oracle from side-channel leakage.** Prasanna Ravi, Sujoy Sinha Roy, Anupam Chattopadhyay and Shivam Bhasin, “Generic Side-channel attacks on CCA-secure lattice-based PKE and KEMs,” IACR Transactions on Cryptographic Hardware and Embedded Systems, 2020(3), 2020, pp. 307–335. [doi:10.46586/tches.v2020.i3.307-335](https://doi.org/10.46586/tches.v2020.i3.307-335). Turns EM leakage from the error-correcting-code and Fujisaki-Okamoto steps of decapsulation into a plaintext-checking oracle, which gives binary information about the decrypted message for chosen ciphertexts, and recovers complete keys of six lattice-based PKE and KEM schemes on an ARM Cortex-M4: the attack class behind the lab’s warning that a decapsulation revealing whether re-encryption matched can be queried to recover the secret key.
- **Generic masking leakage toy.** Julius Hermelink, Kai-Chun Ning, Richard Petri and Emanuele Strieder, “The Insecurity of Masked Comparisons: SCAs on ML-KEM’s FO-Transform,” Proceedings of the 2024 ACM SIGSAC Conference on Computer and Communications Security, 2024, pp. 2430–2444. [doi:10.1145/3658644.3690339](https://doi.org/10.1145/3658644.3690339). Generic masking leakage toy: The targeted masked comparison, trace models, recovery assumptions and countermeasure boundary are the paper context behind this generic leakage replay.
- **Generic parity-decoder toy, Challenge.** Qian Guo, Denis Nabokov and Thomas Johansson, “Unlocking the True Potential of Decryption Failure Oracles: A Hybrid Adaptive-LDPC Attack on ML-KEM Using Imperfect Oracles,” 35th USENIX Security Symposium, 2026. [Official source (no DOI)](https://www.usenix.org/conference/usenixsecurity26/presentation/guo-qian). Generic parity-decoder toy: The balanced nonbinary predicates, adaptive linking and belief-propagation recovery explain what the generic parity toy deliberately leaves out. Challenge: The paper recovers ML-KEM keys from an imperfect decryption-failure oracle, for example one that answers correctly 95 percent of the time. The Challenge keeps only the noisy answers and asks much simpler questions about one coefficient at a time.
- **Key recovery from an imperfect side-channel oracle.** Muyan Shen, Chi Cheng, Xiaohan Zhang, Qian Guo and Tao Jiang, “Find the Bad Apples: An efficient method for perfect key recovery under imperfect SCA oracles – A case study of Kyber,” IACR Transactions on Cryptographic Hardware and Embedded Systems, 2023(1), 2022, pp. 89–112. [doi:10.46586/tches.v2023.i1.89-112](https://doi.org/10.46586/tches.v2023.i1.89-112). When the plaintext-checking oracle is imperfect, detection codes find the wrongly recovered key entries and a few extra traces correct them; in the authors’ EM experiments on Kyber512 this needed only 41 percent of the traces of a majority-voting attack, the strategy of the Challenge’s worked solution.
- **Additive-blinding toy.** Mounir Taha, Julien Cam, Max Duparc, Rémi Pelletier and Diomedes Villegas, “Combined blinding Side-Channel and Fault countermeasures for Lattice-Based schemes,” IACR Cryptology ePrint Archive, Report 2025/181, 2025. [Official source (no DOI)](https://eprint.iacr.org/2025/181). Additive-blinding toy: The mixed-block NTT and CRT-RNR construction, measured overhead and remaining effective faults are the real countermeasure boundary.
- **Fault attack on FO-protected lattice KEMs.** Peter Pessl and Lukas Prokop, “Fault Attacks on CCA-secure Lattice KEMs,” IACR Transactions on Cryptographic Hardware and Embedded Systems, 2021(2), 2021, pp. 37–60. [doi:10.46586/tches.v2021.i2.37-60](https://doi.org/10.46586/tches.v2021.i2.37-60). Shows that the FO re-encryption check does not stop a single instruction-skipping fault in the decoding step of decapsulation: seeing only whether the fault changed the result recovers the key (about 6,500 faulty decapsulations for Kyber512 in simulation) and bypasses many forms of double execution, a contrast to the additive-blinding toy, whose duplicate-byte check catches one selected bit flip.
- **FNvR-style regression fixture.** Shivam Bhasin, Jan-Pieter D’Anvers, Daniel Heinz, Thomas Pöppelmann and Michiel Van Beirendonck, “Attacking and Defending Masked Polynomial Comparison for Lattice-Based Cryptography,” IACR Transactions on Cryptographic Hardware and Embedded Systems, 2021(3), 2021, pp. 334–359. [doi:10.46586/tches.v2021.i3.334-359](https://doi.org/10.46586/tches.v2021.i3.334-359). FNvR-style regression fixture: The atomic correction and fixed-versus-random validation method motivate the separate regression fixture without turning it into security proof.

<!-- END GENERATED FURTHER READING -->

## Related Demos

<!-- BEGIN GENERATED RELATED DEMOS -->

- [Kyber Vault](https://systemslibrarian.github.io/crypto-lab-kyber-vault/)
- [KyberSlash](https://systemslibrarian.github.io/crypto-lab-kyberslash/)
- [Lattice Fault](https://systemslibrarian.github.io/crypto-lab-lattice-fault/)
- [HQC Timing](https://systemslibrarian.github.io/crypto-lab-hqc-timing/)
- [Syndrome Drain](https://systemslibrarian.github.io/crypto-lab-syndrome-drain/)

<!-- END GENERATED RELATED DEMOS -->

---

_Part of the [Crypto Lab](https://crypto-lab.systemslibrarian.dev/) suite._

_"So whether you eat or drink or whatever you do, do it all for the glory of God." — 1 Corinthians 10:31_
