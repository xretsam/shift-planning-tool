import { ApiError } from '../../shared/api/ApiClient.ts';
import { AuthenticationRequiredError } from '../authentication/AuthenticationClient.ts';

export function accountAccessIssue(error: unknown, active?: boolean) {
  if (active === false || (error instanceof ApiError && error.errorCode === 'USER_INACTIVE')) {
    return { title: 'Your account is inactive', message: 'Ask your administrator to reactivate your account before returning to the workspace.' };
  }
  if (error instanceof ApiError) {
    if (error.errorCode === 'USER_NOT_PROVISIONED') {
      return { title: 'Your account isn’t set up yet', message: 'You signed in successfully, but your organization has not added your application account. Contact your administrator to get access.' };
    }
    if (['INVALID_EXTERNAL_IDENTITY', 'EXTERNAL_IDENTITY_CONFLICT'].includes(error.errorCode ?? '')) {
      return { title: 'Your sign-in needs attention', message: 'Your sign-in identity could not be linked to your application account. Contact your administrator, or sign out and use another account.' };
    }
    if (error.status === 403) {
      return { title: 'Account access denied', message: 'Your account cannot access this workspace. Contact your administrator for help.' };
    }
  }
  if (error instanceof AuthenticationRequiredError || (error instanceof ApiError && error.status === 401)) {
    return { title: 'Your session has ended', message: 'Sign out and sign in again to continue.' };
  }
  return { title: 'We couldn’t load your account', message: 'Check your connection and try again. Your account details will appear when the service is available.' };
}
