import React, { useState } from 'react';
import { CreditCard, ReceiptText, UploadCloud } from 'lucide-react';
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
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!userId || !isFirebaseConfigured) {
      setFeedback({
        type: 'err',
        text:
          lang === 'bn'
            ? 'পেমেন্ট প্রমাণ জমা দিতে Firebase সংযোগ ও লগইন প্রয়োজন। কোনো ভুয়া পেমেন্ট রেকর্ড তৈরি করা হয় না।'
            : 'Firebase connection and sign-in are required to submit offline payment proof. No fake payments are created.',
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
            ? `পেমেন্ট তথ্য জমা হয়েছে (ID: ${id})। Admin যাচাই করার আগ পর্যন্ত অবস্থা "Pending Verification" থাকবে।`
            : `Payment proof submitted (ID: ${id}). Status remains Pending Verification until Admin reviews it.`,
      });
      setAmount('');
      setTransactionId('');
      setNotes('');
      setReceiptFile(null);
      onSubmitted?.();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Payment submission failed.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Commission Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">
            {lang === 'bn' ? 'টিউটর মিডিয়া ফি (১ম মাস)' : 'Tutor Media Fee (1st Month)'}
          </p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0B1633] mt-1">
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
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0B1633] mt-1">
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
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">
            {lang === 'bn' ? 'অনলাইন পেমেন্ট গেটওয়ে' : 'Online Payment Gateway'}
          </p>
          <div className="mt-2">
            <StatusBadge
              status={settings.paymentGatewayStatus === 'integration_pending' ? 'gateway_pending' : 'active'}
              lang={lang}
            />
          </div>
          <p className="text-xs text-slate-600 mt-2">
            {lang === 'bn'
              ? 'অনুমোদিত Merchant Credentials যুক্ত না হওয়া পর্যন্ত ডেমো পেমেন্ট বন্ধ রয়েছে।'
              : 'No demo checkout is active until approved merchant credentials are configured.'}
          </p>
        </div>
      </div>

      {/* Offline Direct Payment Form */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-5 border-b border-slate-200 mb-6">
          <div>
            <h3 className="text-lg font-bold text-[#0B1633] flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-[#1D4ED8]" />
              {lang === 'bn'
                ? 'ডিরেক্ট অফলাইন পেমেন্ট জমা দিন'
                : 'Submit Direct Offline Payment Proof'}
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              {lang === 'bn'
                ? 'Admin যাচাই ছাড়া কোনো পেমেন্টকে Paid Status দেওয়া হবে না। উভয় পক্ষকে রসিদ সংরক্ষণের পরামর্শ দেওয়া হচ্ছে।'
                : 'Paid status is never granted without Admin verification. Both parties should keep payment receipts.'}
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
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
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
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              >
                <option value="tutor_media_fee">
                  {lang === 'bn' ? 'Tutor Media Fee (৪০%)' : 'Tutor Media Fee (40%)'}
                </option>
                <option value="guardian_service_fee">
                  {lang === 'bn' ? 'Guardian Service Fee (১০%)' : 'Guardian Service Fee (10%)'}
                </option>
                <option value="monthly_salary">
                  {lang === 'bn' ? 'Monthly Tuition Salary' : 'Monthly Tuition Salary'}
                </option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {lang === 'bn' ? 'টাকার পরিমাণ (BDT) *' : 'Amount (BDT) *'}
              </label>
              <input
                type="number"
                required
                min={1}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {lang === 'bn' ? 'Transaction ID *' : 'Transaction ID *'}
              </label>
              <input
                type="text"
                required
                minLength={4}
                value={transactionId}
                onChange={(e) => setTransactionId(e.target.value)}
                placeholder="TRX..."
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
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
                placeholder={lang === 'bn' ? 'পেমেন্ট মাধ্যম ও সময়' : 'Payment channel and note'}
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {lang === 'bn' ? 'পেমেন্ট রসিদ আপলোড' : 'Upload Payment Receipt'}
              </label>
              <label className="flex items-center gap-2.5 px-3 py-2.5 border border-dashed border-slate-300 rounded-lg bg-slate-50 cursor-pointer hover:border-[#1D4ED8] transition-colors text-xs text-slate-600">
                <UploadCloud className="w-4 h-4 text-[#1D4ED8] shrink-0" />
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
            className="px-5 py-2.5 bg-[#1D4ED8] text-white text-sm font-semibold rounded-lg hover:bg-[#1E40AF] disabled:opacity-50 transition-colors"
          >
            {submitting
              ? lang === 'bn'
                ? 'জমা হচ্ছে...'
                : 'Submitting...'
              : lang === 'bn'
                ? 'যাচাইয়ের জন্য জমা দিন'
                : 'Submit for Admin Verification'}
          </button>
        </form>
      </div>

      {/* Payment History */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2">
          <ReceiptText className="w-4 h-4 text-[#1D4ED8]" />
          <h4 className="text-sm font-bold text-[#0B1633]">
            {lang === 'bn' ? 'পেমেন্ট ইতিহাস' : 'Payment History'}
          </h4>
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
                    <td className="px-5 py-3 font-mono text-xs text-slate-700">{p.transactionId}</td>
                    <td className="px-5 py-3 text-slate-700">{p.feeType.replace(/_/g, ' ')}</td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums font-medium text-[#0B1633]">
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
