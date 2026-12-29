import { useState } from 'react';
import { CheckCircle2, FileText, ShieldCheck } from 'lucide-react';
import { POLICY_LIST } from '../data/policies';
import { isFirebaseConfigured } from '../lib/firebase';
import { recordPolicyAcceptances } from '../lib/firestoreService';
import type { Language, PolicyKey, UserRole } from '../types/tuition';

interface PolicyViewerProps {
  lang: Language;
  selectedKey: PolicyKey;
  onSelectKey: (key: PolicyKey) => void;
  currentUserId?: string;
  currentRole?: UserRole;
  onAccepted?: (policyKey: PolicyKey, version: string) => void;
}

export function PolicyViewer({
  lang,
  selectedKey,
  onSelectKey,
  currentUserId,
  currentRole,
  onAccepted,
}: PolicyViewerProps) {
  const [checked, setChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const policy = POLICY_LIST.find((p) => p.policyKey === selectedKey) || POLICY_LIST[0];

  const handleAccept = async () => {
    setFeedback(null);
    if (!currentUserId || !currentRole || currentRole === 'admin') {
      setFeedback({
        type: 'err',
        text:
          lang === 'bn'
            ? 'সম্মতি রেকর্ড করতে প্রথমে Guardian বা Tutor হিসেবে লগইন করুন।'
            : 'Please sign in as a Guardian or Tutor to record policy acceptance.',
      });
      return;
    }
    if (!isFirebaseConfigured) {
      setFeedback({
        type: 'err',
        text:
          lang === 'bn'
            ? 'Firebase সংযুক্ত না থাকায় সম্মতি রেকর্ড Firestore-এ সংরক্ষণ করা যায়নি।'
            : 'Firebase is not configured yet, so acceptance cannot be persisted to Firestore.',
      });
      return;
    }

    setSubmitting(true);
    try {
      await recordPolicyAcceptances(currentUserId, currentRole, [
        {
          policyKey: policy.policyKey,
          title: lang === 'bn' ? policy.titleBn : policy.titleEn,
          version: policy.version,
        },
      ]);
      onAccepted?.(policy.policyKey, policy.version);
      setChecked(false);
      setFeedback({
        type: 'ok',
        text:
          lang === 'bn'
            ? `সম্মতি সফলভাবে সংরক্ষিত হয়েছে (Version ${policy.version})।`
            : `Acceptance permanently recorded (Version ${policy.version}).`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to record acceptance.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left Directory Navigation */}
      <aside className="lg:col-span-4 xl:col-span-3 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-[#063B37] flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#01796F]" />
            {lang === 'bn' ? 'নীতিমালা সূচি' : 'Policy Directory'}
          </h3>
        </div>
        <nav className="divide-y divide-slate-100" aria-label="Policy navigation">
          {POLICY_LIST.map((item) => {
            const active = item.policyKey === policy.policyKey;
            return (
              <button
                key={item.policyKey}
                type="button"
                onClick={() => {
                  onSelectKey(item.policyKey);
                  setChecked(false);
                  setFeedback(null);
                }}
                className={`w-full text-left px-5 py-3.5 transition-colors flex flex-col gap-0.5 ${
                  active
                    ? 'bg-[#E6F4F2] text-[#01796F]'
                    : 'bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="text-sm font-semibold leading-snug">
                  {lang === 'bn' ? item.titleBn : item.titleEn}
                </span>
                <span className="text-xs text-slate-500 font-mono tabular-nums">
                  v{item.version}
                  {' · '}
                  {item.mandatoryForRoles.join(' / ')}
                </span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Policy Document */}
      <article className="lg:col-span-8 xl:col-span-9 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <header className="px-6 sm:px-8 py-7 border-b border-slate-200 bg-slate-50/70">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2 font-mono tabular-nums">
            <span>{lang === 'bn' ? 'সংস্করণ' : 'Version'} {policy.version}</span>
            <span aria-hidden="true">·</span>
            <span>{lang === 'bn' ? 'বাংলা (ডিফল্ট)' : 'English'}</span>
            {policy.policyKey === 'tutor_code_of_conduct' && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#01796F] font-medium">
                  {lang === 'bn' ? 'টিউটর নিবন্ধনে বাধ্যতামূলক' : 'Mandatory for Tutor Registration'}
                </span>
              </>
            )}
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#063B37] tracking-tight">
            {lang === 'bn' ? policy.titleBn : policy.titleEn}
          </h2>
          <p className="mt-2.5 text-sm sm:text-base text-slate-600 max-w-3xl leading-relaxed">
            {lang === 'bn' ? policy.summaryBn : policy.summaryEn}
          </p>
        </header>

        <div className="px-6 sm:px-8 py-8 space-y-8">
          {policy.sections.map((section, idx) => (
            <section key={idx} className="space-y-3">
              <h3 className="text-lg font-bold text-[#063B37]">
                {lang === 'bn' ? section.headingBn : section.headingEn}
              </h3>
              <ul className="space-y-2.5 text-sm sm:text-[15px] text-slate-700 leading-relaxed max-w-[75ch]">
                {(lang === 'bn' ? section.pointsBn : section.pointsEn).map((pt, pIdx) => (
                  <li key={pIdx} className="flex items-start gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-[#01796F] shrink-0 mt-1" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}

          {/* Acceptance Box */}
          <div className="pt-6 border-t border-slate-200 space-y-4">
            <h4 className="text-sm font-semibold text-[#063B37]">
              {lang === 'bn' ? 'অপরিবর্তনীয় সম্মতি রেকর্ড (Policy Acceptance)' : 'Immutable Policy Acceptance'}
            </h4>
            <label className="flex items-start gap-3 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={checked}
                onChange={(e) => setChecked(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-slate-300 text-[#01796F] focus:ring-[#01796F]"
              />
              <span>
                {lang === 'bn'
                  ? `আমি "${policy.titleBn}" (সংস্করণ ${policy.version}) সম্পূর্ণ পড়েছি ও বুঝেছি এবং Tuition Media প্ল্যাটফর্মে এটি মেনে চলতে সম্মত।`
                  : `I have read, understood, and agree to abide by "${policy.titleEn}" (Version ${policy.version}) on Tuition Media.`}
              </span>
            </label>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                disabled={!checked || submitting}
                onClick={handleAccept}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#01796F] text-white text-sm font-semibold rounded-lg hover:bg-[#01635B] disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
              >
                <CheckCircle2 className="w-4 h-4" />
                {submitting
                  ? lang === 'bn'
                    ? 'সংরক্ষণ হচ্ছে...'
                    : 'Saving...'
                  : lang === 'bn'
                    ? 'সম্মতি রেকর্ড করুন'
                    : 'Record Acceptance'}
              </button>
              <span className="text-xs text-slate-500">
                {lang === 'bn'
                  ? 'সংরক্ষিত হয়: User ID · Policy Version · Date · Timestamp'
                  : 'Stores: User ID · Policy Version · Date · Timestamp'}
              </span>
            </div>

            {feedback && (
              <p
                className={`text-sm font-medium ${
                  feedback.type === 'ok' ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {feedback.text}
              </p>
            )}
          </div>
        </div>
      </article>
    </div>
  );
}
