/** Response shapes of the TimeByGlobe API (/api/v1; see backend/app/schemas.py). */
import type { CalendarModel, CategoryId, Citation, Claim, DatePrecision } from './event';

export interface ApiDate {
  year: number; // astronomical
  month: number | null;
  day: number | null;
  precision: DatePrecision;
  calendar: CalendarModel;
  approximate: boolean;
}

export interface ApiPoint {
  lng: number;
  lat: number;
}

export interface ApiLinked {
  qid: string;
  label: string;
}

export interface ApiEventSummary {
  id: string;
  title: string;
  category: CategoryId;
  start: ApiDate;
  end: ApiDate | null;
  date_uncertain: boolean;
  continent: string | null;
  period: string;
  location: ApiPoint | null;
  content_notice: boolean;
  status: string;
}

export interface ApiImage {
  file: string;
  page_url: string;
  thumb_url: string;
  width: number;
  height: number;
  creator: string;
  credit: string;
  licence: string;
  licence_url: string | null;
  public_domain: boolean;
  share_alike: boolean;
  restrictions: string;
  description: string;
}

export interface ApiEventDetail extends ApiEventSummary {
  wikidata_id: string;
  alt_names: string[];
  description: string | null;
  summary: Claim[];
  significance: Claim[];
  citations: Citation[];
  ai_drafted: boolean;
  date_correction: {
    note: string;
    cites: number[];
    replaced_start: ApiDate;
    replaced_end: ApiDate | null;
  } | null;
  date_property: string;
  date_variants: ApiDate[];
  locations: ApiPoint[];
  location_names: string[];
  countries: { id: string; name: string }[];
  historical_context: ApiLinked[];
  participants: ApiLinked[];
  sources: { kind: string; url: string; licence: string; use: string; retrieved: string | null }[];
  images: ApiImage[];
  licence: string;
  retrieved: string;
}

export interface ApiPage<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

export interface ApiMetadata {
  events: number;
  countries: number;
  visible_statuses: string[];
  seed_generated: string | null;
  last_import: string | null;
}

export interface ApiErrorBody {
  error: { code: string; message: string; details: unknown };
}

export interface ApiRelated {
  relation: 'part_of' | 'follows' | 'followed_by' | 'has_part';
  event: ApiEventSummary;
}

export interface ApiCountrySummary {
  id: string;
  name: string;
  continent: string;
  subregion: string;
  event_count: number;
}

export interface ApiSearchResults {
  query: string;
  countries: ApiCountrySummary[];
  events: ApiEventSummary[];
}

export interface ApiCollectionSummary {
  slug: string;
  title: string;
  subtitle: string;
  status: string;
  has_intro: boolean;
  event_count: number;
  start_year: number | null;
  end_year: number | null;
  image: ApiImage | null;
}

export interface ApiCollectionDetail extends ApiCollectionSummary {
  intro: string;
  /** Journey order. */
  events: ApiEventSummary[];
}

export interface ApiCredit {
  event_id: string;
  event_title: string;
  image: ApiImage;
}
