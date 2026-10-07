# Possible Future Extensions

Automatic scheduling, leave requests, shift swaps, attendance, and payroll support
are outside the initial Shift Planning Tool scope. These are possible extensions
for later consideration, with no implementation commitment or delivery schedule.

The initial application focuses on departments, employees, contracts, shift types,
manual shift planning, assignments, authorization, notifications, and audit history.
The extensions below would build on those capabilities.

## Automatic Scheduling

A manager selects a department and date range and generates a proposed roster.
The manager reviews uncovered shifts and conflicts, adjusts assignments, and
publishes the approved proposal.

The scheduler could consider staffing requirements, active contracts, overlapping
shifts, availability, approved leave, qualifications, workload limits, and employee
preferences. Availability, qualifications, preferences, and workload enforcement
would require additional data or rules beyond the existing assignment checks.

Frontend additions would include a generation form, a roster preview, explanations
for unfilled positions, and controls to adjust and approve the proposal. The backend
would need a scheduling engine and saved proposals, with existing assignment
validation applied again when committing assignments.

An initial extension could generate proposals using existing shifts and contracts.
Balancing unpopular shifts, honoring preferences, and more advanced optimization
could follow later. A proposal may leave positions unfilled when no valid assignment
exists; the interface should explain why.

## Leave Requests

An employee requests time off for a date range, optionally selecting a category and
adding a note. An authorized manager approves or rejects the request, and the
employee can track its status.

Frontend additions would include a request form, personal request history, an
approval queue, and a calendar showing approved absences. When approval affects
existing assignments, the manager should see the affected shifts and have a way to
arrange replacements.

The backend would need leave records, approval history, and checks that prevent
assigning employees during approved absences. The handling of existing assignments
would need an explicit policy, such as cancelling affected assignments or requiring
replacement arrangements before approval.

A first version could support requests and approvals without leave balances.
Accrual rules, allowances, and partial-day requests could be considered separately.

## Shift Swaps

An employee offers an assigned shift for another employee to take, or proposes
exchanging two assignments. The recipient accepts the request, with manager approval
required if the department's policy calls for it.

Frontend additions would include available offers, a swap request form, acceptance
and approval actions, and request status for the employees involved.

The backend would need swap records and validation of department eligibility,
contract coverage, overlaps, and any configured workload limits. Both sides of an
exchange must be committed together so a failed transfer cannot leave half the swap
completed. The original assignments remain active until the transfer succeeds.
Validation must run again at completion because eligibility or staffing may change
while a request is pending.

A first version could support transferring one assignment to another eligible
employee. Exchanges of two shifts and broader offer discovery could follow later.

## Attendance

Attendance records what actually happened during a planned shift: arrival,
departure, breaks, absence, and corrected time entries. Scheduled hours and recorded
work hours would remain separate values.

Frontend additions could allow employees to clock in and out or submit timesheets.
Managers would review differences from the planned schedule, missing entries, and
correction requests before approving work records.

The backend would need attendance records linked to assignments, approval states,
and a history of corrections. Time handling would need to cover overnight shifts,
breaks, and explicit timezone semantics.

A first version could use manually submitted timesheets and manager approval.
Clocking devices and other attendance integrations could be added later.

## Payroll Support

Approved attendance records become inputs for calculating earnings or exporting
work data to an existing payroll service.

Frontend additions would include a pay-period review showing approved hours,
configured pay categories, adjustments, missing records, and export status.
Employee earnings statements could be added if the payroll integration supports
them.

The backend would need pay settings with effective dates, configurable calculation
rules, approval records, and export or integration history. Exports should identify
which records were included so retries do not create duplicate payroll entries.

A first version could export approved attendance to an existing payroll service.
Calculating overtime, premiums, deductions, or processing payments would require
separate requirements and a substantially larger implementation scope.

## Relationships Between Extensions

Approved leave would inform scheduling and assignment eligibility. Shift swaps
would update assignments, attendance would record completed work, and payroll would
consume approved attendance.

Automatic scheduling could initially use existing shifts and contracts, then
incorporate leave, availability, and preferences as those capabilities become
available. Attendance and payroll would form a separate sequence, with attendance
approval established before payroll export.

Each extension would need its own permissions, relevant notifications, and audit
events. Decisions about policies, supported workflows, and integrations should be
made when an extension is selected for development.
