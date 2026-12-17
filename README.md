# Fastest Top-10 Word Frequency Sprint in Node

`main.ts` reads the one `.in` file in the input directory
(`MAKEFUN_INPUT_DIR`, default `/input`), counts its lowercase words,
and writes the ten most frequent to the matching `.out` file in the
output directory (`MAKEFUN_OUTPUT_DIR`, default `/output`): highest
count first, ties in ascending byte order, one `word count` per line.

Counting runs over the raw bytes in a small open-addressing hash table.
Words of at most ten letters are packed exactly into a base-27 number,
so repeats are recognised without allocating a string; longer words
are compared byte for byte. Only words whose count can reach the top
ten are ever turned into strings.

Run it with Node 22 or later: `node main.ts`.
