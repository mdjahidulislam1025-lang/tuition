import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FileText,
  Hourglass,
  PhoneOff,
  RefreshCcw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
  Zap,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import adminBannerImg from '../assets/images/admin_welcome_banner_1798567403426.jpg';
import type {
  ActiveTuitionDoc,
  AdminAuditLogDoc,
  ComplaintDoc,
  ContactApprovalDoc,
  EmergencyReportDoc,
  GuardianProfileDoc,
  Language,
  PaymentDoc,
  RefundRequestDoc,
  TuitionApplicationDoc,
  TuitionPostDoc,
  TutorProfileDoc,
} from '../types/tuition';
import { StatusBadge } from './StatusBadge';

export type OverviewTargetTab =
  | 'tutor_verification'
  | 'guardian_verification'
  | 'tuition_management'
  | 'payment_policy'
  | 'refund_management'
  | 'complaint_management'
  | 'emergency_reports'
  | 'contact_approvals'
  | 'tutor_safety'
  | 'financial_audit_logs';

interface AdminDashboardOverviewProps {
  lang: Language;
  adminName: string;
  tutorProfiles: TutorProfileDoc[];
  guardianProfiles: GuardianProfileDoc[];
  activeTuitions: ActiveTuitionDoc[];
  tuitionPosts?: TuitionPostDoc[];
  tuitionApplications?: TuitionApplicationDoc[];
  payments: PaymentDoc[];
  refunds: RefundRequestDoc[];
  complaints: ComplaintDoc[];
  emergencies: EmergencyReportDoc[];
  contactApprovals: ContactApprovalDoc[];
  auditLogs: AdminAuditLogDoc[];
  onNavigate: (tab: OverviewTargetTab) => void;
  onInspectTutor: (tutor: TutorProfileDoc) => void;
  onInspectGuardian: (guardian: GuardianProfileDoc) => void;
}

type RangeKey = '7d' | '30d' | '90d';

function toMillis(val: unknown): number {
  if (!val) return 0;
  if (typeof val === 'number') return val;
  if (val instanceof Date) return val.getTime();
  if (typeof val === 'object' && val !== null) {
    if ('toMillis' in val && typeof (val as { toMillis?: () => number }).toMillis === 'function') {
      return (val as { toMillis: () => number }).toMillis();
    }
    if ('seconds' in val && typeof (val as { seconds?: number }).seconds === 'number') {
      return (val as { seconds: number }).seconds * 1000;
    }
  }
  return 0;
}

