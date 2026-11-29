import type { RealityContent } from '../../components/types'

export const imperfectDfReality: RealityContent = {
  paper:
    'Guo, Nabokov, Johansson (2026/070), Unlocking the True Potential of Decryption Failure Oracles: A Hybrid Adaptive-LDPC Attack on ML-KEM Using Imperfect Oracles',
  whatPaperShows:
    'Guo, Nabokov, and Johansson (2026/070) construct balanced predicates over groups of centered-binomial ML-KEM coefficients, use full-rotation encodings and adaptive linking, and decode noisy answers with belief propagation. At 95% oracle accuracy they report simulated ML-KEM-768 recovery in about 2,950 queries, 1.35 times the Shannon lower bound. Their GoFetch case study is a separate platform-specific experiment; availability alpha is not a reported paper parameter.',
  whatSimModels: [
    'A synthetic 64-bit bitstring attacked by direct bit probes and random degree-6 parity checks.',
    'A binary symmetric toy channel with tunable error rate p_err and a lab-only availability alpha.',
    'Sum-product belief propagation over the Tanner graph fusing channel LLRs and parity constraints.',
    'Convergence metrics of recovered fraction versus total queries.',
  ],
  whatSimDoesNotModel: [
    'The paper’s balanced non-binary predicates, full-rotation geometry, adaptive linking and chosen-ciphertext construction.',
    'The reported 2,950-query ML-KEM-768 result and the GoFetch physical collection pipeline.',
    'Implementation-specific countermeasure quirks in vendor ML-KEM stacks.',
  ],
}
