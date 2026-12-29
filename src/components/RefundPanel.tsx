import React, { useState } from 'react';
import { RefreshCcw, Wallet } from 'lucide-react';
import { isFirebaseConfigured } from '../lib/firebase';
import { submitRefundRequest } from '../lib/firestoreService';
import type {
  Language,
  RefundCaseType,
  RefundRequestDoc,
  SystemSettingsDoc,
  TutorWalletDoc,
  WalletTransactionDoc,
} from '../types/tuition';
import { StatusBadge } from './StatusBadge';

interface RefundPanelProps {
  lang: Language;
  userId?: string;
  settings: SystemSettingsDoc;
  wallet: TutorWalletDoc | null;
  transactions: WalletTransactionDoc[];
  refunds: RefundRequestDoc[];
  onSubmitted?: () => void;
}

export function RefundPanel({
  lang,
  userId,
  settings,
  wallet,
  transactions,
  refunds,
  onSubmitted,
}: RefundPanelProps) {
  const [tuitionId, setTuitionId] = useState('');
  const [guardianId, setGuardianId] = useState('');
  const [caseType, setCaseType] = useState<RefundCaseType>('no_payment');
  const [serviceChargePaid, setServiceChargePaid] = useState('');
  const [guardianPaymentStatus, setGuardianPaymentStatus] = useState<'none' | 'partial' | 'full'>('none');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!userId || !isFirebaseConfigured) {
      setFeedback({
        type: 'err',
        text:
          lang === 'bn'
            ? 'রিফান্ড অনুরোধ জমা দিতে Firebase সংযোগ ও Tutor লগইন প্রয়োজন।'
            : 'Firebase connection and Tutor sign-in are required to submit a refund request.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const id = await submitRefundRequest({
        tutorId: userId,
        guardianId: guardianId.trim() || undefined,
        tuitionId: tuitionId.trim(),
        caseType,
        serviceChargePaid: Number(serviceChargePaid),
        guardianPaymentStatus,
        reason: reason.trim(),
      });
      setFeedback({
        type: 'ok',
        text:
          lang === 'bn'
            ? `রিফান্ড অনুরোধ জমা হয়েছে (ID: ${id})। Admin যাচাই করে চূড়ান্ত হিসাব নির্ধারণ করবেন।`
            : `Refund request submitted (ID: ${id}). Admin will review and calculate eligibility.`,
      });
      setTuitionId('');
      setGuardianId('');
      setServiceChargePaid('');
      setReason('');
      onSubmitted?.();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Refund request failed.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Tutor Wallet & Refund Rules */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Wallet className="w-4 h-4 text-[#01796F]" />
            {lang === 'bn' ? 'টিউটর ওয়ালেট ব্যালেন্স' : 'Tutor Wallet Balance'}
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#063B37] mt-1.5">
            {wallet ? `${wallet.balance.toLocaleString()} BDT` : '—'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {lang === 'bn'
              ? 'কেবল অনুমোদিত রিফান্ড ও যাচাইকৃত লেনদেনে পরিবর্তিত হয়'
              : 'Updated strictly by approved server transactions'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 md:col-span-2">
          <p className="text-xs font-semibold text-[#063B37] mb-2">
            {lang === 'bn' ? 'বর্তমান রিফান্ড নীতি (Admin Configurable)' : 'Current Refund Rules (Admin Configurable)'}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-700">
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
              <p className="font-semibold text-[#063B37]">Case 1: No Payment</p>
              <p className="font-mono tabular-nums mt-0.5">
                {settings.noPaymentRefundPercent}% · Max {settings.noPaymentDeadlineDays}d
              </p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
              <p className="font-semibold text-[#063B37]">Case 2: Partial Payment</p>
              <p className="font-mono tabular-nums mt-0.5">{settings.partialPaymentChargePercent}% Charge</p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
              <p className="font-semibold text-[#063B37]">Case 3: Full Payment</p>
              <p className="font-mono tabular-nums mt-0.5">{settings.fullPaymentChargePercent}% Charge</p>
            </div>
          </div>
          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mt-3">
            {lang === 'bn'
              ? `আর্থিক হিসাব ভিত্তি (Base): ${settings.refundCalculationBase} — ২৫% ও ৩০% চার্জের চূড়ান্ত Base Admin Settings থেকে নির্ধারণযোগ্য।`
              : `Calculation Base: ${settings.refundCalculationBase} — Final financial base for 25% & 30% charges is configurable by Admin.`}
          </p>
        </div>
      </div>

      {/* Refund Request Form */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <h3 className="text-lg font-bold text-[#063B37] flex items-center gap-2 mb-1">
          <RefreshCcw className="w-5 h-5 text-[#01796F]" />
          {lang === 'bn' ? 'টিউশন বাতিল ও রিফান্ড অনুরোধ' : 'Cancellation & Refund Request'}
        </h3>
        <p className="text-sm text-slate-600 mb-6">
          {lang === 'bn'
            ? 'নিরাপত্তাজনিত সমস্যা, হয়রানি বা অভিভাবকের অসদাচরণকে কখনো সাধারণ Voluntary Cancellation হিসেবে ধরা হবে না।'
            : 'Safety issues, harassment, or guardian misconduct are never classified as voluntary cancellations.'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {lang === 'bn' ? 'টিউশন আইডি *' : 'Tuition ID *'}
              </label>
              <input
                type="text"
                required
                pattern="[a-zA-Z0-9_\-]+"
                value={tuitionId}
                onChange={(e) => setTuitionId(e.target.value)}
                placeholder="tui_..."
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-[#01796F]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {lang === 'bn' ? 'Guardian User ID (ঐচ্ছিক)' : 'Guardian User ID (optional)'}
              </label>
              <input
                type="text"
                value={guardianId}
                onChange={(e) => setGuardianId(e.target.value)}
                placeholder="uid_..."
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-[#01796F]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {lang === 'bn' ? 'রিফান্ডের ধরন *' : 'Case Type *'}
              </label>
              <select
                value={caseType}
                onChange={(e) => setCaseType(e.target.value as RefundCaseType)}
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#01796F]"
              >
                <option value="no_payment">
                  {lang === 'bn' ? 'Case 1: অভিভাবক কোনো বেতন দেননি' : 'Case 1: No Payment from Guardian'}
                </option>
                <option value="partial_payment">
                  {lang === 'bn' ? 'Case 2: আংশিক বেতন দিয়েছেন' : 'Case 2: Partial Payment from Guardian'}
                </option>
                <option value="full_payment">
                  {lang === 'bn' ? 'Case 3: সম্পূর্ণ বেতন দিয়েছেন' : 'Case 3: Full Payment from Guardian'}
                </option>
                <option value="safety_misconduct">
                  {lang === 'bn' ? 'নিরাপত্তাজনিত সমস্যা / অসদাচরণ (বিশেষ তদন্ত)' : 'Safety / Misconduct Exception'}
                </option>
                <option value="voluntary_cancellation">
                  {lang === 'bn' ? 'ব্যক্তিগত কারণে স্বেচ্ছায় বাতিল' : 'Voluntary Cancellation'}
                </option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {lang === 'bn' ? 'অভিভাবকের বেতন প্রদানের অবস্থা *' : 'Guardian Payment Status *'}
              </label>
              <select
                value={guardianPaymentStatus}
                onChange={(e) => setGuardianPaymentStatus(e.target.value as 'none' | 'partial' | 'full')}
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#01796F]"
              >
                <option value="none">{lang === 'bn' ? 'কোনো বেতন পাওয়া যায়নি' : 'None'}</option>
                <option value="partial">{lang === 'bn' ? 'আংশিক বেতন পাওয়া গেছে' : 'Partial'}</option>
                <option value="full">{lang === 'bn' ? 'সম্পূর্ণ বেতন পাওয়া গেছে' : 'Full'}</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {lang === 'bn' ? 'পরিশোধিত Service Charge (BDT) *' : 'Service Charge Paid (BDT) *'}
              </label>
              <input
                type="number"
                required
                min={0}
                value={serviceChargePaid}
                onChange={(e) => setServiceChargePaid(e.target.value)}
                placeholder="0"
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#01796F]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {lang === 'bn' ? 'বিস্তারিত কারণ *' : 'Detailed Reason *'}
            </label>
            <textarea
              required
              minLength={10}
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#01796F]"
            />
          </div>

          {feedback && (
            <p className={`text-sm font-medium ${feedback.type === 'ok' ? 'text-emerald-700' : 'text-rose-700'}`}>
              {feedback.text}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2.5 bg-[#01796F] text-white text-sm font-semibold rounded-lg hover:bg-[#01635B] disabled:opacity-50 transition-colors"
          >
            {submitting
              ? lang === 'bn'
                ? 'জমা হচ্ছে...'
                : 'Submitting...'
              : lang === 'bn'
                ? 'রিফান্ড অনুরোধ পাঠান'
                : 'Request Refund Review'}
          </button>
        </form>
      </div>

      {/* Refund Status Table & Wallet Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h4 className="text-sm font-bold text-[#063B37]">
              {lang === 'bn' ? 'রিফান্ড ইতিহাস' : 'Refund History'}
            </h4>
          </div>
          {refunds.length === 0 ? (
            <div className="px-6 py-8 text-center text-sm text-slate-500">
              {lang === 'bn' ? 'কোনো রিফান্ড অনুরোধ নেই।' : 'No refund requests yet.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">ID</th>
                    <th className="px-4 py-3">{lang === 'bn' ? 'কেস' : 'Case'}</th>
                    <th className="px-4 py-3">{lang === 'bn' ? 'অবস্থা' : 'Status'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {refunds.map((r) => (
                    <tr key={r.refundId}>
                      <td className="px-4 py-3 font-mono text-xs">{r.refundId}</td>
                      <td className="px-4 py-3 text-xs">{r.caseType.replace(/_/g, ' ')}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={r.status} lang={lang} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h4 className="text-sm font-bold text-[#063B37]">
              {lang === 'bn' ? 'ওয়ালেট লেনদেন লেজার' : 'Wallet Ledger'}
            </h4>
          </div>
          {transactions.length === 0 ? (
            <div className="px-6 py-8 text-center text-sm text-slate-500">
              {lang === 'bn' ? 'কোনো যাচাইকৃত ওয়ালেট লেনদেন নেই।' : 'No wallet transactions recorded yet.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">TxID</th>
                    <th className="px-4 py-3 text-right">{lang === 'bn' ? 'পরিমাণ' : 'Amount'}</th>
                    <th className="px-4 py-3 text-right">{lang === 'bn' ? 'ব্যালেন্স' : 'Balance'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {transactions.map((tx) => (
                    <tr key={tx.txId}>
                      <td className="px-4 py-3 font-mono text-xs">{tx.txId}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-emerald-700 font-medium">
                        +{tx.amount.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        {tx.balanceAfter.toLocaleString()} BDT
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
