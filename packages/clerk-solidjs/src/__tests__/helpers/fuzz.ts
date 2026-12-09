/** Deterministic fuzzing helpers shared by the `*.fuzz.test.*` files. */

/** Mulberry32: a seeded PRNG, so every run fuzzes the same inputs. */
export const mulberry32 = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export type Rng = ReturnType<typeof mulberry32>;
export const int = (rng: Rng, max: number) => Math.floor(rng() * max);
export const pick = <T>(rng: Rng, items: readonly T[]): T =>
  items[int(rng, items.length)]!;
export const ALNUM =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
export const word = (
  rng: Rng,
  min: number,
  max: number,
  alphabet: string | string[] = ALNUM
) =>
  Array.from(
    { length: min + int(rng, max - min + 1) },
    () => alphabet[int(rng, alphabet.length)]
  ).join('');
/** Code points (not UTF-16 units) that tend to break parsers. */
export const NOISE = Array.from(
  `${ALNUM}-_.~!*'()=;,:/?#[]@$&+% "\\\u00e9\u2603\u{1f511}`
);
