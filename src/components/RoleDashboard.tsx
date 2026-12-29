import { useState } from 'react';
import {
  Bell,
  BookOpenCheck,
  CreditCard,
  LayoutDashboard,
  PhoneOff,
  RefreshCcw,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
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
  TutorWalletDoc,
  WalletTransactionDoc,
} from '../types/tuition';
import { ComplaintFormPanel } from './ComplaintFormPanel';
import { ContactPrivacyPanel } from './ContactPrivacyPanel';
import { PaymentPanel } from './PaymentPanel';
import { PolicyViewer } from './PolicyViewer';
import { RefundPanel } from './RefundPanel';
import { StatusBadge } from './StatusBadge';
import { TutorProfilePanel } from './TutorProfilePanel';

interface RoleDashboardProps {
  role: 'guardian' | 'tutor';
  lang: Language;
  userId?: string;
  settings: SystemSettingsDoc;
  tuitions: ActiveTuitionDoc[];
  payments: PaymentDoc[];
  refunds: RefundRequestDoc[];
  complaints: ComplaintDoc[];
  contactApprovals: ContactApprovalDoc[];
  notifications: NotificationDoc[];
  wallet: TutorWalletDoc | null;
  walletTransactions: WalletTransactionDoc[];
  onOpenEmergency: () => void;
  onRefresh?: () => void;
}

type DashboardSection = 'overview' | 'profile' | 'payments' | 'refunds' | 'complaints' | 'privacy' | 'policies' | 'notifications';

