import React, { useState } from 'react';
import { Lock, MessageSquareLock, PhoneOff } from 'lucide-react';
import { isFirebaseConfigured } from '../lib/firebase';
import {
  detectContactLeak,
  invokeGetApprovedPhone,
  requestOrConsentContact,
} from '../lib/firestoreService';
import type { ContactApprovalDoc, Language } from '../types/tuition';
import { StatusBadge } from './StatusBadge';

interface ContactPrivacyPanelProps {
  lang: Language;
  userId?: string;
  userRole: 'guardian' | 'tutor';
  approvals: ContactApprovalDoc[];
  onChanged?: () => void;
}

export function ContactPrivacyPanel({
  lang,
  userId,
  userRole,
  approvals,
  onChanged,
}: ContactPrivacyPanelProps) {
  const [tuitionId, setTuitionId] = useState('');
  const [counterpartyId, setCounterpartyId] = useState('');
  const [chatDraft, setChatDraft] = useState('');
  const [revealedPhones, setRevealedPhones] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const leakDetected = chatDraft.length > 0 && detectContactLeak(chatDraft);

  const handleRequestAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!userId || !isFirebaseConfigured) {
      setFeedback({
        type: 'err',
        text:
          lang === 'bn'
            ? 'যোগাযোগ অনুমোদনের অনুরোধ পাঠাতে Firebase সংযোগ ও লগইন প্রয়োজন।'
            : 'Firebase connection and sign-in are required to request contact approval.',
      });
      return;
    }

    try {
      await requestOrConsentContact({
        tuitionId: tuitionId.trim(),
        guardianId: userRole === 'guardian' ? userId : counterpartyId.trim(),
        tutorId: userRole === 'tutor' ? userId : counterpartyId.trim(),
        actorRole: userRole,
        otherPartyConsented: false,
      });
      setTuitionId('');
      setCounterpartyId('');
      setFeedback({
        type: 'ok',
        text:
          lang === 'bn'
            ? 'অনুরোধ জমা হয়েছে। অপর পক্ষের সম্মতি ও Admin Approval পাওয়ার পর নম্বর দেখা যাবে।'
            : 'Request submitted. Number access unlocks only after counterparty consent and Admin approval.',
      });
      onChanged?.();
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Request failed.' });
    }
  };

  const handleReveal = async (approvalId: string) => {
    setFeedback(null);
    try {
      const res = await invokeGetApprovedPhone(approvalId);
      setRevealedPhones((prev) => ({ ...prev, [approvalId]: res.phoneNumber }));
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Contact access denied or revoked.',
      });
    }
  };

  const handleConsent = async (approval: ContactApprovalDoc) => {
    if (!userId) return;
    try {
      await requestOrConsentContact({
        approvalId: approval.approvalId,
        tuitionId: approval.tuitionId,
        guardianId: approval.guardianId,
        tutorId: approval.tutorId,
        actorRole: userRole,
        otherPartyConsented: userRole === 'guardian' ? approval.tutorConsented : approval.guardianConsented,
      });
      onChanged?.();
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Consent update failed.' });
    }
  };

  return (
    <div className="space-y-8">
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-slate-200 mb-6">
          <div>
            <h3 className="text-lg font-bold text-[#063B37] flex items-center gap-2">
              <PhoneOff className="w-5 h-5 text-[#01796F]" />
              {lang === 'bn'
                ? 'ফোন নম্বর গোপনীয়তা ও Admin অনুমোদন'
                : 'Phone Number Privacy & Admin Approval'}
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              {lang === 'bn'
                ? 'Firestore Security Rules ও Cloud Functions দিয়ে ফোন নম্বর সুরক্ষিত রাখা হয়। Admin Approval ছাড়া কোনো পক্ষ নম্বর দেখতে পারবেন না।'
                : 'Phone numbers are strictly protected by Firestore Security Rules and Cloud Functions until both parties consent and Admin approves.'}
            </p>
          </div>
          <Lock className="w-5 h-5 text-slate-400 shrink-0" />
        </div>

        <form onSubmit={handleRequestAccess} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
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
              {userRole === 'guardian'
                ? lang === 'bn'
                  ? 'Tutor User ID *'
                  : 'Tutor User ID *'
                : lang === 'bn'
                  ? 'Guardian User ID *'
                  : 'Guardian User ID *'}
            </label>
            <input
              type="text"
              required
              pattern="[a-zA-Z0-9_\-]+"
              value={counterpartyId}
              onChange={(e) => setCounterpartyId(e.target.value)}
              placeholder="uid_..."
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-[#01796F]"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 bg-[#01796F] text-white text-sm font-semibold rounded-lg hover:bg-[#01635B] transition-colors whitespace-nowrap"
          >
            {lang === 'bn' ? 'নম্বর শেয়ার সম্মতি অনুরোধ' : 'Request Contact Consent'}
          </button>
        </form>

        {feedback && (
          <p className={`text-sm font-medium mt-4 ${feedback.type === 'ok' ? 'text-emerald-700' : 'text-rose-700'}`}>
            {feedback.text}
          </p>
        )}
      </div>

      {/* Messaging Privacy Guard Check */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h4 className="text-sm font-bold text-[#063B37] flex items-center gap-2 mb-2">
          <MessageSquareLock className="w-4 h-4 text-[#01796F]" />
          {lang === 'bn'
            ? 'ইন-প্ল্যাটফর্ম মেসেজিং (নম্বর লিক প্রোটেকশন)'
            : 'In-Platform Messaging Privacy Filter'}
        </h4>
        <p className="text-xs text-slate-600 mb-3">
          {lang === 'bn'
            ? 'Admin অনুমোদনের আগে মেসেজে সরাসরি ফোন নম্বর আদান-প্রদান স্বয়ংক্রিয়ভাবে ফ্ল্যাগ করা হবে।'
            : 'Messages containing raw phone numbers prior to Admin approval are automatically flagged.'}
        </p>
        <input
          type="text"
          value={chatDraft}
          onChange={(e) => setChatDraft(e.target.value)}
          placeholder={
            lang === 'bn' ? 'এখানে একটি বার্তা লিখে গোপনীয়তা ফিল্টার যাচাই করুন...' : 'Type a message draft to test phone-number leak detection...'
          }
          className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#01796F]"
        />
        {leakDetected && (
          <p className="text-xs font-semibold text-rose-700 mt-2">
            {lang === 'bn'
              ? 'সতর্কতা: বার্তায় ফোন নম্বর শনাক্ত হয়েছে। Admin Approval ছাড়া নম্বর শেয়ার করা নীতিমালা পরিপন্থী।'
              : 'Warning: Phone number detected in draft. Sharing contact numbers before Admin approval violates platform privacy policy.'}
          </p>
        )}
      </div>

      {/* Approval Status Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h4 className="text-sm font-bold text-[#063B37]">
            {lang === 'bn' ? 'যোগাযোগ অনুমোদন তালিকা' : 'Contact Approval Requests'}
          </h4>
        </div>
        {approvals.length === 0 ? (
          <div className="px-6 py-8 text-center text-sm text-slate-500">
            {lang === 'bn' ? 'কোনো যোগাযোগ অনুমোদন অনুরোধ নেই।' : 'No contact approval requests yet.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">Tuition</th>
                  <th className="px-5 py-3">Guardian Consent</th>
                  <th className="px-5 py-3">Tutor Consent</th>
                  <th className="px-5 py-3">{lang === 'bn' ? 'অবস্থা' : 'Status'}</th>
                  <th className="px-5 py-3 text-right">{lang === 'bn' ? 'কার্যক্রম' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {approvals.map((a) => {
                  const myConsent = userRole === 'guardian' ? a.guardianConsented : a.tutorConsented;
                  return (
                    <tr key={a.approvalId}>
                      <td className="px-5 py-3 font-mono text-xs">{a.tuitionId}</td>
                      <td className="px-5 py-3 text-xs">{a.guardianConsented ? 'Consented' : 'Pending'}</td>
                      <td className="px-5 py-3 text-xs">{a.tutorConsented ? 'Consented' : 'Pending'}</td>
                      <td className="px-5 py-3">
                        <StatusBadge status={a.status} lang={lang} />
                      </td>
                      <td className="px-5 py-3 text-right">
                        {a.status === 'approved' ? (
                          revealedPhones[a.approvalId] ? (
                            <span className="font-mono text-xs font-semibold text-emerald-800">
                              {revealedPhones[a.approvalId]}
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleReveal(a.approvalId)}
                              className="px-3 py-1.5 text-xs font-semibold text-white bg-[#01796F] rounded-md hover:bg-[#01635B]"
                            >
                              {lang === 'bn' ? 'নম্বর দেখুন' : 'View Phone'}
                            </button>
                          )
                        ) : !myConsent && a.status === 'awaiting_consent' ? (
                          <button
                            type="button"
                            onClick={() => handleConsent(a)}
                            className="px-3 py-1.5 text-xs font-semibold text-[#01796F] border border-[#01796F] rounded-md hover:bg-[#E6F4F2]"
                          >
                            {lang === 'bn' ? 'সম্মতি দিন' : 'Give Consent'}
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">
                            {lang === 'bn' ? 'লুকানো' : 'Hidden'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
