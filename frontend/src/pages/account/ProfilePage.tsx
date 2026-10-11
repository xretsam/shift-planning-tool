import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '../../app/session/useCurrentUser';
import { useAuthentication } from '../../app/authentication/useAuthentication';
import { paths } from '../../app/router/paths';
import { PageHeader } from '../../shared/components/layout/PageHeader';
import { Card } from '../../shared/components/ui/Card';
import { Badge } from '../../shared/components/ui/Badge';
import { Button } from '../../shared/components/ui/Button';
import { Icon } from '../../shared/components/ui/Icon';
import { LanguagePreferenceForm } from '../../features/account/components/LanguagePreferenceForm';
import { roleLabel } from '../../features/account/model/profile';
import '../../features/account/styles.css';

export function ProfilePage() {
  const { t } = useTranslation();
  const { data: user } = useCurrentUser();
  const { logout, signingOut } = useAuthentication();
  if (!user) return null;
  const initials = (user.fullName ?? '').split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase();
  const details = [
    [t("admin.email"), user.email], [t("admin.givenName"), user.givenName], [t("admin.familyName"), user.familyName],
    [t("admin.department"), user.departmentName], [t("admin.jobTitle"), user.jobTitle], [t("account.personnelNumber"), user.personnelId],
  ];
  return <>
    <PageHeader eyebrow={t("account.yourAccount2")} title={t("account.title")} description={t("account.yourDetailsWorkspaceAccessAndPreferences")} />
    <Card className="profile-summary">
      <span className="profile-avatar" aria-hidden="true">{initials || <Icon name="user" size={28} />}</span>
      <div className="profile-summary__copy"><h2>{user.fullName || t("account.yourAccount")}</h2><p>{user.jobTitle || user.departmentName || t("account.workspaceMember")}</p></div>
      <Badge tone="success">{t("account.activeAccount")}</Badge>
    </Card>
    <div className="profile-grid">
      <Card className="profile-section" aria-labelledby="profile-details-title">
        <h2 id="profile-details-title">{t("account.accountDetails")}</h2>
        <p className="profile-section__description">{t("account.contactYourAdministratorToUpdateYourPersonalOrEmployment")}</p>
        <dl className="profile-details">{details.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value ?? t("account.notProvided")}</dd></div>)}</dl>
        <h3>{t("account.assignedRoles")}</h3><div className="profile-roles">{user.roles?.length ? user.roles.map(role => <Badge key={role}>{roleLabel(role)}</Badge>) : <p>{t("account.noRolesAssigned")}</p>}</div>
      </Card>
      <div className="profile-preferences">
        <Card className="profile-section" aria-labelledby="profile-preferences-title">
          <h2 id="profile-preferences-title">{t("account.languagePreference")}</h2>
          <p className="profile-section__description">{t("account.chooseTheLanguageYouPreferForYourAccount")}</p>
          <LanguagePreferenceForm key={user.id} user={user} />
        </Card>
        <Card className="profile-section" aria-labelledby="profile-session-title">
          <h2 id="profile-session-title">{t("account.yourSession")}</h2><p className="profile-section__description">{t("account.sessionDescription", { email: user.email })}</p>
          <Button variant="secondary" loading={signingOut} onClick={() => { void logout({ redirectUri: `${window.location.origin}${paths.login}` }); }}>
            <Icon name="logout" size={18} />{t("common.signOut")}</Button>
        </Card>
      </div>
    </div>
  </>;
}
