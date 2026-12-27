import React, { useState } from 'react';
import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import { POLICY_LIST } from '../data/policies';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { makeId } from '../lib/firestoreService';
import type { Language } from '../types/tuition';

interface OnboardingModalProps {
  open: boolean;
  lang: Language;
  uid: string;
  email: string;
  displayName: string;
  defaultRole?: 'guardian' | 'tutor';
  onCompleted: (role: 'guardian' | 'tutor') => void;
}

export function OnboardingModal({
  open,
  lang,
  uid,
  email,
  displayName,
  defaultRole = 'guardian',
  onCompleted,
}: OnboardingModalProps) {
  const [role, setRole] = useState<'guardian' | 'tutor'>(defaultRole);
  const [fullName, setFullName] = useState(displayName || '');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [area, setArea] = useState('');
  const [city, setCity] = useState('Dhaka');
  const [university, setUniversity] = useState('');
  const [gender, setGender] = useState<'female' | 'male' | 'other' | 'prefer_not_to_say'>('prefer_not_to_say');
  const [policiesAccepted, setPoliciesAccepted] = useState(false);
  const [codeOfConductAccepted, setCodeOfConductAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const canSubmit =
    fullName.trim().length >= 2 &&
    phoneNumber.trim().length >= 7 &&
    policiesAccepted &&
    (role === 'guardian' || (university.trim().length >= 2 && codeOfConductAccepted));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!canSubmit) return;

    setSubmitting(true);
    try {
      const batch = writeBatch(db);
      const today = new Date().toISOString().slice(0, 10);

      // Public-safe user document (NO phone number here!)
      batch.set(doc(db, 'users', uid), {
        uid,
        displayName: fullName.trim().slice(0, 120),
        role,
        accountStatus: 'active',
        verificationStatus: 'pending',
        preferredLanguage: lang,
        policyVersionAccepted: '1.0.0',
        ...(role === 'tutor' ? { codeOfConductAcceptedVersion: '1.0.0' } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // STRICT PII isolation: phone & email stored exclusively in private subdocument
      batch.set(doc(db, 'users', uid, 'private', 'contact'), {
        uid,
        email: email.slice(0, 180),
        phoneNumber: phoneNumber.trim().slice(0, 32),
        updatedAt: serverTimestamp(),
      });

      if (role === 'tutor') {
        batch.set(doc(db, 'tutorProfiles', uid), {
          uid,
          fullName: fullName.trim().slice(0, 120),
          gender,
          university: university.trim().slice(0, 160),
          verificationStatus: 'pending',
          safetyOptInCompanionNote: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(doc(db, 'guardianProfiles', uid), {
          uid,
          fullName: fullName.trim().slice(0, 120),
          area: (area.trim() || 'Dhaka').slice(0, 120),
          city: (city.trim() || 'Dhaka').slice(0, 80),
          blockedTutorIds: [],
          verificationStatus: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      // Immutable Policy Acceptance Records
      const requiredPolicies = POLICY_LIST.filter(
        (p) => p.mandatoryForRoles.includes(role)
      );
      for (const policy of requiredPolicies) {
        const accId = makeId('acc');
        batch.set(doc(db, 'policyAcceptances', accId), {
          acceptanceId: accId,
          userId: uid,
          userRole: role,
          policyKey: policy.policyKey,
          acceptedPolicyName: (lang === 'bn' ? policy.titleBn : policy.titleEn).slice(0, 160),
          policyVersion: policy.version,
          acceptanceDate: today,
          acceptedAt: serverTimestamp(),
        });
      }

      await batch.commit();
      onCompleted(role);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
      } catch (wrapped) {
        setError(wrapped instanceof Error ? wrapped.message : 'Registration failed.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1633]/65 p-4" role="dialog" aria-modal="true">
      <div className="bg-white border border-slate-200 rounded-xl max-w-xl w-full max-h-[92vh] overflow-y-auto">
        <div className="px-6 py-5 bg-[#0B1633] text-white flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-blue-300" />
          <div>
            <h2 className="text-base font-bold">
              {lang === 'bn' ? 'Tuition Media নিবন্ধন ও নীতিমালা সম্মতি' : 'Complete Registration & Policy Acceptance'}
            </h2>
            <p className="text-xs text-blue-200">
              {lang === 'bn'
                ? 'ফোন নম্বর কঠোরভাবে গোপন ও সুরক্ষিত রাখা হবে।'
                : 'Your phone number is stored privately and never exposed without Admin approval.'}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              {lang === 'bn' ? 'আপনার ভূমিকা নির্বাচন করুন *' : 'Select Your Role *'}
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole('guardian')}
                className={`px-4 py-3 rounded-lg border text-sm font-semibold transition-colors ${
                  role === 'guardian'
                    ? 'border-[#1D4ED8] bg-blue-50 text-[#1D4ED8]'
                    : 'border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {lang === 'bn' ? 'অভিভাবক (Guardian)' : 'Guardian'}
              </button>
              <button
                type="button"
                onClick={() => setRole('tutor')}
                className={`px-4 py-3 rounded-lg border text-sm font-semibold transition-colors ${
                  role === 'tutor'
                    ? 'border-[#1D4ED8] bg-blue-50 text-[#1D4ED8]'
                    : 'border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {lang === 'bn' ? 'শিক্ষক (Tutor)' : 'Tutor'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {lang === 'bn' ? 'পূর্ণ নাম *' : 'Full Name *'}
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {lang === 'bn' ? 'ফোন নম্বর (গোপন থাকবে) *' : 'Phone Number (Private) *'}
              </label>
              <input
                type="tel"
                required
                pattern="[+0-9\-\s]{7,20}"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="+8801XXXXXXXXX"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
              />
            </div>
          </div>

          {role === 'guardian' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {lang === 'bn' ? 'এলাকা *' : 'Area *'}
                </label>
                <input
                  type="text"
                  required
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder={lang === 'bn' ? 'যেমন: ধানমন্ডি' : 'e.g., Dhanmondi'}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {lang === 'bn' ? 'শহর *' : 'City *'}
                </label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {lang === 'bn' ? 'বিশ্ববিদ্যালয় / প্রতিষ্ঠান *' : 'University / Institution *'}
                </label>
                <input
                  type="text"
                  required
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {lang === 'bn' ? 'লিঙ্গ (নিরাপত্তা পরামর্শের জন্য)' : 'Gender (for safety advisories)'}
                </label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as typeof gender)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="prefer_not_to_say">{lang === 'bn' ? 'উল্লেখ করতে চাই না' : 'Prefer not to say'}</option>
                  <option value="female">{lang === 'bn' ? 'মহিলা' : 'Female'}</option>
                  <option value="male">{lang === 'bn' ? 'পুরুষ' : 'Male'}</option>
                  <option value="other">{lang === 'bn' ? 'অন্যান্য' : 'Other'}</option>
                </select>
              </div>
            </div>
          )}

          <div className="space-y-3 pt-2 border-t border-slate-200">
            <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer leading-relaxed">
              <input
                type="checkbox"
                checked={policiesAccepted}
                onChange={(e) => setPoliciesAccepted(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#1D4ED8]"
              />
              <span>
                {lang === 'bn'
                  ? 'আমি Terms & Conditions, Privacy Policy, Safety Policy, Payment Policy এবং Cancellation & Refund Policy পড়েছি ও সম্মতি দিচ্ছি (Version 1.0.0)।'
                  : 'I accept the Terms & Conditions, Privacy Policy, Safety Policy, Payment Policy, and Cancellation & Refund Policy (Version 1.0.0).'}
              </span>
            </label>

            {role === 'tutor' && (
              <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer leading-relaxed">
                <input
                  type="checkbox"
                  checked={codeOfConductAccepted}
                  onChange={(e) => setCodeOfConductAccepted(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#1D4ED8]"
                />
                <span>
                  {lang === 'bn'
                    ? 'বাধ্যতামূলক: আমি Tutor Code of Conduct মেনে চলতে সম্মত। (এটি গ্রহণ ছাড়া টিউটর নিবন্ধন সম্পন্ন হবে না।)'
                    : 'Mandatory: I agree to follow the Tutor Code of Conduct (required for Tutor registration).'}
                </span>
              </label>
            )}
          </div>

          {error && <p className="text-xs font-medium text-rose-700">{error}</p>}

          <button
            type="submit"
            disabled={!canSubmit || submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#1D4ED8] text-white text-sm font-semibold rounded-lg hover:bg-[#1E40AF] disabled:opacity-50"
          >
            <CheckCircle2 className="w-4 h-4" />
            {submitting
              ? lang === 'bn'
                ? 'সংরক্ষণ হচ্ছে...'
                : 'Completing Registration...'
              : lang === 'bn'
                ? 'সম্মতি দিয়ে নিবন্ধন সম্পন্ন করুন'
                : 'Accept & Complete Registration'}
          </button>
        </form>
      </div>
    </div>
  );
}
