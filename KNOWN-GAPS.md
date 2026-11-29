# KNOWN-GAPS

This project is intentionally honest about simulation boundaries. It models mechanisms from the cited papers, but it does not attempt to replicate full hardware attack conditions.

## Card 1 - 2024/060 Masked comparison leakage

- Models a generic higher-order CPA toy: a seeded synthetic decision bit is split into d+1
  Boolean shares, each leaks its centered Hamming weight plus Gaussian noise, and the
  distinguisher is the product of the share leakages. The fixture is not ML-KEM key
  material and is not the paper's Δbc target.
- Hermelink et al. attack Boolean shares of the ciphertext-difference vector Δbc inside a
  Galois-field comparison, classify decryption failure versus success, and feed those
  inequalities to a separate long-term-key recovery. This lab does not replay those steps.
- Uses an idealized single-bit leakage model, not real silicon power/EM captures, and
  omits cycle-accurate microarchitectural effects, alignment drift, and register reuse.
- Reported trace counts apply a fixed pedagogical scale factor (`TRACE_SCALE`, see
  `sim.ts`) to map the idealized single-bit distinguisher onto a realistic order of
  magnitude. It changes the absolute numbers, never the shape of the story — the counts
  are illustrative, not measured break costs against any implementation.

## Card 2 - 2026/070 Imperfect DF-oracle

- Models a synthetic 64-bit string through a binary symmetric channel (flip probability
  pErr) plus a lab-only answer-availability parameter alpha. It combines direct bit probes
  and random degree-6 XOR checks with generic sum-product belief propagation.
- Guo et al. instead construct balanced predicates over non-binary centered-binomial
  ML-KEM coefficients, use full rotations and adaptive linking, and report about 2,950
  queries for ML-KEM-768 at 95% oracle accuracy. The toy's 180 queries and alpha control
  do not reproduce or extend that result.
- Does not capture the hardware acquisition pipeline for real DF-oracle observations, nor
  the chosen-ciphertext construction that realizes the oracle in practice.
- Uses generic random parity checks and omits the paper's predicate geometry, ciphertext
  construction, asymptotic constants, adaptive linking and GoFetch measurement pipeline.

## Card 3 - 2025/181 context, additive-blinding toy

- Models a generic additive mask around one ML-KEM NTT base-case product. The same
  low-byte CPA distinguisher runs on both paths, and an independent field element
  decorrelates the masked path. This is not the paper's mixed-block NTT construction.
- The distinguisher is evaluated at the correct-key hypothesis (it shows whether that
  hypothesis leaks); a full CPA would rank every candidate key. It also leaks the low byte
  (`product & 0xff`) of the 12-bit field element as a single-trace Hamming-weight model.
- Targets one coefficient pair rather than the whole NTT. Its fault facet performs plain
  byte-array equality on one selected bit flip; it is not a redundant-modulus CRT relation.
- Taha et al. report fixed-versus-random TVLA, 1.91×–2.72× end-to-end overhead and 55
  effective NTT(u) faults that escaped the CRT-RNR check and reached the FO transform.
  The lab does not reproduce the power/EM captures, overhead or physical fault campaign.

## FNvR-style validation fixture - 2021/104 method

- A fixed valid reference plus one minimal modeled coefficient perturbation and a random
  invalid class both produce the same public rejection result.
- The deterministic regression test crosses |t|=4.5 for an intentionally leaky partial
  comparison and stays below it for an atomic reference model. That validates the fixture's
  ability to catch its seeded leak; a below-threshold synthetic result is not security proof.

## Core cryptographic implementation

- The ML-KEM core (`fips203.ts`, `sha3.ts`) implements the deterministic internal
  algorithms in FIPS 203 §6 — Keccak, K-PKE, the ML-KEM NTT, CBD sampling, compression,
  and the FO transform — validated
  byte-for-byte against the official NIST known-answer vectors for ML-KEM-512/768/1024
  (KeyGen, Encaps, Decaps, and implicit rejection); see `__tests__/kat.test.ts`.
- That does not make the seeded browser wrappers the approved randomized APIs in §7. The
  code is written for inspectability and teaching, not constant-time hardened, and is not
  a CAVP-certified module. Do not use it to protect real data.
