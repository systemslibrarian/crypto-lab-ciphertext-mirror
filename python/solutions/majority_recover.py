def recover(oracle) -> bytes:
    recovered = []
    for index in range(8):
        passed = 0
        for threshold in (-1, 0, 1, 2):
            votes = [oracle.compare((index, threshold)) for _ in range(11)]
            passed += sum(votes) >= 6
        recovered.append((-2 + passed) & 0xFF)
    return bytes(recovered)
