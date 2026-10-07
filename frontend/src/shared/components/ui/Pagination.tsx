import { Button } from './Button';
import { Icon } from './Icon';

interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  disabled?: boolean;
}

export function Pagination({ page, totalPages, onPageChange, disabled = false }: PaginationProps) {
  return <nav className="pagination" aria-label="Pagination">
    <span aria-live="polite">{totalPages === 0 ? 'No pages' : `Page ${page + 1} of ${totalPages}`}</span>
    <div className="pagination__actions">
      <Button variant="secondary" size="sm" disabled={disabled || page <= 0 || totalPages === 0}
        onClick={() => onPageChange(page - 1)} aria-label="Previous page"><Icon name="chevron-left" /></Button>
      <Button variant="secondary" size="sm" disabled={disabled || page >= totalPages - 1}
        onClick={() => onPageChange(page + 1)} aria-label="Next page"><Icon name="chevron-right" /></Button>
    </div>
  </nav>;
}
