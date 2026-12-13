import type { ApiEventDetail, ApiEventSummary, ApiImage } from '../../types/api';
import type { EventImage, HistoricalEvent } from '../../types/event';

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
    image: e.images[0] ? fromApiImage(e.images[0], e.title) : null,
    dateVariants: e.date_variants,
    summary: e.summary,
    significance: e.significance,
    citations: e.citations,
    aiDrafted: e.ai_drafted,
    dateCorrection: e.date_correction && {
      note: e.date_correction.note,
      cites: e.date_correction.cites,
      replacedStart: e.date_correction.replaced_start,
      replacedEnd: e.date_correction.replaced_end,
    },
  };
}

/** API image → UI image with its credit; `fallbackAlt` when Commons has no description. */
export function fromApiImage(img: ApiImage, fallbackAlt: string): EventImage {
  return {
    src: img.thumb_url,
    width: img.width,
    height: img.height,
    alt: img.description || fallbackAlt,
    creator: img.creator,
    licence: img.licence,
    licenceUrl: img.licence_url,
    sourceUrl: img.page_url,
    publicDomain: img.public_domain,
    shareAlike: img.share_alike,
    restrictions: img.restrictions,
  };
}