export function RoleDashboard({
  role,
  lang,
  userId,
  settings,
  tuitions,
  payments,
  refunds,
  complaints,
  contactApprovals,
  notifications,
  wallet,
  walletTransactions,
  onOpenEmergency,
  onRefresh,
}: RoleDashboardProps) {
  const [section, setSection] = useState<DashboardSection>('overview');
  const [policyKey, setPolicyKey] = useState<PolicyKey>(
    role === 'tutor' ? 'tutor_safety' : 'guardian_safety'
  );

  const navItems: Array<{
    id: DashboardSection;
    bn: string;
    en: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'overview', bn: 'ড্যাশবোর্ড ও টিউশন', en: 'Overview & Tuitions', icon: LayoutDashboard },
    ...(role === 'tutor'
      ? [{ id: 'profile' as const, bn: 'আমার টিউটর প্রোফাইল', en: 'My Tutor Profile', icon: UserCheck }]
      : []),
    { id: 'payments', bn: 'পেমেন্ট ও কমিশন', en: 'Payments & Fees', icon: CreditCard },
    ...(role === 'tutor'
      ? [{ id: 'refunds' as const, bn: 'রিফান্ড ও ওয়ালেট', en: 'Refunds & Wallet', icon: RefreshCcw }]
      : []),
    { id: 'complaints', bn: 'অভিযোগ ও রিপোর্ট', en: 'Complaints & Reports', icon: ShieldAlert },
    { id: 'privacy', bn: 'ফোন নম্বর গোপনীয়তা', en: 'Phone Privacy', icon: PhoneOff },
    { id: 'policies', bn: 'নীতিমালা ও আচরণবিধি', en: 'Safety & Policies', icon: BookOpenCheck },
    { id: 'notifications', bn: 'নোটিফিকেশন', en: 'Notifications', icon: Bell },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Sidebar */}
      <aside className="lg:col-span-3 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 bg-[#063B37] text-white">
          <p className="text-xs text-[#B2DFDB]">
            {role === 'tutor'
              ? lang === 'bn'
                ? 'টিউটর ওয়ার্কস্পেস'
                : 'Tutor Workspace'
              : lang === 'bn'
                ? 'অভিভাবক ওয়ার্কস্পেস'
                : 'Guardian Workspace'}
          </p>
          <p className="text-sm font-bold mt-0.5 truncate">
            {userId ? userId : lang === 'bn' ? 'সাইন-ইন করা নেই' : 'Not Signed In'}
          </p>
        </div>

        <nav className="divide-y divide-slate-100">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`w-full flex items-center gap-2.5 px-5 py-3 text-sm font-medium text-left transition-colors ${
                  active ? 'bg-[#E6F4F2] text-[#01796F]' : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{lang === 'bn' ? item.bn : item.en}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 bg-rose-50/70">
          <button
            type="button"
            onClick={onOpenEmergency}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-rose-700 text-white text-xs font-semibold rounded-lg hover:bg-rose-800 transition-colors"
          >
            <ShieldAlert className="w-4 h-4 shrink-0" />
            {lang === 'bn' ? 'জরুরি সহায়তা (Emergency Help)' : 'Emergency Help'}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="lg:col-span-9 space-y-6">
        {section === 'overview' && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <p className="text-xs text-slate-500">
                  {lang === 'bn' ? 'সক্রিয় টিউশন' : 'Active Tuitions'}
                </p>
                <p className="text-2xl font-bold font-mono tabular-nums text-[#063B37] mt-1">
                  {tuitions.length}
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <p className="text-xs text-slate-500">
                  {lang === 'bn' ? 'পেমেন্ট রেকর্ড' : 'Payment Records'}
                </p>
                <p className="text-2xl font-bold font-mono tabular-nums text-[#063B37] mt-1">
                  {payments.length}
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <p className="text-xs text-slate-500">
                  {lang === 'bn' ? 'চলমান অভিযোগ' : 'Submitted Complaints'}
                </p>
                <p className="text-2xl font-bold font-mono tabular-nums text-[#063B37] mt-1">
                  {complaints.length}
                </p>
              </div>
            </div>

            {role === 'tutor' && (
              <div className="bg-[#E6F4F2] border border-[#B2DFDB] rounded-xl p-5 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-[#01796F] shrink-0 mt-0.5" />
                <div className="text-sm text-[#063B37] space-y-1">
                  <p className="font-semibold">
                    {lang === 'bn'
                      ? 'মহিলা ও সকল টিউটরের নিরাপত্তা পরামর্শ'
                      : 'Safety Advisory for Female & All Tutors'}
                  </p>
                  <p className="text-slate-700 leading-relaxed">
                    {lang === 'bn'
                      ? 'প্রথমবার অভিভাবকের বাসায় যাওয়ার সময় বিশ্বস্ত অভিভাবক বা পরিবারের সদস্যকে সঙ্গে রাখার পরামর্শ দেওয়া হচ্ছে। এটি বাধ্যতামূলক নয় এবং কোনো নিরাপত্তা ঘটনার দায় কখনো শিক্ষকের ওপর চাপানো হবে না।'
                      : 'Female tutors are advised to bring a trusted family member on first visits. This is strictly advisory, never mandatory, and fault is never placed on the tutor.'}
                  </p>
                </div>
              </div>
            )}

            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200">
                <h3 className="text-sm font-bold text-[#063B37]">
                  {lang === 'bn' ? 'টিউশন ও বেতন তালিকা' : 'Active Tuition Schedule & Salary Tracking'}
                </h3>
              </div>
              {tuitions.length === 0 ? (
                <div className="px-6 py-10 text-center text-sm text-slate-500">
                  {lang === 'bn'
                    ? 'কোনো সক্রিয় টিউশন এখনো যুক্ত হয়নি। Firebase সংযুক্ত হলে আপনার প্রকৃত টিউশন তথ্য এখানে দেখাবে।'
                    : 'No active tuitions yet. Real tuition records from Firestore will appear here once connected.'}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="px-5 py-3">Title</th>
                        <th className="px-5 py-3 text-right">Salary</th>
                        <th className="px-5 py-3 text-right">Due</th>
                        <th className="px-5 py-3">Schedule</th>
                        <th className="px-5 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {tuitions.map((t) => (
                        <tr key={t.tuitionId}>
                          <td className="px-5 py-3 font-medium text-[#063B37]">{t.title}</td>
                          <td className="px-5 py-3 text-right font-mono tabular-nums">
                            {t.monthlyTuitionSalary.toLocaleString()} BDT
                          </td>
                          <td className="px-5 py-3 text-right font-mono tabular-nums">
                            {t.dueSalary.toLocaleString()} BDT
                          </td>
                          <td className="px-5 py-3 text-xs text-slate-600">
                            {t.weeklyClassCount}d/wk · {t.dailyClassDurationMinutes}m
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
          </>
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
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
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
      </div>
    </div>
  );
}
