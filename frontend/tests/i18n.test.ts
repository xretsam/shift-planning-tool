import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import en from '../src/shared/i18n/locales/en.json' with { type: 'json' };
import de from '../src/shared/i18n/locales/de.json' with { type: 'json' };
import { i18n, translate, isTranslationKey } from '../src/shared/i18n/i18n.ts';
import { supportedLanguageCodes, resolveLanguage, isSupportedLocale } from '../src/shared/i18n/languages.ts';
import { displayValue, fieldLabel, errorMessage, validationMessage } from '../src/shared/i18n/messages.ts';
import { ApiError } from '../src/shared/api/ApiClient.ts';
import { resources, editSchemas, permissions } from '../src/features/admin-data/model/resources.ts';
import { formatSchedulingDateTime } from '../src/shared/i18n/scheduling.ts';
import { formatServerTimestamp } from '../src/shared/i18n/serverTime.ts';

test('English initializes before React; unsupported and regional preferences resolve safely', async () => {
  assert.equal(i18n.isInitialized, true);
  assert.deepEqual(supportedLanguageCodes, ['en', 'de']);
  for (const input of [null, '', 'ru', 'kk', 'unknown', 'en-US', ' EN ']) assert.equal(resolveLanguage(input), 'en');
  assert.equal(isSupportedLocale('en-GB'), true);
  for (const input of ['de', 'de-DE', 'de_AT', ' DE-ch ']) {
    assert.equal(resolveLanguage(input), 'de');
    assert.equal(isSupportedLocale(input), true);
  }
  assert.equal(isSupportedLocale('ru'), false);
  await i18n.changeLanguage('ru');
  assert.equal(i18n.resolvedLanguage, 'en');
  assert.equal(translate('account.title'), 'My profile');
  await i18n.changeLanguage('en');
});

test('German has the same keys and interpolation parameters as English', () => {
  assert.deepEqual(Object.keys(de).sort(), Object.keys(en).sort());
  for (const key of Object.keys(en) as (keyof typeof en)[]) {
    assert.ok(de[key].trim().length > 0, key);
    const placeholders = (text: string) => [...text.matchAll(/\{\{\s*([^}]+?)\s*\}\}/g)].map(match => match[1]).sort();
    assert.deepEqual(placeholders(de[key]), placeholders(en[key]), key);
  }
});

test('German translates navigation, plurals, validation, known API errors, numbers, and dates without changing API data', async () => {
  try {
    await i18n.changeLanguage('de-DE');
    assert.equal(i18n.resolvedLanguage, 'de');
    assert.equal(translate('account.title'), 'Mein Profil');
    assert.equal(translate('navigation.overview'), 'Übersicht');
    assert.equal(translate('languages.de'), 'Deutsch');
    assert.equal(translate('languages.en'), 'Englisch');
    for (const [key, one, many] of [
      ['admin.recordCount', '1 Datensatz', '2 Datensätze'],
      ['notifications.count', '1 Benachrichtigung', '2 Benachrichtigungen'],
      ['planning.count', '1 Schicht', '2 Schichten'],
      ['audit.count', '1 protokolliertes Ereignis', '2 protokollierte Ereignisse'],
      ['workspace.assignmentCount', '1 Zuweisung', '2 Zuweisungen'],
    ] as const) {
      assert.equal(translate(key, { count: 1 }), one);
      assert.equal(translate(key, { count: 2 }), many);
    }
    assert.equal(translate('admin.recordCount', { count: 0 }), '0 Datensätze');
    assert.equal(translate('roles.summary', { count: 1, level: 20 }), '1 Rolle · Ihre Zuweisungsgrenze: 20');
    assert.equal(translate('account.sessionDescription', { email: 'person@example.com' }), 'Angemeldet als person@example.com.');
    assert.equal(validationMessage('admin.enterAName'), 'Geben Sie einen Namen ein.');
    const invalid = editSchemas.roles.safeParse({ name: 'Reader', description: '', managementLevel: 1.5, maxAssignableRoleLevel: 0, permissions: ['USER_VIEW'] });
    assert.equal(invalid.success, false);
    if (!invalid.success) assert.ok(invalid.error.issues.some(issue => issue.message === 'Geben Sie eine ganze Zahl ein.'));
    assert.equal(errorMessage(new ApiError('Server prose', 400, 'USER_INACTIVE')), 'Der Benutzer ist nicht aktiv');
    assert.equal(errorMessage(new ApiError('Server prose', 503)), 'API-Anfrage mit Status 503 fehlgeschlagen');
    assert.equal(fieldLabel('departmentId'), 'Abteilungs-ID');
    assert.equal(displayValue('FULL_TIME', 'contractType'), 'Vollzeit');
    assert.equal(displayValue(false), 'Nein');
    assert.equal(displayValue(1234.5, 'weeklyHours'), '1.234,5');
    assert.equal(displayValue(1000, 'personnelId'), '1000');
    assert.equal(displayValue('Operations_AND_Logistics', 'departmentName'), 'Operations_AND_Logistics');
    assert.equal(displayValue('ACTIVE', 'fullName'), 'ACTIVE');
    assert.equal(displayValue('CUSTOM_ROLE', 'roles'), 'CUSTOM_ROLE');
    assert.equal(formatSchedulingDateTime('2030-11-15T22:30:00Z', 'de'), new Intl.DateTimeFormat('de', {
      timeZone: 'UTC', year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
    }).format(new Date('2030-11-15T22:30:00Z')));
    assert.match(formatServerTimestamp('2030-11-15T22:30:00', 'de'), /22:30.*Serverzeit/);
    assert.equal(formatSchedulingDateTime('2030-11-15T22:30:00', 'de'), '2030-11-15T22:30:00');
  } finally { await i18n.changeLanguage('en'); }
});

