import { useDeferredValue, useEffect, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';

import { AppShell } from '@/components/AppShell';
import { StatusState } from '@/components/StatusState';
import { CATEGORY_OPTIONS, DEFAULT_FILTERS, LAYOUT_OPTIONS, SORT_OPTIONS } from '@/features/ads/constants';
import { AdCard } from '@/features/ads/components/AdCard';
import { Pagination } from '@/features/ads/components/Pagination';
import { getCatalog } from '@/features/ads/services/api';
import { applyFilters, paginateItems } from '@/features/ads/utils';
import type { AdsFilters, ItemCategory, ListLayout, SortOption } from '@/types/ads';

function parseFilters(searchParams: URLSearchParams): AdsFilters {
  const categories = searchParams
    .get('categories')
    ?.split(',')
    .map(value => value.trim())
    .filter(Boolean) as ItemCategory[] | undefined;

  const sort = searchParams.get('sort') as SortOption | null;
  const layout = searchParams.get('layout') as ListLayout | null;
  const page = Number(searchParams.get('page') ?? DEFAULT_FILTERS.page);

  return {
    ...DEFAULT_FILTERS,
    search: searchParams.get('q') ?? DEFAULT_FILTERS.search,
    categories: categories ?? DEFAULT_FILTERS.categories,
    needsRevisionOnly: searchParams.get('needsRevision') === '1',
    sort:
      SORT_OPTIONS.some(option => option.value === sort) && sort
        ? sort
        : DEFAULT_FILTERS.sort,
    layout:
      LAYOUT_OPTIONS.some(option => option.value === layout) && layout
        ? layout
        : DEFAULT_FILTERS.layout,
    page: Number.isFinite(page) && page > 0 ? page : DEFAULT_FILTERS.page,
  };
}

export function AdsListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const filters = parseFilters(searchParams);
  const deferredSearch = useDeferredValue(filters.search);

  const catalogQuery = useQuery({
    queryKey: ['catalog'],
    queryFn: ({ signal }) => getCatalog(signal),
  });

  const filteredItems = useMemo(
    () =>
      applyFilters(catalogQuery.data ?? [], {
        ...filters,
        search: deferredSearch,
      }),
    [catalogQuery.data, deferredSearch, filters],
  );

  const totalPages = Math.max(
    1,
    Math.ceil(filteredItems.length / filters.pageSize),
  );

  useEffect(() => {
    if (filters.page > totalPages) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.set('page', String(totalPages));
      setSearchParams(nextParams, { replace: true });
    }
  }, [filters.page, searchParams, setSearchParams, totalPages]);

  useEffect(() => {
    return () => {
      void queryClient.cancelQueries({ queryKey: ['catalog'] });
    };
  }, [queryClient]);

  const visibleItems = paginateItems(filteredItems, filters.page, filters.pageSize);

  function updateFilters(nextValues: Partial<AdsFilters>) {
    const nextFilters = {
      ...filters,
      ...nextValues,
    };
    const nextParams = new URLSearchParams();

    if (nextFilters.search.trim()) {
      nextParams.set('q', nextFilters.search.trim());
    }

    if (nextFilters.categories.length > 0) {
      nextParams.set('categories', nextFilters.categories.join(','));
    }

    if (nextFilters.needsRevisionOnly) {
      nextParams.set('needsRevision', '1');
    }

    if (nextFilters.sort !== DEFAULT_FILTERS.sort) {
      nextParams.set('sort', nextFilters.sort);
    }

    if (nextFilters.layout !== DEFAULT_FILTERS.layout) {
      nextParams.set('layout', nextFilters.layout);
    }

    if (nextFilters.page !== DEFAULT_FILTERS.page) {
      nextParams.set('page', String(nextFilters.page));
    }

    setSearchParams(nextParams, { replace: true });
  }

  const actions = (
    <div className="toolbar">
      <label className="search-field" htmlFor="search-input">
        <span className="search-field__label">Поиск</span>
        <input
          id="search-input"
          onChange={event =>
            updateFilters({ page: 1, search: event.target.value })
          }
          placeholder="Найти объявление..."
          type="search"
          value={filters.search}
        />
      </label>

      <label className="toolbar__select">
        <span>Сортировка</span>
        <select
          onChange={event =>
            updateFilters({
              page: 1,
              sort: event.target.value as SortOption,
            })
          }
          value={filters.sort}
        >
          {SORT_OPTIONS.map(option => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <div className="layout-toggle" role="group" aria-label="Выбор вида списка">
        {LAYOUT_OPTIONS.map(option => (
          <button
            className={
              option.value === filters.layout
                ? 'layout-toggle__button layout-toggle__button--active'
                : 'layout-toggle__button'
            }
            key={option.value}
            onClick={() =>
              updateFilters({ layout: option.value, page: filters.page })
            }
            type="button"
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <AppShell
      actions={actions}
      subtitle={`${catalogQuery.data?.length ?? 0} объявлений всего`}
      title="Мои объявления"
    >
      <div className="catalog-layout">
        <aside className="filters-card">
          <div className="filters-card__header">
            <h2>Фильтры</h2>
            <p>{filteredItems.length} результатов</p>
          </div>

          <fieldset className="filters-group">
            <legend>Категории</legend>
            {CATEGORY_OPTIONS.map(option => {
              const checked = filters.categories.includes(option.value);

              return (
                <label className="checkbox-field" key={option.value}>
                  <input
                    checked={checked}
                    onChange={() => {
                      const categories = checked
                        ? filters.categories.filter(
                            category => category !== option.value,
                          )
                        : [...filters.categories, option.value];

                      updateFilters({ categories, page: 1 });
                    }}
                    type="checkbox"
                  />
                  <span>{option.label}</span>
                </label>
              );
            })}
          </fieldset>

          <label className="switch-field">
            <span>Только требующие доработок</span>
            <input
              checked={filters.needsRevisionOnly}
              onChange={event =>
                updateFilters({
                  needsRevisionOnly: event.target.checked,
                  page: 1,
                })
              }
              type="checkbox"
            />
          </label>

          <button
            className="button button--ghost"
            onClick={() => updateFilters(DEFAULT_FILTERS)}
            type="button"
          >
            Сбросить фильтры
          </button>
        </aside>

        <section className="catalog-main">
          {catalogQuery.isLoading ? (
            <StatusState
              description="Подтягиваю карточки продавца из серверного API."
              title="Загружаю объявления"
            />
          ) : null}

          {catalogQuery.isError ? (
            <StatusState
              action={
                <button
                  className="button"
                  onClick={() => {
                    void catalogQuery.refetch();
                  }}
                  type="button"
                >
                  Повторить
                </button>
              }
              description={
                catalogQuery.error instanceof Error
                  ? catalogQuery.error.message
                  : 'Не удалось загрузить список объявлений.'
              }
              title="Ошибка загрузки"
            />
          ) : null}

          {!catalogQuery.isLoading &&
          !catalogQuery.isError &&
          visibleItems.length === 0 ? (
            <StatusState
              description="Попробуй изменить строку поиска или сбросить фильтры."
              title="Ничего не найдено"
            />
          ) : null}

          {!catalogQuery.isLoading &&
          !catalogQuery.isError &&
          visibleItems.length > 0 ? (
            <>
              <div
                className={
                  filters.layout === 'grid'
                    ? 'catalog-grid'
                    : 'catalog-grid catalog-grid--list'
                }
              >
                {visibleItems.map(item => (
                  <AdCard item={item} key={item.id} layout={filters.layout} />
                ))}
              </div>

              <Pagination
                onPageChange={page => updateFilters({ page })}
                page={filters.page}
                totalPages={totalPages}
              />
            </>
          ) : null}
        </section>
      </div>
    </AppShell>
  );
}
