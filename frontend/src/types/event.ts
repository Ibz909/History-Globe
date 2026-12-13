/** Date as stored internally: astronomical year (1 BCE = 0) + optional month/day. */
export type DatePrecision =
  | 'hundred-thousand-years'
  | 'ten-thousand-years'
  | 'millennium'
  | 'century'
  | 'decade'
  | 'year'
  | 'month'
  | 'day';
export type CalendarModel = 'gregorian' | 'julian' | 'unknown';

export interface HistoricalDate {
  year: number;
  month: number | null;
  day: number | null;
  precision: DatePrecision;
  calendar: CalendarModel;
  /** circa (Wikidata qualifier) or inherently approximate (precision coarser than millennia) */
  approximate?: boolean;
}

export type CategoryId =
  | 'wars'
  | 'politics'
  | 'empires'
  | 'science'
  | 'inventions'
  | 'exploration'
  | 'art'
  | 'religion'
  | 'disasters'
  | 'economy'
  | 'social'
  | 'space';

export interface EventLocation {
  lng: number;
  lat: number;
}

/** One written sentence; `cites` are 1-based numbers into the event's citations. */
export interface Claim {
  text: string;
  cites: number[];
}

export interface Citation {
  title: string;
  url: string;
  licence: string;
  /** Where to look in the source, e.g. "3.83". */
  locator: string | null;
}

/** The editor's reason for a date that differs from Wikidata's; `cites` as in Claim. */
export interface DateCorrection {
  note: string;
  cites: number[];
  replacedStart: HistoricalDate;
  replacedEnd: HistoricalDate | null;
}

/** The SPEC §6 event fields the UI uses (adapted from API records in features/events/adapters). */
export interface HistoricalEvent {
  id: string;
  wikidataId: string;
  title: string;
  wikidataDescription: string | null;
  category: CategoryId;
  start: HistoricalDate;
  end: HistoricalDate | null;
  dateDisputed: boolean;
  locations: EventLocation[];
  locationNames: string[];
  modernCountries: string[];
  sourceUrl: string;
  /** Present for API data (Phase 5+). */
  contentNotice?: boolean;
  status?: string;
  historicalContext?: string[];
  wikipediaUrl?: string;
  participants?: string[];
  /** Other dates on record when sources disagree (dateDisputed). */
  dateVariants?: HistoricalDate[];
  /** Written text from data/reviews/events.toml; empty or absent when nothing is written. */
  summary?: Claim[];
  significance?: Claim[];
  citations?: Citation[];
  aiDrafted?: boolean;
  /** Set when the editor changed the date (data/reviews/events.toml). */
  dateCorrection?: DateCorrection | null;
  /** Licensed Wikimedia Commons image with its credit (Phase 8a). */
  image?: EventImage | null;
}

export interface EventImage {
  src: string;
  width: number;
  height: number;
  alt: string;
  creator: string;
  licence: string;
  licenceUrl: string | null;
  sourceUrl: string;
  publicDomain: boolean;
  shareAlike: boolean;
  restrictions: string;
}
