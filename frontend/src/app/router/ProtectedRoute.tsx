import { Navigate } from 'react-router-dom';

import { useAuthentication } from '../authentication/useAuthentication';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const context = useAuthentication();

  if (!context.authenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
}
