import React, { useEffect, useState } from 'react';
import {
  Ban,
  BookOpenCheck,
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  CreditCard,
  FileClock,
  History,
  Lock,
  PhoneOff,
  RefreshCcw,
  Save,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  UserCheck,
  Users,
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
  verifyGuardianByAdmin,
  verifyPaymentByAdmin,
  verifyTutorByAdmin,
} from '../lib/firestoreService';
import type { ComplaintStatus } from '../types/tuition';
import type {
  AccountRestrictionDoc,
  AdminAuditLogDoc,
  ComplaintDoc,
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
  TutorProfileDoc,
} from '../types/tuition';
import { PolicyViewer } from './PolicyViewer';
import { StatusBadge } from './StatusBadge';

export type AdminSubTab =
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
  | 'policy_versions'
  | 'tutor_verification'
  | 'guardian_verification';

interface AdminSafetyPanelProps {
  lang: Language;
  adminId?: string;
  settings: SystemSettingsDoc;
  onSettingsChange: (next: SystemSettingsDoc) => void;
  tutorProfiles: TutorProfileDoc[];
  guardianProfiles: GuardianProfileDoc[];
  payments: PaymentDoc[];
  refunds: RefundRequestDoc[];
  complaints: ComplaintDoc[];
  emergencies: EmergencyReportDoc[];
  restrictions: AccountRestrictionDoc[];
  contactApprovals: ContactApprovalDoc[];
  acceptances: PolicyAcceptanceDoc[];
  auditLogs: AdminAuditLogDoc[];
  onRefresh?: () => void;
}

