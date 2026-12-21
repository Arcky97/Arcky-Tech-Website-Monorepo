export function getItemFlags(
  configuredFlags: string[],
  types: string[]
): string[] {
  const flings = Array.from(
    { length: 20 },
    (_, i) => `Fling_${(i + 1) * 5}`
  );

  const naturalGifts = types.flatMap(type =>
    Array.from(
      { length: 20 },
      (_, i) => `NaturalGift_${type}_${(i + 1) * 5}`
    )
  );

  return [
    ...configuredFlags.filter(
      flag =>
        flag !== "Fling" &&
        flag !== "NaturalGift"
    ),
    ...flings,
    ...naturalGifts
  ];
}