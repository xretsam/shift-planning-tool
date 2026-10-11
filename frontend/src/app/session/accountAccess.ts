import { translate as t } from '../../shared/i18n/i18n.ts';
import { ApiError } from '../../shared/api/ApiClient.ts';
import { AuthenticationRequiredError } from '../authentication/AuthenticationClient.ts';

export function accountAccessIssue(error: unknown, active?: boolean) {
  if (active === false || (error instanceof ApiError && error.errorCode === 'USER_INACTIVE')) {
    return { title: t("accountAccess.yourAccountIsInactive"), message: t("accountAccess.askYourAdministratorToReactivateYourAccountBeforeReturning") };
  }
  if (error instanceof ApiError) {
    if (error.errorCode === 'USER_NOT_PROVISIONED') {
      return { title: t("accountAccess.yourAccountIsnTSetUpYet"), message: t("accountAccess.youSignedInSuccessfullyButYourOrganizationHasNot") };
    }
    if (['INVALID_EXTERNAL_IDENTITY', 'EXTERNAL_IDENTITY_CONFLICT'].includes(error.errorCode ?? '')) {
      return { title: t("accountAccess.yourSignInNeedsAttention"), message: t("accountAccess.yourSignInIdentityCouldNotBeLinkedTo") };
    }
    if (error.status === 403) {
      return { title: t("accountAccess.accountAccessDenied"), message: t("accountAccess.yourAccountCannotAccessThisWorkspaceContactYourAdministrator") };
    }
  }
  if (error instanceof AuthenticationRequiredError || (error instanceof ApiError && error.status === 401)) {
    return { title: t("accountAccess.yourSessionHasEnded"), message: t("accountAccess.signOutAndSignInAgainToContinue") };
  }
  return { title: t("accountAccess.weCouldnTLoadYourAccount"), message: t("accountAccess.checkYourConnectionAndTryAgainYourAccountDetails") };
}
