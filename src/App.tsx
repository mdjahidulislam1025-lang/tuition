import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  Globe,
  LogIn,
  LogOut,
  Menu,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { AdminSafetyPanel } from './components/AdminSafetyPanel';
import { AuthModal } from './components/AuthModal';
import { EmergencyHelpModal } from './components/EmergencyHelpModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FirebaseSetupBanner } from './components/FirebaseSetupBanner';
import { HomeLauncher } from './components/HomeLauncher';
import { OnboardingModal } from './components/OnboardingModal';
import { PolicyViewer } from './components/PolicyViewer';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { RoleDashboard } from './components/RoleDashboard';
import { auth, isFirebaseConfigured } from './lib/firebase';
import { fetchScopedCollection, fetchSystemSettings, fetchUserDoc } from './lib/firestoreService';
import {
  DEFAULT_CONFIGURABLE_SETTINGS,
  type AccountRestrictionDoc,
  type ActiveTuitionDoc,
  type AdminAuditLogDoc,
  type ComplaintDoc,
  type ContactApprovalDoc,
  type EmergencyReportDoc,
  type GuardianProfileDoc,
  type Language,
  type NotificationDoc,
  type PaymentDoc,
  type PolicyAcceptanceDoc,
  type PolicyKey,
  type RefundRequestDoc,
  type SystemSettingsDoc,
  type TuitionApplicationDoc,
  type TuitionPostDoc,
  type TutorProfileDoc,
  type TutorWalletDoc,
  type UserRole,
  type WalletTransactionDoc,
} from './types/tuition';

type ActiveRoute = 'home' | 'policies' | 'guardian' | 'tutor' | 'admin';

const ADMIN_EMAILS = [
  'mdjahidulislam1025@gmail.com',
  'ambikapaul46@gmail.com',
  'joytudey2005@gmail.com',
  'aoyontochowdhury@gmail.com',
];

function isVerifiedAdminEmail(user: User): boolean {
  return Boolean(user.emailVerified && user.email && ADMIN_EMAILS.includes(user.email.toLowerCase()));
}

