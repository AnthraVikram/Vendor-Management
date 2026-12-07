import { KeyboardEvent, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { api } from './api/client';
import { SignIn } from './pages/sign-in';
import { AcceptInvitation } from './pages/accept-invitation';
import { ForgotPassword } from './pages/forgot-password';
import { ForcedPasswordChange, VerifyContactGate } from './pages/account-gates';
import { ProfilePage } from './pages/profile';
import { Vendors } from './pages/vendors';
import { VendorWorkspace } from './pages/vendor-workspace';
import { Projects } from './pages/projects';
import { ProjectDetail } from './pages/project-detail';
import { StaffPage } from './pages/staff';
import { Dashboard } from './pages/dashboard';
import { VendorImport } from './pages/vendor-import';
import { VendorImports } from './pages/vendor-imports';
import { ClientAdvances } from './pages/client-advances';
import { Breadcrumbs } from './ui/breadcrumbs';
import { GlobalSearch } from './ui/global-search';
import { Me, ProfileMenu } from './ui/profile-menu';
import { Skeleton } from './ui/skeleton';
import { canLeave } from './ui/unsaved-guard';
import './styles.css';

function pathOf(): string {
  const path = window.location.hash.replace(/^#/, '');
  return path === '' || path === '/' ? '/vendors' : path;
}

// VM-005-FR-006: one level of navigation in the top bar; each link is marked current for the paths that belong to its
// section. Staff is offered only to administrators (FR-032). The server enforces this; hiding the link only stops
// showing other roles a page whose every action they would be refused.
const SECTIONS: { href: string; label: string; owns: string[]; adminOnly?: boolean }[] = [
  { href: '#/dashboard', label: 'Dashboard', owns: ['/dashboard', '/client-advances'] },
  { href: '#/projects', label: 'Projects', owns: ['/projects'] },
  { href: '#/vendors', label: 'Vendors', owns: ['/vendors', '/vendor-imports'] },
  { href: '#/staff', label: 'Staff', owns: ['/staff'], adminOnly: true },
];

function App() {
  const [me, setMe] = useState<Me | null>(null);
  const [ready, setReady] = useState(false);
  const [path, setPath] = useState(pathOf());
  const [notice, setNotice] = useState('');
  // Feature 005 FR-032: who was just signed out by Switch user, held in memory only for the sign-in page.
  const [switchedFrom, setSwitchedFrom] = useState('');
  // Feature 005 FR-038: the record name a detail page reports, kept with the path it belongs to.
  const [title, setTitle] = useState({ path: '', name: '' });
  // VM-005-FR-009: the phone-width menu; CSS shows the control only on narrow screens.
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  // FR-026: the latest confirmation from any page, shown for 5 seconds.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onNotify = (event: Event) => {
      setNotice((event as CustomEvent<string>).detail);
      clearTimeout(timer);
      timer = setTimeout(() => setNotice(''), 5000);
    };
    window.addEventListener('notify', onNotify);
    return () => {
      window.removeEventListener('notify', onNotify);
      clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    api<Me>('/api/auth/me').then(setMe).catch(() => setMe(null)).finally(() => setReady(true));
    // Feature 005 FR-007: a form with unsaved changes can keep the person on the page; the address is put back.
    const onHash = (event: HashChangeEvent) => {
      if (!canLeave()) {
        if (event.oldURL) window.history.replaceState(null, '', event.oldURL);
        return;
      }
      setPath(pathOf());
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  if (!ready) return <div className="shell"><Skeleton label="Loading" rows={3} /></div>;
  const toSignIn = () => {
    window.location.hash = '/vendors';
    setPath(pathOf());
  };
  const signOutHere = () => {
    api('/api/auth/logout', { method: 'POST' }).finally(() => setMe(null));
  };
  const reloadMe = () => api<Me>('/api/auth/me').then(setMe).catch(() => setMe(null));
  if (!me) {
    // VM-001: invitation acceptance (US-01) and password recovery (US-03) are reached without signing in.
    if (path === '/accept-invitation') return <AcceptInvitation onDone={toSignIn} />;
    if (path === '/forgot-password') return <ForgotPassword onDone={toSignIn} />;
    return (
      <SignIn
        notice={switchedFrom ? `Signed out ${switchedFrom}. Sign in as another staff member.` : undefined}
        onSignedIn={() => api<Me>('/api/auth/me').then((next) => {
          setSwitchedFrom('');
          setMe(next);
        })}
      />
    );
  }

  // VM-001 gates (research R-07): the server refuses every other page until these are resolved.
  if (me.mode === 'PASSWORD_CHANGE_REQUIRED') return <ForcedPasswordChange onChanged={reloadMe} onSignOut={signOutHere} />;
  if (me.mode === 'VERIFICATION_REQUIRED') return <VerifyContactGate me={me} onResolved={setMe} onSignOut={signOutHere} />;

  // '/vendors/import' is the import page, not a vendor id.
  const vendorId = path.startsWith('/vendors/') && path !== '/vendors/import' ? path.slice('/vendors/'.length) : '';
  const [projectPath, projectQuery = ''] = path.split('?');
  const projectId = projectPath.startsWith('/projects/') ? projectPath.slice('/projects/'.length) : '';
  const focusItemId = new URLSearchParams(projectQuery).get('item') ?? undefined;
  const projectTab = new URLSearchParams(projectQuery).get('tab') ?? undefined;
  // VM-002: the Board tab's view (board or list) and the milestone or task it opens.
  const boardView = new URLSearchParams(projectQuery).get('view') ?? undefined;
  const boardMilestone = new URLSearchParams(projectQuery).get('milestone') ?? undefined;
  const boardTask = new URLSearchParams(projectQuery).get('task') ?? undefined;
  const importRunId = new URLSearchParams(projectQuery).get('run') ?? undefined;
  const projectStatus = new URLSearchParams(projectQuery).get('status') ?? undefined;
  const projectProgress = new URLSearchParams(projectQuery).get('progress') ?? undefined;
  const projectHealth = new URLSearchParams(projectQuery).get('health') ?? undefined;
  const advanceScope = new URLSearchParams(projectQuery).get('scope') === 'month' ? 'month' : 'all';
  // Feature 005 FR-021, FR-024: dashboard links open a list in a given view, or with its add form open.
  const listView = (['active', 'archived'] as const).find((view) => view === new URLSearchParams(projectQuery).get('view'));
  const addOpen = new URLSearchParams(projectQuery).get('add') === '1';
  // Keyed by the path without its query, so the name stays while a project changes tab (VM-005-FR-013).
  const reportTitle = (name: string) => setTitle({ path: projectPath, name });
  const recordName = title.path === projectPath ? title.name : '';
  const vendorsCrumb = { label: 'Vendors', href: '#/vendors' };
  const trail = vendorId && recordName ? [vendorsCrumb, { label: recordName }]
    : projectId && recordName ? [{ label: 'Projects', href: '#/projects' }, { label: recordName }]
      : path === '/vendors/import' ? [vendorsCrumb, { label: 'Import vendors' }]
        : projectPath === '/vendor-imports' ? [vendorsCrumb, { label: 'Import history' }]
          : null;

  const closeMenuOnEscape = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || !menuOpen) return;
    setMenuOpen(false);
    menuButton.current?.focus();
  };

  return (
    <div className="app">
      <header className={`topnav${menuOpen ? ' menu-open' : ''}`} onKeyDown={closeMenuOnEscape}>
        <a className="brand" href="#/dashboard">
          {/* The ICON wordmark from the screenshots, until ICON supplies brand files (DEC-05, SET-26). */}
          <span className="brand-mark" aria-hidden="true">I</span>
          <span>ICON</span>
        </a>
        <button
          type="button"
          ref={menuButton}
          className="menu-button"
          aria-expanded={menuOpen}
          aria-controls="main-nav"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          Menu
        </button>
        <nav id="main-nav" className={`main-nav${menuOpen ? ' is-open' : ''}`} aria-label="Main">
          {SECTIONS.filter((section) => !section.adminOnly || me.role === 'ADMINISTRATOR').map((section) => (
            <a
              key={section.href}
              href={section.href}
              onClick={() => setMenuOpen(false)}
              aria-current={section.owns.some((owned) => projectPath === owned || projectPath.startsWith(`${owned}/`)) ? 'page' : undefined}
            >
              {section.label}
            </a>
          ))}
        </nav>
        <GlobalSearch />
        {/* Signing out unmounts every page, so the next person's pages load their own data (US5-4). */}
        <ProfileMenu me={me} onSignedOut={(from) => { setSwitchedFrom(from ?? ''); setMe(null); }} />
      </header>
      {trail ? <div className="crumb-bar"><Breadcrumbs trail={trail} /></div> : null}
      <div className="notice-region" role="status" aria-live="polite">{notice ? <p className="success-message">{notice}</p> : null}</div>
      <main className={trail ? 'content has-crumbs' : 'content'}>
      {/* VM-004-FR-036: the vendor workspace at 1150 px and wider; the profile page alone below that. */}
      {path.startsWith('/vendors/') && vendorId ? <VendorWorkspace id={vendorId} onTitle={reportTitle} /> : null}
      {projectPath === '/vendors' ? <Vendors key={projectQuery} add={addOpen} view={listView} openVendor={(id) => { window.location.hash = `/vendors/${id}`; }} /> : null}
      {path === '/vendors/import' ? <VendorImport /> : null}
      {projectPath === '/vendor-imports' ? <VendorImports key={importRunId ?? ''} runId={importRunId} /> : null}
      {path === '/dashboard' ? <Dashboard name={me.name} /> : null}
      {projectPath.startsWith('/projects/') && projectId ? <ProjectDetail key={`${projectId}:${focusItemId ?? ''}`} id={projectId} itemId={focusItemId} tab={projectTab} view={boardView} milestoneId={boardMilestone} taskId={boardTask} onTitle={reportTitle} /> : null}
      {projectPath === '/projects' ? <Projects key={projectQuery} status={projectStatus} progress={projectProgress} health={projectHealth} add={addOpen} view={listView} openProject={(id) => { window.location.hash = `/projects/${id}`; }} /> : null}
      {projectPath === '/client-advances' ? <ClientAdvances scope={advanceScope} /> : null}
      {path === '/staff' ? <StaffPage currentUserId={me.id} /> : null}
      {path === '/profile' ? <ProfilePage me={me} onChanged={setMe} /> : null}
      </main>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
