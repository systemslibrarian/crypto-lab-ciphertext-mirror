"""The Ciphertext Mirror recovery game, written again in plain Python for the kit.

It decides every answer as the page does (src/challenge/recover-challenge.ts):
the same secret distribution, noise, budget, refusals, order of checks and
messages. run_game.py keeps the game in its own process and gives your program
only oracle.compare, so your program cannot read the secret from here.
"""

import math
import secrets

DIMENSION = 8
COEFFICIENT_BOUND = 2
ERROR_PROBABILITY = 0.05
REPEATS = 11
THRESHOLDS = (-1, 0, 1, 2)
QUERY_BUDGET = DIMENSION * len(THRESHOLDS) * REPEATS
_MASK64 = (1 << 64) - 1

# The page's own messages, word for word.
ENDED_MESSAGE = "This game has ended. Start a fresh game."
SHAPE_MESSAGE = "Call compare((index, threshold))."
INDEX_MESSAGE = f"compare index must be an integer from 0 through {DIMENSION - 1}."
THRESHOLD_MESSAGE = "compare threshold must be one of -1, 0, 1 or 2."
RANGE_MESSAGE = f"Every recovered coefficient must be in [-{COEFFICIENT_BOUND}, {COEFFICIENT_BOUND}]."
WON_TITLE = "Toy coefficients recovered"
LOST_TITLE = "Candidate coefficients rejected"


def over_budget_message(call_number):
    return (
        f"Over budget: this game allows {QUERY_BUDGET} oracle calls, and your program made call number "
        f"{call_number} (oracle.compare). The game ends as an error, never a win."
    )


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


def _whole_number(value):
    """A JavaScript number that is a whole number (the page cannot tell 2 from 2.0)."""
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return None
    if isinstance(value, float) and not (math.isfinite(value) and value.is_integer()):
        return None
    return int(value)


def _describe(value):
    if isinstance(value, str):
        return "a str"
    if isinstance(value, bool):
        return "a bool"
    if isinstance(value, (int, float)):
        return "a number"
    if isinstance(value, dict):
        return "a dict"
    return "something else"


def parse_result(raw):
    """The page's parseResult: bytes, or a list of whole numbers 0-255, of length 8."""
    if not isinstance(raw, (bytes, list, tuple)):
        raise GameError(
            "recover(oracle) must return bytes, such as bytes([0, 1, 2, 254, 255, 0, 0, 0]), "
            f"but it returned {_describe(raw)}."
        )
    values = []
    for index, item in enumerate(raw):
        number = _whole_number(item)
        if number is None or not 0 <= number <= 255:
            raise GameError(f"recover(oracle): byte {index} is not a whole number from 0 to 255.")
        values.append(number)
    if len(values) != DIMENSION:
        raise GameError(f"Wrong length: recover(oracle) must be exactly {DIMENSION} bytes, but you sent {len(values)}.")
    return bytes(values)


class RecoverGame:
    def __init__(self, seed=None):
        if seed is None:
            seed = secrets.randbits(64)
        if type(seed) is not int or not 0 <= seed <= _MASK64:
            raise GameError("seed must be a 64-bit unsigned integer")
        self._prng = _Xoshiro256(seed)
        self._secret = tuple(_uniform_coefficient(self._prng) for _ in range(DIMENSION))
        self._queries = 0
        self._failed = False
        self._closed = False

    def _check_open(self):
        if self._failed or self._closed:
            raise GameError(ENDED_MESSAGE)

    def _fail(self, message):
        self._failed = True
        raise GameError(message)

    def compare(self, argument):
        """compare((index, threshold)) -> 0 or 1: is secret[index] >= threshold? Five percent of answers are flipped."""
        self._check_open()
        # As on the page, the call is counted first and its argument is checked after.
        self._queries += 1
        if self._queries > QUERY_BUDGET:
            self._fail(over_budget_message(self._queries))
        if not isinstance(argument, (list, tuple)) or len(argument) != 2:
            self._fail(SHAPE_MESSAGE)
        index, threshold = (_whole_number(value) for value in argument)
        if index is None or not 0 <= index < DIMENSION:
            self._fail(INDEX_MESSAGE)
        if threshold is None or threshold not in THRESHOLDS:
            self._fail(THRESHOLD_MESSAGE)
        honest = int(self._secret[index] >= threshold)
        # The page's imperfectOracle draws an availability number first (always
        # available here), then an independent flip.
        self._prng.next_float()
        flip = self._prng.next_float() < ERROR_PROBABILITY
        return honest ^ int(flip)

    def finish(self, answer):
        """Judge eight bytes (already checked by parse_result). Returns True for an exact match."""
        self._check_open()
        self._closed = True
        candidate = tuple(value if value < 128 else value - 256 for value in answer)
        if any(value < -COEFFICIENT_BOUND or value > COEFFICIENT_BOUND for value in candidate):
            raise GameError(RANGE_MESSAGE)
        return candidate == self._secret


def create_game(seed=None):
    return RecoverGame(seed)
