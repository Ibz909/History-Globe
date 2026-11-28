import data from './designEvents.json';
import type { HistoricalEvent } from '../types/event';

/**
 * Phase 2 DESIGN FIXTURE (data-pipeline/fixtures/design_fixture.py).
 * Facts from Wikidata (CC0); categories are an editorial fixture classification;
 * summaries/significance are intentionally absent and shown as placeholders.
 */
export const FIXTURE_RETRIEVED: string = data.retrieved;
export const fixtureEvents = data.events as HistoricalEvent[];

export function findFixtureEvent(id: string | null): HistoricalEvent | null {
  return (id && fixtureEvents.find((e) => e.id === id)) || null;
}
