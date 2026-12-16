import { toCsvCell } from '~/utils/csv';

export type NormdataCsvRow = {
  value: string;
  normdataRefs: Array<{ id?: string; category?: string }>;
  provider?: string | null;
  docCount: number;
};

/** One line per normdata reference; values without one get a single line with empty reference columns. */
export function buildNormdataCsv(rows: NormdataCsvRow[]): string {
  const lines = [['value', 'normdata_id', 'normdata_category', 'provider', 'docCount'].join(';')];

  for (const row of rows) {
    const references = row.normdataRefs.length ? row.normdataRefs : [{ id: '', category: '' }];
    for (const reference of references) {
      lines.push(
        [row.value, reference.id, reference.category, row.provider || '', String(row.docCount)]
          .map(toCsvCell)
          .join(';'),
      );
    }
  }

  return lines.join('\r\n');
}
