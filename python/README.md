# Ciphertext Mirror Python Challenge kit

This kit plays the same game as the Challenge panel on the page, on your own
computer, with only the Python standard library (Python 3.10 or newer).

## Start here

```bash
python3 run_game.py starters/recover.py
python3 run_game.py solutions/majority_recover.py --trials 100
```

Write your program in a file that defines `def recover(oracle) -> bytes:`, then
run `python3 run_game.py your_file.py`. With 20 games or fewer it prints one
line per game.

## The game

- The game hides eight secret coefficients, `secret[0]` to `secret[7]`. Each is
  -2, -1, 0, 1 or 2, all equally likely. Every game draws a new secret.
- `oracle.compare((index, threshold))` asks: is `secret[index] >= threshold`?
  `index` is 0 to 7 and `threshold` is -1, 0, 1 or 2. The answer is 1 (yes) or
  0 (no), but each answer is flipped with probability 5 percent, independently
  of every other answer.
- You may call `compare` at most 352 times in one game. Call number 353 ends the
  run as an error.
- Return exactly eight bytes, one per coefficient, in index order 0 to 7. Write
  each coefficient `c` as `c & 0xFF`: -2 becomes 254, -1 becomes 255, and 0, 1
  and 2 stay the same. For example `bytes([c & 0xFF for c in coefficients])`.

## How to win

You win a game only if all eight returned coefficients equal the secret. A wrong
call, a wrong return value, an exception, or a game longer than 4 seconds ends
the whole run as an error, never as a win, even when your program catches the
error.

How often does a program win without a good idea?

- A random guess wins 1 game in 390,625 (5 to the power 8).
- Asking each of the 32 (index, threshold) questions once and trusting every
  answer wins only about 1 game in 5 (20.2 percent).

The worked solution in `solutions/` shows one way to do much better. Try your
own program first.

## What is in the kit

- `run_game.py` runs your program in a separate Python process, as the page
  runs it in a separate worker. Your program gets an oracle with the method
  `compare` and nothing else; the secret and the noise stay in the other process.
- `oracle.py` is the game. It decides every answer as the page does: the same
  limits, the same order of checks and the same messages.
- `starters/recover.py` is a starting point. It makes one call, prints the
  answer, and returns a guess.
- `solutions/majority_recover.py` is a worked solution with comments.
- `labkit/helpers.py` holds the helpers that the page also puts in scope:
  `hex`, `xor`, `blocks`, `concat`, `equal`, `complement` and `fill`. Python's own
  `bytes` works as usual.
- `fixtures/` holds a fixed seed with its secret and answers, which the page's
  tests and the kit's tests both reproduce.
- `tests/` holds the kit's tests: `python3 -m unittest discover -s tests`.

## What this game is not

This is a teaching oracle about one coefficient at a time. It is not the
balanced questions about many ML-KEM coefficients in the paper by Guo, Nabokov
and Johansson, and it is not evidence that a correct ML-KEM implementation gives
out a decryption-failure oracle. Majority voting helps here because the flips
are independent; noise in real measurements may not be.
