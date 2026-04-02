export type DiffSegment = {
  value: string;
  kind: 'unchanged' | 'added' | 'removed';
};

function tokenize(value: string) {
  return value.match(/\S+|\s+/g) ?? [];
}

function pushSegment(
  target: DiffSegment[],
  nextSegment: DiffSegment | undefined,
) {
  if (!nextSegment || !nextSegment.value) {
    return;
  }

  const previousSegment = target.at(-1);

  if (previousSegment?.kind === nextSegment.kind) {
    previousSegment.value += nextSegment.value;
    return;
  }

  target.push({ ...nextSegment });
}

export function buildDescriptionDiff(beforeText: string, afterText: string) {
  const beforeTokens = tokenize(beforeText);
  const afterTokens = tokenize(afterText);

  const matrix = Array.from({ length: beforeTokens.length + 1 }, () =>
    Array.from<number>({ length: afterTokens.length + 1 }).fill(0),
  );

  for (let beforeIndex = beforeTokens.length - 1; beforeIndex >= 0; beforeIndex -= 1) {
    for (let afterIndex = afterTokens.length - 1; afterIndex >= 0; afterIndex -= 1) {
      matrix[beforeIndex][afterIndex] =
        beforeTokens[beforeIndex] === afterTokens[afterIndex]
          ? matrix[beforeIndex + 1][afterIndex + 1] + 1
          : Math.max(
              matrix[beforeIndex + 1][afterIndex],
              matrix[beforeIndex][afterIndex + 1],
            );
    }
  }

  const before: DiffSegment[] = [];
  const after: DiffSegment[] = [];

  let beforeIndex = 0;
  let afterIndex = 0;

  while (beforeIndex < beforeTokens.length && afterIndex < afterTokens.length) {
    if (beforeTokens[beforeIndex] === afterTokens[afterIndex]) {
      const segment = { kind: 'unchanged' as const, value: beforeTokens[beforeIndex] };
      pushSegment(before, segment);
      pushSegment(after, segment);
      beforeIndex += 1;
      afterIndex += 1;
      continue;
    }

    if (matrix[beforeIndex + 1][afterIndex] >= matrix[beforeIndex][afterIndex + 1]) {
      pushSegment(before, {
        kind: 'removed',
        value: beforeTokens[beforeIndex],
      });
      beforeIndex += 1;
      continue;
    }

    pushSegment(after, {
      kind: 'added',
      value: afterTokens[afterIndex],
    });
    afterIndex += 1;
  }

  while (beforeIndex < beforeTokens.length) {
    pushSegment(before, {
      kind: 'removed',
      value: beforeTokens[beforeIndex],
    });
    beforeIndex += 1;
  }

  while (afterIndex < afterTokens.length) {
    pushSegment(after, {
      kind: 'added',
      value: afterTokens[afterIndex],
    });
    afterIndex += 1;
  }

  return { before, after };
}

