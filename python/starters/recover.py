def recover(oracle) -> bytes:
    # oracle.compare((index, threshold)) asks: is secret[index] >= threshold?
    # index is 0 to 7, threshold is -1, 0, 1 or 2. The answer is 1 (yes) or
    # 0 (no), but 5 percent of answers are flipped. You have 352 calls.
    answer = oracle.compare((0, -1))
    print("compare((0, -1)) answered", answer)

    # TODO: use your calls to find all eight secret coefficients (each is -2 to 2).
    coefficients = [0, 0, 0, 0, 0, 0, 0, 0]

    # Return one byte per coefficient, in index order. c & 0xFF writes
    # -2 as 254 and -1 as 255; 0, 1 and 2 stay as they are.
    return bytes([c & 0xFF for c in coefficients])
