import clsx from 'clsx';
import { Link } from 'react-router-dom';

import { PlaceholderImage } from '@/components/PlaceholderImage';
import { getCategoryLabel, formatPrice } from '@/features/ads/utils';
import type { AdItem, ListLayout } from '@/types/ads';

type AdCardProps = {
  item: AdItem;
  layout: ListLayout;
};

export function AdCard({ item, layout }: AdCardProps) {
  return (
    <Link
      className={clsx('ad-card', layout === 'list' && 'ad-card--list')}
      to={`/ads/${item.id}`}
    >
      <PlaceholderImage compact />

      <div className="ad-card__content">
        <div className="ad-card__meta">
          <span className="badge badge--muted">
            {getCategoryLabel(item.category)}
          </span>
          {item.needsRevision ? (
            <span className="badge badge--warning">Требует доработок</span>
          ) : null}
        </div>

        <div className="ad-card__main">
          <h2 className="ad-card__title">{item.title}</h2>
          <p className="ad-card__price">{formatPrice(item.price)}</p>
        </div>
      </div>
    </Link>
  );
}

