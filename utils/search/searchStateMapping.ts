/**
 * Translates between the InstantSearch UI state and the search URL.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */

export function createSearchStateMapping(indexName: string) {
  return {
    stateToRoute(uiState: any) {
      try {
        const indexUiState = uiState[indexName] || {};
        const route: any = {};

        if (indexUiState.query) {
          route.query = indexUiState.query;
        }

        if (indexUiState.refinementList) {
          Object.entries(indexUiState.refinementList).forEach(([key, value]) => {
            if (Array.isArray(value)) {
              route[key] = value;
            } else if (value !== undefined && value !== null) {
              route[key] = [value];
              console.warn(`[stateToRoute] Facet "${key}" was not an array. Value was wrapped in array.`);
            }
          });
        }

        if (indexUiState.numericRefinements) {
          Object.entries(indexUiState.numericRefinements).forEach(([attr, ops]) => {
            Object.entries(ops as Record<string, any>).forEach(([op, val]) => {
              const normalized = Array.isArray(val) ? val[0] : val;

              if (normalized !== undefined && normalized !== null && normalized !== '') {
                route[`numericRefinement[${attr}][${op}]`] = normalized;
              }
            });
          });
        }

        if (indexUiState.range?.production_in_year) {
          const rawRange = String(indexUiState.range.production_in_year);
          const [from, to] = rawRange.split(':');

          if (from !== undefined && from !== '') {
            route['numericRefinement[production_in_year][>=]'] = from;
          }

          if (to !== undefined && to !== '') {
            route['numericRefinement[production_in_year][<=]'] = to;
          }
        }

        if (indexUiState.range) {
          Object.keys(indexUiState.range).forEach(key => {
            route[`range_${key}`] = indexUiState.range[key];
          });
        }

        if (indexUiState.page && indexUiState.page > 1) {
          route.page = indexUiState.page;
        }

        return route;
      } catch (error) {
        console.error('Error in stateToRoute:', error);
        return {};
      }
    },

    routeToState(routeState: Record<string, any> = {}) {
      try {
        const uiState: any = {};
        const rawQuery = Array.isArray(routeState?.query) ? routeState.query[0] : routeState?.query;
        const normalizedQuery = rawQuery === undefined || rawQuery === null ? '' : String(rawQuery).trim();

        uiState[indexName] = {};

        if (normalizedQuery) {
          uiState[indexName].query = normalizedQuery;
        }

        const refinementList: any = {};
        Object.keys(routeState || {}).forEach(key => {
          if (
            key !== 'query' &&
                    key !== 'numericRefinement' &&
                    !key.startsWith('numericRefinement[') &&
                    key !== 'page' &&
                    !key.startsWith('range_')

          ) {
            const indexedFacetMatch = key.match(/^(.+)\[\d+\]$/);
            const refinementKey = indexedFacetMatch?.[1] ?? key;
            const value = routeState[key];
            const currentValues = refinementList[refinementKey] || [];

            if (Array.isArray(value)) {
              refinementList[refinementKey] = [...currentValues, ...value];
            } else if (value !== undefined && value !== null) {
              refinementList[refinementKey] = [...currentValues, value];
              if (!indexedFacetMatch) {
                console.warn(`[routeToState] Facet "${key}" was not an array. Value was wrapped in array.`);
              }
            }
          }
        });

        if (Object.keys(refinementList).length > 0) {
          uiState[indexName].refinementList = refinementList;
        }

        const numericRefinements: any = {};

        // Preferred nested object form
        if (routeState.numericRefinement && typeof routeState.numericRefinement === 'object') {
          Object.entries(routeState.numericRefinement).forEach(([attr, ops]) => {
            if (typeof ops === 'object' && ops !== null) {
              Object.entries(ops as Record<string, any>).forEach(([op, val]) => {
                if (!numericRefinements[attr]) numericRefinements[attr] = {};
                numericRefinements[attr][op] = Array.isArray(val) ? val : [val];
              });
            }
          });
        }

        // Fallback: flat bracket keys
        Object.keys(routeState || {}).forEach((key) => {
          const flatMatch = key.match(/^numericRefinement\[([^\]]+)\]\[([^\]]+)\]$/);

          if (flatMatch) {
            const attr = flatMatch[1];
            const op = flatMatch[2];
            if (!attr || !op) return;

            const value = routeState[key];

            if (!numericRefinements[attr]) numericRefinements[attr] = {};
            numericRefinements[attr][op] = Array.isArray(value) ? value : [value];
          }
        });

        // Also handle index-prefixed keys if needed
        Object.keys(routeState || {}).forEach(key => {
          const indexPrefixMatch = key.match(
            new RegExp(`^${indexName}\\[numericRefinement\\]\\[([^\\]]+)\\]\\[([^\\]]+)\\]$`)
          );

          if (indexPrefixMatch) {
            const attr = indexPrefixMatch[1];
            const op = indexPrefixMatch[2];
            if (!attr || !op) return;

            const value = routeState[key];

            if (!numericRefinements[attr]) numericRefinements[attr] = {};
            numericRefinements[attr][op] = Array.isArray(value) ? value : [value];
          }
        });

        if (Object.keys(numericRefinements).length > 0) {
          uiState[indexName].numericRefinements = numericRefinements;
        }

        const range: any = {};
        Object.keys(routeState || {}).forEach(key => {
          if (key.startsWith('range_')) {
            const rangeKey = key.replace('range_', '');
            range[rangeKey] = routeState[key];
          }
        });

        if (Object.keys(range).length > 0) {
          uiState[indexName].range = range;
        }

        if (routeState?.page) {
          uiState[indexName].page = Number(routeState.page);
        }

        return uiState;
      } catch (error) {
        console.error('Error in routeToState:', error);
        return { [indexName]: { query: '' } };
      }
    }
  };
}
