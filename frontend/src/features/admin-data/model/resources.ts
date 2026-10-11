import type { TranslationKey } from '../../../shared/i18n/i18n';
import '../../../shared/i18n/validation.ts';
import { z } from 'zod';
import type { components } from '../../../shared/api/generated/schema';

type Schemas = components['schemas'];
export type AdminRecord = Record<string, unknown> & { id: number };
export type ResourceKey = 'departments' | 'users' | 'contracts' | 'shift-types' | 'shifts'
  | 'shift-assignments' | 'roles' | 'notifications' | 'audit-logs';
export type FieldValue = string | boolean | string[];
export type FormValues = Record<string, FieldValue>;
export interface FieldDefinition {
  key: string;
  label: TranslationKey;
  type?: 'text' | 'email' | 'number' | 'date' | 'time' | 'textarea' | 'select' | 'checkbox' | 'permissions';
  options?: string[];
  lookup?: 'departments' | 'shift-types';
  required?: boolean;
  min?: number;
  max?: number;
  maxLength?: number;
  hint?: TranslationKey;
}
export interface ResourceDefinition {
  key: ResourceKey;
  label: TranslationKey;
  description: TranslationKey;
  columns: { key: string; label: TranslationKey }[];
  filters: FieldDefinition[];
  fields?: FieldDefinition[];
  schema?: z.ZodType<Record<string, unknown>>;
  method?: 'PATCH' | 'PUT';
}

export const permissions = [
  'USER_VIEW_ALL', 'USER_VIEW', 'USER_CREATE', 'USER_EDIT_ALL', 'USER_EDIT', 'USER_ACTIVATE', 'USER_DEACTIVATE',
  'ROLE_VIEW', 'ROLE_ASSIGN', 'ROLE_CREATE', 'ROLE_EDIT', 'ROLE_DELETE', 'DEPARTMENT_VIEW', 'DEPARTMENT_EDIT',
  'DEPARTMENT_ASSIGN_MANAGER', 'SHIFT_VIEW_ALL', 'SHIFT_EDIT_ALL', 'SHIFT_ASSIGN_ALL', 'SHIFT_VIEW', 'SHIFT_ASSIGN',
  'SHIFT_EDIT', 'AUDIT_LOG_VIEW', 'SYSTEM_ADMIN',
] as const satisfies readonly Schemas['UpdateRoleRequest']['permissions'][number][];

export const editSchemas = {
  departments: z.object({ name: z.string().trim().min(1, "admin.enterAName").max(100) }) satisfies z.ZodType<Schemas['UpdateDepartmentRequest']>,
  users: z.object({
    fullName: z.string().trim().min(1, "admin.enterAFullName").max(200),
    givenName: z.string().trim().max(100), familyName: z.string().trim().max(100),
    departmentId: z.coerce.number().int().positive("admin.chooseADepartment"),
    email: z.email().max(255), personnelId: z.coerce.number().int(),
    jobTitle: z.string().trim().min(1, "admin.enterAJobTitle").max(100),
    preferredLanguage: z.string().trim().min(1).max(10),
  }) satisfies z.ZodType<Schemas['UpdateUserRequest']>,
  contracts: z.object({
    contractType: z.enum(['FULL_TIME', 'PART_TIME', 'TEMPORARY', 'INTERN']),
    weeklyDays: z.coerce.number().int().min(1).max(7), weeklyHours: z.coerce.number().int().min(1).max(168),
    validFrom: z.iso.date(), validTo: z.iso.date(), status: z.enum(['DRAFT', 'ACTIVE', 'EXPIRED', 'TERMINATED']),
  }).refine(data => data.validTo >= data.validFrom, { message: "admin.endDateMustBeOnOrAfterTheStart", path: ['validTo'] }) satisfies z.ZodType<Schemas['UpdateContractRequest']>,
  'shift-types': z.object({
    name: z.string().trim().min(1).max(100), description: z.string().max(255), colorCode: z.string().max(20),
    startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, "admin.enterAValidStartTime"),
    durationMinutes: z.coerce.number().int().min(1).max(1440), active: z.boolean(),
  }) satisfies z.ZodType<Schemas['UpdateShiftTypeRequest']>,
  shifts: z.object({
    shiftTypeId: z.coerce.number().int().positive("admin.chooseAShiftType"), date: z.iso.date(),
    requiredWorkers: z.coerce.number().int().min(1), note: z.string().max(500),
  }) satisfies z.ZodType<Schemas['UpdateShiftRequest']>,
  roles: z.object({
    name: z.string().trim().min(1).max(100), description: z.string().max(255),
    managementLevel: z.coerce.number().int().min(0), maxAssignableRoleLevel: z.coerce.number().int().min(0),
    permissions: z.array(z.enum(permissions)).min(1, "admin.selectAtLeastOnePermission"),
  }).refine(data => data.maxAssignableRoleLevel <= data.managementLevel, {
    message: "admin.assignmentLimitCannotExceedTheRoleSManagementLevel", path: ['maxAssignableRoleLevel'],
  }) satisfies z.ZodType<Schemas['UpdateRoleRequest']>,
};

