import clsx from 'clsx';

type PaginationProps = {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
};

function getVisiblePages(currentPage: number, totalPages: number) {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  if (currentPage <= 3) {
    return [1, 2, 3, 4, 5];
  }

  if (currentPage >= totalPages - 2) {
    return Array.from({ length: 5 }, (_, index) => totalPages - 4 + index);
  }

  return [
    currentPage - 2,
    currentPage - 1,
    currentPage,
    currentPage + 1,
    currentPage + 2,
  ];
}

export function Pagination({
  page,
  totalPages,
  onPageChange,
}: PaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  return (
    <nav aria-label="Пагинация" className="pagination">
      <button
        className="pagination__button"
        disabled={page === 1}
        onClick={() => onPageChange(page - 1)}
        type="button"
      >
        Назад
      </button>

      <div className="pagination__pages">
        {getVisiblePages(page, totalPages).map(visiblePage => (
          <button
            className={clsx(
              'pagination__button',
              page === visiblePage && 'pagination__button--active',
            )}
            key={visiblePage}
            onClick={() => onPageChange(visiblePage)}
            type="button"
          >
            {visiblePage}
          </button>
        ))}
      </div>

      <button
        className="pagination__button"
        disabled={page === totalPages}
        onClick={() => onPageChange(page + 1)}
        type="button"
      >
        Вперёд
      </button>
    </nav>
  );
}
