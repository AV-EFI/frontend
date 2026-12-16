# Facetten-Zustand: Bestandsaufnahme (#246)

Stand: 2026-12-16. Die URL ist die gespeicherte Form der angewendeten Filter.

## Lesen

| Datei | Liest | Zugriff | Tests (`tests/unit/`) |
| --- | --- | --- | --- |
| `utils/search/appliedFacets.ts` | Listen-Facetten, „Facette gefiltert“ | gemeinsame reine Funktionen | über die Aufrufer |
| `composables/useAppliedFacets.ts` | angewendete Facetten der aktuellen Route | gemeinsames Composable | über die Aufrufer |
| `components/search/PanelRefinementListComp.vue` | Punkt im Panel-Kopf | `useAppliedFacets().isRefined` | keine gezielten |
| `components/search/InstantSearchTemplateAVefi.vue` | Liste für die Ergebnisansichten | `useAppliedFacets().appliedFacets` | `components/instant-search-template.spec.ts` |
| `components/search/InstantSearchTemplateAVefi.vue` | Produktionsjahr-Chip | eigene Abfrage von `route.query` | `components/instant-search-template.spec.ts` |
| `components/search/SearchHitsComp.vue` | Schlüssel für das Neuzeichnen der Ansichten | eigene Abfrage von `route.query` | `components/search-hits-compact-refinements.spec.ts` |
| `composables/useSearchFacetToggle.ts` | Zustand der klickbaren Werte | gemeinsame Funktionen, live aus `window.location` | `composables/use-search-facet-toggle.spec.ts` |
| `components/input/VueSlider.vue` | angewendeter Jahresbereich | eigener Zustand aus `route.query` | `components/vue-slider-lazy.spec.ts` |

## Schreiben

| Datei | Schreibt | Weg |
| --- | --- | --- |
| `utils/search/searchStateMapping.ts` | UI-State von InstantSearch in die URL und zurück | Router von InstantSearch |
| `components/search/PanelRefinementListComp.vue` | Listen-Facetten | `refine` von InstantSearch |
| `composables/useSearchFacetToggle.ts` | Facetten aus den Ergebnissen | `setUiState`, sonst Seitenaufruf |
| `components/input/VueSlider.vue` | Produktionsjahr | `router.replace` |
| `components/search/InstantSearchTemplateAVefi.vue` | Entfernen von Jahr und allen Filtern | `router.replace`, verstecktes `ais-clear-refinements` |

## Offen

- Schreibzugriff hinter dasselbe Modul verschieben (Vorschlag Schritt 3).
- `searchRefinementCoordinator` sendet `avefi:search-refinement-action`; im Anwendungscode hört niemand darauf.
- Bei einer Suche gehen kurz nacheinander zwei Anfragen an das Backend. Ursache nicht untersucht.
