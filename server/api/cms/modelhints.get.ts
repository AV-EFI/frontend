// Imported, not read from disk: the production image contains only the build output.
import entities from '~/assets/data/entities.json';

interface Entity {
  explorerPath?: string;
  label?: string;
  description?: string;
  docsUrl?: string;
}

export default defineEventHandler(() => {
  // reduce to path → { label?, description?, docsUrl? }
  const map: Record<string, { label?: string; description?: string; docsUrl?: string }> = {};
  for (const e of entities as Entity[]) {
    const p = e.explorerPath;
    if (!p) continue;
    if (!map[p]) map[p] = {};
    if (e.label && !map[p].label) map[p].label = e.label;
    if (e.description && !map[p].description) map[p].description = e.description;
    if (e.docsUrl && !map[p].docsUrl) map[p].docsUrl = e.docsUrl;
  }
  return map;
});
