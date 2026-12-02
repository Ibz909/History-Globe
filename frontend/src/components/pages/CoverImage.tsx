import type { ApiImage } from '../../types/api';

const link = 'underline decoration-ink-faint underline-offset-2 hover:text-ink';

/** A small cover image with its credit always visible (CC BY / BY-SA need attribution). */
export function CoverImage({ image, alt }: { image: ApiImage; alt: string }) {
  return (
    <figure className="space-y-1">
      <img
        src={image.thumb_url}
        alt={alt}
        width={image.width || undefined}
        height={image.height || undefined}
        loading="lazy"
        decoding="async"
        referrerPolicy="strict-origin-when-cross-origin"
        className="aspect-[3/2] w-full bg-paper-sunken object-cover"
      />
      <figcaption className="text-[0.7rem] leading-snug text-ink-muted">
        {image.creator} ·{' '}
        {image.licence_url ? (
          <a href={image.licence_url} target="_blank" rel="noopener license" className={link}>
            {image.licence}
          </a>
        ) : (
          image.licence
        )}{' '}
        ·{' '}
        <a href={image.page_url} target="_blank" rel="noopener" className={link}>
          Wikimedia Commons
        </a>
      </figcaption>
    </figure>
  );
}
