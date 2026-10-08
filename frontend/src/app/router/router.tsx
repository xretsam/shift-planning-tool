import { createBrowserRouter } from 'react-router-dom';
import { LoginPage } from '../../pages/authentication/LoginPage';
import { AuthenticationCallbackPage } from '../../pages/authentication/AuthenticationCallbackPage';
import { HomePage } from '../../pages/HomePage';
import { DepartmentsPage } from '../../pages/departments/DepartmentsPage';
import { UsersPage } from '../../pages/users/UsersPage';
import { ContractsPage } from '../../pages/contracts/ContractsPage';
import { ShiftsPage } from '../../pages/shifts/ShiftsPage';
import { PlannedPage } from '../../pages/PlannedPage';
import { NotFoundPage } from '../../pages/errors/NotFoundPage';
import { AppLayout } from '../layout/AppLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { paths } from './paths';
import { AdminRoute } from './AdminRoute';
import { AdminDataPage } from '../../pages/admin/AdminDataPage';
import { RouteErrorPage } from '../../pages/errors/RouteErrorPage';
import { AccountRoute } from './AccountRoute';
import { ProfilePage } from '../../pages/account/ProfilePage';

export const router = createBrowserRouter([
  { path: paths.login, element: <LoginPage /> },
  { path: paths.authenticationCallback, element: <AuthenticationCallbackPage /> },
  { element: <ProtectedRoute />, children: [
    { element: <AccountRoute />, errorElement: <RouteErrorPage />, children: [
      { element: <AppLayout />, children: [
        { path: paths.root, element: <HomePage /> },
        { path: paths.departments, element: <DepartmentsPage /> },
        { path: paths.users, element: <UsersPage /> },
        { path: paths.contracts, element: <ContractsPage /> },
        { path: paths.shifts, element: <ShiftsPage /> },
        { path: paths.profile, element: <ProfilePage /> },
        { element: <AdminRoute />, errorElement: <RouteErrorPage />, children: [{ path: paths.adminData, element: <AdminDataPage /> }] },
        ...[paths.schedule, paths.notifications, paths.shiftTypes, paths.roles, paths.audit]
          .map(path => ({ path, element: <PlannedPage /> })),
        { path: '*', element: <NotFoundPage /> },
      ] },
    ] },
  ] },
]);
