import { useTranslation } from 'react-i18next';
import { Button } from './Button';
import { Icon } from './Icon';

interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  disabled?: boolean;
}

export function Pagination({ page, totalPages, onPageChange, disabled = false }: PaginationProps) {
  const { t } = useTranslation();
  return <nav className="pagination" aria-label={t('common.pagination')}>
    <span aria-live="polite">{totalPages === 0 ? t("common.noPages") : t("common.pageValueOfTotalpages", { value: page + 1, totalPages: totalPages })}</span>
    <div className="pagination__actions">
      <Button variant="secondary" size="sm" disabled={disabled || page <= 0 || totalPages === 0}
        onClick={() => onPageChange(page - 1)} aria-label={t("common.previousPage")}><Icon name="chevron-left" /></Button>
      <Button variant="secondary" size="sm" disabled={disabled || page >= totalPages - 1}
        onClick={() => onPageChange(page + 1)} aria-label={t("common.nextPage")}><Icon name="chevron-right" /></Button>
    </div>
  </nav>;
}
