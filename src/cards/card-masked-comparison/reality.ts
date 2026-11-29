import type { RealityContent } from '../../components/types'

export const maskedComparisonReality: RealityContent = {
  paper: "Hermelink et al. (2024/060), The Insecurity of Masked Comparisons: SCAs on ML-KEM's FO-Transform",
  whatPaperShows:
    'Hermelink et al. (2024/060) attack Boolean shares of the ciphertext-difference vector Δbc inside a Galois-field comparison. Profiled, vertical and horizontal methods classify decryption failure versus success from chosen-ciphertext traces; a separate recovery method turns those inequalities into information about the long-term ML-KEM secret. The target is not a session shared-secret bit.',
  whatSimModels: [
    'A seeded synthetic Boolean decision bit; it is not ML-KEM key material.',
    'Deterministic single-bit Hamming-weight share leakage with configurable Gaussian noise.',
    'Higher-order correlation analysis over simulated trace sets.',
    'Masking orders d in {0,1,2,3} with fresh shares per share-refresh boundary.',
  ],
  whatSimDoesNotModel: [
    'The paper’s Δbc ciphertext-difference shares and Galois-field comparison.',
    'Decryption-failure classification and the separate long-term-key-recovery stage.',
    'Real silicon power consumption and EM emanations.',
    'Clock-cycle-accurate pipeline behavior and register reuse leakage.',
    'Trace alignment drift and hardware-specific noise distributions.',
    'Attack-time optimizations and full implementation details from the paper.',
    'The paper’s measured trace budgets or concrete counts transferable to deployed hardware.',
  ],
}
