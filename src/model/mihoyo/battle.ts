export function battlePeriod<T>(records: T[] | undefined, previous: boolean) {
  return records?.[previous ? 1 : 0];
}

export function abyssFloor(text: string) {
  const floor = text.match(/(9|1[012]|九|十[一二]?)层$/)?.[1];

  return floor ? Number(floor) || 9 + ['九', '十', '十一', '十二'].indexOf(floor) : undefined;
}

export function battleQuery(text: string) {
  const previous = /上期|往期/.test(text);
  const mode = /单人|单挑/.test(text) ? 'single' : /组队|多人|合作/.test(text) ? 'mp' : 'best';

  return { previous, mode } as const;
}