test('interpolated messages and plurals preserve numbers and content', () => {
  assert.equal(translate('admin.recordCount', { count: 1 }), '1 record');
  assert.equal(translate('admin.recordCount', { count: 2 }), '2 records');
  assert.equal(translate('admin.recordTitle', { resource: 'Departments', id: 42 }), 'Departments record #42');
  assert.equal(translate('account.sessionDescription', { email: 'person@example.com' }), 'Signed in as person@example.com.');
});

test('resource metadata, backend fields, and permission choices resolve to catalog messages', () => {
  for (const resource of resources) {
    for (const key of [resource.label, resource.description, ...resource.columns.map(column => column.label), ...resource.filters.map(field => field.label), ...(resource.fields ?? []).flatMap(field => field.hint ? [field.label, field.hint] : [field.label])]) {
      assert.ok(isTranslationKey(key), key);
      assert.notEqual(translate(key), key);
    }
  }
  for (const permission of permissions) assert.ok(isTranslationKey(`values.${permission}`));
  assert.equal(fieldLabel('departmentId'), 'Department ID');
  assert.equal(fieldLabel('futureField'), 'futureField');
});

test('enum formatting preserves transport values and user-entered text', () => {
  assert.equal(displayValue('FULL_TIME', 'contractType'), 'Full time');
  assert.equal(displayValue('ACTIVE', 'status'), 'Active');
  assert.equal(displayValue('ACTIVE', 'fullName'), 'ACTIVE');
  assert.equal(displayValue('Operations_AND_Logistics', 'departmentName'), 'Operations_AND_Logistics');
  assert.equal(displayValue(1000, 'personnelId'), '1000');
  assert.equal(displayValue(false), 'No');
  assert.equal(displayValue(null), '—');
});

test('schema errors and backend errors use translated messages', () => {
  const invalid = editSchemas.departments.safeParse({ name: '' });
  assert.equal(invalid.success, false);
  if (!invalid.success) assert.equal(validationMessage(invalid.error.issues[0].message), 'Enter a name.');
  const email = editSchemas.users.safeParse({ fullName: 'A', givenName: '', familyName: '', departmentId: 1, email: 'bad', personnelId: 2, jobTitle: 'Staff', preferredLanguage: 'en' });
  assert.equal(email.success, false);
  if (!email.success) assert.ok(email.error.issues.some(issue => issue.message === 'Enter a valid email address.'));
  assert.equal(errorMessage(new ApiError('Server prose', 400, 'USER_INACTIVE')), 'User is not active');
  assert.equal(errorMessage(new ApiError('Server prose', 503)), 'API request failed with status 503');
  assert.equal(errorMessage(new Error('admin.noChanges')), 'No changes to save.');
});

test('frontend JSX contains no untranslated visible text or accessibility labels', () => {
  const root = new URL('../src/', import.meta.url);
  function files(directory: string): string[] {
    return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? files(path.join(directory, entry.name)) : [path.join(directory, entry.name)]);
  }
  const violations: string[] = [];
  for (const file of files(root.pathname).filter(file => file.endsWith('.tsx'))) {
    const source = fs.readFileSync(file, 'utf8');
    const syntax = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    function walk(node: ts.Node) {
      if (ts.isJsxText(node) && /[A-Za-z]/.test(node.text)) violations.push(`${file}: ${node.text.trim()}`);
      if (ts.isJsxAttribute(node) && ['label', 'title', 'description', 'hint', 'placeholder', 'emptyMessage', 'aria-label', 'alt', 'caption'].includes(node.name.getText(syntax)) && node.initializer && ts.isStringLiteral(node.initializer) && /[A-Za-z]/.test(node.initializer.text)) violations.push(`${file}: ${node.initializer.text}`);
      ts.forEachChild(node, walk);
    }
    walk(syntax);
  }
  assert.deepEqual(violations, []);
  assert.ok(Object.values(en).every(message => typeof message === 'string' && message.length > 0));
});
