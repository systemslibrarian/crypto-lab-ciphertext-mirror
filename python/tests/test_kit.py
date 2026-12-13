import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from oracle import (  # noqa: E402
    DIMENSION,
    QUERY_BUDGET,
    GameError,
    create_game,
)
from run_game import load_program  # noqa: E402


class KitTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.fixture = json.loads((ROOT / "fixtures/comparison-vectors.json").read_text(encoding="utf-8"))

    def test_fixture_matches_the_independent_python_model(self):
        game = create_game(int(self.fixture["seed_hex"], 16))
        self.assertEqual(list(game.fixture_secret), self.fixture["secret"])
        observed = [game.compare(query["input"]) for query in self.fixture["queries"]]
        self.assertEqual(observed, [query["output"] for query in self.fixture["queries"]])

    def test_solution_recovers_fresh_exact_vectors(self):
        instantiate = load_program(ROOT / "solutions/majority_recover.py")
        wins = 0
        for seed in range(1000, 1100):
            game = create_game(seed)
            wins += game.finish(instantiate()(game))
        self.assertGreaterEqual(wins, 99)

    def test_wrong_vector_loses_and_random_baseline_is_exact(self):
        game = create_game(int(self.fixture["seed_hex"], 16))
        wrong = bytes([0] * DIMENSION)
        self.assertFalse(game.finish(wrong))
        self.assertEqual(1 / 390_625, 1 / (5 ** DIMENSION))

    def test_query_schema_and_budget_are_fail_closed(self):
        for argument in (None, (0,), (0, 3), (-1, 0), (8, 0), (0.5, 0)):
            game = create_game(7)
            with self.assertRaises(GameError):
                game.compare(argument)
            with self.assertRaises(GameError):
                game.compare((0, 0))
        game = create_game(8)
        for _ in range(QUERY_BUDGET):
            game.compare((0, -1))
        with self.assertRaisesRegex(GameError, "over budget"):
            game.compare((0, -1))

    def test_return_schema_and_sticky_errors_fail_closed(self):
        for answer in (152, bytearray(8), b"", bytes([3, 0, 0, 0, 0, 0, 0, 0])):
            game = create_game(9)
            with self.assertRaises(GameError):
                game.finish(answer)
            with self.assertRaises(GameError):
                game.compare((0, 0))


if __name__ == "__main__":
    unittest.main()
