import React, { useState } from 'react';
import {
  Bell,
  BookOpen,
  BookOpenCheck,
  CalendarDays,
  ChevronDown,
  CreditCard,
  Globe,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  PhoneOff,
  PlusCircle,
  RefreshCcw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import adminBannerImg from '../assets/images/admin_welcome_banner_1798567403426.jpg';
import type {
  ActiveTuitionDoc,
  ComplaintDoc,
  ContactApprovalDoc,
  Language,
  NotificationDoc,
  PaymentDoc,
  PolicyKey,
  RefundRequestDoc,
  SystemSettingsDoc,
  TuitionApplicationDoc,
  TuitionPostDoc,
  TutorWalletDoc,
  WalletTransactionDoc,
} from '../types/tuition';
import { ComplaintFormPanel } from './ComplaintFormPanel';
import { ContactPrivacyPanel } from './ContactPrivacyPanel';
import { PaymentPanel } from './PaymentPanel';
import { PolicyViewer } from './PolicyViewer';
import { RefundPanel } from './RefundPanel';
import { StatusBadge } from './StatusBadge';
import { TuitionBoardPanel } from './TuitionBoardPanel';
import { TutorProfilePanel } from './TutorProfilePanel';

interface UserProfileInfo {
  displayName?: string | null;
  email?: string | null;
  photoURL?: string | null;
}

interface RoleDashboardProps {
  role: 'guardian' | 'tutor';
  lang: Language;
  userId?: string;
  userProfile?: UserProfileInfo;
  settings: SystemSettingsDoc;
  tuitions: ActiveTuitionDoc[];
  tuitionPosts: TuitionPostDoc[];
  tuitionApplications: TuitionApplicationDoc[];
  payments: PaymentDoc[];
  refunds: RefundRequestDoc[];
  complaints: ComplaintDoc[];
  contactApprovals: ContactApprovalDoc[];
  notifications: NotificationDoc[];
  wallet: TutorWalletDoc | null;
  walletTransactions: WalletTransactionDoc[];
  onOpenEmergency: () => void;
  onRefresh?: () => void;
  onToggleLang?: (lang: Language) => void;
  onBackHome?: () => void;
  onSignOut?: () => void;
}

type DashboardSection =
  | 'overview'
  | 'tuition_board'
  | 'profile'
  | 'payments'
  | 'refunds'
  | 'complaints'
  | 'privacy'
  | 'policies'
  | 'notifications';

function TuitionLogoMark() {
  return (
    <svg viewBox="0 0 48 48" className="w-10 h-10 shrink-0" aria-hidden="true">
      <path d="M24 8L6 16l18 8 18-8-18-8z" fill="#FFFFFF" />
      <path d="M12 20.5V29c0 3 5.4 6 12 6s12-3 12-6v-8.5L24 26l-12-5.5z" fill="#99F6E4" opacity="0.9" />
      <path d="M40 17v10" stroke="#FBBF24" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="40" cy="28.5" r="2" fill="#FBBF24" />
    </svg>
  );
}

export function RoleDashboard({
  role,
  lang,
  userId,
  userProfile,
  settings,
  tuitions,
  tuitionPosts,
  tuitionApplications,
  payments,
  refunds,
  complaints,
  contactApprovals,
  notifications,
  wallet,
  walletTransactions,
  onOpenEmergency,
  onRefresh,
  onToggleLang,
  onBackHome,
  onSignOut,
}: RoleDashboardProps) {
  const [section, setSection] = useState<DashboardSection>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [policyKey, setPolicyKey] = useState<PolicyKey>(
    role === 'tutor' ? 'tutor_safety' : 'guardian_safety'
  );

  const userName =
    userProfile?.displayName?.trim() ||
    (role === 'tutor' ? (lang === 'bn' ? 'শিক্ষক' : 'Teacher') : lang === 'bn' ? 'অভিভাবক' : 'Guardian');
  const initials =
    userName
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() || '')
      .join('') || (role === 'tutor' ? 'TR' : 'GR');
  const unreadNotifications = notifications.filter((n) => !n.read).length;

  const openPostsCount = tuitionPosts.filter((p) => p.status === 'open').length;

  const navItems: Array<{
    id: DashboardSection;
    bn: string;
    en: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'overview', bn: 'ড্যাশবোর্ড', en: 'Dashboard', icon: LayoutDashboard },
    {
      id: 'tuition_board',
      bn: role === 'guardian' ? 'টিউশন পোস্ট ও তালিকা' : 'নতুন টিউশন সমূহ',
      en: role === 'guardian' ? 'Post & My Tuitions' : 'Available Tuitions',
      icon: role === 'guardian' ? PlusCircle : BookOpen,
      badge: role === 'guardian' ? tuitionPosts.length : openPostsCount,
    },
    ...(role === 'tutor'
      ? [{ id: 'profile' as const, bn: 'আমার প্রোফাইল', en: 'My Tutor Profile', icon: UserCheck }]
      : []),
    { id: 'payments', bn: 'বিকাশ পেমেন্ট', en: 'bKash Payments', icon: CreditCard },
    ...(role === 'tutor'
      ? [{ id: 'refunds' as const, bn: 'রিফান্ড ও ওয়ালেট', en: 'Refunds & Wallet', icon: RefreshCcw }]
      : []),
    { id: 'complaints', bn: 'অভিযোগ ও রিপোর্ট', en: 'Complaints & Reports', icon: ShieldAlert },
    { id: 'privacy', bn: 'ফোন নম্বর গোপনীয়তা', en: 'Phone Privacy', icon: PhoneOff },
    { id: 'policies', bn: 'নীতিমালা ও আচরণবিধি', en: 'Safety & Policies', icon: BookOpenCheck },
    {
      id: 'notifications',
      bn: 'নোটিফিকেশন',
      en: 'Notifications',
      icon: Bell,
      badge: unreadNotifications > 0 ? unreadNotifications : undefined,
    },
  ];

  const navigateTo = (next: DashboardSection) => {
    setSection(next);
    setMobileNavOpen(false);
    setProfileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navItemClass = (active: boolean) =>
    `w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-semibold transition-colors whitespace-nowrap ${
      active
        ? 'bg-[#01796F] text-white'
        : 'text-[#D7EAE7]/85 hover:bg-white/8 hover:text-white'
    }`;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#062B28] text-white select-none">
      <div className="px-5 pt-6 pb-5 flex flex-col items-center text-center border-b border-white/10 relative">
        <button
          type="button"
          onClick={() => navigateTo('overview')}
          className="flex flex-col items-center gap-1 mx-auto"
        >
          <TuitionLogoMark />
          <span className="text-lg font-extrabold tracking-tight text-white">Tuition Media</span>
          <span className="text-[11px] font-medium text-[#99D6CE] tracking-wide">
            {role === 'tutor'
              ? lang === 'bn'
                ? 'শিক্ষক প্যানেল'
                : 'Teacher Workspace'
              : lang === 'bn'
                ? 'অভিভাবক প্যানেল'
                : 'Guardian Workspace'}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 absolute right-3 top-4"
          aria-label="Close menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateTo(item.id)}
              className={navItemClass(active)}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="flex-1 text-left truncate">{lang === 'bn' ? item.bn : item.en}</span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-white/15 text-white tabular-nums">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10 space-y-1.5">
        <button
          type="button"
          onClick={onOpenEmergency}
          className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold transition-colors"
        >
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{lang === 'bn' ? 'জরুরি সহায়তা (999)' : 'Emergency Help'}</span>
        </button>
        {onBackHome && (
          <button
            type="button"
            onClick={onBackHome}
            className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold text-[#D7EAE7]/90 hover:bg-white/8 hover:text-white transition-colors"
          >
            <Home className="w-4 h-4 shrink-0" />
            <span>{lang === 'bn' ? 'মূল অ্যাপে ফিরুন' : 'Back to App'}</span>
          </button>
        )}
        {onSignOut && (
          <button
            type="button"
            onClick={onSignOut}
            className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-200 hover:bg-rose-500/20 hover:text-white transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>{lang === 'bn' ? 'সাইন আউট' : 'Sign Out'}</span>
          </button>
        )}
      </div>
    </div>
  );

  const todayLabel = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="min-h-screen bg-[#F3F8F7] flex">
      {/* Desktop Fixed Dark Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen overflow-hidden">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileNavOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] h-full z-10">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean White Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 min-w-0 max-w-xl">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 shrink-0"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (section === 'overview' && e.target.value.trim().length > 0) {
                    setSection('tuition_board');
                  }
                }}
                placeholder={
                  role === 'tutor'
                    ? lang === 'bn'
                      ? 'টিউশন, এলাকা বা শ্রেণি খুঁজুন...'
                      : 'Search open tuitions, class, or area...'
                    : lang === 'bn'
                      ? 'আমার টিউশন পোস্ট খুঁজুন...'
                      : 'Search my tuition posts...'
                }
                className="w-full pl-10 pr-4 py-2 text-sm bg-slate-100 border border-transparent focus:border-[#01796F] focus:bg-white rounded-xl outline-none transition-colors"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {onToggleLang && (
              <div className="hidden sm:inline-flex items-center p-0.5 bg-slate-100 rounded-lg text-xs">
                <Globe className="w-3.5 h-3.5 text-slate-400 ml-2 mr-1" />
                <button
                  type="button"
                  onClick={() => onToggleLang('bn')}
                  className={`px-2 py-1 font-semibold rounded-md transition-colors ${
                    lang === 'bn' ? 'bg-white text-[#063B37]' : 'text-slate-500 hover:text-[#063B37]'
                  }`}
                >
                  বাংলা
                </button>
                <button
                  type="button"
                  onClick={() => onToggleLang('en')}
                  className={`px-2 py-1 font-semibold rounded-md transition-colors ${
                    lang === 'en' ? 'bg-white text-[#063B37]' : 'text-slate-500 hover:text-[#063B37]'
                  }`}
                >
                  EN
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => navigateTo('notifications')}
              className="relative p-2 rounded-xl text-slate-600 hover:bg-slate-100 transition-colors"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadNotifications > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadNotifications}
                </span>
              )}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="flex items-center gap-2.5 pl-1 pr-2 py-1 rounded-xl hover:bg-slate-100 transition-colors"
              >
                {userProfile?.photoURL ? (
                  <img
                    src={userProfile.photoURL}
                    alt={userName}
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-[#01796F] text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {initials}
                  </div>
                )}
                <div className="hidden md:block text-left leading-tight">
                  <p className="text-xs font-bold text-[#063B37] max-w-[120px] truncate">{userName}</p>
                  <p className="text-[11px] text-slate-500 capitalize">{role === 'tutor' ? 'Teacher' : 'Guardian'}</p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden md:block" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-lg p-2 z-50">
                  {userProfile?.email && (
                    <div className="px-3 py-2 border-b border-slate-100 mb-1">
                      <p className="text-xs font-bold text-[#063B37] truncate">{userName}</p>
                      <p className="text-[11px] text-slate-500 truncate">{userProfile.email}</p>
                    </div>
                  )}
                  {onBackHome && (
                    <button
                      type="button"
                      onClick={onBackHome}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 rounded-lg"
                    >
                      <Home className="w-3.5 h-3.5" />
                      {lang === 'bn' ? 'মূল অ্যাপে ফিরুন' : 'Back to App'}
                    </button>
                  )}
                  {onSignOut && (
                    <button
                      type="button"
                      onClick={onSignOut}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 rounded-lg"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      {lang === 'bn' ? 'সাইন আউট' : 'Sign Out'}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Workspace Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-7 space-y-6 max-w-[1600px] w-full mx-auto">
          {section === 'overview' && (
            <div className="space-y-6">
              {/* Welcome Banner Matching Admin Design */}
              <div className="relative overflow-hidden rounded-2xl border border-[#D4E7E4] bg-[#EDF6F5] min-h-[126px] flex flex-col md:flex-row md:items-center justify-between gap-4 px-6 py-6">
                <img
                  src={adminBannerImg}
                  alt="Tuition Media education backdrop"
                  referrerPolicy="no-referrer"
                  className="pointer-events-none hidden md:block absolute right-0 top-0 h-full w-auto max-w-[55%] object-cover object-right opacity-95"
                />
                <div className="relative z-10 max-w-xl">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#01796F] text-white flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <h1 className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-[#063B37] leading-tight">
                      {role === 'tutor'
                        ? lang === 'bn'
                          ? 'শিক্ষক ড্যাশবোর্ড'
                          : 'Teacher Dashboard'
                        : lang === 'bn'
                          ? 'অভিভাবক ড্যাশবোর্ড'
                          : 'Guardian Dashboard'}
                    </h1>
                  </div>
                  <p className="text-sm text-[#2A5550] mt-2">
                    {role === 'tutor'
                      ? lang === 'bn'
                        ? `স্বাগতম, ${userName}! নতুন টিউশন পোস্ট দেখুন এবং আগ্রহী হলে আবেদন করুন।`
                        : `Welcome back, ${userName}! Browse open tuition posts and express your interest.`
                      : lang === 'bn'
                        ? `স্বাগতম, ${userName}! নতুন টিউশন পোস্ট করুন এবং নিরাপদে পেমেন্ট ও যোগাযোগ পরিচালনা করুন।`
                        : `Welcome back, ${userName}! Post tuition requests and manage safety & payments.`}
                  </p>
                </div>

                <div className="relative z-10 flex items-center gap-2 bg-white/95 border border-[#CDE3DF] rounded-xl px-3.5 py-2 text-xs font-semibold text-[#063B37] shrink-0 self-start md:self-center">
                  <CalendarDays className="w-4 h-4 text-[#01796F] shrink-0" />
                  <span className="tabular-nums whitespace-nowrap">{todayLabel}</span>
                </div>
              </div>

              {/* 4 Pastel KPI Cards Matching Admin Design */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <button
                  type="button"
                  onClick={() => navigateTo('tuition_board')}
                  className="text-left rounded-2xl bg-[#E9F5F3] border border-[#CFE6E2] p-4 flex items-center gap-3.5 hover:border-[#01796F]/50 transition-colors"
                >
                  <div className="w-12 h-12 rounded-full bg-[#01796F] text-white flex items-center justify-center shrink-0">
                    <BookOpen className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-2xl font-extrabold font-mono tabular-nums text-[#063B37] leading-tight">
                      {role === 'guardian' ? tuitionPosts.length : openPostsCount}
                    </p>
                    <p className="text-xs font-semibold text-[#2B5953] mt-0.5 truncate">
                      {role === 'guardian'
                        ? lang === 'bn'
                          ? 'আমার টিউশন পোস্ট'
                          : 'My Tuition Posts'
                        : lang === 'bn'
                          ? 'খোলা টিউশন পোস্ট'
                          : 'Open Tuition Posts'}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => navigateTo('tuition_board')}
                  className="text-left rounded-2xl bg-[#EAF8F1] border border-[#CBEAD9] p-4 flex items-center gap-3.5 hover:border-emerald-500/50 transition-colors"
                >
                  <div className="w-12 h-12 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    {role === 'tutor' ? <Send className="w-5 h-5" /> : <ShieldCheck className="w-6 h-6" />}
                  </div>
                  <div className="min-w-0">
                    <p className="text-2xl font-extrabold font-mono tabular-nums text-[#063B37] leading-tight">
                      {role === 'tutor' ? tuitionApplications.length : tuitions.length}
                    </p>
                    <p className="text-xs font-semibold text-emerald-900 mt-0.5 truncate">
                      {role === 'tutor'
                        ? lang === 'bn'
                          ? 'আমার আগ্রহ পাঠানো'
                          : 'My Interests Sent'
                        : lang === 'bn'
                          ? 'সক্রিয় টিউশন'
                          : 'Active Tuitions'}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => navigateTo('payments')}
                  className="text-left rounded-2xl bg-[#FEF5E6] border border-[#F8DFB3] p-4 flex items-center gap-3.5 hover:border-amber-500/50 transition-colors"
                >
                  <div className="w-12 h-12 rounded-full bg-amber-500 text-white flex items-center justify-center shrink-0">
                    <Wallet className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-2xl font-extrabold font-mono tabular-nums text-[#063B37] leading-tight">
                      {payments.length}
                    </p>
                    <p className="text-xs font-semibold text-amber-950 mt-0.5 truncate">
                      {lang === 'bn' ? 'পেমেন্ট রেকর্ড' : 'Payment Records'}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => navigateTo('complaints')}
                  className="text-left rounded-2xl bg-[#FDEFF2] border border-[#F7D1DA] p-4 flex items-center gap-3.5 hover:border-rose-500/50 transition-colors"
                >
                  <div className="w-12 h-12 rounded-full bg-rose-500 text-white flex items-center justify-center shrink-0">
                    <ShieldAlert className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-2xl font-extrabold font-mono tabular-nums text-[#063B37] leading-tight">
                      {complaints.length}
                    </p>
                    <p className="text-xs font-semibold text-rose-950 mt-0.5 truncate">
                      {lang === 'bn' ? 'অভিযোগ ও রিপোর্ট' : 'Submitted Reports'}
                    </p>
                  </div>
                </button>
              </div>

              {/* Quick Actions + Safety Advisory */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
                <div className="xl:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 flex flex-col">
                  <div className="pb-3 border-b border-slate-100">
                    <h3 className="text-sm font-bold text-[#063B37] flex items-center gap-2">
                      <Zap className="w-4 h-4 text-[#01796F]" />
                      {lang === 'bn' ? 'দ্রুত কাজসমূহ' : 'Quick Actions'}
                    </h3>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4 flex-1">
                    <button
                      type="button"
                      onClick={() => navigateTo('tuition_board')}
                      className="rounded-xl bg-[#E6F4F2] border border-[#C6E3DF] p-3.5 flex flex-col items-center justify-center gap-2 text-center hover:border-[#01796F]/60 transition-colors"
                    >
                      {role === 'guardian' ? (
                        <PlusCircle className="w-6 h-6 text-[#01796F]" />
                      ) : (
                        <BookOpen className="w-6 h-6 text-[#01796F]" />
                      )}
                      <span className="text-xs font-bold text-[#063B37] leading-tight">
                        {role === 'guardian'
                          ? lang === 'bn'
                            ? 'টিউশন পোস্ট'
                            : 'Post Tuition'
                          : lang === 'bn'
                            ? 'টিউশন খুঁজুন'
                            : 'Find Tuitions'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('payments')}
                      className="rounded-xl bg-[#FEF5E6] border border-[#F8DFB3] p-3.5 flex flex-col items-center justify-center gap-2 text-center hover:border-amber-500/60 transition-colors"
                    >
                      <CreditCard className="w-6 h-6 text-amber-600" />
                      <span className="text-xs font-bold text-[#063B37] leading-tight">
                        {lang === 'bn' ? 'বিকাশ TrxID' : 'bKash Payment'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo(role === 'tutor' ? 'profile' : 'privacy')}
                      className="rounded-xl bg-[#E9F7F1] border border-[#CBEAD9] p-3.5 flex flex-col items-center justify-center gap-2 text-center hover:border-emerald-500/60 transition-colors"
                    >
                      {role === 'tutor' ? (
                        <UserCheck className="w-6 h-6 text-emerald-700" />
                      ) : (
                        <PhoneOff className="w-6 h-6 text-emerald-700" />
                      )}
                      <span className="text-xs font-bold text-[#063B37] leading-tight">
                        {role === 'tutor'
                          ? lang === 'bn'
                            ? 'আমার প্রোফাইল'
                            : 'My Profile'
                          : lang === 'bn'
                            ? 'ফোন প্রাইভেসি'
                            : 'Phone Privacy'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('complaints')}
                      className="rounded-xl bg-[#F2EEFD] border border-[#DDD3FA] p-3.5 flex flex-col items-center justify-center gap-2 text-center hover:border-violet-500/60 transition-colors"
                    >
                      <ShieldAlert className="w-6 h-6 text-violet-700" />
                      <span className="text-xs font-bold text-[#063B37] leading-tight">
                        {lang === 'bn' ? 'অভিযোগ দিন' : 'File Report'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('policies')}
                      className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex flex-col items-center justify-center gap-2 text-center hover:border-[#01796F]/50 transition-colors"
                    >
                      <BookOpenCheck className="w-6 h-6 text-[#063B37]" />
                      <span className="text-xs font-bold text-[#063B37] leading-tight">
                        {lang === 'bn' ? 'নীতিমালা' : 'Safety Policy'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={onOpenEmergency}
                      className="rounded-xl bg-[#FDEFF2] border border-[#F7D1DA] p-3.5 flex flex-col items-center justify-center gap-2 text-center hover:border-rose-500/60 transition-colors"
                    >
                      <ShieldAlert className="w-6 h-6 text-rose-600" />
                      <span className="text-xs font-bold text-rose-900 leading-tight">
                        {lang === 'bn' ? 'জরুরি (৯৯৯)' : 'Emergency'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Live Active Tuitions Table */}
                <div className="xl:col-span-7 bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col">
                  <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#063B37]">
                      {lang === 'bn' ? 'চলমান টিউশন ও বেতন তালিকা' : 'Active Tuition Schedule & Salary'}
                    </h3>
                    <span className="text-xs font-mono tabular-nums text-slate-500">
                      {tuitions.length} total
                    </span>
                  </div>
                  {tuitions.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center px-6 py-10 text-center text-sm text-slate-500 gap-3">
                      <p>
                        {lang === 'bn'
                          ? 'কোনো সক্রিয় টিউশন এখনো যুক্ত হয়নি।'
                          : 'No active tuitions assigned yet.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => navigateTo('tuition_board')}
                        className="px-4 py-2 text-xs font-semibold text-white bg-[#01796F] rounded-xl hover:bg-[#01635B]"
                      >
                        {role === 'guardian'
                          ? lang === 'bn'
                            ? 'টিউশন পোস্ট দেখুন / করুন'
                            : 'Post or View Tuitions'
                          : lang === 'bn'
                            ? 'নতুন টিউশন দেখুন'
                            : 'Browse Open Tuitions'}
                      </button>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                          <tr>
                            <th className="px-5 py-3">Title</th>
                            <th className="px-5 py-3 text-right">Salary</th>
                            <th className="px-5 py-3 text-right">Due</th>
                            <th className="px-5 py-3">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {tuitions.map((t) => (
                            <tr key={t.tuitionId}>
                              <td className="px-5 py-3 font-medium text-[#063B37]">{t.title}</td>
                              <td className="px-5 py-3 text-right font-mono tabular-nums">
                                ৳{t.monthlyTuitionSalary.toLocaleString()}
                              </td>
                              <td className="px-5 py-3 text-right font-mono tabular-nums">
                                ৳{t.dueSalary.toLocaleString()}
                              </td>
                              <td className="px-5 py-3">
                                <StatusBadge status={t.status} lang={lang} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>

              {role === 'tutor' && (
                <div className="bg-[#E9F7F1] border border-[#BCE5D2] rounded-2xl p-5 flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div className="text-sm text-[#063B37] space-y-1">
                    <p className="font-bold">
                      {lang === 'bn'
                        ? 'মহিলা ও সকল শিক্ষকের নিরাপত্তা পরামর্শ'
                        : 'Safety Advisory for Female & All Teachers'}
                    </p>
                    <p className="text-[#2B5953] leading-relaxed text-xs sm:text-sm">
                      {lang === 'bn'
                        ? 'প্রথমবার অভিভাবকের বাসায় যাওয়ার সময় বিশ্বস্ত অভিভাবক বা পরিবারের সদস্যকে সঙ্গে রাখার পরামর্শ দেওয়া হচ্ছে। এটি বাধ্যতামূলক নয় এবং কোনো নিরাপত্তা ঘটনার দায় কখনো শিক্ষকের ওপর চাপানো হবে না।'
                        : 'Female teachers are advised to bring a trusted family member on first visits. This is strictly advisory, never mandatory, and fault is never placed on the teacher.'}
                    </p>
                  </div>
                </div>
              )}

              {/* Embedded Live Tuition Board Right Below on Overview */}
              <TuitionBoardPanel
                role={role}
                lang={lang}
                userId={userId}
                posts={tuitionPosts}
                applications={tuitionApplications}
                searchQuery={searchQuery}
                onRefresh={onRefresh}
              />
            </div>
          )}

          {section === 'tuition_board' && (
            <TuitionBoardPanel
              role={role}
              lang={lang}
              userId={userId}
              posts={tuitionPosts}
              applications={tuitionApplications}
              searchQuery={searchQuery}
              onRefresh={onRefresh}
            />
          )}

          {section === 'profile' && role === 'tutor' && (
            <TutorProfilePanel lang={lang} userId={userId} />
          )}

          {section === 'payments' && (
            <PaymentPanel
              lang={lang}
              userId={userId}
              userRole={role}
              settings={settings}
              payments={payments}
              onSubmitted={onRefresh}
            />
          )}

          {section === 'refunds' && role === 'tutor' && (
            <RefundPanel
              lang={lang}
              userId={userId}
              settings={settings}
              wallet={wallet}
              transactions={walletTransactions}
              refunds={refunds}
              onSubmitted={onRefresh}
            />
          )}

          {section === 'complaints' && (
            <ComplaintFormPanel
              lang={lang}
              userId={userId}
              userRole={role}
              complaints={complaints}
              onSubmitted={onRefresh}
            />
          )}

          {section === 'privacy' && (
            <ContactPrivacyPanel
              lang={lang}
              userId={userId}
              userRole={role}
              approvals={contactApprovals}
              onChanged={onRefresh}
            />
          )}

          {section === 'policies' && (
            <PolicyViewer
              lang={lang}
              selectedKey={policyKey}
              onSelectKey={setPolicyKey}
              currentUserId={userId}
              currentRole={role}
            />
          )}

          {section === 'notifications' && (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100">
                <h3 className="text-sm font-bold text-[#063B37]">
                  {lang === 'bn' ? 'নোটিফিকেশন কেন্দ্র' : 'Notification Center'}
                </h3>
              </div>
              {notifications.length === 0 ? (
                <div className="px-6 py-10 text-center text-sm text-slate-500">
                  {lang === 'bn' ? 'কোনো নতুন নোটিফিকেশন নেই।' : 'No notifications yet.'}
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {notifications.map((n) => (
                    <div key={n.notificationId} className="p-5">
                      <p className="text-sm font-semibold text-[#063B37]">{n.title}</p>
                      <p className="text-xs text-slate-600 mt-1">{n.body}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
