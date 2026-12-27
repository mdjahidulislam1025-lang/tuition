import React, { useState } from 'react';
import { FileUp, Lock, ShieldAlert } from 'lucide-react';
import { COMPLAINT_CATEGORY_LABELS } from '../data/policies';
import { isFirebaseConfigured } from '../lib/firebase';
import { submitComplaint } from '../lib/firestoreService';
import type { ComplaintCategory, ComplaintDoc, Language } from '../types/tuition';
import { StatusBadge } from './StatusBadge';

interface ComplaintFormPanelProps {
  lang: Language;
  userId?: string;
  userRole: 'guardian' | 'tutor';
  complaints: ComplaintDoc[];
  onSubmitted?: () => void;
}

export function ComplaintFormPanel({
  lang,
  userId,
  userRole,
  complaints,
  onSubmitted,
}: ComplaintFormPanelProps) {
  const [category, setCategory] = useState<ComplaintCategory>('safety_issue');
  const [againstUserId, setAgainstUserId] = useState('');
  const [tuitionId, setTuitionId] = useState('');
  const [incidentDate, setIncidentDate] = useState(new Date().toISOString().slice(0, 10));
  const [incidentTime, setIncidentTime] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [description, setDescription] = useState('');
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [chatFile, setChatFile] = useState<File | null>(null);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [otherFile, setOtherFile] = useState<File | null>(null);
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
            ? 'অভিযোগ সংরক্ষণ করতে Firebase সংযুক্ত ও লগইন করা প্রয়োজন। কোনো ভুয়া রেকর্ড তৈরি করা হচ্ছে না।'
            : 'Firebase connection and sign-in are required to submit a real complaint.',
      });
      return;
    }

    const evidenceFiles: Array<{
      type: 'screenshot' | 'chat_evidence' | 'payment_receipt' | 'other_document';
      file: File;
    }> = [];
    if (screenshotFile) evidenceFiles.push({ type: 'screenshot', file: screenshotFile });
    if (chatFile) evidenceFiles.push({ type: 'chat_evidence', file: chatFile });
    if (receiptFile) evidenceFiles.push({ type: 'payment_receipt', file: receiptFile });
    if (otherFile) evidenceFiles.push({ type: 'other_document', file: otherFile });

    setSubmitting(true);
    try {
      const id = await submitComplaint({
        reporterId: userId,
        reporterRole: userRole,
        againstUserId: againstUserId.trim(),
        tuitionId: tuitionId.trim() || undefined,
        category,
        incidentDate,
        incidentTime: incidentTime || undefined,
        description: description.trim(),
        transactionId: transactionId.trim() || undefined,
        evidenceFiles,
      });
      setFeedback({
        type: 'ok',
        text:
          lang === 'bn'
            ? `অভিযোগ ও প্রমাণ গোপনীয়ভাবে জমা হয়েছে (Ticket: ${id})।`
            : `Confidential complaint and evidence submitted (Ticket: ${id}).`,
      });
      setAgainstUserId('');
      setTuitionId('');
      setTransactionId('');
      setDescription('');
      setScreenshotFile(null);
      setChatFile(null);
      setReceiptFile(null);
      setOtherFile(null);
      onSubmitted?.();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Complaint submission failed.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-200 mb-6">
          <div>
            <h3 className="text-lg font-bold text-[#0B1633] flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-[#1D4ED8]" />
              {lang === 'bn' ? 'অভিযোগ ও রিপোর্ট জমা দিন' : 'Submit Complaint & Report'}
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              {lang === 'bn'
                ? 'সব অভিযোগ এবং প্রমাণ কেবল অনুমোদিত Admin ও Support Staff দেখতে পারবেন।'
                : 'All complaints and uploaded evidence are strictly restricted to authorized Admin and Support Staff.'}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 font-medium whitespace-nowrap">
            <Lock className="w-3.5 h-3.5 text-slate-400" />
            {lang === 'bn' ? 'সংরক্ষিত প্রমাণ (৩৬৫ দিন Retention)' : 'Protected Evidence (365-day Retention)'}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {lang === 'bn' ? 'অভিযোগের ধরন *' : 'Complaint Category *'}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ComplaintCategory)}
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              >
                {Object.entries(COMPLAINT_CATEGORY_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {lang === 'bn' ? label.bn : label.en}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {lang === 'bn'
                  ? userRole === 'tutor'
                    ? 'অভিযুক্ত Guardian User ID *'
                    : 'অভিযুক্ত Tutor User ID *'
                  : 'Against User ID *'}
              </label>
              <input
                type="text"
                required
                pattern="[a-zA-Z0-9_\-]+"
                value={againstUserId}
                onChange={(e) => setAgainstUserId(e.target.value)}
                placeholder="uid_..."
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {lang === 'bn' ? 'টিউশন আইডি (ঐচ্ছিক)' : 'Tuition ID (optional)'}
              </label>
              <input
                type="text"
                value={tuitionId}
                onChange={(e) => setTuitionId(e.target.value)}
                placeholder="tui_..."
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {lang === 'bn' ? 'ট্রানজেকশন আইডি (ঐচ্ছিক)' : 'Transaction ID (optional)'}
              </label>
              <input
                type="text"
                value={transactionId}
                onChange={(e) => setTransactionId(e.target.value)}
                placeholder="TRX..."
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {lang === 'bn' ? 'ঘটনার তারিখ *' : 'Incident Date *'}
              </label>
              <input
                type="date"
                required
                value={incidentDate}
                onChange={(e) => setIncidentDate(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {lang === 'bn' ? 'ঘটনার সময় (ঐচ্ছিক)' : 'Incident Time (optional)'}
              </label>
              <input
                type="time"
                value={incidentTime}
                onChange={(e) => setIncidentTime(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {lang === 'bn' ? 'বিস্তারিত বিবরণ * (কমপক্ষে ১৫ অক্ষর)' : 'Detailed Description * (min 15 chars)'}
            </label>
            <textarea
              required
              minLength={15}
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                lang === 'bn'
                  ? 'ঘটনার সম্পূর্ণ বিবরণ, আচরণ এবং প্রাসঙ্গিক তথ্য লিখুন...'
                  : 'Provide a clear factual account of what occurred...'
              }
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
          </div>

          <div className="pt-2">
            <p className="text-xs font-semibold text-slate-700 mb-3 flex items-center gap-1.5">
              <FileUp className="w-4 h-4 text-[#1D4ED8]" />
              {lang === 'bn'
                ? 'প্রমাণ আপলোড করুন (JPG, PNG, WEBP বা PDF, সর্বোচ্চ ১০MB)'
                : 'Upload Supporting Evidence (JPG, PNG, WEBP, PDF — max 10MB)'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                { label: lang === 'bn' ? 'স্ক্রিনশট' : 'Screenshot', setter: setScreenshotFile, file: screenshotFile },
                { label: lang === 'bn' ? 'চ্যাট প্রমাণ' : 'Chat Evidence', setter: setChatFile, file: chatFile },
                { label: lang === 'bn' ? 'পেমেন্ট রসিদ' : 'Payment Receipt', setter: setReceiptFile, file: receiptFile },
                { label: lang === 'bn' ? 'অন্যান্য নথি' : 'Other Documents', setter: setOtherFile, file: otherFile },
              ].map((slot) => (
                <label
                  key={slot.label}
                  className="flex flex-col gap-1.5 p-3 border border-dashed border-slate-300 rounded-lg bg-slate-50/70 hover:border-[#1D4ED8] cursor-pointer transition-colors"
                >
                  <span className="text-xs font-semibold text-slate-700">{slot.label}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    onChange={(e) => slot.setter(e.target.files?.[0] || null)}
                    className="sr-only"
                  />
                  <span className="text-xs text-slate-500 truncate">
                    {slot.file ? slot.file.name : lang === 'bn' ? 'ফাইল নির্বাচন করুন' : 'Choose file'}
                  </span>
                </label>
              ))}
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
                ? 'অভিযোগ জমা দিন'
                : 'Submit Confidential Complaint'}
          </button>
        </form>
      </div>

      {/* Complaint History Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h4 className="text-sm font-bold text-[#0B1633]">
            {lang === 'bn' ? 'আমার জমা দেওয়া অভিযোগসমূহ' : 'My Submitted Complaints'}
          </h4>
        </div>
        {complaints.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-500">
            {lang === 'bn'
              ? 'এখনো কোনো অভিযোগ জমা দেওয়া হয়নি।'
              : 'No complaints have been submitted yet.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">Ticket ID</th>
                  <th className="px-5 py-3">{lang === 'bn' ? 'ক্যাটাগরি' : 'Category'}</th>
                  <th className="px-5 py-3">{lang === 'bn' ? 'তারিখ' : 'Incident Date'}</th>
                  <th className="px-5 py-3">{lang === 'bn' ? 'অবস্থা' : 'Status'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {complaints.map((c) => (
                  <tr key={c.complaintId} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-mono text-xs text-slate-700">{c.complaintId}</td>
                    <td className="px-5 py-3 text-slate-800">
                      {COMPLAINT_CATEGORY_LABELS[c.category]?.[lang] || c.category}
                    </td>
                    <td className="px-5 py-3 font-mono text-xs tabular-nums text-slate-600">
                      {c.incidentDate}
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge status={c.status} lang={lang} />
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
