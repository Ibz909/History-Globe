import { BadgeCheck, ExternalLink, ShieldAlert } from 'lucide-react';
import type { Citation, Claim, DateCorrection, HistoricalEvent } from '../../types/event';
import { formatEventDate } from '../../utils/eventDates';

const link = 'text-focus underline decoration-focus/40 underline-offset-2 hover:decoration-focus';

const citationLabel = (c: Citation) => (c.locator ? `${c.title}, ${c.locator}` : c.title);

export function VerifiedBadge() {
  return (
    <p className="inline-flex items-center gap-1.5 rounded-sm border border-rule bg-paper-raised px-2 py-1 text-xs font-semibold whitespace-nowrap text-ink">
      <BadgeCheck aria-hidden className="size-3.5" />
      Verified by the editor
    </p>
  );
}

/** Who wrote the text and whether the editor has checked it. Always shown with written text. */
function reviewNote({ status, aiDrafted }: HistoricalEvent): string {
  if (status === 'verified') {
    return aiDrafted
      ? 'Drafted with AI from the numbered sources and checked by the editor.'
      : 'Written from the numbered sources and checked by the editor.';
  }
  const who = aiDrafted ? 'Drafted with AI' : 'Written';
  return status === 'disputed'
    ? `${who} from the numbered sources. The editor has marked this entry as disputed.`
    : `${who} from the numbered sources. Not yet checked by the editor.`;
}

function Cites({ cites, citations }: { cites: number[]; citations: Citation[] }) {
  return cites.map((n) => {
    const source = citations[n - 1];
    return (
      source && (
        <sup key={n} className="text-xs">
          <a
            href={source.url}
            target="_blank"
            rel="noopener"
            title={citationLabel(source)}
            aria-label={`Source ${n}: ${citationLabel(source)} (opens in a new tab)`}
            className={`${link} px-0.5`}
          >
            {n}
          </a>
        </sup>
      )
    );
  });
}

function Claims({ claims, citations }: { claims: Claim[]; citations: Citation[] }) {
  return (
    <p className="leading-relaxed text-ink">
      {claims.map((claim, i) => (
        <span key={i}>
          {i > 0 && ' '}
          {claim.text}
          <Cites cites={claim.cites} citations={citations} />
        </span>
      ))}
    </p>
  );
}

/** Why the date shown differs from Wikidata's, with its sources (numbered with the text's). */
export function DateCorrectionNote({
  correction,
  citations = [],
}: {
  correction: DateCorrection;
  citations?: Citation[];
}) {
  return (
    <>
      Wikidata gives {formatEventDate(correction.replacedStart, correction.replacedEnd)}.{' '}
      {correction.note}
      <Cites cites={correction.cites} citations={citations} />
    </>
  );
}

/** The written summary and significance with their citations; nothing when none is written. */
export function EventText({
  event,
  heading: Heading = 'h3',
}: {
  event: HistoricalEvent;
  heading?: 'h2' | 'h3';
}) {
  const { summary = [], significance = [], citations = [] } = event;
  if (summary.length === 0 && significance.length === 0 && !event.dateCorrection) return null;
  const size = Heading === 'h2' ? 'text-2xl' : 'text-lg';
  const Icon = event.status === 'verified' ? BadgeCheck : ShieldAlert;
  return (
    <>
      {summary.length > 0 && (
        <section className="space-y-2">
          <Heading className={size}>Summary</Heading>
          <Claims claims={summary} citations={citations} />
        </section>
      )}
      {significance.length > 0 && (
        <section className="space-y-2">
          <Heading className={size}>Why it matters</Heading>
          <Claims claims={significance} citations={citations} />
        </section>
      )}
      <section className="space-y-2 rounded-sm border border-rule bg-paper-sunken px-3 py-2.5 text-sm">
        <p className="flex gap-2 text-ink">
          <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
          {reviewNote(event)}
        </p>
        <ol
          aria-label="Sources for this text"
          className="list-decimal space-y-1 pl-6 text-ink-muted"
        >
          {citations.map((c, i) => (
            <li key={i}>
              <a href={c.url} target="_blank" rel="noopener" className={link}>
                {c.title}
                <ExternalLink aria-hidden className="ml-1 inline size-3.5" />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
              {c.locator && `, ${c.locator}`} — {c.licence}
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
