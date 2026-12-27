import React, { useState } from 'react';
import { PhoneCall, ShieldAlert, X } from 'lucide-react';
import { isFirebaseConfigured } from '../lib/firebase';
import { submitEmergencyReport } from '../lib/firestoreService';
import type { Language } from '../types/tuition';

interface EmergencyHelpModalProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  userId?: string;
  userRole: 'guardian' | 'tutor';
  defaultTuitionId?: string;
}

export function EmergencyHelpModal({
  open,
  onClose,
  lang,
  userId,
  userRole,
  defaultTuitionId = '',
}: EmergencyHelpModalProps) {
  const [tuitionId, setTuitionId] = useState(defaultTuitionId);
  const [locationSummary, setLocationSummary] = useState('');
  const [description, setDescription] = useState('');
  const [pauseTuition, setPauseTuition] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResult(null);

    if (!userId || !isFirebaseConfigured) {
      setResult({
        type: 'err',
        text:
          lang === 'bn'
            ? 'অনুগ্রহ করে প্রথমে নিরাপদ স্থানে যান এবং ৯৯৯-এ যোগাযোগ করুন। লাইভ Emergency Report জমা দিতে Firebase সংযোগ ও লগইন প্রয়োজন।'
            : 'Please move to safety and call emergency services (999) immediately. Firebase sign-in is required to persist an emergency report.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const id = await submitEmergencyReport({
        reporterId: userId,
        reporterRole: userRole,
        tuitionId: tuitionId.trim() || undefined,
        locationSummary: locationSummary.trim() || undefined,
        description: description.trim(),
        requestImmediatePause: pauseTuition,
      });
      setResult({
        type: 'ok',
        text:
          lang === 'bn'
            ? `জরুরি রিপোর্ট জমা হয়েছে (ID: ${id})। টিউশন সাময়িকভাবে স্থগিত করার নির্দেশনা পাঠানো হয়েছে।`
            : `Emergency report submitted (ID: ${id}). Immediate safety hold requested.`,
      });
      setDescription('');
      setLocationSummary('');
    } catch (err) {
      setResult({
        type: 'err',
        text: err instanceof Error ? err.message : 'Submission failed.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1633]/60 p-4" role="dialog" aria-modal="true">
      <div className="bg-white border border-slate-200 rounded-xl max-w-xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 bg-rose-700 text-white">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <h2 className="text-base font-bold">
              {lang === 'bn' ? 'জরুরি নিরাপত্তা সহায়তা (Emergency Help)' : 'Emergency Safety Help'}
            </h2>
          </div>
          <button type="button" onClick={onClose} className="p-1 rounded hover:bg-white/15" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Mandatory Physical Safety Guidance */}
          <div className="bg-rose-50 border border-rose-200 rounded-lg p-4 space-y-2 text-sm text-rose-950">
            <p className="font-bold">
              {lang === 'bn'
                ? 'আপনি যদি তাৎক্ষণিক শারীরিক ঝুঁকিতে থাকেন:'
                : 'If you are in immediate physical danger:'}
            </p>
            <ul className="list-disc pl-5 space-y-1 text-rose-900">
              <li>
                {lang === 'bn'
                  ? 'অবিলম্বে নিকটস্থ নিরাপদ বা জনসমাগমপূর্ণ স্থানে চলে যান।'
                  : 'Move immediately to a safe, public location.'}
              </li>
              <li>
                {lang === 'bn'
                  ? 'শুধু Tuition Media Support-এর ওপর নির্ভর করবেন না—স্থানীয় জরুরি সেবা (বাংলাদেশ: ৯৯৯) অথবা আইনশৃঙ্খলা রক্ষাকারী বাহিনীর সাহায্য নিন।'
                  : 'Do not rely solely on Tuition Media Support—call local emergency services (Bangladesh: 999) or law enforcement immediately.'}
              </li>
              <li>
                {lang === 'bn'
                  ? 'পরিবারের একজন বিশ্বস্ত সদস্যকে আপনার অবস্থান জানান।'
                  : 'Alert a trusted family member with your current location.'}
              </li>
            </ul>
            <a
              href="tel:999"
              className="inline-flex items-center gap-2 mt-2 px-4 py-2 bg-rose-700 text-white text-xs font-semibold rounded-lg hover:bg-rose-800 transition-colors"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              {lang === 'bn' ? 'জাতীয় জরুরি সেবা ৯৯৯-এ কল করুন' : 'Call National Emergency 999'}
            </a>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {lang === 'bn' ? 'টিউশন আইডি (ঐচ্ছিক)' : 'Tuition ID (optional)'}
                </label>
                <input
                  type="text"
                  value={tuitionId}
                  onChange={(e) => setTuitionId(e.target.value)}
                  placeholder="tui_..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {lang === 'bn' ? 'বর্তমান এলাকা / অবস্থান' : 'Area / Location Summary'}
                </label>
                <input
                  type="text"
                  value={locationSummary}
                  onChange={(e) => setLocationSummary(e.target.value)}
                  placeholder={lang === 'bn' ? 'যেমন: ধানমন্ডি ২৭' : 'e.g., Dhanmondi 27'}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {lang === 'bn' ? 'পরিস্থিতির বিবরণ *' : 'Incident Details *'}
              </label>
              <textarea
                required
                minLength={10}
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={
                  lang === 'bn'
                    ? 'সংক্ষেপে কী ঘটেছে লিখুন...'
                    : 'Describe what happened clearly...'
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-600"
              />
            </div>

            <label className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={pauseTuition}
                onChange={(e) => setPauseTuition(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-slate-300 text-rose-700 focus:ring-rose-600"
              />
              <span>
                {lang === 'bn'
                  ? 'সংশ্লিষ্ট টিউশনটি তদন্ত চলাকালীন জরুরি ভিত্তিতে সাময়িকভাবে স্থগিত (Safety Hold) করার অনুরোধ করছি।'
                  : 'Request immediate protective pause (Safety Hold) on this tuition.'}
              </span>
            </label>

            {result && (
              <p
                className={`text-sm font-medium ${
                  result.type === 'ok' ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {result.text}
              </p>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
              >
                {lang === 'bn' ? 'বন্ধ করুন' : 'Close'}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 text-sm font-semibold text-white bg-rose-700 rounded-lg hover:bg-rose-800 disabled:opacity-50 transition-colors"
              >
                {submitting
                  ? lang === 'bn'
                    ? 'পাঠানো হচ্ছে...'
                    : 'Submitting...'
                  : lang === 'bn'
                    ? 'জরুরি রিপোর্ট পাঠান'
                    : 'Submit Emergency Report'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