function formatRelativeTime(ms: number, lang: Language): string {
  if (!ms) return lang === 'bn' ? 'সাম্প্রতিক' : 'Recent';
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return lang === 'bn' ? 'এইমাত্র' : 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return lang === 'bn' ? `${diffMin} মি. আগে` : `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return lang === 'bn' ? `${diffHr} ঘ. আগে` : `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return lang === 'bn' ? `${diffDay} দি. আগে` : `${diffDay}d ago`;
  return new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function AdminDashboardOverview({
  lang,
  adminName,
  tutorProfiles,
  guardianProfiles,
  activeTuitions,
  tuitionPosts = [],
  tuitionApplications = [],
  payments,
  refunds,
  complaints,
  emergencies,
  contactApprovals,
  auditLogs,
  onNavigate,
  onInspectTutor,
  onInspectGuardian,
}: AdminDashboardOverviewProps) {
  const [range, setRange] = useState<RangeKey>('7d');

  const totalUsers = tutorProfiles.length + guardianProfiles.length;
  const verifiedTutors = tutorProfiles.filter((t) => t.verificationStatus === 'verified').length;
  const pendingTutors = tutorProfiles.filter((t) => t.verificationStatus === 'pending');
  const verifiedGuardians = guardianProfiles.filter((g) => g.verificationStatus === 'verified').length;
  const pendingGuardians = guardianProfiles.filter((g) => g.verificationStatus === 'pending');
  const verifiedPayments = payments.filter((p) => p.status === 'verified_paid');
  const pendingPayments = payments.filter((p) => p.status === 'pending_verification');
  const totalVerifiedFee = verifiedPayments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const openEmergencies = emergencies.filter((e) => e.status === 'open');
  const openPostsCount = tuitionPosts.filter((p) => p.status === 'open').length;
  const pendingApplications = tuitionApplications.filter((a) => a.status === 'pending');
  const pendingRefunds = refunds.filter(
    (r) => r.status === 'refund_requested' || r.status === 'under_review'
  );
  const pendingContacts = contactApprovals.filter((a) => a.status === 'pending_admin');

  const rangeDays = range === '7d' ? 7 : range === '30d' ? 30 : 90;

  const growthData = useMemo(() => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const dayMs = 24 * 60 * 60 * 1000;
    const bucketCount = range === '7d' ? 7 : range === '30d' ? 10 : 12;
    const stepDays = rangeDays / bucketCount;

    const userTimestamps = [
      ...tutorProfiles.map((t) => toMillis(t.createdAt)),
      ...guardianProfiles.map((g) => toMillis(g.createdAt)),
    ].filter((ms) => ms > 0);
    const tuitionTimestamps = activeTuitions.map((t) => toMillis(t.createdAt)).filter((ms) => ms > 0);
    const paymentTimestamps = payments.map((p) => toMillis(p.createdAt)).filter((ms) => ms > 0);

    const points = [];
    for (let i = 0; i < bucketCount; i++) {
      const endMs = todayStart + dayMs - (bucketCount - 1 - i) * stepDays * dayMs;
      const label = new Date(endMs - 1).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });
      points.push({
        label,
        Users: userTimestamps.filter((ts) => ts <= endMs).length,
        Tuitions: tuitionTimestamps.filter((ts) => ts <= endMs).length,
        Payments: paymentTimestamps.filter((ts) => ts <= endMs).length,
      });
    }
    return points;
  }, [range, rangeDays, tutorProfiles, guardianProfiles, activeTuitions, payments]);

  const distributionData = useMemo(() => {
    if (totalUsers === 0) {
      return [{ name: 'No Users', value: 1, color: '#E2E8F0' }];
    }
    return [
      { name: lang === 'bn' ? 'অভিভাবক' : 'Guardians', value: guardianProfiles.length, color: '#01796F' },
      { name: lang === 'bn' ? 'টিউটর' : 'Tutors', value: tutorProfiles.length, color: '#10B981' },
    ];
  }, [totalUsers, guardianProfiles.length, tutorProfiles.length, lang]);

  const guardianPct = totalUsers > 0 ? ((guardianProfiles.length / totalUsers) * 100).toFixed(1) : '0.0';
  const tutorPct = totalUsers > 0 ? ((tutorProfiles.length / totalUsers) * 100).toFixed(1) : '0.0';

  const recentActivities = useMemo(() => {
    const items: Array<{
      id: string;
      title: string;
      subtitle: string;
      ms: number;
      tone: 'pine' | 'emerald' | 'amber' | 'rose' | 'violet';
      tab: OverviewTargetTab;
    }> = [];

    guardianProfiles.slice(0, 6).forEach((g) => {
      items.push({
        id: `g_${g.uid}`,
        title: lang === 'bn' ? 'নতুন অভিভাবক নিবন্ধিত' : 'Guardian Registered',
        subtitle: `${g.fullName} · ${g.area || g.city}`,
        ms: toMillis(g.createdAt),
        tone: 'pine',
        tab: 'guardian_verification',
      });
    });

    tutorProfiles.slice(0, 6).forEach((t) => {
      items.push({
        id: `t_${t.uid}`,
        title:
          t.verificationStatus === 'verified'
            ? lang === 'bn'
              ? 'টিউটর ভেরিফিকেশন সম্পন্ন'
              : 'Tutor Verification Approved'
            : lang === 'bn'
              ? 'নতুন টিউটর নিবন্ধিত'
              : 'Tutor Registered',
        subtitle: `${t.fullName} · ${t.homeDistrict || t.university}`,
        ms: toMillis(t.updatedAt || t.createdAt),
        tone: 'emerald',
        tab: 'tutor_verification',
      });
    });

    payments.slice(0, 6).forEach((p) => {
      items.push({
        id: `p_${p.paymentId}`,
        title:
          p.status === 'verified_paid'
            ? lang === 'bn'
              ? 'বিকাশ পেমেন্ট ভেরিফায়েড'
              : 'Payment Verified'
            : lang === 'bn'
              ? 'নতুন বিকাশ TrxID জমা'
              : 'bKash TrxID Submitted',
        subtitle: `৳ ${Number(p.amount).toLocaleString()} · TrxID: ${p.transactionId}`,
        ms: toMillis(p.createdAt),
        tone: 'amber',
        tab: 'payment_policy',
      });
    });

    emergencies.slice(0, 4).forEach((em) => {
      items.push({
        id: `e_${em.reportId}`,
        title: lang === 'bn' ? 'জরুরি সেফটি রিপোর্ট' : 'Emergency Report Filed',
        subtitle: `${em.reporterRole} · ${em.status.replace(/_/g, ' ')}`,
        ms: toMillis(em.createdAt),
        tone: 'rose',
        tab: 'emergency_reports',
      });
    });

    complaints.slice(0, 4).forEach((c) => {
      items.push({
        id: `c_${c.complaintId}`,
        title: lang === 'bn' ? 'অভিযোগ জমা হয়েছে' : 'Complaint Filed',
        subtitle: `${c.category.replace(/_/g, ' ')} · ${c.status.replace(/_/g, ' ')}`,
        ms: toMillis(c.createdAt),
        tone: 'violet',
        tab: 'complaint_management',
      });
    });

    tuitionApplications.slice(0, 5).forEach((a) => {
      const tutorName = tutorProfiles.find((t) => t.uid === a.tutorId)?.fullName || a.tutorId;
      const postTitle = tuitionPosts.find((p) => p.postId === a.postId)?.title || a.postId;
      items.push({
        id: `app_${a.applicationId}`,
        title: lang === 'bn' ? 'শিক্ষক আগ্রহ প্রকাশ করেছেন' : 'Teacher Expressed Interest',
        subtitle: `${tutorName} → ${postTitle}`,
        ms: toMillis(a.createdAt),
        tone: 'emerald',
        tab: 'tuition_management',
      });
    });

    tuitionPosts.slice(0, 4).forEach((p) => {
      items.push({
        id: `post_${p.postId}`,
        title: lang === 'bn' ? 'নতুন টিউশন পোস্ট' : 'New Tuition Posted',
        subtitle: `${p.title} · ৳${Number(p.monthlySalary).toLocaleString()}`,
        ms: toMillis(p.createdAt),
        tone: 'pine',
        tab: 'tuition_management',
      });
    });

    auditLogs.slice(0, 4).forEach((l) => {
      items.push({
        id: `l_${l.logId}`,
        title: l.action.replace(/_/g, ' '),
        subtitle: l.summary,
        ms: toMillis(l.createdAt),
        tone: 'pine',
        tab: 'financial_audit_logs',
      });
    });

    return items.sort((a, b) => b.ms - a.ms).slice(0, 5);
  }, [guardianProfiles, tutorProfiles, tuitionPosts, tuitionApplications, payments, emergencies, complaints, auditLogs, lang]);

  const pendingQueue = useMemo(() => {
    const queue: Array<{
      id: string;
      title: string;
      subtitle: string;
      tone: 'pine' | 'emerald' | 'amber' | 'violet' | 'rose';
      onReview: () => void;
    }> = [];

    pendingApplications.slice(0, 2).forEach((a) => {
      const tutorName = tutorProfiles.find((t) => t.uid === a.tutorId)?.fullName || a.tutorId;
      const postTitle = tuitionPosts.find((p) => p.postId === a.postId)?.title || a.postId;
      queue.push({
        id: `pa_${a.applicationId}`,
        title: lang === 'bn' ? 'শিক্ষকের আগ্রহ (Review)' : 'Interested Teacher',
        subtitle: `${tutorName} · ${postTitle}`,
        tone: 'emerald',
        onReview: () => onNavigate('tuition_management'),
      });
    });

    pendingTutors.slice(0, 3).forEach((t) => {
      queue.push({
        id: `pt_${t.uid}`,
        title: lang === 'bn' ? 'টিউটর ভেরিফিকেশন পেন্ডিং' : 'Tutor Verification Pending',
        subtitle: `${t.fullName} · ${t.department || t.university}`,
        tone: 'violet',
        onReview: () => onInspectTutor(t),
      });
    });

    pendingGuardians.slice(0, 2).forEach((g) => {
      queue.push({
        id: `pg_${g.uid}`,
        title: lang === 'bn' ? 'অভিভাবক ভেরিফিকেশন পেন্ডিং' : 'Guardian Verification Pending',
        subtitle: `${g.fullName} · ${g.area || g.city}`,
        tone: 'emerald',
        onReview: () => onInspectGuardian(g),
      });
    });

    pendingPayments.slice(0, 2).forEach((p) => {
      queue.push({
        id: `pp_${p.paymentId}`,
        title: lang === 'bn' ? 'বিকাশ TrxID যাচাই' : 'bKash TrxID Approval',
        subtitle: `৳ ${Number(p.amount).toLocaleString()} · ${p.transactionId}`,
        tone: 'amber',
        onReview: () => onNavigate('payment_policy'),
      });
    });

    pendingRefunds.slice(0, 2).forEach((r) => {
      queue.push({
        id: `pr_${r.refundId}`,
        title: lang === 'bn' ? 'রিফান্ড অনুরোধ' : 'Refund Request',
        subtitle: `${r.tuitionId} · ${r.caseType.replace(/_/g, ' ')}`,
        tone: 'rose',
        onReview: () => onNavigate('refund_management'),
      });
    });

    pendingContacts.slice(0, 2).forEach((a) => {
      queue.push({
        id: `pc_${a.approvalId}`,
        title: lang === 'bn' ? 'কন্টাক্ট অনুমোদন' : 'Contact Approval',
        subtitle: `Tuition ${a.tuitionId}`,
        tone: 'pine',
        onReview: () => onNavigate('contact_approvals'),
      });
    });

    return queue.slice(0, 4);
  }, [
    pendingTutors,
    pendingGuardians,
    pendingApplications,
    pendingPayments,
    pendingRefunds,
    pendingContacts,
    tutorProfiles,
    tuitionPosts,
    lang,
    onInspectTutor,
    onInspectGuardian,
    onNavigate,
  ]);

  const toneIconClass: Record<string, string> = {
    pine: 'bg-[#E6F4F2] text-[#01796F]',
    emerald: 'bg-emerald-100 text-emerald-700',
    amber: 'bg-amber-100 text-amber-700',
    rose: 'bg-rose-100 text-rose-700',
    violet: 'bg-violet-100 text-violet-700',
  };

  const rangeDateLabel = useMemo(() => {
    const end = new Date();
    const start = new Date(end.getTime() - (rangeDays - 1) * 24 * 60 * 60 * 1000);
    const fmt = (d: Date) =>
      d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    return `${fmt(start)} – ${fmt(end)}`;
  }, [rangeDays]);

  return (
    <div className="space-y-6">
      {/* Welcome Banner with Seamless Editorial Illustration */}
      <div className="relative overflow-hidden rounded-2xl border border-[#D4E7E4] bg-[#EDF6F5] min-h-[126px] flex flex-col md:flex-row md:items-center justify-between gap-4 px-6 py-6">
        <img
          src={adminBannerImg}
          alt="Tuition Media education illustration"
          referrerPolicy="no-referrer"
          className="pointer-events-none hidden md:block absolute right-0 top-0 h-full w-auto max-w-[55%] object-cover object-right opacity-95"
        />
        <div className="relative z-10 max-w-xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#01796F] text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h1 className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-[#063B37] leading-tight">
              {lang === 'bn' ? 'অ্যাডমিন ড্যাশবোর্ড' : 'Admin Dashboard'}
            </h1>
          </div>
          <p className="text-sm text-[#2A5550] mt-2">
            {lang === 'bn'
              ? `স্বাগতম, ${adminName}! আজকের Tuition Media কার্যক্রমের সরাসরি চিত্র।`
              : `Welcome back, ${adminName}! Here's what's happening with Tuition Media today.`}
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-2 bg-white/95 backdrop-blur-xs border border-[#CDE3DF] rounded-xl px-3.5 py-2 text-xs font-semibold text-[#063B37] shrink-0 self-start md:self-center">
          <CalendarDays className="w-4 h-4 text-[#01796F] shrink-0" />
          <span className="tabular-nums whitespace-nowrap">{rangeDateLabel}</span>
        </div>
      </div>

      {/* 5 Pastel KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('tutor_verification')}
          className="text-left rounded-2xl bg-[#E9F5F3] border border-[#CFE6E2] p-4 flex items-center gap-3.5 hover:border-[#01796F]/50 transition-colors"
        >
          <div className="w-12 h-12 rounded-full bg-[#01796F] text-white flex items-center justify-center shrink-0">
            <Users className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <p className="text-2xl font-extrabold font-mono tabular-nums text-[#063B37] leading-tight">
              {totalUsers.toLocaleString()}
            </p>
            <p className="text-xs font-semibold text-[#2B5953] mt-0.5 truncate">
              {lang === 'bn' ? 'মোট ইউজার' : 'Total Users'}
            </p>
            <p className="text-[11px] font-medium text-[#01796F] mt-0.5 tabular-nums truncate">
              {guardianProfiles.length} G · {tutorProfiles.length} T
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('tutor_verification')}
          className="text-left rounded-2xl bg-[#EAF8F1] border border-[#CBEAD9] p-4 flex items-center gap-3.5 hover:border-emerald-500/50 transition-colors"
        >
          <div className="w-12 h-12 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <UserCheck className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <p className="text-2xl font-extrabold font-mono tabular-nums text-[#063B37] leading-tight">
              {verifiedTutors.toLocaleString()}
            </p>
            <p className="text-xs font-semibold text-emerald-900 mt-0.5 truncate">
              {lang === 'bn' ? 'ভেরিফায়েড টিউটর' : 'Verified Tutors'}
            </p>
            <p className="text-[11px] font-medium text-emerald-700 mt-0.5 tabular-nums truncate">
              {pendingTutors.length} {lang === 'bn' ? 'টি পেন্ডিং' : 'pending'}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('guardian_verification')}
          className="text-left rounded-2xl bg-[#F2EEFD] border border-[#DDD3FA] p-4 flex items-center gap-3.5 hover:border-violet-500/50 transition-colors"
        >
          <div className="w-12 h-12 rounded-full bg-violet-600 text-white flex items-center justify-center shrink-0">
            <Users className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <p className="text-2xl font-extrabold font-mono tabular-nums text-[#063B37] leading-tight">
              {guardianProfiles.length.toLocaleString()}
            </p>
            <p className="text-xs font-semibold text-violet-950 mt-0.5 truncate">
              {lang === 'bn' ? 'মোট অভিভাবক' : 'Guardian Profiles'}
            </p>
            <p className="text-[11px] font-medium text-violet-700 mt-0.5 tabular-nums truncate">
              {verifiedGuardians} {lang === 'bn' ? 'ভেরিফায়েড' : 'verified'}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('payment_policy')}
          className="text-left rounded-2xl bg-[#FEF5E6] border border-[#F8DFB3] p-4 flex items-center gap-3.5 hover:border-amber-500/50 transition-colors"
        >
          <div className="w-12 h-12 rounded-full bg-amber-500 text-white flex items-center justify-center shrink-0">
            <Wallet className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <p className="text-2xl font-extrabold font-mono tabular-nums text-[#063B37] leading-tight truncate">
              ৳{totalVerifiedFee.toLocaleString()}
            </p>
            <p className="text-xs font-semibold text-amber-950 mt-0.5 truncate">
              {lang === 'bn' ? 'ভেরিফায়েড ফি' : 'Verified Fees'}
            </p>
            <p className="text-[11px] font-medium text-amber-700 mt-0.5 tabular-nums truncate">
              {pendingPayments.length} {lang === 'bn' ? 'TrxID পেন্ডিং' : 'TrxID pending'}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('tuition_management')}
          className="text-left rounded-2xl bg-[#FDEFF2] border border-[#F7D1DA] p-4 flex items-center gap-3.5 hover:border-rose-500/50 transition-colors"
        >
          <div className="w-12 h-12 rounded-full bg-rose-500 text-white flex items-center justify-center shrink-0">
            <BookOpen className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <p className="text-2xl font-extrabold font-mono tabular-nums text-[#063B37] leading-tight">
              {openPostsCount + activeTuitions.length}
            </p>
            <p className="text-xs font-semibold text-rose-950 mt-0.5 truncate">
              {lang === 'bn' ? 'টিউশন পোস্ট ও চলমান' : 'Tuitions & Posts'}
            </p>
            <p className="text-[11px] font-medium text-rose-700 mt-0.5 tabular-nums truncate">
              {pendingApplications.length} {lang === 'bn' ? 'জন শিক্ষক আগ্রহী' : 'interested'}
            </p>
          </div>
        </button>
      </div>

      {/* Middle Row: Growth Overview Chart + User Distribution Donut & Platform Safety Banner */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-[#01796F]" />
              <h2 className="text-base font-bold text-[#063B37]">
                {lang === 'bn' ? 'গ্রোথ ওভারভিউ' : 'Growth Overview'}
              </h2>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['7d', '30d', '90d'] as RangeKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setRange(key)}
                  className={`px-3 py-1 text-xs font-bold rounded-md transition-colors uppercase ${
                    range === key
                      ? 'bg-[#01796F] text-white'
                      : 'text-slate-600 hover:text-[#063B37]'
                  }`}
                >
                  {key}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-slate-600 mb-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#01796F]" />
              {lang === 'bn' ? 'ইউজার' : 'Users'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              {lang === 'bn' ? 'টিউশন' : 'Tuitions'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              {lang === 'bn' ? 'পেমেন্ট' : 'Payments'}
            </span>
          </div>

          <div className="w-full h-64 min-h-[240px] flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={growthData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradUsers" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#01796F" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#01796F" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradTuitions" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradPayments" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#F59E0B" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #E2E8F0',
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="Users"
                  stroke="#01796F"
                  strokeWidth={2.5}
                  fill="url(#gradUsers)"
                  dot={{ r: 3, fill: '#01796F' }}
                />
                <Area
                  type="monotone"
                  dataKey="Tuitions"
                  stroke="#10B981"
                  strokeWidth={2.2}
                  fill="url(#gradTuitions)"
                  dot={{ r: 2.5, fill: '#10B981' }}
                />
                <Area
                  type="monotone"
                  dataKey="Payments"
                  stroke="#F59E0B"
                  strokeWidth={2.2}
                  fill="url(#gradPayments)"
                  dot={{ r: 2.5, fill: '#F59E0B' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-4 flex flex-col gap-5">
          {/* User Distribution Donut */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 flex-1 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#01796F]" />
                <h2 className="text-base font-bold text-[#063B37]">
                  {lang === 'bn' ? 'ইউজার বিন্যাস' : 'User Distribution'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('tutor_verification')}
                className="text-xs font-semibold text-[#01796F] hover:underline whitespace-nowrap inline-flex items-center gap-1"
              >
                {lang === 'bn' ? 'বিস্তারিত' : 'View Details'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div className="relative w-40 h-40 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={distributionData}
                      dataKey="value"
                      innerRadius={48}
                      outerRadius={70}
                      stroke="none"
                      paddingAngle={totalUsers > 0 ? 2 : 0}
                    >
                      {distributionData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xl font-extrabold font-mono tabular-nums text-[#063B37]">
                    {totalUsers}
                  </span>
                  <span className="text-[11px] font-medium text-slate-500">
                    {lang === 'bn' ? 'মোট' : 'Total'}
                  </span>
                </div>
              </div>

              <div className="flex-1 space-y-3 text-sm">
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#01796F]" />
                    {lang === 'bn' ? 'অভিভাবক' : 'Guardians'}
                  </div>
                  <p className="text-base font-extrabold font-mono tabular-nums text-[#063B37] pl-4.5">
                    {guardianPct}%{' '}
                    <span className="text-xs font-normal text-slate-500">
                      ({guardianProfiles.length})
                    </span>
                  </p>
                </div>
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    {lang === 'bn' ? 'টিউটর' : 'Tutors'}
                  </div>
                  <p className="text-base font-extrabold font-mono tabular-nums text-[#063B37] pl-4.5">
                    {tutorPct}%{' '}
                    <span className="text-xs font-normal text-slate-500">
                      ({tutorProfiles.length})
                    </span>
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Live Platform Safety Banner */}
          <button
            type="button"
            onClick={() => onNavigate('emergency_reports')}
            className={`text-left rounded-2xl border p-5 flex items-center gap-4 transition-colors ${
              openEmergencies.length === 0
                ? 'bg-[#E9F7F1] border-[#BCE5D2] hover:border-emerald-500/60'
                : 'bg-rose-50 border-rose-200 hover:border-rose-400'
            }`}
          >
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                openEmergencies.length === 0
                  ? 'bg-emerald-600 text-white'
                  : 'bg-rose-600 text-white'
              }`}
            >
              {openEmergencies.length === 0 ? (
                <ShieldCheck className="w-6 h-6" />
              ) : (
                <ShieldAlert className="w-6 h-6" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p
                className={`text-sm font-bold ${
                  openEmergencies.length === 0 ? 'text-[#063B37]' : 'text-rose-900'
                }`}
              >
                {openEmergencies.length === 0
                  ? lang === 'bn'
                    ? 'প্ল্যাটফর্ম নিরাপদ ও সুরক্ষিত'
                    : 'Platform Safe & Secure'
                  : lang === 'bn'
                    ? `${openEmergencies.length}টি জরুরি রিপোর্ট খোলা আছে`
                    : `${openEmergencies.length} Open Emergency Alert${openEmergencies.length > 1 ? 's' : ''}`}
              </p>
              <p
                className={`text-xs mt-0.5 ${
                  openEmergencies.length === 0 ? 'text-[#2B5953]' : 'text-rose-700'
                }`}
              >
                {openEmergencies.length === 0
                  ? lang === 'bn'
                    ? 'এই মুহূর্তে কোনো জরুরি সেফটি সমস্যা নেই।'
                    : 'No open emergency reports at the moment.'
                  : lang === 'bn'
                    ? 'জরুরি রিপোর্ট যাচাই করতে ক্লিক করুন।'
                    : 'Click to review emergency reports now.'}
              </p>
            </div>
          </button>
        </div>
      </div>

      {/* Bottom 3-Column Row: Recent Activities | Quick Actions | Pending Approvals */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Recent Activities */}
        <div className="xl:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <h3 className="text-sm font-bold text-[#063B37] flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-500" />
              {lang === 'bn' ? 'সাম্প্রতিক কার্যক্রম' : 'Recent Activities'}
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('financial_audit_logs')}
              className="text-xs font-semibold text-[#01796F] hover:underline whitespace-nowrap inline-flex items-center gap-1"
            >
              {lang === 'bn' ? 'সব দেখুন' : 'View All'}
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          {recentActivities.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-10 text-xs text-slate-500 text-center">
              {lang === 'bn'
                ? 'এখনো কোনো কার্যক্রম রেকর্ড হয়নি।'
                : 'No live activity recorded in Firestore yet.'}
            </div>
          ) : (
            <div className="divide-y divide-slate-100 mt-1">
              {recentActivities.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.tab)}
                  className="w-full text-left py-3 flex items-start gap-3 hover:bg-slate-50/70 rounded-lg px-1.5 -mx-1.5 transition-colors"
                >
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${toneIconClass[item.tone]}`}
                  >
                    {item.tone === 'amber' ? (
                      <CreditCard className="w-4 h-4" />
                    ) : item.tone === 'rose' ? (
                      <AlertTriangle className="w-4 h-4" />
                    ) : item.tone === 'emerald' ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : item.tone === 'violet' ? (
                      <ClipboardList className="w-4 h-4" />
                    ) : (
                      <Users className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-[#063B37] truncate">{item.title}</p>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">{item.subtitle}</p>
                  </div>
                  <span className="text-[11px] text-slate-400 whitespace-nowrap shrink-0 tabular-nums">
                    {formatRelativeTime(item.ms, lang)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Quick Actions (2x3 pastel tile grid) */}
        <div className="xl:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 flex flex-col">
          <div className="pb-3 border-b border-slate-100">
            <h3 className="text-sm font-bold text-[#063B37] flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#01796F]" />
              {lang === 'bn' ? 'দ্রুত কাজসমূহ' : 'Quick Actions'}
            </h3>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4 flex-1">
            <button
              type="button"
              onClick={() => onNavigate('tutor_verification')}
              className="rounded-xl bg-[#E9F7F1] border border-[#CBEAD9] p-3.5 flex flex-col items-center justify-center gap-2 text-center hover:border-emerald-500/60 transition-colors"
            >
              <UserCheck className="w-6 h-6 text-emerald-700" />
              <span className="text-xs font-bold text-[#063B37] leading-tight">
                {lang === 'bn' ? 'টিউটর যাচাই' : 'Verify Tutors'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('guardian_verification')}
              className="rounded-xl bg-[#E6F4F2] border border-[#C6E3DF] p-3.5 flex flex-col items-center justify-center gap-2 text-center hover:border-[#01796F]/60 transition-colors"
            >
              <Users className="w-6 h-6 text-[#01796F]" />
              <span className="text-xs font-bold text-[#063B37] leading-tight">
                {lang === 'bn' ? 'অভিভাবক যাচাই' : 'Verify Guardians'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('complaint_management')}
              className="rounded-xl bg-[#F2EEFD] border border-[#DDD3FA] p-3.5 flex flex-col items-center justify-center gap-2 text-center hover:border-violet-500/60 transition-colors"
            >
              <ClipboardList className="w-6 h-6 text-violet-700" />
              <span className="text-xs font-bold text-[#063B37] leading-tight">
                {lang === 'bn' ? 'অভিযোগ দেখুন' : 'View Complaints'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('payment_policy')}
              className="rounded-xl bg-[#FEF5E6] border border-[#F8DFB3] p-3.5 flex flex-col items-center justify-center gap-2 text-center hover:border-amber-500/60 transition-colors"
            >
              <Smartphone className="w-6 h-6 text-amber-600" />
              <span className="text-xs font-bold text-[#063B37] leading-tight">
                {lang === 'bn' ? 'বিকাশ TrxID' : 'bKash TrxID'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('emergency_reports')}
              className="rounded-xl bg-[#FDEFF2] border border-[#F7D1DA] p-3.5 flex flex-col items-center justify-center gap-2 text-center hover:border-rose-500/60 transition-colors"
            >
              <ShieldAlert className="w-6 h-6 text-rose-600" />
              <span className="text-xs font-bold text-[#063B37] leading-tight">
                {lang === 'bn' ? 'জরুরি রিপোর্ট' : 'Emergency Alerts'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('tutor_safety')}
              className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex flex-col items-center justify-center gap-2 text-center hover:border-[#01796F]/50 transition-colors"
            >
              <FileText className="w-6 h-6 text-[#063B37]" />
              <span className="text-xs font-bold text-[#063B37] leading-tight">
                {lang === 'bn' ? 'নীতিমালা' : 'Manage Policies'}
              </span>
            </button>
          </div>
        </div>

        {/* Pending Approvals */}
        <div className="xl:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <h3 className="text-sm font-bold text-[#063B37] flex items-center gap-2">
              <Hourglass className="w-4 h-4 text-[#01796F]" />
              {lang === 'bn' ? 'পেন্ডিং অনুমোদন' : 'Pending Approvals'}
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('tutor_verification')}
              className="text-xs font-semibold text-[#01796F] hover:underline whitespace-nowrap inline-flex items-center gap-1"
            >
              {lang === 'bn' ? 'সব দেখুন' : 'View All'}
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          {pendingQueue.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-10 text-center gap-1.5">
              <CheckCircle2 className="w-7 h-7 text-emerald-500" />
              <p className="text-xs font-semibold text-[#063B37]">
                {lang === 'bn' ? 'সব অনুমোদন সম্পন্ন' : 'All caught up'}
              </p>
              <p className="text-[11px] text-slate-500">
                {lang === 'bn' ? 'কোনো পেন্ডিং অনুরোধ নেই।' : 'No pending verification items right now.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 mt-1">
              {pendingQueue.map((item) => (
                <div key={item.id} className="py-3 flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${toneIconClass[item.tone]}`}
                  >
                    {item.tone === 'amber' ? (
                      <CreditCard className="w-4 h-4" />
                    ) : item.tone === 'rose' ? (
                      <RefreshCcw className="w-4 h-4" />
                    ) : item.tone === 'pine' ? (
                      <PhoneOff className="w-4 h-4" />
                    ) : (
                      <UserCheck className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-[#063B37] truncate">{item.title}</p>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">{item.subtitle}</p>
                  </div>
                  <button
                    type="button"
                    onClick={item.onReview}
                    className="px-3.5 py-1.5 rounded-lg bg-[#01796F] text-white text-xs font-semibold hover:bg-[#01635B] transition-colors shrink-0 whitespace-nowrap"
                  >
                    {lang === 'bn' ? 'দেখুন' : 'Review'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Compact Live Tutor & Guardian Lists (Stacked, Always Visible on Dashboard) */}
      <div className="space-y-4">
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-[#063B37]">
              {lang === 'bn'
                ? 'নিবন্ধিত টিউটর তালিকা ও ভেরিফিকেশন'
                : 'Registered Tutor Profiles & Verification'}
            </h3>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {tutorProfiles.length} total
            </span>
          </div>
          {tutorProfiles.length === 0 ? (
            <div className="px-6 py-8 text-center text-sm text-slate-500">
              {lang === 'bn' ? 'কোনো টিউটর প্রোফাইল এখনো জমা হয়নি।' : 'No tutor profiles registered yet.'}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {tutorProfiles.slice(0, 5).map((t) => (
                <div key={t.uid} className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#063B37] truncate">{t.fullName}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {t.university}
                      {t.department ? ` · ${t.department}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <StatusBadge status={t.verificationStatus} lang={lang} />
                    <button
                      type="button"
                      onClick={() => onInspectTutor(t)}
                      className="px-3 py-1.5 text-xs font-semibold text-[#01796F] bg-[#E6F4F2] border border-[#B2DFDB] rounded-lg hover:bg-[#CDEAE6]"
                    >
                      {lang === 'bn' ? 'বিস্তারিত' : 'Inspect'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-[#063B37]">
              {lang === 'bn'
                ? 'নিবন্ধিত অভিভাবক তালিকা ও ভেরিফিকেশন (শুধু Admin)'
                : 'Registered Guardian Profiles & Verification (Admin Only)'}
            </h3>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {guardianProfiles.length} total
            </span>
          </div>
          {guardianProfiles.length === 0 ? (
            <div className="px-6 py-8 text-center text-sm text-slate-500">
              {lang === 'bn'
                ? 'কোনো অভিভাবক প্রোফাইল এখনো জমা হয়নি।'
                : 'No guardian profiles registered yet.'}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {guardianProfiles.slice(0, 5).map((g) => (
                <div key={g.uid} className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#063B37] truncate">{g.fullName}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {g.area} · {g.city}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <StatusBadge status={g.verificationStatus} lang={lang} />
                    <button
                      type="button"
                      onClick={() => onInspectGuardian(g)}
                      className="px-3 py-1.5 text-xs font-semibold text-[#01796F] bg-[#E6F4F2] border border-[#B2DFDB] rounded-lg hover:bg-[#CDEAE6]"
                    >
                      {lang === 'bn' ? 'বিস্তারিত' : 'Inspect'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