const departmentFilter: FieldDefinition = { key: 'departmentId', label: "admin.departmentId", type: 'number', min: 1 };
const activeFilter: FieldDefinition = { key: 'active', label: "admin.accountStatus", type: 'select', options: ['true', 'false'] };
const dates: FieldDefinition[] = [{ key: 'dateFrom', label: "admin.fromDate", type: 'date' }, { key: 'dateTo', label: "admin.toDate", type: 'date' }];
const column = (key: string, label: TranslationKey) => ({ key, label });

export const resources: ResourceDefinition[] = [
  { key: 'departments', label: "navigation.departments", description: "admin.departmentRecordsAndOrganizationStructure",
    columns: [column('name', "admin.name"), column('createdAt', "admin.created")], filters: [{ key: 'name', label: "admin.departmentName" }],
    fields: [{ key: 'name', label: "admin.name", required: true, maxLength: 100 }], schema: editSchemas.departments, method: 'PATCH' },
  { key: 'users', label: "navigation.employees", description: "admin.applicationAccountsDepartmentsAndWorkingProfiles",
    columns: [column('fullName', "account.employee"), column('email', "admin.email"), column('departmentName', "admin.department"), column('active', "admin.active"), column('roles', "admin.roles")],
    filters: [{ key: 'fullName', label: "admin.employeeName" }, departmentFilter, activeFilter, { key: 'email', label: "admin.email" }],
    fields: [
      { key: 'fullName', label: "admin.fullName", required: true, maxLength: 200 },
      { key: 'givenName', label: "admin.givenName", maxLength: 100 }, { key: 'familyName', label: "admin.familyName", maxLength: 100 },
      { key: 'email', label: "admin.email", type: 'email', required: true, maxLength: 255 },
      { key: 'personnelId', label: "admin.personnelId", type: 'number', required: true },
      { key: 'departmentId', label: "admin.department", type: 'select', lookup: 'departments', required: true },
      { key: 'jobTitle', label: "admin.jobTitle", required: true, maxLength: 100 },
      { key: 'preferredLanguage', label: "account.preferredLanguage", required: true, maxLength: 10 },
    ], schema: editSchemas.users, method: 'PATCH' },
  { key: 'contracts', label: "navigation.contracts", description: "admin.workingArrangementsAndContractValidity",
    columns: [column('userFullName', "account.employee"), column('contractType', "admin.type"), column('weeklyHours', "admin.hoursWeek"), column('validFrom', "admin.from"), column('validTo', "admin.until"), column('status', "admin.status")],
    filters: [{ key: 'userId', label: "admin.employeeId", type: 'number', min: 1 }, { key: 'status', label: "admin.status", type: 'select', options: ['DRAFT', 'ACTIVE', 'EXPIRED', 'TERMINATED'] }],
    fields: [
      { key: 'contractType', label: "admin.contractType", type: 'select', options: ['FULL_TIME', 'PART_TIME', 'TEMPORARY', 'INTERN'], required: true },
      { key: 'weeklyDays', label: "admin.daysPerWeek", type: 'number', min: 1, max: 7, required: true },
      { key: 'weeklyHours', label: "admin.hoursPerWeek", type: 'number', min: 1, max: 168, required: true },
      { key: 'validFrom', label: "admin.validFrom", type: 'date', required: true }, { key: 'validTo', label: "admin.validUntil", type: 'date', required: true },
      { key: 'status', label: "admin.status", type: 'select', options: ['DRAFT', 'ACTIVE', 'EXPIRED', 'TERMINATED'], required: true },
    ], schema: editSchemas.contracts, method: 'PATCH' },
  { key: 'shift-types', label: "navigation.shiftTypes", description: "admin.departmentSpecificShiftTimingAndPresentation",
    columns: [column('name', "admin.name"), column('departmentName', "admin.department"), column('startTime', "admin.starts"), column('durationMinutes', "admin.minutes"), column('active', "admin.active")],
    filters: [departmentFilter, { key: 'name', label: "admin.name" }, { ...activeFilter, label: "admin.active" }],
    fields: [
      { key: 'name', label: "admin.name", required: true, maxLength: 100 }, { key: 'description', label: "admin.description", type: 'textarea', maxLength: 255 },
      { key: 'startTime', label: "admin.startTime", type: 'time', required: true, hint: 'admin.utcStartTimeHint' },
      { key: 'durationMinutes', label: "admin.durationInMinutes", type: 'number', min: 1, max: 1440, required: true },
      { key: 'colorCode', label: "admin.colorCode", maxLength: 20, hint: "admin.forExample206c52" },
      { key: 'active', label: "admin.active", type: 'checkbox' },
    ], schema: editSchemas['shift-types'], method: 'PATCH' },
  { key: 'shifts', label: "admin.shifts", description: "admin.plannedShiftsStaffingRequirementsAndPublicationState",
    columns: [column('date', "admin.date"), column('departmentName', "admin.department"), column('shiftTypeName', "admin.type"), column('requiredWorkers', "admin.workers"), column('status', "admin.status")],
    filters: [departmentFilter, { key: 'status', label: "admin.status", type: 'select', options: ['DRAFT', 'OPEN', 'FILLED', 'CANCELLED'] }, ...dates],
    fields: [
      { key: 'shiftTypeId', label: "admin.shiftType", type: 'select', lookup: 'shift-types', required: true },
      { key: 'date', label: "admin.date", type: 'date', required: true, hint: 'admin.utcScheduleDateHint' },
      { key: 'requiredWorkers', label: "admin.requiredWorkers", type: 'number', min: 1, required: true },
      { key: 'note', label: 'fields.note', type: 'textarea', maxLength: 500 },
    ], schema: editSchemas.shifts, method: 'PATCH' },
  { key: 'shift-assignments', label: "admin.assignments", description: "admin.employeeAssignmentsAndTheirCurrentStatus",
    columns: [column('shiftId', "admin.shiftId"), column('shiftDate', "admin.date"), column('assignedUserFullName', "account.employee"), column('departmentName', "admin.department"), column('status', "admin.status")],
    filters: [{ key: 'shiftId', label: "admin.shiftId", type: 'number', min: 1 }, { key: 'assignedUserId', label: "admin.employeeId", type: 'number', min: 1 }, { key: 'status', label: "admin.status", type: 'select', options: ['ASSIGNED', 'DECLINED', 'CANCELLED'] }, ...dates] },
  { key: 'roles', label: "admin.roles", description: "admin.applicationRolesAndThePermissionsTheyGrant",
    columns: [column('name', "admin.role"), column('managementLevel', "admin.level"), column('maxAssignableRoleLevel', "admin.assignmentLimit"), column('systemManaged', 'admin.builtIn')], filters: [],
    fields: [
      { key: 'name', label: "admin.name", required: true, maxLength: 100 }, { key: 'description', label: "admin.description", type: 'textarea', maxLength: 255 },
      { key: 'managementLevel', label: "admin.managementLevel", type: 'number', min: 0, required: true },
      { key: 'maxAssignableRoleLevel', label: "admin.maximumAssignableLevel", type: 'number', min: 0, required: true },
      { key: 'permissions', label: "admin.permissions", type: 'permissions' },
    ], schema: editSchemas.roles, method: 'PUT' },
  { key: 'notifications', label: "navigation.notifications", description: "admin.notificationsForTheSelectedEmployeeDefaultsToYourAccount",
    columns: [column('recipientUserId', "admin.recipientId"), column('title', "admin.title"), column('type', "admin.type"), column('read', "admin.read"), column('createdAt', "admin.created")],
    filters: [{ key: 'userId', label: "admin.recipientId", type: 'number', min: 1 }] },
  { key: 'audit-logs', label: "navigation.auditHistory", description: "admin.recordedApplicationEventsAuditEntriesAreReadOnly",
    columns: [column('actionType', "admin.action"), column('entityType', "admin.entity"), column('entityId', "admin.entityId"), column('actorUserId', "admin.actorId"), column('createdAt', "admin.created")], filters: [] },
];

export function getResource(key: string | null): ResourceDefinition {
  return resources.find(resource => resource.key === key) ?? resources[0];
}

export function getFormValues(resource: ResourceDefinition, row: AdminRecord): FormValues {
  return Object.fromEntries((resource.fields ?? []).map(field => {
    const value = row[field.key];
    return [field.key, field.type === 'checkbox' ? Boolean(value)
      : field.type === 'permissions' ? (Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string') : [])
        : String(value ?? '')];
  }));
}

export function canEdit(resource: ResourceDefinition, row: AdminRecord): boolean {
  return Boolean(resource.schema) && !(resource.key === 'roles' && row.systemManaged === true)
    && !(resource.key === 'shifts' && row.status === 'CANCELLED');
}

export function buildUpdate(resource: ResourceDefinition, row: AdminRecord, parsed: Record<string, unknown>): Record<string, unknown> {
  if (resource.method === 'PUT') return parsed;
  return Object.fromEntries(Object.entries(parsed).filter(([key, value]) =>
    JSON.stringify(value) !== JSON.stringify(row[key] ?? (typeof value === 'boolean' ? false : ''))));
}
