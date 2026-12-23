import io
import json
import re
import secrets
import subprocess
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import oracle as oracle_module  # noqa: E402
import run_game  # noqa: E402
from oracle import (  # noqa: E402
    DIMENSION,
    ENDED_MESSAGE,
    INDEX_MESSAGE,
    QUERY_BUDGET,
    RANGE_MESSAGE,
    SHAPE_MESSAGE,
    THRESHOLD_MESSAGE,
    GameError,
    RecoverGame,
    create_game,
    over_budget_message,
    parse_result,
)

SOLUTION = (ROOT / "solutions" / "majority_recover.py").read_text(encoding="utf-8")
STARTER = (ROOT / "starters" / "recover.py").read_text(encoding="utf-8")
# The worked solution with its idea removed: one answer per question, no majority.
CONTROL = SOLUTION.replace("for _ in range(11)", "for _ in range(1)").replace("sum(votes) >= 6", "sum(votes) >= 1")
TYPE_TEXT = "recover(oracle) must return bytes, such as bytes([0, 1, 2, 254, 255, 0, 0, 0]), but it returned"


def encoded(secret):
    return bytes(value & 0xFF for value in secret)


def returning(expression):
    return f"def recover(oracle) -> bytes:\n    return {expression}\n"


class KitTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.fixture = json.loads((ROOT / "fixtures/comparison-vectors.json").read_text(encoding="utf-8"))
        cls.seed = int(cls.fixture["seed_hex"], 16)

    def test_fixture_matches_the_independent_python_model(self):
        game = create_game(self.seed)
        self.assertEqual(list(game._secret), self.fixture["secret"])
        observed = [game.compare(query["input"]) for query in self.fixture["queries"]]
        self.assertEqual(observed, [query["output"] for query in self.fixture["queries"]])
        self.assertTrue(game.finish(parse_result(encoded(self.fixture["secret"]))))

    def test_constants_match_the_page(self):
        self.assertEqual((DIMENSION, oracle_module.COEFFICIENT_BOUND, oracle_module.ERROR_PROBABILITY), (8, 2, 0.05))
        self.assertEqual((oracle_module.REPEATS, oracle_module.THRESHOLDS, QUERY_BUDGET), (11, (-1, 0, 1, 2), 352))
        self.assertEqual(run_game.TIME_LIMIT, 4.0)

    def test_every_game_draws_its_seed_from_the_secrets_module(self):
        with mock.patch.object(oracle_module.secrets, "randbits", wraps=secrets.randbits) as randbits:
            first, second = create_game(), create_game()
        self.assertEqual([call.args for call in randbits.call_args_list], [(64,), (64,)])
        questions = [(index, threshold) for index in range(DIMENSION) for threshold in (-1, 0, 1, 2)] * 2
        self.assertNotEqual([first.compare(q) for q in questions], [second.compare(q) for q in questions])

    def test_win_rule_is_exact_equality_with_the_secret(self):
        secret = self.fixture["secret"]
        self.assertTrue(create_game(self.seed).finish(parse_result(encoded(secret))))
        for index in range(DIMENSION):
            wrong = list(secret)
            wrong[index] = secret[index] + 1 if secret[index] < 2 else -2
            self.assertFalse(create_game(self.seed).finish(parse_result(encoded(wrong))), index)
        self.assertEqual(1 / 390_625, 1 / (5 ** DIMENSION))

    def test_returned_bytes_are_checked_as_on_the_page(self):
        for raw, message in (
            ("00", f"{TYPE_TEXT} a str."),
            (True, f"{TYPE_TEXT} a bool."),
            (7, f"{TYPE_TEXT} a number."),
            ({"coefficients": []}, f"{TYPE_TEXT} a dict."),
            ([254, -2, 0, 0, 0, 0, 0, 0], "recover(oracle): byte 1 is not a whole number from 0 to 255."),
            ([0, 0, True, 0, 0, 0, 0, 0], "recover(oracle): byte 2 is not a whole number from 0 to 255."),
            ([0, 0.5, 0, 0, 0, 0, 0, 0], "recover(oracle): byte 1 is not a whole number from 0 to 255."),
            (bytes(7), "Wrong length: recover(oracle) must be exactly 8 bytes, but you sent 7."),
            (bytes(9), "Wrong length: recover(oracle) must be exactly 8 bytes, but you sent 9."),
        ):
            with self.assertRaises(GameError) as caught:
                parse_result(raw)
            self.assertEqual(str(caught.exception), message, raw)
        self.assertEqual(parse_result([254, 255, 0, 1, 2, 0, 0, 0.0]), bytes([254, 255, 0, 1, 2, 0, 0, 0]))
        game = create_game(self.seed)
        with self.assertRaisesRegex(GameError, re.escape(RANGE_MESSAGE)):
            game.finish(parse_result(bytes([3, 0, 0, 0, 0, 0, 0, 0])))
        with self.assertRaisesRegex(GameError, re.escape(ENDED_MESSAGE)):
            game.finish(parse_result(encoded(self.fixture["secret"])))

    def test_query_shape_and_sticky_failure(self):
        for argument, message in (
            (None, SHAPE_MESSAGE),
            ([], SHAPE_MESSAGE),
            ((0,), SHAPE_MESSAGE),
            ((0, 0, 0), SHAPE_MESSAGE),
            ((0, 3), THRESHOLD_MESSAGE),
            ((0, -2), THRESHOLD_MESSAGE),
            ((0, 0.5), THRESHOLD_MESSAGE),
            ((-1, 0), INDEX_MESSAGE),
            ((8, 0), INDEX_MESSAGE),
            ((0.5, 0), INDEX_MESSAGE),
            ((True, 0), INDEX_MESSAGE),
            (("0", 0), INDEX_MESSAGE),
        ):
            game = create_game(7)
            with self.assertRaises(GameError) as caught:
                game.compare(argument)
            self.assertEqual(str(caught.exception), message, argument)
            with self.assertRaisesRegex(GameError, re.escape(ENDED_MESSAGE)):
                game.compare((0, 0))
            with self.assertRaisesRegex(GameError, re.escape(ENDED_MESSAGE)):
                game.finish(bytes(8))
        # The page cannot tell 2 from 2.0 or a tuple from a list.
        game = create_game(self.seed)
        self.assertEqual(game.compare([0.0, -1.0]), self.fixture["queries"][0]["output"])

    def test_budget_is_counted_before_the_argument_is_checked(self):
        game = create_game(8)
        for _ in range(QUERY_BUDGET):
            game.compare((0, -1))
        with self.assertRaises(GameError) as caught:
            game.compare("not a query")
        self.assertEqual(str(caught.exception), over_budget_message(QUERY_BUDGET + 1))
        self.assertIn("allows 352 oracle calls, and your program made call number 353 (oracle.compare)", str(caught.exception))
        with self.assertRaisesRegex(GameError, re.escape(ENDED_MESSAGE)):
            game.finish(bytes(8))

    def test_worked_solution_wins_and_control_and_starter_lose(self):
        # Theory: the solution loses a game with probability 1.9e-4; the control
        # (one answer per question) wins 20.2% of games; the starter wins 1 in 390,625.
        self.assertNotEqual(CONTROL, SOLUTION)
        with run_game.Runner(SOLUTION) as runner:
            # The fixed seeds 1000 to 1099 make this part repeatable: at least 99 of 100 games.
            seeded = sum(runner.play(create_game(seed))[0] for seed in range(1000, 1100))
            solved = sum(runner.play(create_game())[0] for _ in range(40))
        with run_game.Runner(CONTROL) as runner:
            controlled = sum(runner.play(create_game())[0] for _ in range(60))
        with run_game.Runner(STARTER) as runner:
            started = sum(runner.play(create_game())[0] for _ in range(5))
        self.assertGreaterEqual(seeded, 99)
        self.assertGreaterEqual(solved, 39)  # fails with probability 3e-5
        self.assertLessEqual(controlled, 30)  # fails with probability 7e-8
        self.assertEqual(started, 0)

    def test_the_oracle_offers_compare_and_nothing_else(self):
        probe = (
            "def recover(oracle):\n"
            "    assert dir(oracle) == ['compare'], dir(oracle)\n"
            "    assert repr(oracle) == '<oracle: compare>', repr(oracle)\n"
            "    for name in ('fixture_secret', '_secret', 'secret', '_prng', '_queries', 'finish', 'game', '__dict__'):\n"
            "        try:\n"
            "            getattr(oracle, name)\n"
            "        except AttributeError:\n"
            "            pass\n"
            "        else:\n"
            "            raise RuntimeError('the oracle has ' + name)\n"
            "    return bytes(8)\n"
        )
        self.assertFalse(run_game.play(probe, create_game(self.seed))[0])

    def test_the_game_is_not_in_the_program_process(self):
        # Look for the game itself (its class, or a dict holding a secret tuple and a query count), never for key names alone.
        search = (
            "import gc, sys\n"
            "def is_game(value):\n"
            "    if type(value).__name__ == 'RecoverGame':\n"
            "        return True\n"
            "    return isinstance(value, dict) and isinstance(value.get('_secret'), tuple) and isinstance(value.get('_queries'), int)\n"
            "def reachable(function, depth=0):\n"
            "    for cell in getattr(function, '__closure__', None) or ():\n"
            "        value = cell.cell_contents\n"
            "        if is_game(value) or (callable(value) and depth < 6 and reachable(value, depth + 1)):\n"
            "            return True\n"
            "    return False\n"
            "def recover(oracle):\n"
            "    if any(is_game(value) for value in gc.get_objects()):\n"
            "        raise RuntimeError('found the game with gc')\n"
            "    frame = sys._getframe()\n"
            "    while frame is not None:\n"
            "        if any(is_game(value) for value in frame.f_locals.values()):\n"
            "            raise RuntimeError('found the game on the call stack')\n"
            "        frame = frame.f_back\n"
            "    if reachable(type(oracle).compare):\n"
            "        raise RuntimeError('found the game in a closure')\n"
            "    return bytes(8)\n"
        )
        self.assertFalse(run_game.play(search, create_game(self.seed))[0])
        # The same search finds a game that lives in the program's own process.
        namespace = {"__name__": "search"}
        exec(search, namespace)
        game = RecoverGame(self.seed)
        with self.assertRaisesRegex(RuntimeError, "found the game"):
            namespace["recover"](game)
        self.assertIsNotNone(game)

    def test_reading_or_changing_the_game_is_an_error_not_a_win(self):
        for source, message in (
            (returning("bytes([c & 255 for c in oracle.fixture_secret])"), "The oracle has no method 'fixture_secret'. This game offers: compare."),
            (returning("bytes([c & 255 for c in oracle._secret])"), "The oracle has no method '_secret'. This game offers: compare."),
            ("def recover(oracle):\n    oracle._queries = 0\n    return bytes(8)\n", "The oracle is read-only."),
            (returning("oracle.finish(bytes(8))"), "The oracle has no method 'finish'. This game offers: compare."),
        ):
            with self.assertRaisesRegex(run_game.GameStopped, re.escape(message), msg=source):
                run_game.play(source, create_game(self.seed))

    def test_caught_misuse_still_ends_the_game(self):
        caught = "def recover(oracle):\n{before}    try:\n        {call}\n    except Exception:\n        pass\n    return bytes(8)\n"
        budget = f"    for _ in range({QUERY_BUDGET}):\n        oracle.compare((0, -1))\n"
        for before, call, message in (
            ("", "oracle.compare((0, 3))", THRESHOLD_MESSAGE),
            ("", "oracle.compare()", SHAPE_MESSAGE),
            ("", "oracle.compare(0, -1, 2)", SHAPE_MESSAGE),
            ("", "oracle.compare((2**60, 0))", "too large"),
            ("", "oracle.compare(({'__bytes__': '00'}, 0))", "plain strings"),
            (budget, "oracle.compare((0, -1))", over_budget_message(QUERY_BUDGET + 1)),
        ):
            source = caught.format(before=before, call=call)
            game = create_game(self.seed)
            with self.assertRaisesRegex(GameError, re.escape(message), msg=source):
                run_game.play(source, game)
            if message not in ("too large", "plain strings"):  # refused before the game sees it, as on the page
                with self.assertRaisesRegex(GameError, re.escape(ENDED_MESSAGE)):
                    game.finish(bytes(8))

    def test_arguments_and_answers_travel_as_on_the_page(self):
        # Two positional arguments, whole-number floats, lists, bytearray and memoryview all
        # arrive at the page as the same JSON; the kit decides them the same way.
        secret = encoded(self.fixture["secret"])
        program = "def recover(oracle):\n    first = {call}\n    return {answer}\n"
        for call, answer in (
            ("oracle.compare((0, -1))", repr(secret)),
            ("oracle.compare(0, -1)", repr(secret)),
            ("oracle.compare([0.0, -1.0])", repr(secret)),
            ("oracle.compare((0, -1))", f"bytearray({secret!r})"),
            ("oracle.compare((0, -1))", f"memoryview({secret!r})"),
            ("oracle.compare((0, -1))", repr(list(secret))),
            ("oracle.compare((0, -1))", repr(tuple(float(value) for value in secret))),
        ):
            source = program.format(call=call, answer=answer)
            self.assertEqual(run_game.play(source, create_game(self.seed)), (True, secret), source)
        for answer, message in (
            ("'00'", f"{TYPE_TEXT} a str."),
            ("None", "without returning anything"),
            ("[True] * 8", "byte 0 is not a whole number from 0 to 255."),
            ("bytes([3, 0, 0, 0, 0, 0, 0, 0])", RANGE_MESSAGE),
            ("bytes(9)", "must be exactly 8 bytes, but you sent 9."),
        ):
            with self.assertRaisesRegex(GameError, re.escape(message), msg=answer):
                run_game.play(returning(answer), create_game(self.seed))

    def test_helpers_are_the_ones_the_page_uses(self):
        shared = (ROOT.parent / "node_modules" / "crypto-lab-hidden-bit" / "python" / "labkit" / "helpers.py")
        if shared.exists():
            self.assertEqual((ROOT / "labkit" / "helpers.py").read_text(encoding="utf-8"), shared.read_text(encoding="utf-8"))
        # Python's own bytes stays in scope, as on the page: bytes(8) and bytes(generator) work.
        source = "def recover(oracle):\n    return bytes(c for c in fill(8, 0)) if bytes(8) == fill(8) else b''\n"
        self.assertFalse(run_game.play(source, create_game(self.seed))[0])

    def test_async_programs_must_await(self):
        awaited = "async def recover(oracle):\n    await oracle.compare((0, -1))\n    return bytes(8)\n"
        forgotten = "async def recover(oracle):\n    oracle.compare((0, -1))\n    return bytes(8)\n"
        self.assertFalse(run_game.play(awaited, create_game(self.seed))[0])
        with self.assertRaisesRegex(GameError, "Await every oracle.compare call"):
            run_game.play(forgotten, create_game(self.seed))

    def test_exit_is_an_error(self):
        with self.assertRaisesRegex(GameError, "exit"):
            run_game.play("def recover(oracle):\n    raise SystemExit(0)\n", create_game(self.seed))
        with self.assertRaisesRegex(GameError, "ended its Python process"):
            run_game.play("import os\ndef recover(oracle):\n    os._exit(0)\n", create_game(self.seed))

    def test_a_game_has_a_time_limit(self):
        right = encoded(self.fixture["secret"])
        late = f"import time\ndef recover(oracle):\n    time.sleep(3)\n    return {right!r}\n"
        # Without the limit this program would win.
        with self.assertRaisesRegex(GameError, "took longer than 0.5 seconds"):
            run_game.play(late, create_game(self.seed), time_limit=0.5)

    def test_run_game_command(self):
        def command(*arguments):
            return subprocess.run([sys.executable, "run_game.py", *arguments], cwd=ROOT, capture_output=True, text=True, timeout=120)

        done = command("solutions/majority_recover.py", "--trials", "5")
        self.assertEqual(done.returncode, 0, done.stderr)
        self.assertIn("5/5 secret vectors recovered exactly", done.stdout)
        with tempfile.TemporaryDirectory() as folder:
            cheat = Path(folder) / "cheat.py"
            cheat.write_text(returning("bytes([c & 255 for c in oracle.fixture_secret])"), encoding="utf-8")
            refused = command(str(cheat), "--trials", "5")
        self.assertEqual(refused.returncode, 1)
        self.assertIn("game 1: error: The oracle has no method 'fixture_secret'", refused.stdout)
        self.assertIn("gives no success rate", refused.stdout)
        out = io.StringIO()
        with redirect_stdout(out):
            self.assertEqual(run_game.main([str(ROOT / "starters" / "recover.py"), "--trials", "3"]), 0)
        self.assertEqual(len([line for line in out.getvalue().splitlines() if line.startswith("game ")]), 3)


if __name__ == "__main__":
    unittest.main()