export function TuitionMediaApp() {
  const [lang, setLang] = useState<Language>('en');
  const [route, setRoute] = useState<ActiveRoute>('home');
  const [selectedPolicy, setSelectedPolicy] = useState<PolicyKey>('tutor_safety');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'signup'>('signin');
  const [authPreferredRole, setAuthPreferredRole] = useState<'guardian' | 'tutor'>('guardian');

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);

  const [settings, setSettings] = useState<SystemSettingsDoc>(DEFAULT_CONFIGURABLE_SETTINGS);
  const [tuitions, setTuitions] = useState<ActiveTuitionDoc[]>([]);
  const [tuitionPosts, setTuitionPosts] = useState<TuitionPostDoc[]>([]);
  const [tuitionApplications, setTuitionApplications] = useState<TuitionApplicationDoc[]>([]);
  const [payments, setPayments] = useState<PaymentDoc[]>([]);
  const [refunds, setRefunds] = useState<RefundRequestDoc[]>([]);
  const [complaints, setComplaints] = useState<ComplaintDoc[]>([]);
  const [emergencies, setEmergencies] = useState<EmergencyReportDoc[]>([]);
  const [restrictions, setRestrictions] = useState<AccountRestrictionDoc[]>([]);
  const [contactApprovals, setContactApprovals] = useState<ContactApprovalDoc[]>([]);
  const [acceptances, setAcceptances] = useState<PolicyAcceptanceDoc[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLogDoc[]>([]);
  const [notifications, setNotifications] = useState<NotificationDoc[]>([]);
  const [tutorProfiles, setTutorProfiles] = useState<TutorProfileDoc[]>([]);
  const [guardianProfiles, setGuardianProfiles] = useState<GuardianProfileDoc[]>([]);
  const [wallet, setWallet] = useState<TutorWalletDoc | null>(null);
  const [walletTransactions, setWalletTransactions] = useState<WalletTransactionDoc[]>([]);

  const loadRoleData = useCallback(async (uid: string, role: UserRole) => {
    if (!isFirebaseConfigured) return;
    try {
      const loadedSettings = await fetchSystemSettings();
      if (loadedSettings) {
        setSettings((prev) => ({ ...prev, ...loadedSettings }));
      }
      if (role === 'admin') {
        const [tp, gp, at, posts, apps, p, r, c, e, rs, ca, pa, al] = await Promise.all([
          fetchScopedCollection<TutorProfileDoc>('tutorProfiles'),
          fetchScopedCollection<GuardianProfileDoc>('guardianProfiles'),
          fetchScopedCollection<ActiveTuitionDoc>('activeTuitions'),
          fetchScopedCollection<TuitionPostDoc>('tuitionPosts'),
          fetchScopedCollection<TuitionApplicationDoc>('tuitionApplications'),
          fetchScopedCollection<PaymentDoc>('payments'),
          fetchScopedCollection<RefundRequestDoc>('refundRequests'),
          fetchScopedCollection<ComplaintDoc>('complaints'),
          fetchScopedCollection<EmergencyReportDoc>('emergencyReports'),
          fetchScopedCollection<AccountRestrictionDoc>('accountRestrictions'),
          fetchScopedCollection<ContactApprovalDoc>('contactApprovals', undefined, undefined, 'updatedAt'),
          fetchScopedCollection<PolicyAcceptanceDoc>('policyAcceptances', undefined, undefined, 'acceptedAt'),
          fetchScopedCollection<AdminAuditLogDoc>('adminAuditLogs'),
        ]);
        setTutorProfiles(tp);
        setGuardianProfiles(gp);
        setTuitions(at);
        setTuitionPosts(posts);
        setTuitionApplications(apps);
        setPayments(p);
        setRefunds(r);
        setComplaints(c);
        setEmergencies(e);
        setRestrictions(rs);
        setContactApprovals(ca);
        setAcceptances(pa);
        setAuditLogs(al);
      } else {
        const idField = role === 'tutor' ? 'tutorId' : 'guardianId';
        const [t, p, c, ca, n] = await Promise.all([
          fetchScopedCollection<ActiveTuitionDoc>('activeTuitions', idField, uid),
          fetchScopedCollection<PaymentDoc>('payments', 'payerId', uid),
          fetchScopedCollection<ComplaintDoc>('complaints', 'reporterId', uid),
          fetchScopedCollection<ContactApprovalDoc>('contactApprovals', idField, uid, 'updatedAt'),
          fetchScopedCollection<NotificationDoc>('notifications', 'userId', uid),
        ]);
        setTuitions(t);
        setPayments(p);
        setComplaints(c);
        setContactApprovals(ca);
        setNotifications(n);

        if (role === 'guardian') {
          const ownPosts = await fetchScopedCollection<TuitionPostDoc>('tuitionPosts', 'guardianId', uid);
          setTuitionPosts(ownPosts);
          setTuitionApplications([]);
        }

        if (role === 'tutor') {
          const [openPosts, ownApps, rf, wtx] = await Promise.all([
            fetchScopedCollection<TuitionPostDoc>('tuitionPosts', 'status', 'open'),
            fetchScopedCollection<TuitionApplicationDoc>('tuitionApplications', 'tutorId', uid),
            fetchScopedCollection<RefundRequestDoc>('refundRequests', 'tutorId', uid),
            fetchScopedCollection<WalletTransactionDoc>('walletTransactions', 'tutorId', uid),
          ]);
          setTuitionPosts(openPosts);
          setTuitionApplications(ownApps);
          setRefunds(rf);
          setWalletTransactions(wtx);
          setWallet(null);
        }
      }
    } catch {
      // Handled by structured logger inside firestoreService
    }
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) return;
    const unsub = onAuthStateChanged(auth, async (u) => {
      setAuthUser(u);
      if (u) {
        try {
          const isBootstrappedAdmin = isVerifiedAdminEmail(u);
          const docData = await fetchUserDoc(u.uid);
          if (docData?.role) {
            const role = docData.role as UserRole;
            setUserRole(role);
            setNeedsOnboarding(false);
            await loadRoleData(u.uid, role);
          } else if (isBootstrappedAdmin) {
            setUserRole('admin');
            setNeedsOnboarding(false);
            setRoute('admin');
            await loadRoleData(u.uid, 'admin');
          } else {
            setUserRole(null);
            setNeedsOnboarding(true);
          }
        } catch {
          if (isVerifiedAdminEmail(u)) {
            setUserRole('admin');
            setNeedsOnboarding(false);
            setRoute('admin');
          } else {
            setUserRole(null);
          }
        }
      } else {
        setUserRole(null);
        setNeedsOnboarding(false);
      }
    });
    return unsub;
  }, [loadRoleData]);

  const openAuthModal = (mode: 'signin' | 'signup', preferredRole: 'guardian' | 'tutor' = 'guardian') => {
    setAuthModalMode(mode);
    setAuthPreferredRole(preferredRole);
    setAuthModalOpen(true);
  };

  const handleLogout = async () => {
    if (auth) await signOut(auth);
    setAuthUser(null);
    setUserRole(null);
    setRoute('home');
  };

  // STRICTLY NO public Admin link — Admin tab only appears when signed in as verified Admin via Google
  const navLinks: Array<{ id: ActiveRoute; bn: string; en: string }> = [
    { id: 'home', bn: 'হোম', en: 'Home' },
    { id: 'policies', bn: 'নীতিমালা', en: 'Policies' },
    { id: 'guardian', bn: 'অভিভাবক', en: 'Guardian' },
    { id: 'tutor', bn: 'টিউটর', en: 'Tutor' },
    ...(userRole === 'admin' ? [{ id: 'admin' as const, bn: 'অ্যাডমিন', en: 'Admin' }] : []),
  ];

  const openPolicy = (key: PolicyKey) => {
    setSelectedPolicy(key);
    setRoute('policies');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (route === 'admin' && userRole === 'admin') {
    return (
      <>
        <FirebaseSetupBanner lang={lang} />
        <AdminSafetyPanel
          lang={lang}
          adminId={authUser?.uid}
          adminProfile={{
            displayName: authUser?.displayName,
            email: authUser?.email,
            photoURL: authUser?.photoURL,
          }}
          settings={settings}
          onSettingsChange={setSettings}
          tutorProfiles={tutorProfiles}
          guardianProfiles={guardianProfiles}
          activeTuitions={tuitions}
          tuitionPosts={tuitionPosts}
          tuitionApplications={tuitionApplications}
          payments={payments}
          refunds={refunds}
          complaints={complaints}
          emergencies={emergencies}
          restrictions={restrictions}
          contactApprovals={contactApprovals}
          acceptances={acceptances}
          auditLogs={auditLogs}
          onRefresh={() => authUser && loadRoleData(authUser.uid, 'admin')}
          onToggleLang={setLang}
          onBackHome={() => setRoute('home')}
          onSignOut={handleLogout}
        />
        <OfflineIndicator lang={lang} />
      </>
    );
  }

  if (route === 'guardian' || route === 'tutor') {
    const activeDashRole: 'guardian' | 'tutor' = route;
    return (
      <>
        <FirebaseSetupBanner lang={lang} />
        <RoleDashboard
          role={activeDashRole}
          lang={lang}
          userId={authUser?.uid}
          userProfile={{
            displayName: authUser?.displayName,
            email: authUser?.email,
            photoURL: authUser?.photoURL,
          }}
          settings={settings}
          tuitions={tuitions}
          tuitionPosts={tuitionPosts}
          tuitionApplications={activeDashRole === 'tutor' ? tuitionApplications : []}
          payments={payments}
          refunds={refunds}
          complaints={complaints}
          contactApprovals={contactApprovals}
          notifications={notifications}
          wallet={activeDashRole === 'tutor' ? wallet : null}
          walletTransactions={activeDashRole === 'tutor' ? walletTransactions : []}
          onOpenEmergency={() => setEmergencyOpen(true)}
          onRefresh={() => authUser && loadRoleData(authUser.uid, activeDashRole)}
          onToggleLang={setLang}
          onBackHome={() => setRoute('home')}
          onSignOut={authUser ? handleLogout : undefined}
        />

        <EmergencyHelpModal
          open={emergencyOpen}
          onClose={() => setEmergencyOpen(false)}
          lang={lang}
          userId={authUser?.uid}
          userRole={activeDashRole}
        />

        <AuthModal
          open={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          lang={lang}
          initialMode={authModalMode}
          preferredRole={authPreferredRole}
        />

        <OfflineIndicator lang={lang} />

        {authUser && needsOnboarding && (
          <OnboardingModal
            open={needsOnboarding}
            lang={lang}
            uid={authUser.uid}
            email={authUser.email || ''}
            displayName={authUser.displayName || ''}
            defaultRole={activeDashRole}
            onCompleted={async (role) => {
              setNeedsOnboarding(false);
              setUserRole(role);
              setRoute(role);
              await loadRoleData(authUser.uid, role);
            }}
            onCancel={() => {
              setNeedsOnboarding(false);
              setRoute('home');
            }}
          />
        )}
      </>
    );
  }

  return (
    <div
      className={`min-h-screen flex flex-col text-[#063B37] ${
        route === 'home' ? 'bg-grid-surface' : 'bg-[#F3F8F7]'
      }`}
    >
      <FirebaseSetupBanner lang={lang} />

      {/* Top Navigation Bar — strict 3-zone contract */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setRoute('home')}
            className="text-lg font-extrabold tracking-tight text-[#063B37] whitespace-nowrap shrink-0 flex items-center gap-2"
          >
            <ShieldCheck className="w-5 h-5 text-[#01796F]" />
            <span>Tuition Media</span>
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600" aria-label="Main navigation">
            {navLinks.map((link) => {
              const active = route === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => setRoute(link.id)}
                  className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                    active
                      ? 'text-[#01796F] border-[#01796F] font-semibold'
                      : 'border-transparent hover:text-[#063B37]'
                  }`}
                >
                  {lang === 'bn' ? link.bn : link.en}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary action */}
          <div className="flex items-center gap-3 shrink-0">
            {authUser ? (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#063B37] rounded-lg hover:bg-[#094C47] transition-colors whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                {lang === 'bn' ? 'লগআউট' : 'Sign Out'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal('signin')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#01796F] rounded-lg hover:bg-[#01635B] transition-colors whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                {lang === 'bn' ? 'সাইন ইন' : 'Sign In'}
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-t border-slate-200 px-4 py-3 space-y-1">
            {navLinks.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => {
                  setRoute(link.id);
                  setMobileMenuOpen(false);
                }}
                className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
                  route === link.id ? 'bg-[#E6F4F2] text-[#01796F]' : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                {lang === 'bn' ? link.bn : link.en}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Sub-toolbar for Language Switch & Quick Emergency Safety Access */}
      <div className="bg-white border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <Globe className="w-3.5 h-3.5 text-slate-400" />
            <span>{lang === 'bn' ? 'ভাষা:' : 'Language:'}</span>
            <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-md">
              <button
                type="button"
                onClick={() => setLang('bn')}
                className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors ${
                  lang === 'bn' ? 'bg-white text-[#063B37] shadow-sm' : 'text-slate-600 hover:text-[#063B37]'
                }`}
              >
                বাংলা
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors ${
                  lang === 'en' ? 'bg-white text-[#063B37] shadow-sm' : 'text-slate-600 hover:text-[#063B37]'
                }`}
              >
                English
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <PWAInstallButton lang={lang} />
            <button
              type="button"
              onClick={() => setEmergencyOpen(true)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 hover:text-rose-800 whitespace-nowrap"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              {lang === 'bn' ? 'জরুরি সহায়তা (৯৯৯)' : 'Emergency (999)'}
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {route === 'home' && (
          <HomeLauncher
            lang={lang}
            isSignedIn={Boolean(authUser)}
            userRole={userRole}
            settings={settings}
            onHireTutor={() => {
              if (!authUser) openAuthModal('signup', 'guardian');
              else if (!userRole) {
                setAuthPreferredRole('guardian');
                setNeedsOnboarding(true);
              } else setRoute('guardian');
            }}
            onBecomeTutor={() => {
              if (!authUser) openAuthModal('signup', 'tutor');
              else if (!userRole) {
                setAuthPreferredRole('tutor');
                setNeedsOnboarding(true);
              } else setRoute('tutor');
            }}
            onSignIn={() => openAuthModal('signin')}
            onOpenDashboard={() => {
              if (userRole === 'admin') setRoute('admin');
              else if (userRole === 'tutor') setRoute('tutor');
              else if (userRole === 'guardian') setRoute('guardian');
              else setNeedsOnboarding(true);
            }}
            onOpenPolicy={(key) => openPolicy(key)}
            onOpenSupport={() => setRoute(userRole === 'tutor' ? 'tutor' : 'guardian')}
            onOpenEmergency={() => setEmergencyOpen(true)}
          />
        )}

        {route === 'policies' && (
          <PolicyViewer
            lang={lang}
            selectedKey={selectedPolicy}
            onSelectKey={setSelectedPolicy}
            currentUserId={authUser?.uid}
            currentRole={userRole || undefined}
          />
        )}
      </main>

      <footer className="bg-white border-t border-slate-200 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} Tuition Media Bangladesh. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" onClick={() => openPolicy('terms')} className="hover:text-[#063B37]">
              Terms
            </button>
            <button type="button" onClick={() => openPolicy('privacy')} className="hover:text-[#063B37]">
              Privacy
            </button>
            <button type="button" onClick={() => openPolicy('harassment_policy')} className="hover:text-[#063B37]">
              Anti-Harassment
            </button>
            <button type="button" onClick={() => openPolicy('refund_policy')} className="hover:text-[#063B37]">
              Refund Policy
            </button>
          </div>
        </div>
      </footer>

      <EmergencyHelpModal
        open={emergencyOpen}
        onClose={() => setEmergencyOpen(false)}
        lang={lang}
        userId={authUser?.uid}
        userRole={userRole === 'tutor' ? 'tutor' : 'guardian'}
      />

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        lang={lang}
        initialMode={authModalMode}
        preferredRole={authPreferredRole}
      />

      <OfflineIndicator lang={lang} />

      {authUser && needsOnboarding && (
        <OnboardingModal
          open={needsOnboarding}
          lang={lang}
          uid={authUser.uid}
          email={authUser.email || ''}
          displayName={authUser.displayName || ''}
          defaultRole={authPreferredRole}
          onCompleted={async (role) => {
            setNeedsOnboarding(false);
            setUserRole(role);
            setRoute(role);
            await loadRoleData(authUser.uid, role);
          }}
          onCancel={() => {
            setNeedsOnboarding(false);
            setRoute('home');
          }}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <TuitionMediaApp />
    </ErrorBoundary>
  );
}
