import type { AuthenticationIdentity } from '../AuthenticationClient';
import type { TranslationKey } from '../../../shared/i18n/i18n';

export type DevelopmentAccount = AuthenticationIdentity & { email: string };
export interface DevelopmentAccountStorage { getItem(key: string): string | null; setItem(key: string, value: string): void; }
export const developmentAccountStorageKey = 'shift-planning.development-account';

const seededAccounts: DevelopmentAccount[] = [
  { subject: 'dev-admin', email: 'admin@spt.local' },
  { subject: 'dev-operations-head', email: 'operations.head@spt.local' },
  { subject: 'dev-alice', email: 'alice.operations@spt.local' },
  { subject: 'dev-bob', email: 'bob.operations@spt.local' },
  { subject: 'dev-logistics-head', email: 'logistics.head@spt.local' },
  { subject: 'dev-carol', email: 'carol.logistics@spt.local' },
];
const labels: Record<string, TranslationKey> = {
  'admin@spt.local': 'developmentAccounts.administrator',
  'operations.head@spt.local': 'developmentAccounts.operationsHead',
  'alice.operations@spt.local': 'developmentAccounts.alice',
  'bob.operations@spt.local': 'developmentAccounts.bob',
  'logistics.head@spt.local': 'developmentAccounts.logisticsHead',
  'carol.logistics@spt.local': 'developmentAccounts.carol',
};
export function developmentAccountLabel(account: DevelopmentAccount): TranslationKey {
  return labels[account.email.toLowerCase()] ?? 'developmentAccounts.configured';
}
/** Preserve the configured subject for its email; a local user has one identity binding. */
export function developmentAccountChoices(configured: DevelopmentAccount): readonly DevelopmentAccount[] {
  const email = configured.email.toLowerCase();
  const choices = [configured, ...seededAccounts.filter(account => account.email !== email && account.subject !== configured.subject)];
  return Object.freeze(choices.map(account => Object.freeze({ ...account, username: account.username ?? account.email })));
}
export function rememberedDevelopmentAccount(accounts: readonly DevelopmentAccount[], storage?: DevelopmentAccountStorage): DevelopmentAccount {
  try { return accounts.find(account => account.subject === storage?.getItem(developmentAccountStorageKey)) ?? accounts[0]; }
  catch { return accounts[0]; }
}
export function persistDevelopmentAccount(subject: string, storage?: DevelopmentAccountStorage) {
  try { storage?.setItem(developmentAccountStorageKey, subject); } catch { /* Switching still works when browser storage is unavailable. */ }
}
