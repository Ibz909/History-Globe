import { ExternalLink, ImageOff } from 'lucide-react';
import type { EventImage } from '../../types/event';

const link = 'text-focus underline decoration-focus/40 underline-offset-2 hover:decoration-focus';

/**
 * An image with its credit (SPEC §8): creator, licence (linked), source on Wikimedia Commons, and a
 * share-alike notice for CC BY-SA. The thumbnail is Wikimedia's own (not copied).
 */
export function ImageFigure({ image }: { image: EventImage | null | undefined }) {
  if (!image) {
    return (
      <figure className="space-y-1.5">
        <div className="flex aspect-[16/9] items-center justify-center bg-paper-sunken text-ink-muted">
          <ImageOff aria-hidden className="size-6" />
          <span className="sr-only">No image</span>
        </div>
        <figcaption className="text-xs text-ink-muted">
          No openly licensed image is linked to this event yet.
        </figcaption>
      </figure>
    );
  }
  return (
    <figure className="space-y-1.5">
      <img
        src={image.src}
        alt={image.alt}
        width={image.width || undefined}
        height={image.height || undefined}
        loading="lazy"
        decoding="async"
        referrerPolicy="strict-origin-when-cross-origin"
        className="h-auto max-h-80 w-full bg-paper-sunken object-contain"
      />
      <figcaption className="text-xs leading-relaxed text-ink-muted">
        <span className="text-ink">{image.creator}</span>
        {' · '}
        {image.licenceUrl ? (
          <a href={image.licenceUrl} target="_blank" rel="noopener license" className={link}>
            {image.licence}
            <span className="sr-only"> (licence, opens in a new tab)</span>
          </a>
        ) : (
          image.licence
        )}
        {' · '}
        <a href={image.sourceUrl} target="_blank" rel="noopener" className={link}>
          Wikimedia Commons
          <ExternalLink aria-hidden className="ml-0.5 inline size-3" />
          <span className="sr-only"> (source, opens in a new tab)</span>
        </a>
        {image.shareAlike && (
          <span className="block">
            Shared under a share-alike licence: reuse must credit the creator and keep the same
            licence.
          </span>
        )}
        {image.restrictions && <span className="block">Restrictions: {image.restrictions}</span>}
      </figcaption>
    </figure>
  );
}
