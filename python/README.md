# Ciphertext Mirror Python Challenge kit

Write `def recover(oracle) -> bytes:` and return exactly eight bytes. Each byte
encodes one signed synthetic coefficient in two's-complement order; allowed
values are -2 through 2.

`oracle.compare((index, threshold))` accepts an index from 0 through 7 and a
threshold of -1, 0, 1 or 2. It returns the predicate `secret[index] >= threshold`
with an independent five-percent chance of flipping. Each game allows 352 calls:
eleven observations for every threshold of every coefficient. Majority voting
at each threshold recovers the vector with predicted all-majorities success
`0.9998143736503373`. A uniformly random allowed vector succeeds with probability
1/390,625.

Every trial samples a fresh secret and fresh noise. This is a disclosed
per-coefficient teaching oracle. It is not the balanced nonbinary predicate from
Guo, Nabokov and Johansson, and it is not evidence that a correct ML-KEM
implementation exposes a decryption-failure oracle.

The browser and kit also place `hex`, `bytes`, `xor`, `blocks`, `concat`,
`equal`, and `complement` in student scope. Their implementations are in
`labkit/helpers.py`.

Run the dependency-free kit with the Python standard library:

```bash
python3 run_game.py solutions/majority_recover.py --trials 20
python3 -m unittest discover -s tests -v
```
