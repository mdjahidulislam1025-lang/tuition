import React, { useState } from 'react';
import { Check, Copy, Lock, ReceiptText, Smartphone, UploadCloud } from 'lucide-react';
import { isFirebaseConfigured } from '../lib/firebase';
import { submitOfflinePayment } from '../lib/firestoreService';
import type { Language, PaymentDoc, SystemSettingsDoc } from '../types/tuition';
import { StatusBadge } from './StatusBadge';

interface PaymentPanelProps {
  lang: Language;
  userId?: string;
  userRole: 'guardian' | 'tutor';
  settings: SystemSettingsDoc;
  payments: PaymentDoc[];
  onSubmitted?: () => void;
}

export function PaymentPanel({
  lang,
  userId,
  userRole,
  settings,
  payments,
  onSubmitted,
}: PaymentPanelProps) {
  const [tuitionId, setTuitionId] = useState('');
  const [feeType, setFeeType] = useState<'tutor_media_fee' | 'guardian_service_fee' | 'monthly_salary'>(
    userRole === 'tutor' ? 'tutor_media_fee' : 'monthly_salary'
  );
  const [amount, setAmount] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [notes, setNotes] = useState('');
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const bkashNumber = (settings.bkashSendMoneyNumber || '').trim();

  const handleCopyNumber = async () => {
    if (!bkashNumber) return;
    try {
      await navigator.clipboard.writeText(bkashNumber);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!userId || !isFirebaseConfigured) {
      setFeedback({
        type: 'err',
        text:
          lang === 'bn'
            ? 'পেমেন্ট তথ্য জমা দিতে Firebase সংযোগ ও লগইন প্রয়োজন। কোনো ভুয়া পেমেন্ট রেকর্ড তৈরি করা হয় না।'
            : 'Firebase connection and sign-in are required to submit a bKash Transaction ID. No fake payments are created.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const id = await submitOfflinePayment({
        payerId: userId,
        payerRole: userRole,
        tuitionId: tuitionId.trim(),
        feeType,
        amount: Number(amount),
        transactionId: transactionId.trim(),
        notes: notes.trim() || undefined,
        receiptFile: receiptFile || undefined,
      });
      setFeedback({
        type: 'ok',
        text:
          lang === 'bn'
            ? `আপনার বিকাশ ট্রানজেক্শন আইডি সুরক্ষিতভাবে জমা হয়েছে (Record ID: ${id})। নিরাপত্তার জন্য TrxID শুধু Admin দেখতে পাবেন এবং যাচাই না হওয়া পর্যন্ত অবস্থা "Pending Verification" থাকবে।`
            : `Your bKash Transaction ID has been submitted securely (Record ID: ${id}). For privacy, only Admin can view your TrxID while status stays Pending Verification.`,
      });
      setAmount('');
      setTransactionId('');
      setNotes('');
      setReceiptFile(null);
      onSubmitted?.();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Transaction ID submission failed.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Commission & Payment Method Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">
            {lang === 'bn' ? 'টিউটর মিডিয়া ফি (১ম মাস)' : 'Tutor Media Fee (1st Month)'}
          </p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#063B37] mt-1">
            {settings.tutorMediaFeePercent}%
          </p>
          <p className="text-xs text-slate-600 mt-1.5">
            {lang === 'bn' ? '২য় মাস থেকে কোনো পুনরাবৃত্ত ফি নেই' : 'No recurring fee from month 2 onward'}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">
            {lang === 'bn' ? 'অভিভাবক সার্ভিস ফি (১ম মাস)' : 'Guardian Service Fee (1st Month)'}
          </p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#063B37] mt-1">
            {settings.guardianServiceFeePercent}%
          </p>
          <p className="text-xs text-slate-600 mt-1.5">
            {settings.guardianFeeIsAdditive
              ? lang === 'bn'
                ? 'প্রথম মাসের বেতনের অতিরিক্ত'
                : 'Additive to 1st month salary'
              : lang === 'bn'
                ? 'বেতনের অতিরিক্ত কি না: Admin Configurable'
                : 'Additive rule: Admin Configurable'}
          </p>
        </div>
        <div className="bg-white border border-[#B2DFDB] rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">
            {lang === 'bn' ? 'পেমেন্ট মাধ্যম' : 'Payment Method'}
          </p>
          <p className="text-base font-bold text-[#01796F] mt-1.5 flex items-center gap-1.5">
            <Smartphone className="w-4 h-4 shrink-0" />
            {lang === 'bn' ? 'শুধু বিকাশ সেন্ড মানি' : 'bKash Send Money Only'}
          </p>
          <p className="text-xs text-slate-600 mt-1.5">
            {lang === 'bn'
              ? 'কোনো অনলাইন পেমেন্ট একাউন্ট নেওয়া হয় না। TrxID শুধু Admin দেখতে পাবেন।'
              : 'No online payment gateway is used. TrxID is visible to Admin only.'}
          </p>
        </div>
      </div>

      {/* Official bKash Send Money Instructions */}
      <div className="bg-[#E6F4F2] border border-[#B2DFDB] rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-wide text-[#01796F]">
              {lang === 'bn' ? 'অফিসিয়াল বিকাশ সেন্ড মানি নম্বর' : 'Official bKash Send Money Number'}
            </p>
            {bkashNumber ? (
              <p className="text-2xl font-extrabold font-mono tracking-wider text-[#063B37]">
                {bkashNumber}
              </p>
            ) : (
              <p className="text-sm font-semibold text-[#063B37]">
                {lang === 'bn'
                  ? 'Admin এখনো অফিসিয়াল বিকাশ নম্বর সেট করেননি। পেমেন্ট করার আগে অনুগ্রহ করে অপেক্ষা করুন বা Admin-এর সাথে যোগাযোগ করুন।'
                  : 'Admin has not configured the official bKash Send Money number yet. Please wait or contact Admin before sending money.'}
              </p>
            )}
          </div>
          {bkashNumber && (
            <button
              type="button"
              onClick={handleCopyNumber}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#01796F] text-white text-xs font-semibold rounded-lg hover:bg-[#01635B] transition-colors shrink-0"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied
                ? lang === 'bn'
                  ? 'কপি হয়েছে'
                  : 'Copied'
                : lang === 'bn'
                  ? 'নম্বর কপি করুন'
                  : 'Copy Number'}
            </button>
          )}
        </div>
        <ol className="text-xs text-[#063B37] space-y-1 list-decimal list-inside">
          <li>
            {lang === 'bn'
              ? 'উপরের বিকাশ নম্বরে শুধু Send Money করুন (অন্য কোনো পেমেন্ট একাউন্টে টাকা পাঠাবেন না)।'
              : 'Use bKash Send Money only to the official number above.'}
          </li>
          <li>
            {lang === 'bn'
              ? 'Send Money সম্পন্ন হলে SMS/App থেকে Transaction ID (TrxID) সংগ্রহ করুন।'
              : 'After completing Send Money, copy the Transaction ID (TrxID) from your bKash SMS or app.'}
          </li>
          <li>
            {lang === 'bn'
              ? 'নিচের ফর্মে শুধু TrxID জমা দিন — নিরাপত্তার জন্য এটি শুধুমাত্র Admin একাউন্টে শো করবে।'
              : 'Submit the TrxID below — for privacy, it will only be displayed inside the Admin account.'}
          </li>
        </ol>
      </div>

      {/* bKash Transaction ID Form */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-5 border-b border-slate-200 mb-6">
          <div>
            <h3 className="text-lg font-bold text-[#063B37] flex items-center gap-2">
              <Lock className="w-5 h-5 text-[#01796F]" />
              {lang === 'bn'
                ? 'বিকাশ সেন্ড মানি ট্রানজেক্শন আইডি জমা দিন'
                : 'Submit bKash Send Money Transaction ID'}
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              {lang === 'bn'
                ? 'কোনো পেমেন্ট একাউন্টের মাধ্যমে পেমেন্ট নেওয়া হয় না। আপনার দেওয়া TrxID শুধুমাত্র Admin দেখতে ও যাচাই করতে পারবেন।'
                : 'No online payment account is accepted. Your submitted TrxID is strictly visible to Admin only for verification.'}
            </p>
          </div>
        </div>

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
                {lang === 'bn' ? 'পেমেন্টের ধরন *' : 'Fee Type *'}
              </label>
              <select
                value={feeType}
                onChange={(e) =>
                  setFeeType(e.target.value as 'tutor_media_fee' | 'guardian_service_fee' | 'monthly_salary')
                }
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#01796F]"
              >
                <option value="tutor_media_fee">
                  {lang === 'bn'
                    ? `Tutor Media Fee (${settings.tutorMediaFeePercent}%)`
                    : `Tutor Media Fee (${settings.tutorMediaFeePercent}%)`}
                </option>
                <option value="guardian_service_fee">
                  {lang === 'bn'
                    ? `Guardian Service Fee (${settings.guardianServiceFeePercent}%)`
                    : `Guardian Service Fee (${settings.guardianServiceFeePercent}%)`}
                </option>
                <option value="monthly_salary">
                  {lang === 'bn' ? 'Monthly Tuition Salary' : 'Monthly Tuition Salary'}
                </option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {lang === 'bn' ? 'পাঠানো টাকার পরিমাণ (BDT) *' : 'Amount Sent (BDT) *'}
              </label>
              <input
                type="number"
                required
                min={1}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#01796F]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {lang === 'bn' ? 'বিকাশ Transaction ID (TrxID) *' : 'bKash Transaction ID (TrxID) *'}
              </label>
              <input
                type="text"
                required
                minLength={4}
                value={transactionId}
                onChange={(e) => setTransactionId(e.target.value)}
                placeholder="e.g. BK9X..."
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-[#01796F]"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                {lang === 'bn'
                  ? 'নিরাপত্তার স্বার্থে আপনার TrxID শুধু Admin দেখতে পাবেন।'
                  : 'For security, your TrxID is shown to Admin only.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {lang === 'bn' ? 'মন্তব্য (ঐচ্ছিক)' : 'Notes (optional)'}
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={lang === 'bn' ? 'সেন্ড মানির সময় বা অতিরিক্ত তথ্য' : 'Time sent or optional reference note'}
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#01796F]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {lang === 'bn' ? 'স্ক্রিনশট/রসিদ (ঐচ্ছিক)' : 'Screenshot / Receipt (optional)'}
              </label>
              <label className="flex items-center gap-2.5 px-3 py-2.5 border border-dashed border-slate-300 rounded-lg bg-slate-50 cursor-pointer hover:border-[#01796F] transition-colors text-xs text-slate-600">
                <UploadCloud className="w-4 h-4 text-[#01796F] shrink-0" />
                <span className="truncate">
                  {receiptFile ? receiptFile.name : lang === 'bn' ? 'JPG/PNG/PDF নির্বাচন করুন' : 'Select JPG/PNG/PDF'}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
                  className="sr-only"
                />
              </label>
            </div>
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
                ? 'TrxID যাচাইয়ের জন্য জমা দিন'
                : 'Submit TrxID for Admin Verification'}
          </button>
        </form>
      </div>

      {/* Payment History — raw TrxID is strictly hidden from users */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ReceiptText className="w-4 h-4 text-[#01796F]" />
            <h4 className="text-sm font-bold text-[#063B37]">
              {lang === 'bn' ? 'পেমেন্ট ইতিহাস' : 'Payment History'}
            </h4>
          </div>
          <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
            <Lock className="w-3 h-3" />
            {lang === 'bn' ? 'TrxID শুধু Admin-এর জন্য' : 'TrxID hidden (Admin only)'}
          </span>
        </div>
        {payments.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-500">
            {lang === 'bn' ? 'কোনো পেমেন্ট রেকর্ড পাওয়া যায়নি।' : 'No payment records found.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">TrxID</th>
                  <th className="px-5 py-3">{lang === 'bn' ? 'ধরন' : 'Type'}</th>
                  <th className="px-5 py-3 text-right">{lang === 'bn' ? 'পরিমাণ' : 'Amount'}</th>
                  <th className="px-5 py-3">{lang === 'bn' ? 'অবস্থা' : 'Status'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p.paymentId} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 text-xs font-medium text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <Lock className="w-3 h-3 text-[#01796F]" />
                        {lang === 'bn' ? 'Admin Only (সুরক্ষিত)' : 'Admin Only (Protected)'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-slate-700">{p.feeType.replace(/_/g, ' ')}</td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums font-medium text-[#063B37]">
                      {p.amount.toLocaleString()} BDT
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge status={p.status} lang={lang} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