export function AdminSafetyPanel({
  lang,
  adminId,
  settings,
  onSettingsChange,
  tutorProfiles,
  guardianProfiles,
  payments,
  refunds,
  complaints,
  emergencies,
  restrictions,
  contactApprovals,
  acceptances,
  auditLogs,
  onRefresh,
}: AdminSafetyPanelProps) {
  const [subTab, setSubTab] = useState<AdminSubTab>('tutor_verification');
  const [draftSettings, setDraftSettings] = useState<SystemSettingsDoc>(settings);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [refundAmounts, setRefundAmounts] = useState<Record<string, string>>({});
  const [refundNotes, setRefundNotes] = useState<Record<string, string>>({});
  const [complaintNotes, setComplaintNotes] = useState<Record<string, string>>({});
  const [restrictUserId, setRestrictUserId] = useState('');
  const [restrictAction, setRestrictAction] = useState<'warning' | 'temporary_suspension' | 'restricted' | 'permanent_ban' | 'protective_hold' | 'restored'>('warning');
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

  const handleCopyTrxId = async (trxId: string) => {
    try {
      await navigator.clipboard.writeText(trxId);
      setCopiedTrxId(trxId);
      window.setTimeout(() => setCopiedTrxId(null), 1800);
    } catch {
      setCopiedTrxId(null);
    }
  };

  const handleInspectTutor = async (tutor: TutorProfileDoc) => {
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

  const menuItems: Array<{ id: AdminSubTab; bn: string; en: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'tutor_verification', bn: '০. Tutor Profiles & Verify', en: '0. Tutor Profiles & Verify', icon: UserCheck },
    { id: 'guardian_verification', bn: '০.১ Guardian Profiles & Verify', en: '0.1 Guardian Profiles & Verify', icon: Users },
    { id: 'tutor_safety', bn: '১. Tutor Safety Policy', en: '1. Tutor Safety Policy', icon: ShieldCheck },
    { id: 'guardian_safety', bn: '২. Guardian Safety Policy', en: '2. Guardian Safety Policy', icon: ShieldCheck },
    { id: 'tutor_code_of_conduct', bn: '৩. Tutor Code of Conduct', en: '3. Tutor Code of Conduct', icon: BookOpenCheck },
    { id: 'payment_policy', bn: '৪. Payment Policy & Settings', en: '4. Payment Policy & Settings', icon: CreditCard },
    { id: 'refund_management', bn: '৫. Refund Management', en: '5. Refund Management', icon: RefreshCcw },
    { id: 'complaint_management', bn: '৬. Complaint Management', en: '6. Complaint Management', icon: ClipboardList },
    { id: 'emergency_reports', bn: '৭. Emergency Reports', en: '7. Emergency Reports', icon: ShieldAlert },
    { id: 'suspended_accounts', bn: '৮. Suspended Accounts', en: '8. Suspended Accounts', icon: Ban },
    { id: 'contact_approvals', bn: '৯. Contact Approval Mgmt', en: '9. Contact Approval Mgmt', icon: PhoneOff },
    { id: 'policy_acceptances', bn: '১০. Policy Acceptance Records', en: '10. Policy Acceptance Records', icon: CheckCircle2 },
    { id: 'financial_audit_logs', bn: '১১. Financial Audit Logs', en: '11. Financial Audit Logs', icon: History },
    { id: 'policy_versions', bn: '১২. Policy Version Mgmt', en: '12. Policy Version Mgmt', icon: FileClock },
  ];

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

  const pendingRefundCount = refunds.filter((r) => r.status === 'refund_requested' || r.status === 'under_review').length;
  const approvedRefundCount = refunds.filter((r) => r.status === 'approved' || r.status === 'refunded_to_wallet').length;
  const pendingPaymentCount = payments.filter((p) => p.status === 'pending_verification').length;
  const totalRefundAmount = refunds
    .filter((r) => r.status === 'refunded_to_wallet')
    .reduce((sum, r) => sum + Number(r.calculatedRefundAmount || 0), 0);

  const renderGuardianVerificationSection = () => (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <h4 className="text-sm font-bold text-[#063B37]">
            {lang === 'bn'
              ? 'নিবন্ধিত অভিভাবক তালিকা ও ভেরিফিকেশন (শুধু Admin)'
              : 'Registered Guardian Profiles & Verification (Admin Only)'}
          </h4>
          <span className="text-xs font-mono text-slate-500">{guardianProfiles.length} total</span>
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
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <h4 className="text-base font-bold text-[#063B37]">{selectedGuardian.fullName}</h4>
              <p className="text-xs font-mono text-slate-500">{selectedGuardian.uid}</p>
              <div className="mt-1">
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
                className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800"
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
                className="px-3 py-1.5 text-xs font-semibold text-rose-700 border border-rose-300 rounded-lg hover:bg-rose-50"
              >
                Reject
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <span className="text-slate-500 block">Area</span>
              <strong className="text-[#063B37]">{selectedGuardian.area || '—'}</strong>
            </div>
            <div>
              <span className="text-slate-500 block">City</span>
              <strong className="text-[#063B37]">{selectedGuardian.city || '—'}</strong>
            </div>
            <div>
              <span className="text-slate-500 block">Blocked Tutors</span>
              <strong className="text-[#063B37]">{selectedGuardian.blockedTutorIds?.length ?? 0}</strong>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200">
            <p className="text-xs font-bold text-[#063B37] mb-2">Private Contact Info (Admin Only)</p>
            {loadingGuardianDetails ? (
              <p className="text-xs text-slate-500">Loading private contact details...</p>
            ) : selectedGuardianContact ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="text-slate-500 block">Contact No</span>
                  <strong className="font-mono text-[#063B37]">{selectedGuardianContact.phoneNumber}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Email</span>
                  <strong className="text-[#063B37]">{selectedGuardianContact.email}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Address</span>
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#063B37]">
            {lang === 'bn' ? 'Safety & Policy Management' : 'Safety & Policy Management'}
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            {lang === 'bn'
              ? 'সকল সংবেদনশীল Admin কার্যক্রমের জন্য Role-based Access Control এবং অপরিবর্তনীয় Audit Log বাধ্যতামূলক।'
              : 'All sensitive Admin actions enforce Role-based Access Control and immutable audit logging.'}
          </p>
        </div>
        <span className="text-xs font-mono tabular-nums text-slate-500">
          Policy v{settings.activePolicyVersion}
        </span>
      </div>

      {/* 12-item Admin Submenu */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-4 xl:col-span-3 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-[#063B37] text-white text-xs font-semibold flex items-center gap-2">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {lang === 'bn' ? 'অ্যাডমিন কন্ট্রোল মেনু' : 'Admin Controls'}
          </div>
          <nav className="divide-y divide-slate-100">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const active = subTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSubTab(item.id);
                    setFeedback(null);
                  }}
                  className={`w-full text-left px-4 py-3 text-xs font-semibold flex items-center gap-2.5 transition-colors ${
                    active ? 'bg-[#E6F4F2] text-[#01796F]' : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{lang === 'bn' ? item.bn : item.en}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Active Admin View */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-6">
          {feedback && (
            <div
              className={`px-4 py-3 rounded-lg border text-sm font-medium ${
                feedback.type === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {subTab === 'guardian_verification' && renderGuardianVerificationSection()}

          {subTab === 'tutor_verification' && (
            <div className="space-y-5">
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
                  <h4 className="text-sm font-bold text-[#063B37]">
                    {lang === 'bn'
                      ? 'নিবন্ধিত টিউটর তালিকা ও ভেরিফিকেশন'
                      : 'Registered Tutor Profiles & Verification'}
                  </h4>
                  <span className="text-xs font-mono text-slate-500">{tutorProfiles.length} total</span>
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
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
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
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800"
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
                        className="px-3 py-1.5 text-xs font-semibold text-rose-700 border border-rose-300 rounded-lg hover:bg-rose-50"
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

                  <div className="pt-4 border-t border-slate-200">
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
                          <div>
                            <span className="text-slate-500 block">Student ID Card</span>
                            <a href={selectedIdUrl} target="_blank" rel="noreferrer" className="text-[#01796F] font-semibold hover:underline">
                              Open Uploaded Student ID →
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

              {/* Guardian Profiles & Verification directly below Tutor Profiles */}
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
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
              >
                <h3 className="text-lg font-bold text-[#063B37]">
                  {lang === 'bn'
                    ? 'বিকাশ সেন্ড মানি নম্বর, কমিশন ও রিফান্ড সেটিংস'
                    : 'bKash Send Money, Commission & Refund Settings'}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2 bg-[#E6F4F2] border border-[#B2DFDB] rounded-lg p-4 space-y-2">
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
                      {lang === 'bn' ? 'Case 2: Partial Payment Charge (%)' : 'Case 2: Partial Payment Charge (%)'}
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
                      {lang === 'bn' ? 'Case 3: Full Payment Charge (%)' : 'Case 3: Full Payment Charge (%)'}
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
                      {lang === 'bn' ? 'Refund Calculation Base' : 'Refund Calculation Base'}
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
                      {lang === 'bn' ? 'Case 1 Deadline (Days)' : 'Case 1 Deadline (Days)'}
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
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#01796F] text-white text-sm font-semibold rounded-lg hover:bg-[#01635B] disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  {saving ? 'Saving...' : lang === 'bn' ? 'সেটিংস সংরক্ষণ করুন' : 'Save System Settings'}
                </button>
              </form>

              {/* bKash Transaction ID Verification Queue (Admin Only) */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-[#063B37] flex items-center gap-2">
                    <Lock className="w-4 h-4 text-[#01796F]" />
                    {lang === 'bn'
                      ? 'বিকাশ Transaction ID (TrxID) যাচাই তালিকা (শুধু Admin)'
                      : 'bKash Transaction ID (TrxID) Verification Queue (Admin Only)'}
                  </h4>
                  <span className="text-xs font-mono text-slate-600">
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
                              <div className="font-mono text-[11px] text-slate-500">
                                {p.tuitionId}
                              </div>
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
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500">Pending Refund</p>
                  <p className="text-2xl font-bold font-mono tabular-nums text-[#063B37] mt-1">
                    {pendingRefundCount}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500">Approved / Refunded</p>
                  <p className="text-2xl font-bold font-mono tabular-nums text-[#063B37] mt-1">
                    {approvedRefundCount}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500">Total Refund Amount</p>
                  <p className="text-2xl font-bold font-mono tabular-nums text-[#063B37] mt-1">
                    {totalRefundAmount.toLocaleString()} BDT
                  </p>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200">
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
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200">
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
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200">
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
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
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

              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200">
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
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200">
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
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200">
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
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200">
                <h4 className="text-sm font-bold text-[#063B37]">Financial & Admin Audit Logs (Immutable)</h4>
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
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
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
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
