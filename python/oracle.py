"""Native mirror of Ciphertext Mirror's synthetic noisy-comparison game."""

import secrets

DIMENSION = 8
COEFFICIENT_BOUND = 2
ERROR_PROBABILITY = 0.05
REPEATS = 11
THRESHOLDS = (-1, 0, 1, 2)
QUERY_BUDGET = DIMENSION * len(THRESHOLDS) * REPEATS
_MASK64 = (1 << 64) - 1


class GameError(Exception):
    pass


def _rotl(value, amount):
    return ((value << amount) & _MASK64) | (value >> (64 - amount))


def _splitmix64(state):
    value = (state + 0x9E3779B97F4A7C15) & _MASK64
    value = ((value ^ (value >> 30)) * 0xBF58476D1CE4E5B9) & _MASK64
    value = ((value ^ (value >> 27)) * 0x94D049BB133111EB) & _MASK64
    return value ^ (value >> 31)


class _Xoshiro256:
    def __init__(self, seed):
        self._state = []
        value = seed & _MASK64
        for _ in range(4):
            value = _splitmix64(value)
            self._state.append(value)

    def next_u32(self):
        s0, s1, s2, s3 = self._state
        result = (_rotl((s1 * 5) & _MASK64, 7) * 9) & _MASK64
        shift = (s1 << 17) & _MASK64
        s2 ^= s0
        s3 ^= s1
        s1 ^= s2
        s0 ^= s3
        s2 ^= shift
        s3 = _rotl(s3, 45)
        self._state = [s0, s1, s2, s3]
        return result & 0xFFFFFFFF

    def next_float(self):
        return self.next_u32() / 0x100000000


def _uniform_coefficient(prng):
    sample = prng.next_u32()
    while sample == 0xFFFFFFFF:
        sample = prng.next_u32()
    return -COEFFICIENT_BOUND + sample % 5


class RecoverGame:
    def __init__(self, seed=None):
        if seed is None:
            seed = secrets.randbits(64)
        if type(seed) is not int or not 0 <= seed <= _MASK64:
            raise GameError("seed must be a 64-bit unsigned integer")
        self._prng = _Xoshiro256(seed)
        self._secret = tuple(_uniform_coefficient(self._prng) for _ in range(DIMENSION))
        self._queries = 0
        self._failure = None
        self._closed = False

    @property
    def fixture_secret(self):
        return self._secret

    def _check(self):
        if self._failure is not None:
            raise self._failure
        if self._closed:
            raise GameError("this game has ended")

    def _fail(self, message):
        self._failure = GameError(message)
        raise self._failure

    def compare(self, argument):
        self._check()
        if not isinstance(argument, (tuple, list)) or len(argument) != 2:
            self._fail("call compare((index, threshold))")
        index, threshold = argument
        if type(index) is not int or not 0 <= index < DIMENSION:
            self._fail("compare index must be an integer from 0 through 7")
        if type(threshold) is not int or threshold not in THRESHOLDS:
            self._fail("compare threshold must be one of -1, 0, 1 or 2")
        self._queries += 1
        if self._queries > QUERY_BUDGET:
            self._fail(f"over budget: this game allows {QUERY_BUDGET} comparison calls")
        honest = int(self._secret[index] >= threshold)
        # Mirror the browser's existing imperfectOracle: availability is sampled
        # first even though alpha is one, then an independent flip is sampled.
        self._prng.next_float()
        flip = self._prng.next_float() < ERROR_PROBABILITY
        return honest ^ int(flip)

    def finish(self, answer):
        self._check()
        if type(answer) is not bytes:
            self._fail("recover(oracle) must return bytes")
        if len(answer) != DIMENSION:
            self._fail(f"recover(oracle) must return exactly {DIMENSION} bytes")
        candidate = tuple(value if value < 128 else value - 256 for value in answer)
        if any(value < -COEFFICIENT_BOUND or value > COEFFICIENT_BOUND for value in candidate):
            self._fail(f"every recovered coefficient must be in [-{COEFFICIENT_BOUND}, {COEFFICIENT_BOUND}]")
        self._closed = True
        return candidate == self._secret


def create_game(seed=None):
    return RecoverGame(seed)
