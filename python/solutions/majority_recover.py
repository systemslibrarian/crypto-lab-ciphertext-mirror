def recover(oracle) -> bytes:
    recovered = []
    for index in range(8):
        # The secret value c passes exactly the thresholds t with c >= t.
        # Count them: c = -2 passes none of -1, 0, 1, 2; c = 2 passes all four.
        passed = 0
        for threshold in (-1, 0, 1, 2):
            # One answer is wrong 5 percent of the time. Ask 11 times and
            # keep the majority: it is wrong only if 6 or more of the 11
            # answers flip, about 6 times in a million.
            votes = [oracle.compare((index, threshold)) for _ in range(11)]
            if sum(votes) >= 6:
                passed += 1
        coefficient = -2 + passed
        # One byte per coefficient: -2 becomes 254 and -1 becomes 255.
        recovered.append(coefficient & 0xFF)
    # 8 coefficients x 4 thresholds x 11 answers = 352 calls, the whole budget.
    return bytes(recovered)
