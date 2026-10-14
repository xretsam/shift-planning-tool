import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '../../../app/session/useCurrentUser';
import { Card } from '../../../shared/components/ui/Card';
import { Button } from '../../../shared/components/ui/Button';
import { Badge } from '../../../shared/components/ui/Badge';
import { Alert } from '../../../shared/components/ui/Alert';
import { displayValue, errorMessage } from '../../../shared/i18n/messages';
import { useMarkNotificationRead } from '../api/useNotifications';
import { canMarkNotificationRead, canLoadNotificationTarget, notificationTimestamp, type Notification } from '../model/notifications';
import { NotificationTargetDialog } from './NotificationTargetDialog';

export function NotificationCard({ record }: { record: Notification }) {
  const { t, i18n } = useTranslation();
  const account = useCurrentUser();
  const [opening, setOpening] = useState(false);
  const mutation = useMarkNotificationRead();
  const hasTarget = Boolean(record.relatedEntityType || record.relatedEntityId);
  const targetAllowed = canLoadNotificationTarget(account.data, record);
  return <li><Card className={`notification-card ${record.read === false ? 'notification-card--unread' : ''}`}>
    <div className="notification-card__heading"><h2>{record.title || t('notifications.untitled')}</h2>
      <Badge tone={record.read === false ? 'warning' : 'neutral'}>{record.read === true ? t('notifications.read') : record.read === false ? t('notifications.unread') : t('common.emptyValue')}</Badge></div>
    <div className="notification-card__metadata"><span>{displayValue(record.type, 'type')}</span><time dateTime={record.createdAt}>{notificationTimestamp(record.createdAt, i18n.resolvedLanguage)}</time></div>
    <p className="notification-card__message">{record.message || t('common.emptyValue')}</p>
    {record.read === true && record.readAt && <p className="field-hint">{t('notifications.readAt', { timestamp: notificationTimestamp(record.readAt, i18n.resolvedLanguage) })}</p>}
    <div className="resource-actions">
      {record.read === false && <Button variant="secondary" size="sm" loading={mutation.isPending} disabled={!canMarkNotificationRead(account.data, record)} onClick={() => mutation.mutate(record)}>{t('notifications.markRead')}</Button>}
      {hasTarget && <Button variant="ghost" size="sm" disabled={!targetAllowed} title={!targetAllowed ? t('notifications.targetDenied') : undefined} onClick={() => setOpening(true)}>{t('notifications.viewRelated')}</Button>}
    </div>
    {mutation.isError && <Alert tone="error">{errorMessage(mutation.error)}</Alert>}
    {opening && <NotificationTargetDialog notification={record} onClose={() => setOpening(false)} />}
  </Card></li>;
}
