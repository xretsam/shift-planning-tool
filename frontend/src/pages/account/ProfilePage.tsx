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
  const { data: user } = useCurrentUser();
  const { logout, signingOut } = useAuthentication();
  if (!user) return null;
  const initials = (user.fullName ?? '').split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase();
  const details = [
    ['Email', user.email], ['Given name', user.givenName], ['Family name', user.familyName],
    ['Department', user.departmentName], ['Job title', user.jobTitle], ['Personnel number', user.personnelId],
  ];
  return <>
    <PageHeader eyebrow="YOUR ACCOUNT" title="My profile" description="Your details, workspace access, and preferences." />
    <Card className="profile-summary">
      <span className="profile-avatar" aria-hidden="true">{initials || <Icon name="user" size={28} />}</span>
      <div className="profile-summary__copy"><h2>{user.fullName || 'Your account'}</h2><p>{user.jobTitle || user.departmentName || 'Workspace member'}</p></div>
      <Badge tone="success">Active account</Badge>
    </Card>
    <div className="profile-grid">
      <Card className="profile-section" aria-labelledby="profile-details-title">
        <h2 id="profile-details-title">Account details</h2>
        <p className="profile-section__description">Contact your administrator to update your personal or employment details.</p>
        <dl className="profile-details">{details.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value ?? 'Not provided'}</dd></div>)}</dl>
        <h3>Assigned roles</h3><div className="profile-roles">{user.roles?.length ? user.roles.map(role => <Badge key={role}>{roleLabel(role)}</Badge>) : <p>No roles assigned.</p>}</div>
      </Card>
      <div className="profile-preferences">
        <Card className="profile-section" aria-labelledby="profile-preferences-title">
          <h2 id="profile-preferences-title">Language preference</h2>
          <p className="profile-section__description">Choose the language you prefer for your account.</p>
          <LanguagePreferenceForm key={user.id} user={user} />
        </Card>
        <Card className="profile-section" aria-labelledby="profile-session-title">
          <h2 id="profile-session-title">Your session</h2><p className="profile-section__description">You’re signed in as {user.email}. End your session on this device when you’re done.</p>
          <Button variant="secondary" loading={signingOut} onClick={() => { void logout({ redirectUri: `${window.location.origin}${paths.login}` }); }}>
            <Icon name="logout" size={18} />Sign out
          </Button>
        </Card>
      </div>
    </div>
  </>;
}
