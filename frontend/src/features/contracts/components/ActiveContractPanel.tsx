import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router-dom';
import { useActiveContract } from '../api/useContractQueries';
import { paths } from '../../../app/router/paths';
import { Card } from '../../../shared/components/ui/Card';
import { TextField } from '../../../shared/components/ui/FormField';
import { QueryFeedback } from '../../../shared/components/ui/QueryFeedback';
import { displayValue } from '../../../shared/i18n/messages';
import type { Employee } from '../../employees/model/employees';
import { z } from 'zod';

export function ActiveContractPanel({ employee }: { employee: Employee }) {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const date = params.get('contractDate') ?? new Date().toISOString().slice(0, 10);
  const query = useActiveContract(employee, date);
  return <Card className="resource-section"><h2>{t('contracts.activeTitle')}</h2><p className="resource-description">{t('contracts.activeDescription')}</p>
    <div className="resource-inline-form"><TextField label={t('contracts.activeDate')} type="date" value={date} required onChange={event => {
      const next = new URLSearchParams(params); next.set('contractDate', event.target.value); setParams(next, { replace: true });
    }} /></div>
    {!z.iso.date().safeParse(date).success ? <p>{t('contracts.selectDate')}</p>
      : query.isError ? <QueryFeedback error={query.error} retry={() => { void query.refetch(); }} />
        : query.isPending ? <p role="status">{t('common.loadingRecords')}</p>
          : query.data ? <><Link className="resource-link" to={paths.contractDetail(query.data.id!)}>{displayValue(query.data.contractType, 'contractType')}</Link>
            <p className="resource-description">{t('contracts.activeSummary', { from: query.data.validFrom, to: query.data.validTo, days: query.data.weeklyDays, hours: query.data.weeklyHours })}</p></>
            : <p>{t('contracts.noActive')}</p>}
  </Card>;
}
