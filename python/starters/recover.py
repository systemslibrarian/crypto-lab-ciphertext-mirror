def recover(oracle) -> bytes:
    # compare((index, threshold)) returns a noisy 0/1 answer.
    sample = oracle.compare((0, -1))
    _ = sample
    # Replace this placeholder with eight signed coefficients, encoded as bytes.
    return bytes([0] * 8)
