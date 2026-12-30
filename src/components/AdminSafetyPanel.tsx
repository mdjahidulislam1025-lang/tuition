import React, { useEffect, useMemo, useState } from 'react';
import {
  Ban,
  Bell,
  BookOpen,
  BookOpenCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Copy,
  CreditCard,
  FileClock,
  Globe,
  History,
  Home,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  PhoneOff,
  RefreshCcw,
  Save,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { isFirebaseConfigured } from '../lib/firebase';
import {
  applyAccountRestriction,
  fetchPrivateContact,
  getStorageFileUrl,
  invokeDecideContactApproval,
  invokeProcessRefundDecision,
  saveSystemSettings,
  updateComplaintByAdmin,
  updateEmergencyByAdmin,
  updateTuitionApplicationByAdmin,
  verifyGuardianByAdmin,
  verifyPaymentByAdmin,
  verifyTutorByAdmin,
} from '../lib/firestoreService';
import type {
  AccountRestrictionDoc,
  ActiveTuitionDoc,
  AdminAuditLogDoc,
  ComplaintDoc,
  ComplaintStatus,
  ContactApprovalDoc,
  EmergencyReportDoc,
  GuardianProfileDoc,
  Language,
  PaymentDoc,
  PolicyAcceptanceDoc,
  PolicyKey,
  PrivateContactDoc,
  RefundCalculationBase,
  RefundRequestDoc,
  SystemSettingsDoc,
  TuitionApplicationDoc,
  TuitionPostDoc,
  TutorProfileDoc,
} from '../types/tuition';
import { AdminDashboardOverview } from './AdminDashboardOverview';
import { PolicyViewer } from './PolicyViewer';
import { StatusBadge } from './StatusBadge';

export type AdminSubTab =
  | 'dashboard'
  | 'tutor_verification'
  | 'guardian_verification'
  | 'tuition_management'
  | 'tutor_safety'
  | 'guardian_safety'
  | 'tutor_code_of_conduct'
  | 'payment_policy'
  | 'refund_management'
  | 'complaint_management'
  | 'emergency_reports'
  | 'suspended_accounts'
  | 'contact_approvals'
  | 'policy_acceptances'
  | 'financial_audit_logs'
  | 'policy_versions';

interface AdminProfileInfo {
  displayName?: string | null;
  email?: string | null;
  photoURL?: string | null;
}

interface AdminSafetyPanelProps {
  lang: Language;
  adminId?: string;
  adminProfile?: AdminProfileInfo;
  settings: SystemSettingsDoc;
  onSettingsChange: (next: SystemSettingsDoc) => void;
  tutorProfiles: TutorProfileDoc[];
  guardianProfiles: GuardianProfileDoc[];
  activeTuitions?: ActiveTuitionDoc[];
  tuitionPosts?: TuitionPostDoc[];
  tuitionApplications?: TuitionApplicationDoc[];
  payments: PaymentDoc[];
  refunds: RefundRequestDoc[];
  complaints: ComplaintDoc[];
  emergencies: EmergencyReportDoc[];
  restrictions: AccountRestrictionDoc[];
  contactApprovals: ContactApprovalDoc[];
  acceptances: PolicyAcceptanceDoc[];
  auditLogs: AdminAuditLogDoc[];
  onRefresh?: () => void;
  onToggleLang?: (lang: Language) => void;
  onBackHome?: () => void;
  onSignOut?: () => void;
}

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

export function AdminSafetyPanel({
  lang,
  adminId,
  adminProfile,
  settings,
  onSettingsChange,
  tutorProfiles,
  guardianProfiles,
  activeTuitions = [],
  tuitionPosts = [],
  tuitionApplications = [],
  payments,
  refunds,
  complaints,
  emergencies,
  restrictions,
  contactApprovals,
  acceptances,
  auditLogs,
  onRefresh,
  onToggleLang,
  onBackHome,
  onSignOut,
}: AdminSafetyPanelProps) {
  const [subTab, setSubTab] = useState<AdminSubTab>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [usersGroupOpen, setUsersGroupOpen] = useState(true);
  const [safetyGroupOpen, setSafetyGroupOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [bellOpen, setBellOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const [draftSettings, setDraftSettings] = useState<SystemSettingsDoc>(settings);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [refundAmounts, setRefundAmounts] = useState<Record<string, string>>({});
  const [refundNotes, setRefundNotes] = useState<Record<string, string>>({});
  const [complaintNotes, setComplaintNotes] = useState<Record<string, string>>({});
  const [restrictUserId, setRestrictUserId] = useState('');
  const [restrictAction, setRestrictAction] = useState<
    'warning' | 'temporary_suspension' | 'restricted' | 'permanent_ban' | 'protective_hold' | 'restored'
  >('warning');
  const [restrictReason, setRestrictReason] = useState('');

  const [selectedTutor, setSelectedTutor] = useState<TutorProfileDoc | null>(null);
  const [selectedTutorContact, setSelectedTutorContact] = useState<PrivateContactDoc | null>(null);
  const [selectedPhotoUrl, setSelectedPhotoUrl] = useState<string | null>(null);
  const [selectedIdUrl, setSelectedIdUrl] = useState<string | null>(null);
  const [loadingTutorDetails, setLoadingTutorDetails] = useState(false);

  const [selectedGuardian, setSelectedGuardian] = useState<GuardianProfileDoc | null>(null);
  const [selectedGuardianContact, setSelectedGuardianContact] = useState<PrivateContactDoc | null>(null);
  const [loadingGuardianDetails, setLoadingGuardianDetails] = useState(false);
  const [copiedTrxId, setCopiedTrxId] = useState<string | null>(null);

  useEffect(() => {
    setDraftSettings(settings);
  }, [settings]);

  const adminName = adminProfile?.displayName?.trim() || 'Admin';
  const adminEmail = adminProfile?.email || '';
  const adminInitials = adminName
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() || '')
    .join('') || 'AD';

  const handleCopyTrxId = async (trxId: string) => {
    try {
      await navigator.clipboard.writeText(trxId);
      setCopiedTrxId(trxId);
      window.setTimeout(() => setCopiedTrxId(null), 1800);
    } catch {
      setCopiedTrxId(null);
    }
  };

  const navigateTo = (tab: AdminSubTab) => {
    setSubTab(tab);
    setFeedback(null);
    setMobileNavOpen(false);
    setBellOpen(false);
    setProfileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleInspectTutor = async (tutor: TutorProfileDoc) => {
    setSubTab('tutor_verification');
    setMobileNavOpen(false);
    setBellOpen(false);
    setSelectedTutor(tutor);
    setSelectedTutorContact(null);
    setSelectedPhotoUrl(null);
    setSelectedIdUrl(null);
    setLoadingTutorDetails(true);
    try {
      const [contact, photo] = await Promise.all([
        fetchPrivateContact(tutor.uid),
        tutor.photoPath ? getStorageFileUrl(tutor.photoPath) : Promise.resolve(null),
      ]);
      setSelectedTutorContact(contact);
      setSelectedPhotoUrl(photo);
      if (contact?.studentIdPath) {
        const idUrl = await getStorageFileUrl(contact.studentIdPath);
        setSelectedIdUrl(idUrl);
      }
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Failed to load private tutor details.' });
    } finally {
      setLoadingTutorDetails(false);
    }
  };

  const handleInspectGuardian = async (guardian: GuardianProfileDoc) => {
    setSubTab('guardian_verification');
    setMobileNavOpen(false);
    setBellOpen(false);
    setSelectedGuardian(guardian);
    setSelectedGuardianContact(null);
    setLoadingGuardianDetails(true);
    try {
      const contact = await fetchPrivateContact(guardian.uid);
      setSelectedGuardianContact(contact);
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Failed to load private guardian details.' });
    } finally {
      setLoadingGuardianDetails(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!adminId || !isFirebaseConfigured) {
      setFeedback({
        type: 'err',
        text:
          lang === 'bn'
            ? 'Firestore-এ Admin Settings সংরক্ষণ করতে Firebase সংযোগ ও Admin লগইন প্রয়োজন।'
            : 'Firebase connection and authorized Admin sign-in are required to persist settings.',
      });
      return;
    }

    setSaving(true);
    try {
      await saveSystemSettings(adminId, draftSettings);
      onSettingsChange(draftSettings);
      setFeedback({
        type: 'ok',
        text:
          lang === 'bn'
            ? 'সিস্টেম সেটিংস ও অডিট লগ সফলভাবে সংরক্ষিত হয়েছে।'
            : 'System settings saved and logged to adminAuditLogs.',
      });
      onRefresh?.();
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Save failed.' });
    } finally {
      setSaving(false);
    }
  };

  const handlePaymentAction = async (paymentId: string, decision: 'verified_paid' | 'rejected') => {
    setFeedback(null);
    if (!adminId || !isFirebaseConfigured) {
      setFeedback({
        type: 'err',
        text:
          lang === 'bn'
            ? 'পেমেন্ট যাচাই করতে Firebase সংযোগ ও Admin লগইন প্রয়োজন।'
            : 'Firebase connection and authorized Admin sign-in are required.',
      });
      return;
    }
    try {
      await verifyPaymentByAdmin({ adminId, paymentId, decision });
      setFeedback({
        type: 'ok',
        text:
          lang === 'bn'
            ? `পেমেন্ট ${paymentId} সফলভাবে ${decision === 'verified_paid' ? 'Verified Paid' : 'Rejected'} করা হয়েছে।`
            : `Payment ${paymentId} updated to ${decision}.`,
      });
      onRefresh?.();
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Action failed.' });
    }
  };

  const handleRefundAction = async (
    refundId: string,
    decision: 'approved' | 'rejected' | 'refunded_to_wallet'
  ) => {
    setFeedback(null);
    const amount = Number(refundAmounts[refundId] || 0);
    const note = refundNotes[refundId] || '';
    try {
      await invokeProcessRefundDecision(refundId, decision, amount, note);
      setFeedback({ type: 'ok', text: `Refund ${refundId} updated to ${decision}.` });
      onRefresh?.();
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Refund action failed.' });
    }
  };

  const handleContactAction = async (approvalId: string, decision: 'approved' | 'revoked' | 'rejected') => {
    setFeedback(null);
    try {
      await invokeDecideContactApproval(approvalId, decision);
      setFeedback({ type: 'ok', text: `Contact approval ${approvalId} updated to ${decision}.` });
      onRefresh?.();
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Contact action failed.' });
    }
  };

  const pendingRefundCount = refunds.filter(
    (r) => r.status === 'refund_requested' || r.status === 'under_review'
  ).length;
  const approvedRefundCount = refunds.filter(
    (r) => r.status === 'approved' || r.status === 'refunded_to_wallet'
  ).length;
  const pendingPaymentCount = payments.filter((p) => p.status === 'pending_verification').length;
  const pendingTutorCount = tutorProfiles.filter((t) => t.verificationStatus === 'pending').length;
  const pendingGuardianCount = guardianProfiles.filter((g) => g.verificationStatus === 'pending').length;
  const openEmergencyCount = emergencies.filter((e) => e.status === 'open').length;
  const pendingContactCount = contactApprovals.filter((a) => a.status === 'pending_admin').length;
  const pendingApplicationCount = tuitionApplications.filter((a) => a.status === 'pending').length;
  const totalPendingAlerts =
    pendingTutorCount +
    pendingGuardianCount +
    pendingPaymentCount +
    pendingRefundCount +
    pendingContactCount +
    pendingApplicationCount +
    openEmergencyCount;

  const totalRefundAmount = refunds
    .filter((r) => r.status === 'refunded_to_wallet')
    .reduce((sum, r) => sum + Number(r.calculatedRefundAmount || 0), 0);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    const results: Array<{ id: string; label: string; meta: string; onSelect: () => void }> = [];

    tutorProfiles.forEach((t) => {
      if (
        t.fullName.toLowerCase().includes(q) ||
        t.university.toLowerCase().includes(q) ||
        t.uid.toLowerCase().includes(q)
      ) {
        results.push({
          id: `st_${t.uid}`,
          label: t.fullName,
          meta: `Tutor · ${t.university}`,
          onSelect: () => {
            setSearchQuery('');
            handleInspectTutor(t);
          },
        });
      }
    });

    guardianProfiles.forEach((g) => {
      if (
        g.fullName.toLowerCase().includes(q) ||
        g.area.toLowerCase().includes(q) ||
        g.uid.toLowerCase().includes(q)
      ) {
        results.push({
          id: `sg_${g.uid}`,
          label: g.fullName,
          meta: `Guardian · ${g.area}, ${g.city}`,
          onSelect: () => {
            setSearchQuery('');
            handleInspectGuardian(g);
          },
        });
      }
    });

    payments.forEach((p) => {
      if (
        p.transactionId.toLowerCase().includes(q) ||
        p.tuitionId.toLowerCase().includes(q) ||
        p.paymentId.toLowerCase().includes(q)
      ) {
        results.push({
          id: `sp_${p.paymentId}`,
          label: `TrxID: ${p.transactionId}`,
          meta: `Payment · ৳${Number(p.amount).toLocaleString()} · ${p.payerRole}`,
          onSelect: () => {
            setSearchQuery('');
            navigateTo('payment_policy');
          },
        });
      }
    });

    return results.slice(0, 8);
  }, [searchQuery, tutorProfiles, guardianProfiles, payments]);

  const renderGuardianVerificationSection = () => (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <h4 className="text-sm font-bold text-[#063B37]">
            {lang === 'bn'
              ? 'নিবন্ধিত অভিভাবক তালিকা ও ভেরিফিকেশন (শুধু Admin)'
              : 'Registered Guardian Profiles & Verification (Admin Only)'}
          </h4>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {guardianProfiles.length} total
          </span>
        </div>
        {guardianProfiles.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-500">
            {lang === 'bn' ? 'কোনো অভিভাবক প্রোফাইল এখনো জমা হয়নি।' : 'No guardian profiles registered yet.'}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {guardianProfiles.map((g) => (
              <div key={g.uid} className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#063B37] truncate">{g.fullName}</p>
                  <p className="text-xs text-slate-600">
                    {g.area} · {g.city}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={g.verificationStatus} lang={lang} />
                  <button
                    type="button"
                    onClick={() => handleInspectGuardian(g)}
                    className="px-3 py-1.5 text-xs font-semibold text-[#01796F] border border-[#B2DFDB] bg-[#E6F4F2] rounded-lg hover:bg-[#CDEAE6]"
                  >
                    {lang === 'bn' ? 'বিস্তারিত দেখুন' : 'Inspect Details'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedGuardian && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h4 className="text-base font-bold text-[#063B37]">{selectedGuardian.fullName}</h4>
              <p className="text-xs font-mono text-slate-500">{selectedGuardian.uid}</p>
              <div className="mt-1.5">
                <StatusBadge status={selectedGuardian.verificationStatus} lang={lang} />
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={async () => {
                  if (!adminId) return;
                  try {
                    await verifyGuardianByAdmin({
                      adminId,
                      guardianUid: selectedGuardian.uid,
                      status: 'verified',
                    });
                    setSelectedGuardian({ ...selectedGuardian, verificationStatus: 'verified' });
                    setFeedback({ type: 'ok', text: `Guardian ${selectedGuardian.fullName} verified.` });
                    onRefresh?.();
                  } catch (err) {
                    setFeedback({
                      type: 'err',
                      text: err instanceof Error ? err.message : 'Verification failed.',
                    });
                  }
                }}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800"
              >
                Verify Guardian
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!adminId) return;
                  try {
                    await verifyGuardianByAdmin({
                      adminId,
                      guardianUid: selectedGuardian.uid,
                      status: 'rejected',
                    });
                    setSelectedGuardian({ ...selectedGuardian, verificationStatus: 'rejected' });
                    setFeedback({ type: 'ok', text: `Guardian ${selectedGuardian.fullName} rejected.` });
                    onRefresh?.();
                  } catch (err) {
                    setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Action failed.' });
                  }
                }}
                className="px-3.5 py-1.5 text-xs font-semibold text-rose-700 border border-rose-300 rounded-lg hover:bg-rose-50"
              >
                Reject
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            <div>
              <span className="text-slate-500 block">Student Name</span>
              <strong className="text-[#063B37]">{selectedGuardian.studentName || '—'}</strong>
            </div>
            <div>
              <span className="text-slate-500 block">Class</span>
              <strong className="text-[#063B37]">{selectedGuardian.studentClass || '—'}</strong>
            </div>
            <div>
              <span className="text-slate-500 block">Preferred Time</span>
              <strong className="text-[#063B37]">{selectedGuardian.preferredTime || '—'}</strong>
            </div>
            <div>
              <span className="text-slate-500 block">Days</span>
              <strong className="text-[#063B37]">{selectedGuardian.daysPerWeek || '—'}</strong>
            </div>
            <div>
              <span className="text-slate-500 block">Salary (BDT)</span>
              <strong className="font-mono text-[#063B37]">
                {selectedGuardian.monthlySalary
                  ? `৳${Number(selectedGuardian.monthlySalary).toLocaleString()}/month`
                  : '—'}
              </strong>
            </div>
            <div>
              <span className="text-slate-500 block">Area / City</span>
              <strong className="text-[#063B37]">
                {[selectedGuardian.area, selectedGuardian.city].filter(Boolean).join(', ') || '—'}
              </strong>
            </div>
            <div>
              <span className="text-slate-500 block">Blocked Tutors</span>
              <strong className="text-[#063B37]">{selectedGuardian.blockedTutorIds?.length ?? 0}</strong>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <p className="text-xs font-bold text-[#063B37] mb-2">Private Contact Info (Admin Only)</p>
            {loadingGuardianDetails ? (
              <p className="text-xs text-slate-500">Loading private contact details...</p>
            ) : selectedGuardianContact ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="text-slate-500 block">Mobile Number</span>
                  <strong className="font-mono text-[#063B37]">{selectedGuardianContact.phoneNumber || '—'}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">WhatsApp Number</span>
                  <strong className="font-mono text-[#063B37]">
                    {selectedGuardianContact.whatsappNumber || '—'}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Email</span>
                  <strong className="text-[#063B37]">{selectedGuardianContact.email || '—'}</strong>
                </div>
                <div className="sm:col-span-2 lg:col-span-2">
                  <span className="text-slate-500 block">Correct Location</span>
                  <strong className="text-[#063B37]">
                    {selectedGuardianContact.currentLocation || selectedGuardianContact.address || '—'}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Emergency Contact</span>
                  <strong className="text-[#063B37]">
                    {selectedGuardianContact.emergencyContactName || '—'}
                    {selectedGuardianContact.emergencyContactPhone
                      ? ` (${selectedGuardianContact.emergencyContactPhone})`
                      : ''}
                  </strong>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500">No private contact record found.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );

  const navItemClass = (active: boolean) =>
    `w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-semibold transition-colors whitespace-nowrap ${
      active
        ? 'bg-[#01796F] text-white'
        : 'text-[#D7EAE7]/85 hover:bg-white/8 hover:text-white'
    }`;

  const subNavItemClass = (active: boolean) =>
    `w-full flex items-center justify-between gap-2 pl-10 pr-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
      active ? 'text-[#5EEAD4] font-semibold bg-white/6' : 'text-[#C6DDD9]/75 hover:text-white hover:bg-white/5'
    }`;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#062B28] text-white select-none">
      {/* Brand Lockup */}
      <div className="px-5 pt-6 pb-5 flex flex-col items-center text-center border-b border-white/10">
        <div className="flex items-center justify-between w-full lg:justify-center">
          <button
            type="button"
            onClick={() => navigateTo('dashboard')}
            className="flex flex-col items-center gap-1 mx-auto"
          >
            <TuitionLogoMark />
            <span className="text-lg font-extrabold tracking-tight text-white">Tuition Media</span>
            <span className="text-[11px] font-medium text-[#99D6CE] tracking-wide">
              Learn · Teach · Grow
            </span>
          </button>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 absolute right-3 top-4"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Scrollable Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <button
          type="button"
          onClick={() => navigateTo('dashboard')}
          className={navItemClass(subTab === 'dashboard')}
        >
          <LayoutDashboard className="w-4 h-4 shrink-0" />
          <span>{lang === 'bn' ? 'ড্যাশবোর্ড' : 'Dashboard'}</span>
        </button>

        {/* User Management Group */}
        <div>
          <button
            type="button"
            onClick={() => setUsersGroupOpen((v) => !v)}
            className={navItemClass(false)}
          >
            <Users className="w-4 h-4 shrink-0" />
            <span className="flex-1 text-left">
              {lang === 'bn' ? 'ইউজার ম্যানেজমেন্ট' : 'User Management'}
            </span>
            {usersGroupOpen ? (
              <ChevronDown className="w-3.5 h-3.5 opacity-75" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 opacity-75" />
            )}
          </button>
          {usersGroupOpen && (
            <div className="mt-0.5 space-y-0.5">
              <button
                type="button"
                onClick={() => navigateTo('tutor_verification')}
                className={subNavItemClass(subTab === 'tutor_verification')}
              >
                <span className="truncate">{lang === 'bn' ? 'টিউটর যাচাই' : 'Tutor Management'}</span>
                <span className="font-mono text-[11px] opacity-80">{tutorProfiles.length}</span>
              </button>
              <button
                type="button"
                onClick={() => navigateTo('guardian_verification')}
                className={subNavItemClass(subTab === 'guardian_verification')}
              >
                <span className="truncate">{lang === 'bn' ? 'অভিভাবক যাচাই' : 'Guardian Management'}</span>
                <span className="font-mono text-[11px] opacity-80">{guardianProfiles.length}</span>
              </button>
              <button
                type="button"
                onClick={() => navigateTo('suspended_accounts')}
                className={subNavItemClass(subTab === 'suspended_accounts')}
              >
                <span className="truncate">{lang === 'bn' ? 'সাসপেন্ড অ্যাকাউন্ট' : 'Suspended Accounts'}</span>
                {restrictions.length > 0 && (
                  <span className="font-mono text-[11px] opacity-80">{restrictions.length}</span>
                )}
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => navigateTo('tuition_management')}
          className={navItemClass(subTab === 'tuition_management')}
        >
          <BookOpen className="w-4 h-4 shrink-0" />
          <span className="flex-1 text-left">
            {lang === 'bn' ? 'টিউশন ম্যানেজমেন্ট' : 'Tuition Management'}
          </span>
          {pendingApplicationCount > 0 ? (
            <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-amber-500 text-white">
              {pendingApplicationCount}
            </span>
          ) : (
            <span className="font-mono text-[11px] opacity-80">
              {tuitionPosts.length + activeTuitions.length}
            </span>
          )}
        </button>

        {/* Safety & Policy Management Group */}
        <div>
          <button
            type="button"
            onClick={() => setSafetyGroupOpen((v) => !v)}
            className={navItemClass(false)}
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span className="flex-1 text-left truncate">
              {lang === 'bn' ? 'নিরাপত্তা ও নীতিমালা' : 'Safety & Policy'}
            </span>
            {safetyGroupOpen ? (
              <ChevronDown className="w-3.5 h-3.5 opacity-75" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 opacity-75" />
            )}
          </button>
          {safetyGroupOpen && (
            <div className="mt-0.5 space-y-0.5">
              <button
                type="button"
                onClick={() => navigateTo('tutor_safety')}
                className={subNavItemClass(
                  subTab === 'tutor_safety' ||
                    subTab === 'guardian_safety' ||
                    subTab === 'tutor_code_of_conduct'
                )}
              >
                <span className="truncate">{lang === 'bn' ? 'নীতিমালা সমূহ' : 'Policies & Guidelines'}</span>
              </button>
              <button
                type="button"
                onClick={() => navigateTo('complaint_management')}
                className={subNavItemClass(subTab === 'complaint_management')}
              >
                <span className="truncate">{lang === 'bn' ? 'অভিযোগ সমূহ' : 'Complaints'}</span>
                {complaints.length > 0 && (
                  <span className="font-mono text-[11px] opacity-80">{complaints.length}</span>
                )}
              </button>
              <button
                type="button"
                onClick={() => navigateTo('emergency_reports')}
                className={subNavItemClass(subTab === 'emergency_reports')}
              >
                <span className="truncate">{lang === 'bn' ? 'জরুরি রিপোর্ট' : 'Emergency Reports'}</span>
                {openEmergencyCount > 0 && (
                  <span className="font-mono text-[11px] text-rose-300">{openEmergencyCount}</span>
                )}
              </button>
              <button
                type="button"
                onClick={() => navigateTo('contact_approvals')}
                className={subNavItemClass(subTab === 'contact_approvals')}
              >
                <span className="truncate">{lang === 'bn' ? 'কন্টাক্ট অনুমোদন' : 'Contact Approvals'}</span>
                {pendingContactCount > 0 && (
                  <span className="font-mono text-[11px] text-amber-300">{pendingContactCount}</span>
                )}
              </button>
              <button
                type="button"
                onClick={() => navigateTo('refund_management')}
                className={subNavItemClass(subTab === 'refund_management')}
              >
                <span className="truncate">{lang === 'bn' ? 'রিফান্ড ম্যানেজমেন্ট' : 'Refund Management'}</span>
                {pendingRefundCount > 0 && (
                  <span className="font-mono text-[11px] text-amber-300">{pendingRefundCount}</span>
                )}
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => navigateTo('payment_policy')}
          className={navItemClass(subTab === 'payment_policy')}
        >
          <CreditCard className="w-4 h-4 shrink-0" />
          <span className="flex-1 text-left">
            {lang === 'bn' ? 'বিকাশ পেমেন্ট' : 'Payment Management'}
          </span>
          {pendingPaymentCount > 0 && (
            <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-amber-500 text-white">
              {pendingPaymentCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => navigateTo('policy_acceptances')}
          className={navItemClass(subTab === 'policy_acceptances')}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{lang === 'bn' ? 'নীতিমালা সম্মতি' : 'Policy Acceptances'}</span>
        </button>

        <button
          type="button"
          onClick={() => navigateTo('financial_audit_logs')}
          className={navItemClass(subTab === 'financial_audit_logs')}
        >
          <History className="w-4 h-4 shrink-0" />
          <span>{lang === 'bn' ? 'অডিট লগ' : 'Audit Logs'}</span>
        </button>

        <button
          type="button"
          onClick={() => navigateTo('policy_versions')}
          className={navItemClass(subTab === 'policy_versions')}
        >
          <Settings className="w-4 h-4 shrink-0" />
          <span>{lang === 'bn' ? 'সেটিংস ও ভার্সন' : 'Settings & Version'}</span>
        </button>
      </nav>

      {/* Sidebar Bottom Real Actions (no fake uptime/system status telemetry) */}
      <div className="p-3 border-t border-white/10 space-y-1">
        {onBackHome && (
          <button
            type="button"
            onClick={onBackHome}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-[#D7EAE7]/90 hover:bg-white/8 hover:text-white transition-colors"
          >
            <Home className="w-4 h-4 shrink-0" />
            <span>{lang === 'bn' ? 'মূল অ্যাপে ফিরুন' : 'Back to App'}</span>
          </button>
        )}
        {onSignOut && (
          <button
            type="button"
            onClick={onSignOut}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-rose-200 hover:bg-rose-500/20 hover:text-white transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>{lang === 'bn' ? 'সাইন আউট' : 'Sign Out'}</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F3F8F7] flex">
      {/* Desktop Fixed Dark Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen overflow-hidden">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileNavOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] h-full z-10">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean White Workspace Top Bar */}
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
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  lang === 'bn'
                    ? 'টিউটর, অভিভাবক বা TrxID খুঁজুন...'
                    : 'Search tutors, guardians, or TrxID...'
                }
                className="w-full pl-10 pr-4 py-2 text-sm bg-slate-100 border border-transparent focus:border-[#01796F] focus:bg-white rounded-xl outline-none transition-colors"
              />
              {searchResults.length > 0 && (
                <div className="absolute left-0 right-0 mt-2 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden z-50">
                  {searchResults.map((res) => (
                    <button
                      key={res.id}
                      type="button"
                      onClick={res.onSelect}
                      className="w-full text-left px-4 py-2.5 hover:bg-[#E6F4F2] border-b border-slate-100 last:border-b-0 transition-colors"
                    >
                      <p className="text-xs font-bold text-[#063B37] truncate">{res.label}</p>
                      <p className="text-[11px] text-slate-500 truncate">{res.meta}</p>
                    </button>
                  ))}
                </div>
              )}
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

            {/* Pending Approvals Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setBellOpen((v) => !v);
                  setProfileMenuOpen(false);
                }}
                className="relative p-2 rounded-xl text-slate-600 hover:bg-slate-100 transition-colors"
                aria-label="Pending notifications"
              >
                <Bell className="w-5 h-5" />
                {totalPendingAlerts > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {totalPendingAlerts > 99 ? '99+' : totalPendingAlerts}
                  </span>
                )}
              </button>
              {bellOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-white border border-slate-200 rounded-xl shadow-lg p-3 z-50 space-y-1.5">
                  <p className="text-xs font-bold text-[#063B37] px-2 pb-1.5 border-b border-slate-100">
                    {lang === 'bn' ? 'পেন্ডিং রিভিউ সমূহ' : 'Pending Review Items'}
                  </p>
                  <button
                    type="button"
                    onClick={() => navigateTo('tutor_verification')}
                    className="w-full flex items-center justify-between px-2 py-1.5 text-xs hover:bg-slate-50 rounded-lg"
                  >
                    <span>Pending Tutors</span>
                    <strong className="font-mono text-[#01796F]">{pendingTutorCount}</strong>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo('guardian_verification')}
                    className="w-full flex items-center justify-between px-2 py-1.5 text-xs hover:bg-slate-50 rounded-lg"
                  >
                    <span>Pending Guardians</span>
                    <strong className="font-mono text-[#01796F]">{pendingGuardianCount}</strong>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo('tuition_management')}
                    className="w-full flex items-center justify-between px-2 py-1.5 text-xs hover:bg-slate-50 rounded-lg"
                  >
                    <span>Interested Teachers</span>
                    <strong className="font-mono text-amber-600">{pendingApplicationCount}</strong>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo('payment_policy')}
                    className="w-full flex items-center justify-between px-2 py-1.5 text-xs hover:bg-slate-50 rounded-lg"
                  >
                    <span>Pending bKash TrxID</span>
                    <strong className="font-mono text-amber-600">{pendingPaymentCount}</strong>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo('refund_management')}
                    className="w-full flex items-center justify-between px-2 py-1.5 text-xs hover:bg-slate-50 rounded-lg"
                  >
                    <span>Pending Refunds</span>
                    <strong className="font-mono text-rose-600">{pendingRefundCount}</strong>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo('emergency_reports')}
                    className="w-full flex items-center justify-between px-2 py-1.5 text-xs hover:bg-slate-50 rounded-lg"
                  >
                    <span>Open Emergencies</span>
                    <strong className="font-mono text-rose-600">{openEmergencyCount}</strong>
                  </button>
                </div>
              )}
            </div>

            {/* Real Admin Profile Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((v) => !v);
                  setBellOpen(false);
                }}
                className="flex items-center gap-2.5 pl-1 pr-2 py-1 rounded-xl hover:bg-slate-100 transition-colors"
              >
                {adminProfile?.photoURL ? (
                  <img
                    src={adminProfile.photoURL}
                    alt={adminName}
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-[#01796F] text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {adminInitials}
                  </div>
                )}
                <div className="hidden md:block text-left leading-tight">
                  <p className="text-xs font-bold text-[#063B37] max-w-[120px] truncate">{adminName}</p>
                  <p className="text-[11px] text-slate-500">Super Admin</p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden md:block" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-lg p-2 z-50">
                  {adminEmail && (
                    <div className="px-3 py-2 border-b border-slate-100 mb-1">
                      <p className="text-xs font-bold text-[#063B37] truncate">{adminName}</p>
                      <p className="text-[11px] text-slate-500 truncate">{adminEmail}</p>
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

        {/* Active Admin Page Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-7 space-y-6 max-w-[1600px] w-full mx-auto">
          {feedback && (
            <div
              className={`px-4 py-3 rounded-xl border text-sm font-medium ${
                feedback.type === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {subTab === 'dashboard' && (
            <AdminDashboardOverview
              lang={lang}
              adminName={adminName}
              tutorProfiles={tutorProfiles}
              guardianProfiles={guardianProfiles}
              activeTuitions={activeTuitions}
              tuitionPosts={tuitionPosts}
              tuitionApplications={tuitionApplications}
              payments={payments}
              refunds={refunds}
              complaints={complaints}
              emergencies={emergencies}
              contactApprovals={contactApprovals}
              auditLogs={auditLogs}
              onNavigate={(tab) => navigateTo(tab)}
              onInspectTutor={handleInspectTutor}
              onInspectGuardian={handleInspectGuardian}
            />
          )}

          {subTab === 'tuition_management' && (
            <div className="space-y-6">
              {/* 1. Interested Teachers / Tuition Applications (Admin Only) */}
              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-[#063B37]">
                      {lang === 'bn'
                        ? 'আগ্রহী শিক্ষক তালিকা (Interested Teachers)'
                        : 'Interested Teachers / Tuition Applications'}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {lang === 'bn'
                        ? 'কোন নিবন্ধিত শিক্ষক কোন টিউশন পোস্টে আগ্রহ দেখিয়েছেন তা শুধু Admin দেখতে ও সিদ্ধান্ত নিতে পারবেন।'
                        : 'Only Admin can see which registered teacher expressed interest in which tuition post and take action.'}
                    </p>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-slate-600">
                    {pendingApplicationCount} pending · {tuitionApplications.length} total
                  </span>
                </div>
                {tuitionApplications.length === 0 ? (
                  <div className="px-6 py-10 text-center text-sm text-slate-500">
                    {lang === 'bn'
                      ? 'এখনো কোনো শিক্ষক কোনো টিউশন পোস্টে আগ্রহ প্রকাশ করেননি।'
                      : 'No teachers have expressed interest in any tuition post yet.'}
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {tuitionApplications.map((app) => {
                      const tutor = tutorProfiles.find((t) => t.uid === app.tutorId);
                      const post = tuitionPosts.find((p) => p.postId === app.postId);
                      return (
                        <div key={app.applicationId} className="p-5 space-y-3">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="text-sm font-bold text-[#063B37]">
                                  {tutor?.fullName || app.tutorId}
                                </p>
                                {tutor && (
                                  <StatusBadge status={tutor.verificationStatus} lang={lang} />
                                )}
                              </div>
                              <p className="text-xs text-slate-600">
                                {tutor
                                  ? [tutor.university, tutor.department].filter(Boolean).join(' · ')
                                  : `Tutor UID: ${app.tutorId}`}
                              </p>
                              <p className="text-xs font-semibold text-[#01796F]">
                                {post
                                  ? `${post.title} · ${post.studentClass} · ${post.area} · ৳${Number(post.monthlySalary || 0).toLocaleString()}/mo`
                                  : `Post ID: ${app.postId}`}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <StatusBadge status={app.status} lang={lang} />
                              {tutor && (
                                <button
                                  type="button"
                                  onClick={() => handleInspectTutor(tutor)}
                                  className="px-3 py-1.5 text-xs font-semibold text-[#01796F] border border-[#B2DFDB] bg-[#E6F4F2] rounded-lg hover:bg-[#CDEAE6]"
                                >
                                  {lang === 'bn' ? 'টিউটর দেখুন' : 'Inspect Tutor'}
                                </button>
                              )}
                            </div>
                          </div>

                          {app.coverNote && (
                            <p className="text-xs text-slate-700 bg-slate-50 border border-slate-100 rounded-lg px-3 py-2">
                              {app.coverNote}
                            </p>
                          )}

                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            {(['shortlisted', 'accepted', 'rejected'] as const).map((nextStatus) => (
                              <button
                                key={nextStatus}
                                type="button"
                                disabled={app.status === nextStatus || !adminId}
                                onClick={async () => {
                                  if (!adminId) return;
                                  try {
                                    await updateTuitionApplicationByAdmin({
                                      adminId,
                                      applicationId: app.applicationId,
                                      status: nextStatus,
                                    });
                                    setFeedback({
                                      type: 'ok',
                                      text: `Application ${app.applicationId} marked as ${nextStatus}.`,
                                    });
                                    onRefresh?.();
                                  } catch (err) {
                                    setFeedback({
                                      type: 'err',
                                      text: err instanceof Error ? err.message : 'Failed to update application.',
                                    });
                                  }
                                }}
                                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors disabled:opacity-40 ${
                                  nextStatus === 'accepted'
                                    ? 'bg-emerald-700 text-white border-emerald-700 hover:bg-emerald-800'
                                    : nextStatus === 'shortlisted'
                                      ? 'bg-[#E6F4F2] text-[#01796F] border-[#B2DFDB] hover:bg-[#CDEAE6]'
                                      : 'bg-white text-rose-700 border-rose-300 hover:bg-rose-50'
                                }`}
                              >
                                {nextStatus === 'shortlisted'
                                  ? lang === 'bn' ? 'শর্টলিস্ট' : 'Shortlist'
                                  : nextStatus === 'accepted'
                                    ? lang === 'bn' ? 'অনুমোদন (Accept)' : 'Accept'
                                    : lang === 'bn' ? 'প্রত্যাখ্যান' : 'Reject'}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 2. All Guardian Tuition Posts */}
              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
                  <h3 className="text-base font-bold text-[#063B37]">
                    {lang === 'bn' ? 'সকল অভিভাবকের টিউশন পোস্ট' : 'All Guardian Tuition Posts'}
                  </h3>
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    {tuitionPosts.length} total
                  </span>
                </div>
                {tuitionPosts.length === 0 ? (
                  <div className="px-6 py-10 text-center text-sm text-slate-500">
                    {lang === 'bn'
                      ? 'এখনো কোনো টিউশন পোস্ট তৈরি হয়নি।'
                      : 'No guardian tuition posts created yet.'}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                        <tr>
                          <th className="px-5 py-3">Post / Class</th>
                          <th className="px-5 py-3">Guardian</th>
                          <th className="px-5 py-3">Schedule</th>
                          <th className="px-5 py-3 text-right">Salary</th>
                          <th className="px-5 py-3 text-center">Interested</th>
                          <th className="px-5 py-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {tuitionPosts.map((post) => {
                          const guardian = guardianProfiles.find((g) => g.uid === post.guardianId);
                          const interestCount = tuitionApplications.filter((a) => a.postId === post.postId).length;
                          return (
                            <tr key={post.postId} className="hover:bg-slate-50/70">
                              <td className="px-5 py-3">
                                <p className="font-semibold text-[#063B37]">{post.title}</p>
                                <p className="text-xs text-slate-500">
                                  {post.studentClass} · {post.area}
                                </p>
                              </td>
                              <td className="px-5 py-3 text-xs">
                                {guardian ? (
                                  <button
                                    type="button"
                                    onClick={() => handleInspectGuardian(guardian)}
                                    className="font-semibold text-[#01796F] hover:underline"
                                  >
                                    {guardian.fullName}
                                  </button>
                                ) : (
                                  <span className="font-mono text-slate-500">{post.guardianId}</span>
                                )}
                              </td>
                              <td className="px-5 py-3 text-xs text-slate-600">
                                <div>{post.preferredTime || '—'}</div>
                                <div className="text-slate-500">
                                  {post.daysLabel || `${post.weeklyClassCount} days/week`}
                                </div>
                              </td>
                              <td className="px-5 py-3 text-right font-mono tabular-nums font-semibold text-[#063B37]">
                                ৳{Number(post.monthlySalary || 0).toLocaleString()}
                              </td>
                              <td className="px-5 py-3 text-center font-mono font-bold text-[#01796F]">
                                {interestCount}
                              </td>
                              <td className="px-5 py-3">
                                <StatusBadge status={post.status} lang={lang} />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* 3. Active Tuitions Management */}
              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
                  <h3 className="text-base font-bold text-[#063B37]">
                    {lang === 'bn' ? 'চলমান টিউশন তালিকা' : 'Active Tuitions Management'}
                  </h3>
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    {activeTuitions.length} total
                  </span>
                </div>
                {activeTuitions.length === 0 ? (
                  <div className="px-6 py-12 text-center text-sm text-slate-500">
                    {lang === 'bn'
                      ? 'কোনো সক্রিয় টিউশন রেকর্ড এখনো তৈরি হয়নি।'
                      : 'No active tuitions recorded in Firestore yet.'}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                        <tr>
                          <th className="px-5 py-3">Tuition</th>
                          <th className="px-5 py-3 text-right">Monthly Salary</th>
                          <th className="px-5 py-3">Payment Status</th>
                          <th className="px-5 py-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {activeTuitions.map((t) => (
                          <tr key={t.tuitionId} className="hover:bg-slate-50/70">
                            <td className="px-5 py-3">
                              <p className="font-semibold text-[#063B37]">{t.title}</p>
                              <p className="text-xs font-mono text-slate-500">{t.tuitionId}</p>
                            </td>
                            <td className="px-5 py-3 text-right font-mono tabular-nums font-semibold text-[#063B37]">
                              ৳{Number(t.monthlyTuitionSalary || 0).toLocaleString()}
                            </td>
                            <td className="px-5 py-3 text-xs capitalize text-slate-600">
                              {t.guardianPaidStatus}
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
          )}

          {subTab === 'guardian_verification' && renderGuardianVerificationSection()}

          {subTab === 'tutor_verification' && (
            <div className="space-y-5">
              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
                  <h4 className="text-sm font-bold text-[#063B37]">
                    {lang === 'bn'
                      ? 'নিবন্ধিত টিউটর তালিকা ও ভেরিফিকেশন'
                      : 'Registered Tutor Profiles & Verification'}
                  </h4>
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    {tutorProfiles.length} total
                  </span>
                </div>
                {tutorProfiles.length === 0 ? (
                  <div className="px-6 py-10 text-center text-sm text-slate-500">
                    {lang === 'bn' ? 'কোনো টিউটর প্রোফাইল এখনো জমা হয়নি।' : 'No tutor profiles registered yet.'}
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {tutorProfiles.map((t) => (
                      <div key={t.uid} className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#063B37] truncate">{t.fullName}</p>
                          <p className="text-xs text-slate-600">
                            {t.university}
                            {t.department ? ` · ${t.department}` : ''}
                            {t.homeDistrict ? ` · ${t.homeDistrict}` : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={t.verificationStatus} lang={lang} />
                          <button
                            type="button"
                            onClick={() => handleInspectTutor(t)}
                            className="px-3 py-1.5 text-xs font-semibold text-[#01796F] border border-[#B2DFDB] bg-[#E6F4F2] rounded-lg hover:bg-[#CDEAE6]"
                          >
                            {lang === 'bn' ? 'বিস্তারিত দেখুন' : 'Inspect Details'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {selectedTutor && (
                <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                    <div className="flex items-center gap-4">
                      {selectedPhotoUrl && (
                        <img
                          src={selectedPhotoUrl}
                          alt={selectedTutor.fullName}
                          className="w-16 h-16 rounded-xl object-cover border border-slate-200"
                        />
                      )}
                      <div>
                        <h4 className="text-base font-bold text-[#063B37]">{selectedTutor.fullName}</h4>
                        <p className="text-xs font-mono text-slate-500">{selectedTutor.uid}</p>
                        <div className="mt-1">
                          <StatusBadge status={selectedTutor.verificationStatus} lang={lang} />
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          if (!adminId) return;
                          try {
                            await verifyTutorByAdmin({ adminId, tutorUid: selectedTutor.uid, status: 'verified' });
                            setSelectedTutor({ ...selectedTutor, verificationStatus: 'verified' });
                            setFeedback({ type: 'ok', text: `Tutor ${selectedTutor.fullName} verified.` });
                            onRefresh?.();
                          } catch (err) {
                            setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Verification failed.' });
                          }
                        }}
                        className="px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800"
                      >
                        Verify Tutor
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!adminId) return;
                          try {
                            await verifyTutorByAdmin({ adminId, tutorUid: selectedTutor.uid, status: 'rejected' });
                            setSelectedTutor({ ...selectedTutor, verificationStatus: 'rejected' });
                            setFeedback({ type: 'ok', text: `Tutor ${selectedTutor.fullName} rejected.` });
                            onRefresh?.();
                          } catch (err) {
                            setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Action failed.' });
                          }
                        }}
                        className="px-3.5 py-1.5 text-xs font-semibold text-rose-700 border border-rose-300 rounded-lg hover:bg-rose-50"
                      >
                        Reject
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                    <div><span className="text-slate-500 block">Qualification</span><strong className="text-[#063B37]">{selectedTutor.academicQualification || '—'}</strong></div>
                    <div><span className="text-slate-500 block">Honours</span><strong className="text-[#063B37]">{selectedTutor.honoursDegree || '—'}</strong></div>
                    <div><span className="text-slate-500 block">University / College</span><strong className="text-[#063B37]">{selectedTutor.university}</strong></div>
                    <div><span className="text-slate-500 block">Department</span><strong className="text-[#063B37]">{selectedTutor.department || '—'}</strong></div>
                    <div><span className="text-slate-500 block">Running Year</span><strong className="text-[#063B37]">{selectedTutor.runningYear || '—'}</strong></div>
                    <div><span className="text-slate-500 block">Honours Result</span><strong className="text-[#063B37]">{selectedTutor.honoursResult || '—'}</strong></div>
                    <div><span className="text-slate-500 block">HSC</span><strong className="text-[#063B37]">{[selectedTutor.hscCollege, selectedTutor.hscGroup, selectedTutor.hscResult, selectedTutor.hscPassingYear].filter(Boolean).join(' · ') || '—'}</strong></div>
                    <div><span className="text-slate-500 block">SSC</span><strong className="text-[#063B37]">{[selectedTutor.sscSchool, selectedTutor.sscGroup, selectedTutor.sscResult, selectedTutor.sscPassingYear].filter(Boolean).join(' · ') || '—'}</strong></div>
                    <div><span className="text-slate-500 block">Home District / Religion</span><strong className="text-[#063B37]">{selectedTutor.homeDistrict || '—'} · {selectedTutor.religion || '—'}</strong></div>
                    <div className="sm:col-span-2 lg:col-span-3"><span className="text-slate-500 block">Experience</span><strong className="text-[#063B37]">{selectedTutor.experience || '—'}</strong></div>
                  </div>

                  <div className="pt-4 border-t border-slate-100">
                    <p className="text-xs font-bold text-[#063B37] mb-2">Private Contact &amp; Student ID (Admin Only)</p>
                    {loadingTutorDetails ? (
                      <p className="text-xs text-slate-500">Loading private contact details...</p>
                    ) : selectedTutorContact ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                        <div><span className="text-slate-500 block">Contact No</span><strong className="font-mono text-[#063B37]">{selectedTutorContact.phoneNumber}</strong></div>
                        <div><span className="text-slate-500 block">Email</span><strong className="text-[#063B37]">{selectedTutorContact.email}</strong></div>
                        <div><span className="text-slate-500 block">WhatsApp</span><strong className="font-mono text-[#063B37]">{selectedTutorContact.whatsappNumber || '—'}</strong></div>
                        <div><span className="text-slate-500 block">Other Contact</span><strong className="text-[#063B37]">{selectedTutorContact.otherContactInfo || '—'}</strong></div>
                        <div><span className="text-slate-500 block">Correct Location</span><strong className="text-[#063B37]">{selectedTutorContact.currentLocation || selectedTutorContact.address || '—'}</strong></div>
                        <div><span className="text-slate-500 block">Student ID No</span><strong className="font-mono text-[#063B37]">{selectedTutorContact.studentIdNumber || '—'}</strong></div>
                        {selectedTutorContact.fbLink && (
                          <div className="sm:col-span-2">
                            <span className="text-slate-500 block">FB ID Link</span>
                            <a href={selectedTutorContact.fbLink} target="_blank" rel="noreferrer" className="text-[#01796F] font-semibold hover:underline break-all">
                              {selectedTutorContact.fbLink}
                            </a>
                          </div>
                        )}
                        {selectedIdUrl && (
                          <div className="sm:col-span-2">
                            <span className="text-slate-500 block mb-1">Student ID Card</span>
                            {selectedIdUrl.startsWith('data:image/') && (
                              <img
                                src={selectedIdUrl}
                                alt="Student ID"
                                className="max-w-xs w-full rounded-lg border border-slate-200 mb-1.5 object-contain bg-slate-50"
                              />
                            )}
                            <a
                              href={selectedIdUrl}
                              download={
                                selectedIdUrl.startsWith('data:application/pdf')
                                  ? `${selectedTutor.uid}_student_id.pdf`
                                  : `${selectedTutor.uid}_student_id.jpg`
                              }
                              target={selectedIdUrl.startsWith('data:') ? undefined : '_blank'}
                              rel="noreferrer"
                              className="text-[#01796F] font-semibold hover:underline"
                            >
                              {selectedIdUrl.startsWith('data:')
                                ? 'Download Student ID →'
                                : 'Open Uploaded Student ID →'}
                            </a>
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500">No private contact record found.</p>
                    )}
                  </div>
                </div>
              )}

              {/* Guardian Profiles & Verification stacked directly below Tutor Profiles */}
              {renderGuardianVerificationSection()}
            </div>
          )}

          {(subTab === 'tutor_safety' ||
            subTab === 'guardian_safety' ||
            subTab === 'tutor_code_of_conduct') && (
            <PolicyViewer
              lang={lang}
              selectedKey={subTab as PolicyKey}
              onSelectKey={(k) => {
                if (k === 'tutor_safety' || k === 'guardian_safety' || k === 'tutor_code_of_conduct') {
                  setSubTab(k);
                }
              }}
            />
          )}

          {subTab === 'payment_policy' && (
            <div className="space-y-6">
              <form
                onSubmit={handleSaveSettings}
                className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5"
              >
                <h3 className="text-lg font-bold text-[#063B37]">
                  {lang === 'bn'
                    ? 'বিকাশ সেন্ড মানি নম্বর, কমিশন ও রিফান্ড সেটিংস'
                    : 'bKash Send Money, Commission & Refund Settings'}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2 bg-[#E6F4F2] border border-[#B2DFDB] rounded-xl p-4 space-y-2">
                    <label className="text-xs font-bold text-[#063B37] flex items-center gap-1.5">
                      <Smartphone className="w-4 h-4 text-[#01796F]" />
                      {lang === 'bn'
                        ? 'অফিসিয়াল বিকাশ সেন্ড মানি নম্বর (সব ইউজার শুধু এই নম্বর দেখবে)'
                        : 'Official bKash Send Money Number (Shown to Users)'}
                    </label>
                    <input
                      type="text"
                      maxLength={32}
                      value={draftSettings.bkashSendMoneyNumber || ''}
                      onChange={(e) =>
                        setDraftSettings({ ...draftSettings, bkashSendMoneyNumber: e.target.value })
                      }
                      placeholder="01XXXXXXXXX"
                      className="w-full max-w-md px-3 py-2 text-sm border border-[#B2DFDB] bg-white rounded-lg font-mono tracking-wider focus:outline-none focus:ring-2 focus:ring-[#01796F]"
                    />
                    <p className="text-[11px] text-[#063B37]/80">
                      {lang === 'bn'
                        ? 'অন্য কোনো পেমেন্ট একাউন্ট / অনলাইন গেটওয়ে ব্যবহার করা হবে না। ইউজাররা Send Money করে শুধু TrxID দিবে, যা শুধু Admin দেখবেন।'
                        : 'No online payment account/gateway is used. Users send money to this number and submit only TrxID, visible to Admin only.'}
                    </p>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Tutor Media Fee (%)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={draftSettings.tutorMediaFeePercent}
                      onChange={(e) =>
                        setDraftSettings({ ...draftSettings, tutorMediaFeePercent: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Guardian Service Fee (%)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={draftSettings.guardianServiceFeePercent}
                      onChange={(e) =>
                        setDraftSettings({ ...draftSettings, guardianServiceFeePercent: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Case 2: Partial Payment Charge (%)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={draftSettings.partialPaymentChargePercent}
                      onChange={(e) =>
                        setDraftSettings({ ...draftSettings, partialPaymentChargePercent: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Case 3: Full Payment Charge (%)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={draftSettings.fullPaymentChargePercent}
                      onChange={(e) =>
                        setDraftSettings({ ...draftSettings, fullPaymentChargePercent: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Refund Calculation Base
                    </label>
                    <select
                      value={draftSettings.refundCalculationBase}
                      onChange={(e) =>
                        setDraftSettings({
                          ...draftSettings,
                          refundCalculationBase: e.target.value as RefundCalculationBase,
                        })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="unconfirmed_pending_admin">Unconfirmed (Pending Admin Decision)</option>
                      <option value="tutor_media_fee_paid">Tutor Media Fee Paid</option>
                      <option value="monthly_tuition_salary">Monthly Tuition Salary</option>
                      <option value="received_salary_amount">Received Salary Amount</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Case 1 Deadline (Days)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={90}
                      value={draftSettings.noPaymentDeadlineDays}
                      onChange={(e) =>
                        setDraftSettings({ ...draftSettings, noPaymentDeadlineDays: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {lang === 'bn' ? 'পেমেন্ট পদ্ধতি' : 'Payment Mode'}
                    </label>
                    <div className="px-3 py-2 text-xs font-semibold text-[#01796F] bg-[#E6F4F2] border border-[#B2DFDB] rounded-lg">
                      {lang === 'bn'
                        ? 'শুধু বিকাশ সেন্ড মানি (অনলাইন গেটওয়ে বন্ধ)'
                        : 'bKash Send Money Only (Online Gateway Off)'}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Evidence Retention (Days)
                    </label>
                    <input
                      type="number"
                      min={30}
                      max={3650}
                      value={draftSettings.evidenceRetentionDays}
                      onChange={(e) =>
                        setDraftSettings({ ...draftSettings, evidenceRetentionDays: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftSettings.guardianFeeIsAdditive}
                    onChange={(e) =>
                      setDraftSettings({ ...draftSettings, guardianFeeIsAdditive: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-[#01796F]"
                  />
                  <span>
                    {lang === 'bn'
                      ? 'Guardian-এর ১০% সার্ভিস ফি প্রথম মাসের বেতনের অতিরিক্ত হিসেবে গণ্য হবে'
                      : 'Treat Guardian 10% service fee as additive to 1st month salary'}
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#01796F] text-white text-sm font-semibold rounded-xl hover:bg-[#01635B] disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  {saving ? 'Saving...' : lang === 'bn' ? 'সেটিংস সংরক্ষণ করুন' : 'Save System Settings'}
                </button>
              </form>

              {/* bKash Transaction ID Verification Queue (Admin Only) */}
              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-[#063B37] flex items-center gap-2">
                    <Lock className="w-4 h-4 text-[#01796F]" />
                    {lang === 'bn'
                      ? 'বিকাশ Transaction ID (TrxID) যাচাই তালিকা (শুধু Admin)'
                      : 'bKash Transaction ID (TrxID) Verification Queue (Admin Only)'}
                  </h4>
                  <span className="text-xs font-mono tabular-nums text-slate-600">
                    {pendingPaymentCount} pending · {payments.length} total
                  </span>
                </div>
                {payments.length === 0 ? (
                  <div className="px-6 py-8 text-center text-sm text-slate-500">
                    {lang === 'bn' ? 'কোনো TrxID এখনো জমা হয়নি।' : 'No bKash Transaction IDs submitted yet.'}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                        <tr>
                          <th className="px-4 py-3">TrxID (Admin Only)</th>
                          <th className="px-4 py-3">{lang === 'bn' ? 'প্রেরক / ধরন' : 'Payer / Fee'}</th>
                          <th className="px-4 py-3 text-right">Amount</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {payments.map((p) => (
                          <tr key={p.paymentId}>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono text-xs font-bold text-[#063B37]">
                                  {p.transactionId}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleCopyTrxId(p.transactionId)}
                                  className="p-1 text-slate-400 hover:text-[#01796F] rounded"
                                  title="Copy TrxID"
                                >
                                  {copiedTrxId === p.transactionId ? (
                                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-xs text-slate-600">
                              <div className="font-semibold text-[#063B37] capitalize">
                                {p.payerRole} · {p.feeType.replace(/_/g, ' ')}
                              </div>
                              <div className="font-mono text-[11px] text-slate-500">{p.tuitionId}</div>
                            </td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-[#063B37]">
                              {p.amount.toLocaleString()} BDT
                            </td>
                            <td className="px-4 py-3">
                              <StatusBadge status={p.status} lang={lang} />
                            </td>
                            <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                              {p.status === 'pending_verification' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handlePaymentAction(p.paymentId, 'verified_paid')}
                                    className="px-2.5 py-1 text-xs font-semibold text-white bg-emerald-700 rounded hover:bg-emerald-800"
                                  >
                                    Verify Paid
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handlePaymentAction(p.paymentId, 'rejected')}
                                    className="px-2.5 py-1 text-xs font-semibold text-rose-700 border border-rose-300 rounded hover:bg-rose-50"
                                  >
                                    Reject
                                  </button>
                                </>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {subTab === 'refund_management' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white border border-slate-200 rounded-2xl p-5">
                  <p className="text-xs text-slate-500">Pending Refund</p>
                  <p className="text-2xl font-bold font-mono tabular-nums text-[#063B37] mt-1">
                    {pendingRefundCount}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-5">
                  <p className="text-xs text-slate-500">Approved / Refunded</p>
                  <p className="text-2xl font-bold font-mono tabular-nums text-[#063B37] mt-1">
                    {approvedRefundCount}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-5">
                  <p className="text-xs text-slate-500">Total Refund Amount</p>
                  <p className="text-2xl font-bold font-mono tabular-nums text-[#063B37] mt-1">
                    {totalRefundAmount.toLocaleString()} BDT
                  </p>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100">
                  <h4 className="text-sm font-bold text-[#063B37]">
                    {lang === 'bn' ? 'রিফান্ড অনুমোদন ও ওয়ালেট সমন্বয়' : 'Refund Requests Queue'}
                  </h4>
                </div>
                {refunds.length === 0 ? (
                  <div className="px-6 py-8 text-center text-sm text-slate-500">
                    {lang === 'bn' ? 'কোনো রিফান্ড অনুরোধ জমা নেই।' : 'No refund requests in queue.'}
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {refunds.map((r) => (
                      <div key={r.refundId} className="p-5 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-xs text-slate-700">
                            {r.refundId} · {r.tuitionId} · {r.caseType}
                          </span>
                          <StatusBadge status={r.status} lang={lang} />
                        </div>
                        <p className="text-sm text-slate-700">{r.reason}</p>
                        {r.status !== 'refunded_to_wallet' && r.status !== 'rejected' && (
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="number"
                              placeholder="Approved BDT"
                              value={refundAmounts[r.refundId] || ''}
                              onChange={(e) =>
                                setRefundAmounts({ ...refundAmounts, [r.refundId]: e.target.value })
                              }
                              className="w-36 px-2.5 py-1.5 text-xs border border-slate-300 rounded font-mono"
                            />
                            <input
                              type="text"
                              placeholder="Decision note"
                              value={refundNotes[r.refundId] || ''}
                              onChange={(e) =>
                                setRefundNotes({ ...refundNotes, [r.refundId]: e.target.value })
                              }
                              className="flex-1 min-w-[160px] px-2.5 py-1.5 text-xs border border-slate-300 rounded"
                            />
                            <button
                              type="button"
                              onClick={() => handleRefundAction(r.refundId, 'refunded_to_wallet')}
                              className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 rounded hover:bg-emerald-800"
                            >
                              Credit Wallet
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRefundAction(r.refundId, 'rejected')}
                              className="px-3 py-1.5 text-xs font-semibold text-rose-700 border border-rose-300 rounded hover:bg-rose-50"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {subTab === 'complaint_management' && (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100">
                <h4 className="text-sm font-bold text-[#063B37]">Complaint Management</h4>
              </div>
              {complaints.length === 0 ? (
                <div className="px-6 py-8 text-center text-sm text-slate-500">
                  {lang === 'bn' ? 'কোনো অভিযোগ নেই।' : 'No complaints in queue.'}
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {complaints.map((c) => (
                    <div key={c.complaintId} className="p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-xs text-slate-700">
                          {c.complaintId} · {c.category} · against {c.againstUserId}
                        </span>
                        <StatusBadge status={c.status} lang={lang} />
                      </div>
                      <p className="text-sm text-slate-700">{c.description}</p>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <input
                          type="text"
                          placeholder="Internal note (Admin only)"
                          value={complaintNotes[c.complaintId] ?? c.adminInternalNotes ?? ''}
                          onChange={(e) =>
                            setComplaintNotes({ ...complaintNotes, [c.complaintId]: e.target.value })
                          }
                          className="flex-1 min-w-[180px] px-2.5 py-1.5 text-xs border border-slate-300 rounded"
                        />
                        {(['under_review', 'investigation', 'resolved', 'rejected'] as ComplaintStatus[]).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={async () => {
                              if (!adminId) return;
                              try {
                                await updateComplaintByAdmin({
                                  adminId,
                                  complaintId: c.complaintId,
                                  status: st,
                                  adminInternalNotes: complaintNotes[c.complaintId] ?? c.adminInternalNotes ?? '',
                                });
                                setFeedback({ type: 'ok', text: `Complaint ${c.complaintId} updated to ${st}.` });
                                onRefresh?.();
                              } catch (err) {
                                setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Update failed.' });
                              }
                            }}
                            className="px-2.5 py-1 text-xs font-semibold border border-slate-300 rounded hover:bg-slate-50"
                          >
                            {st.replace(/_/g, ' ')}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {subTab === 'emergency_reports' && (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100">
                <h4 className="text-sm font-bold text-[#063B37]">Emergency Reports</h4>
              </div>
              {emergencies.length === 0 ? (
                <div className="px-6 py-8 text-center text-sm text-slate-500">
                  {lang === 'bn' ? 'কোনো জরুরি রিপোর্ট নেই।' : 'No emergency reports.'}
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {emergencies.map((em) => (
                    <div key={em.reportId} className="p-5 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-xs text-rose-700 font-semibold">
                          {em.reportId} · {em.reporterRole}
                        </span>
                        <StatusBadge status={em.status} lang={lang} />
                      </div>
                      <p className="text-sm text-slate-700">{em.description}</p>
                      <div className="flex flex-wrap gap-2">
                        {(['acknowledged', 'safety_hold_applied', 'resolved'] as const).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={async () => {
                              if (!adminId) return;
                              try {
                                await updateEmergencyByAdmin({ adminId, reportId: em.reportId, status: st });
                                setFeedback({ type: 'ok', text: `Emergency ${em.reportId} marked ${st}.` });
                                onRefresh?.();
                              } catch (err) {
                                setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Update failed.' });
                              }
                            }}
                            className="px-2.5 py-1 text-xs font-semibold border border-rose-200 text-rose-800 rounded hover:bg-rose-50"
                          >
                            {st.replace(/_/g, ' ')}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {subTab === 'suspended_accounts' && (
            <div className="space-y-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!adminId) return;
                  try {
                    await applyAccountRestriction({
                      adminId,
                      targetUserId: restrictUserId.trim(),
                      actionType: restrictAction,
                      reason: restrictReason.trim(),
                    });
                    setRestrictUserId('');
                    setRestrictReason('');
                    setFeedback({ type: 'ok', text: `Account action ${restrictAction} applied and audited.` });
                    onRefresh?.();
                  } catch (err) {
                    setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Action failed.' });
                  }
                }}
                className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
              >
                <h4 className="text-sm font-bold text-[#063B37]">Apply Account Warning / Suspension / Restore</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    pattern="[a-zA-Z0-9_\-]+"
                    value={restrictUserId}
                    onChange={(e) => setRestrictUserId(e.target.value)}
                    placeholder="Target User UID"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
                  />
                  <select
                    value={restrictAction}
                    onChange={(e) => setRestrictAction(e.target.value as typeof restrictAction)}
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="warning">Warning</option>
                    <option value="protective_hold">Temporary Protective Hold</option>
                    <option value="temporary_suspension">Temporary Suspension</option>
                    <option value="restricted">Account Restricted</option>
                    <option value="permanent_ban">Permanent Ban</option>
                    <option value="restored">Restore Account</option>
                  </select>
                </div>
                <textarea
                  required
                  minLength={5}
                  rows={2}
                  value={restrictReason}
                  onChange={(e) => setRestrictReason(e.target.value)}
                  placeholder="Document evidence review summary and rationale..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#063B37] text-white text-xs font-semibold rounded-lg hover:bg-[#094C47]"
                >
                  Apply &amp; Audit Log
                </button>
              </form>

              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100">
                  <h4 className="text-sm font-bold text-[#063B37]">Suspended &amp; Restricted Accounts</h4>
                </div>
                {restrictions.length === 0 ? (
                  <div className="px-6 py-8 text-center text-sm text-slate-500">
                    {lang === 'bn'
                      ? 'বর্তমানে কোনো Suspended বা Restricted অ্যাকাউন্ট নেই।'
                      : 'No suspended or restricted accounts recorded.'}
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {restrictions.map((r) => (
                      <div key={r.restrictionId} className="p-5 text-sm">
                        <p className="font-mono text-xs font-semibold text-[#063B37]">
                          {r.targetUserId} · {r.actionType}
                        </p>
                        <p className="text-slate-600 mt-1">{r.reason}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {subTab === 'contact_approvals' && (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100">
                <h4 className="text-sm font-bold text-[#063B37]">Contact Approval Management</h4>
              </div>
              {contactApprovals.length === 0 ? (
                <div className="px-6 py-8 text-center text-sm text-slate-500">
                  {lang === 'bn' ? 'কোনো নম্বর শেয়ার অনুমোদন অনুরোধ নেই।' : 'No contact approval requests.'}
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {contactApprovals.map((a) => (
                    <div key={a.approvalId} className="p-5 flex flex-wrap items-center justify-between gap-3">
                      <div className="text-xs font-mono text-slate-700">
                        {a.approvalId} · {a.tuitionId}
                      </div>
                      <StatusBadge status={a.status} lang={lang} />
                      <div className="flex gap-2">
                        {a.status === 'pending_admin' && (
                          <button
                            type="button"
                            onClick={() => handleContactAction(a.approvalId, 'approved')}
                            className="px-3 py-1 text-xs font-semibold text-white bg-emerald-700 rounded hover:bg-emerald-800"
                          >
                            Approve
                          </button>
                        )}
                        {a.status === 'approved' && (
                          <button
                            type="button"
                            onClick={() => handleContactAction(a.approvalId, 'revoked')}
                            className="px-3 py-1 text-xs font-semibold text-rose-700 border border-rose-300 rounded hover:bg-rose-50"
                          >
                            Revoke
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {subTab === 'policy_acceptances' && (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100">
                <h4 className="text-sm font-bold text-[#063B37]">Policy Acceptance Records (Immutable)</h4>
              </div>
              {acceptances.length === 0 ? (
                <div className="px-6 py-8 text-center text-sm text-slate-500">
                  {lang === 'bn' ? 'কোনো সম্মতি রেকর্ড এখনো নেই।' : 'No policy acceptance records yet.'}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-3">User ID</th>
                        <th className="px-4 py-3">Policy</th>
                        <th className="px-4 py-3">Version</th>
                        <th className="px-4 py-3">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {acceptances.map((a) => (
                        <tr key={a.acceptanceId}>
                          <td className="px-4 py-3 font-mono text-xs">{a.userId}</td>
                          <td className="px-4 py-3 text-xs">{a.acceptedPolicyName}</td>
                          <td className="px-4 py-3 font-mono text-xs">v{a.policyVersion}</td>
                          <td className="px-4 py-3 font-mono text-xs">{a.acceptanceDate}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {subTab === 'financial_audit_logs' && (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100">
                <h4 className="text-sm font-bold text-[#063B37]">Financial &amp; Admin Audit Logs (Immutable)</h4>
              </div>
              {auditLogs.length === 0 ? (
                <div className="px-6 py-8 text-center text-sm text-slate-500">
                  {lang === 'bn' ? 'কোনো অডিট লগ নেই।' : 'No audit logs recorded yet.'}
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {auditLogs.map((l) => (
                    <div key={l.logId} className="p-4 text-xs">
                      <p className="font-mono font-semibold text-[#063B37]">
                        {l.action} · {l.entityType}/{l.entityId}
                      </p>
                      <p className="text-slate-600 mt-1">{l.summary}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {subTab === 'policy_versions' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <h4 className="text-lg font-bold text-[#063B37]">Policy Version Management</h4>
              <p className="text-sm text-slate-600">
                {lang === 'bn'
                  ? 'নীতিমালায় গুরুত্বপূর্ণ পরিবর্তন এলে নতুন Version Publish করা হলে Guardian এবং Tutor-দের পুনরায় সম্মতি নিতে হবে। পুরোনো Acceptance Record কখনো মুছে ফেলা হবে না।'
                  : 'Publishing a new policy version requiring re-acceptance prompts Guardians and Tutors to re-accept while keeping all prior acceptance records permanently archived.'}
              </p>
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold text-[#063B37]">Current Active Version:</span>
                <span className="font-mono text-sm px-2.5 py-1 bg-[#E6F4F2] text-[#01796F] rounded-md border border-[#B2DFDB]">
                  v{settings.activePolicyVersion}
                </span>
              </div>
              <button
                type="button"
                onClick={() => navigateTo('payment_policy')}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#01796F] text-white text-xs font-semibold rounded-xl hover:bg-[#01635B]"
              >
                <CreditCard className="w-4 h-4" />
                {lang === 'bn' ? 'পেমেন্ট ও বিকাশ সেটিংস খুলুন' : 'Open bKash & Payment Settings'}
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
