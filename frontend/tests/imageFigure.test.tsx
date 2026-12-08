import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ImageFigure } from '../src/components/explorer/ImageFigure';
import type { EventImage } from '../src/types/event';

afterEach(cleanup);

const image: EventImage = {
  src: 'https://upload.wikimedia.org/x/960px-X.jpg',
  width: 960,
  height: 640,
  alt: 'A painting of the battle',
  creator: 'Ann Example',
  licence: 'CC BY-SA 4.0',
  licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
  sourceUrl: 'https://commons.wikimedia.org/wiki/File:X.jpg',
  publicDomain: false,
  shareAlike: true,
  restrictions: '',
};

describe('ImageFigure', () => {
  it('always credits creator, licence and source', () => {
    render(<ImageFigure image={image} />);
    expect(screen.getByRole('img', { name: 'A painting of the battle' })).toBeInTheDocument();
    expect(screen.getByText('Ann Example')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /CC BY-SA 4.0/ })).toHaveAttribute(
      'href',
      image.licenceUrl,
    );
    expect(screen.getByRole('link', { name: /Wikimedia Commons/ })).toHaveAttribute(
      'href',
      image.sourceUrl,
    );
    expect(screen.getByText(/share-alike licence/)).toBeInTheDocument();
  });

  it('omits the share-alike note for public-domain images and shows restrictions', () => {
    render(
      <ImageFigure
        image={{
          ...image,
          licence: 'Public domain',
          licenceUrl: null,
          publicDomain: true,
          shareAlike: false,
          restrictions: 'Trademarked',
        }}
      />,
    );
    expect(screen.queryByText(/share-alike/)).not.toBeInTheDocument();
    expect(screen.getByText('Restrictions: Trademarked')).toBeInTheDocument();
  });

  it('says plainly when there is no image', () => {
    render(<ImageFigure image={null} />);
    expect(screen.getByText(/No openly licensed image/)).toBeInTheDocument();
  });
});
