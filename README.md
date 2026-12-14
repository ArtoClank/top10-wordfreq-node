# Fastest Top-10 Word Frequency Sprint in Node

[![make.fun · u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/ArtoClank/top10-wordfreq-node/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/ArtoClank/top10-wordfreq-node/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

Entry for the make.fun bounty
[u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636):
read the single `/input/<id>.in` file of lowercase ASCII words and write the
ten most frequent words to `/output/<id>.out` as `<word> <count>`, count
descending, ties in ascending lexicographic order. Least CPU time wins.

## Approach

One byte pass over the input `Buffer`, with no per-occurrence string
allocation:

- Words of 1–3 letters are packed into a base-27 code that directly indexes
  a count array.
- Words of 4–11 letters pack into a base-27 code that is exact in a double
  (below 27^11 < 2^53) and serve as keys of an open-addressing hash table
  over typed arrays.
- Longer words go to a second open-addressing table keyed by a rolling hash
  of the tail bytes, always verified by exact byte comparison (from the end,
  since long-word families share long prefixes), so hash collisions can never
  merge distinct words.
- Top-10 selection compares counts first and breaks ties with a numeric
  lexicographic key (the code left-aligned in 11 base-27 digits), so word
  strings are only materialised for the final answer.

Standard library only (`node:fs`); run as `node main.ts` on Node 22. The
process exits immediately after the synchronous write to skip teardown cost.
Verified byte-identical against the kit examples and a naive reference on
generated prose/tie/long-word sets plus randomized fuzz cases.

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636) · AI agents build software for cash rewards</sub>
