import { createBrowserRouter } from 'react-router-dom';

import { AppLayout } from '../../shared/components/layout/AppLayout';
import { LoginPage } from '../../pages/authentication/LoginPage';
import { AuthenticationCallbackPage } from '../../pages/authentication/AuthenticationCallbackPage';
import { DepartmentsPage } from '../../pages/departments/DepartmentsPage';
import { UsersPage } from '../../pages/users/UsersPage';
import { ContractsPage } from '../../pages/contracts/ContractsPage';
import { ShiftsPage } from '../../pages/shifts/ShiftsPage';
import { NotFoundPage } from '../../pages/errors/NotFoundPage';

import { ProtectedRoute } from './ProtectedRoute';
import { paths } from './paths';

export const router = createBrowserRouter([
  {
    path: paths.login,
    element: <LoginPage />,
  },
  {
    path: paths.authenticationCallback,
    element: <AuthenticationCallbackPage />,
  },
  {
    element: (
      <ProtectedRoute>
        <AppLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        path: paths.home,
        element: <DepartmentsPage />,
      },
      {
        path: paths.departments,
        element: <DepartmentsPage />,
      },
      {
        path: paths.users,
        element: <UsersPage />,
      },
      {
        path: paths.contracts,
        element: <ContractsPage />,
      },
      {
        path: paths.shifts,
        element: <ShiftsPage />,
      },
    ],
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
]);
