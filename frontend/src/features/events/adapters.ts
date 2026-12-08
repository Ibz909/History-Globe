import type { ApiEventDetail, ApiEventSummary } from '../../types/api';
import type { HistoricalEvent } from '../../types/event';

/** API summary → UI event (list, timeline, map). Detail-only fields are empty. */
export function fromSummary(e: ApiEventSummary): HistoricalEvent {
  return {
    id: e.id,
    wikidataId: e.id,
    title: e.title,
    wikidataDescription: null,
    category: e.category,
    start: e.start,
    end: e.end,
    dateDisputed: e.date_uncertain,
    locations: e.location ? [e.location] : [],
    locationNames: [],
    modernCountries: [],
    sourceUrl: `https://www.wikidata.org/wiki/${e.id}`,
    contentNotice: e.content_notice,
    status: e.status,
  };
}

/** API detail → UI event (panel). */
export function fromDetail(e: ApiEventDetail): HistoricalEvent {
  const wikidata = e.sources.find((s) => s.kind === 'wikidata');
  return {
    ...fromSummary(e),
    wikidataDescription: e.description,
    locations: e.locations,
    locationNames: e.location_names,
    modernCountries: e.countries.map((c) => c.name),
    historicalContext: e.historical_context.map((h) => h.label),
    sourceUrl: wikidata?.url ?? `https://www.wikidata.org/wiki/${e.id}`,
    wikipediaUrl: e.sources.find((s) => s.kind === 'wikipedia')?.url,
    participants: e.participants.map((p) => p.label),
    dateVariants: e.date_variants,
  };
}
