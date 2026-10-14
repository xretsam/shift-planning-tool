import { createBrowserRouter } from 'react-router-dom';
import { LoginPage } from '../../pages/authentication/LoginPage';
import { AuthenticationCallbackPage } from '../../pages/authentication/AuthenticationCallbackPage';
import { HomePage } from '../../pages/HomePage';
import { DepartmentsPage } from '../../pages/departments/DepartmentsPage';
import { DepartmentDetailPage } from '../../pages/departments/DepartmentDetailPage';
import { UsersPage } from '../../pages/users/UsersPage';
import { UserDetailPage } from '../../pages/users/UserDetailPage';
import { ContractsPage } from '../../pages/contracts/ContractsPage';
import { ContractDetailPage } from '../../pages/contracts/ContractDetailPage';
import { ShiftsPage } from '../../pages/shifts/ShiftsPage';
import { ShiftDetailPage } from '../../pages/shifts/ShiftDetailPage';
import { ShiftTypesPage } from '../../pages/shift-types/ShiftTypesPage';
import { ShiftTypeDetailPage } from '../../pages/shift-types/ShiftTypeDetailPage';
import { PlannedPage } from '../../pages/PlannedPage';
import { NotFoundPage } from '../../pages/errors/NotFoundPage';
import { AppLayout } from '../layout/AppLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { paths } from './paths';
import { AdminRoute } from './AdminRoute';
import { AdminDataPage } from '../../pages/admin/AdminDataPage';
import { RouteErrorPage } from '../../pages/errors/RouteErrorPage';
import { AccountRoute } from './AccountRoute';
import { FeatureRoute } from './FeatureRoute';
import type { Feature } from './featureAccess';
import { ProfilePage } from '../../pages/account/ProfilePage';

export const router = createBrowserRouter([
  { path: paths.login, element: <LoginPage /> },
  { path: paths.authenticationCallback, element: <AuthenticationCallbackPage /> },
  { element: <ProtectedRoute />, children: [
    { element: <AccountRoute />, errorElement: <RouteErrorPage />, children: [
      { element: <AppLayout />, children: [
        { path: paths.root, element: <HomePage /> },
        { element: <FeatureRoute feature="departments" />, children: [{ path: paths.departments, element: <DepartmentsPage /> }, { path: '/departments/:departmentId', element: <DepartmentDetailPage /> }] },
        { element: <FeatureRoute feature="users" />, children: [{ path: paths.users, element: <UsersPage /> }, { path: '/users/:userId', element: <UserDetailPage /> }] },
        { element: <FeatureRoute feature="contracts" />, children: [{ path: paths.contracts, element: <ContractsPage /> }, { path: '/contracts/:contractId', element: <ContractDetailPage /> }] },
        { element: <FeatureRoute feature="shifts" />, children: [{ path: paths.shifts, element: <ShiftsPage /> }, { path: '/shifts/:shiftId', element: <ShiftDetailPage /> }] },
        { element: <FeatureRoute feature="shiftTypes" />, children: [{ path: paths.shiftTypes, element: <ShiftTypesPage /> }, { path: '/shift-types/:shiftTypeId', element: <ShiftTypeDetailPage /> }] },
        { path: paths.profile, element: <ProfilePage /> },
        { element: <AdminRoute />, errorElement: <RouteErrorPage />, children: [{ path: paths.adminData, element: <AdminDataPage /> }] },
        ...(['schedule', 'notifications', 'roles', 'audit'] as const satisfies readonly Feature[])
          .map(feature => ({ element: <FeatureRoute feature={feature} />, children: [{ path: paths[feature], element: <PlannedPage /> }] })),
        { path: '*', element: <NotFoundPage /> },
      ] },
    ] },
  ] },
]);
