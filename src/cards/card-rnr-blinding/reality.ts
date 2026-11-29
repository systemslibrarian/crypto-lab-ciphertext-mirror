import type { RealityContent } from '../../components/types'

export const rnrBlindingReality: RealityContent = {
  paper:
    'Taha, Cam, Duparc, Pelletier, Villegas (2025/181), Combined blinding Side-Channel and Fault countermeasures for Lattice-Based schemes',
  whatPaperShows:
    'Taha et al. (2025/181) revisit and enhance two existing blinding countermeasures: Ravi et al.’s NTT blinding and Heinz and Pöppelmann’s CRT-based redundant-number representation. Their mixed-block NTT blinds twiddle-factor structure, while redundant moduli support a CRT consistency check. Their ML-KEM proof of concept uses fixed-versus-random TVLA on power/EM captures and reports 1.91×–2.72× end-to-end overhead. The fault experiment detected most, not all, effective faults: 55 NTT(u) faults escaped the CRT-RNR check and reached the FO transform.',
  whatSimModels: [
    'A generic independent additive mask around one coefficient-domain product.',
    'Leakage correlation comparison between unblinded and blinded paths under the same synthetic model.',
    'A selected single-bit mutation in a copied byte array.',
    'Plain byte-array equality that can trigger an abort in this fixture.',
  ],
  whatSimDoesNotModel: [
    'The paper’s mixed-block NTT, redundant moduli and CRT consistency relation.',
    'The paper’s TVLA power/EM captures and measured performance overhead.',
    'The physical fault campaign, including the 55 effective NTT(u) faults that escaped the CRT-RNR check.',
  ],
}
