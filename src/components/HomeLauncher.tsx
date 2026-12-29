import React, { useState } from 'react';
import {
  ChevronRight,
  Film,
  GraduationCap,
  HelpCircle,
  LogIn,
  MessageCircle,
  MessageSquareHeart,
  Presentation,
  Receipt,
  Shield,
  Ticket,
  UserPlus,
  Users,
  X,
  Star,
  LayoutDashboard,
} from 'lucide-react';
import type { Language, PolicyKey, SystemSettingsDoc, UserRole } from '../types/tuition';

interface HomeLauncherProps {
  lang: Language;
  isSignedIn: boolean;
  userRole: UserRole | null;
  settings: SystemSettingsDoc;
  onHireTutor: () => void;
  onBecomeTutor: () => void;
  onSignIn: () => void;
  onOpenDashboard: () => void;
  onOpenPolicy: (key: PolicyKey) => void;
  onOpenSupport: () => void;
  onOpenEmergency: () => void;
}

type ModalType = 'community' | 'rate' | 'tutorials' | 'support' | null;

export function HomeLauncher({
  lang,
  isSignedIn,
  userRole,
  settings,
  onHireTutor,
  onBecomeTutor,
  onSignIn,
  onOpenDashboard,
  onOpenPolicy,
  onOpenSupport,
  onOpenEmergency,
}: HomeLauncherProps) {
  const [activeModal, setActiveModal] = useState<ModalType>(null);
  const [rating, setRating] = useState(5);
  const [feedbackNote, setFeedbackNote] = useState('');
  const [ratingSent, setRatingSent] = useState(false);

  const services: Array<{
    id: string;
    labelEn: string;
    labelBn: string;
    icon: React.ReactNode;
    onClick: () => void;
  }> = [
    {
      id: 'find_tuition',
      labelEn: 'Find Tuition',
      labelBn: 'টিউশন খুঁজুন',
      icon: (
        <div className="w-12 h-12 rounded-xl bg-[#E6F4F2] flex items-center justify-center">
          <Ticket className="w-7 h-7 text-[#01796F]" strokeWidth={2} />
        </div>
      ),
      onClick: onBecomeTutor,
    },
    {
      id: 'hire_tutor',
      labelEn: 'Hire a Tutor',
      labelBn: 'টিউটর নিয়োগ',
      icon: (
        <div className="w-12 h-12 rounded-xl bg-[#E6F4F2] flex items-center justify-center">
          <Presentation className="w-7 h-7 text-[#01796F]" strokeWidth={2} />
        </div>
      ),
      onClick: onHireTutor,
    },
    {
      id: 'community',
      labelEn: 'Community',
      labelBn: 'কমিউনিটি',
      icon: (
        <div className="w-12 h-12 rounded-full bg-[#01796F] flex items-center justify-center">
          <Users className="w-6 h-6 text-white" strokeWidth={2.2} />
        </div>
      ),
      onClick: () => setActiveModal('community'),
    },
    {
      id: 'rate_us',
      labelEn: 'Rate Us',
      labelBn: 'রেটিং দিন',
      icon: (
        <div className="w-12 h-12 rounded-xl bg-[#E6F4F2] flex items-center justify-center">
          <MessageSquareHeart className="w-7 h-7 text-[#01796F]" strokeWidth={2} />
        </div>
      ),
      onClick: () => {
        setRatingSent(false);
        setActiveModal('rate');
      },
    },
    {
      id: 'safety_policy',
      labelEn: 'Safety Policy',
      labelBn: 'নিরাপত্তা নীতি',
      icon: (
        <div className="w-12 h-12 rounded-xl bg-[#E6F4F2] flex items-center justify-center">
          <Shield className="w-7 h-7 text-[#01796F] fill-[#01796F]/15" strokeWidth={1.9} />
        </div>
      ),
      onClick: () => onOpenPolicy('tutor_safety'),
    },
    {
      id: 'service_charges',
      labelEn: 'Service Charges',
      labelBn: 'সার্ভিস চার্জ',
      icon: (
        <div className="w-12 h-12 rounded-xl bg-[#E6F4F2] flex items-center justify-center">
          <Receipt className="w-7 h-7 text-[#063B37]" strokeWidth={2} />
        </div>
      ),
      onClick: () => onOpenPolicy('payment_policy'),
    },
    {
      id: 'customer_support',
      labelEn: 'Customer Support',
      labelBn: 'সাপোর্ট',
      icon: (
        <div className="w-12 h-12 rounded-full bg-[#01796F] flex items-center justify-center">
          <HelpCircle className="w-7 h-7 text-white" strokeWidth={2.2} />
        </div>
      ),
      onClick: () => setActiveModal('support'),
    },
    {
      id: 'tutorials',
      labelEn: 'Tutorials',
      labelBn: 'টিউটোরিয়াল',
      icon: (
        <div className="w-12 h-12 rounded-xl bg-[#E6F4F2] flex items-center justify-center">
          <Film className="w-7 h-7 text-[#01796F]" strokeWidth={2} />
        </div>
      ),
      onClick: () => setActiveModal('tutorials'),
    },
  ];

  return (
    <div className="w-full max-w-[500px] mx-auto pt-3 pb-16 px-1 sm:px-0 space-y-5">
      {/* Primary Action Card 1: Hire a Tutor */}
      <button
        type="button"
        onClick={onHireTutor}
        className="w-full bg-white rounded-3xl px-5 py-6 sm:px-6 sm:py-7 shadow-[0_8px_28px_rgba(15,23,42,0.06)] border border-slate-100 hover:border-[#B2DFDB] hover:shadow-[0_12px_32px_rgba(1,121,111,0.12)] transition-all flex items-center gap-5 text-left group"
      >
        <div className="w-[68px] h-[68px] rounded-2xl bg-[#01796F] flex items-center justify-center shrink-0 shadow-[0_6px_16px_rgba(1,121,111,0.28)]">
          <GraduationCap className="w-9 h-9 text-white" strokeWidth={2} />
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-[21px] font-extrabold text-[#063B37] leading-tight">
            {lang === 'bn' ? 'টিউটর নিয়োগ করুন' : 'Hire a Tutor'}
          </h2>
          <p className="text-[14px] text-slate-500 mt-1 leading-snug">
            {lang === 'bn'
              ? 'আপনার প্রয়োজন অনুযায়ী সেরা শিক্ষক খুঁজুন'
              : 'Find the best tutor for your needs'}
          </p>
        </div>
        <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-[#01796F] group-hover:translate-x-0.5 transition-all shrink-0" />
      </button>

      {/* Primary Action Card 2: Become a Tutor */}
      <button
        type="button"
        onClick={onBecomeTutor}
        className="w-full bg-white rounded-3xl px-5 py-6 sm:px-6 sm:py-7 shadow-[0_8px_28px_rgba(15,23,42,0.06)] border border-slate-100 hover:border-slate-300 hover:shadow-[0_12px_32px_rgba(15,23,42,0.12)] transition-all flex items-center gap-5 text-left group"
      >
        <div className="w-[68px] h-[68px] rounded-2xl bg-[#063B37] flex items-center justify-center shrink-0 shadow-[0_6px_16px_rgba(6,59,55,0.24)]">
          <UserPlus className="w-8 h-8 text-white" strokeWidth={2} />
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-[21px] font-extrabold text-[#063B37] leading-tight">
            {lang === 'bn' ? 'টিউটর হোন' : 'Become a Tutor'}
          </h2>
          <p className="text-[14px] text-slate-500 mt-1 leading-snug">
            {lang === 'bn'
              ? 'আপনার জ্ঞান ছড়িয়ে দিন ও ক্যারিয়ার গড়ুন'
              : 'Share your knowledge and build your career'}
          </p>
        </div>
        <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-[#063B37] group-hover:translate-x-0.5 transition-all shrink-0" />
      </button>

      {/* Full-Width Primary Sign In / Dashboard Button */}
      <div className="pt-2">
        {isSignedIn ? (
          <button
            type="button"
            onClick={onOpenDashboard}
            className="w-full h-14 rounded-2xl bg-[#01796F] hover:bg-[#01635B] text-white text-base font-semibold shadow-[0_8px_22px_rgba(1,121,111,0.28)] transition-all flex items-center justify-center gap-2.5"
          >
            <LayoutDashboard className="w-5 h-5" />
            <span>
              {userRole === 'admin'
                ? lang === 'bn'
                  ? 'Admin ড্যাশবোর্ডে যান'
                  : 'Open Admin Dashboard'
                : userRole === 'tutor'
                  ? lang === 'bn'
                    ? 'Tutor ড্যাশবোর্ডে যান'
                    : 'Open Tutor Dashboard'
                  : lang === 'bn'
                    ? 'Guardian ড্যাশবোর্ডে যান'
                    : 'Open Guardian Dashboard'}
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onSignIn}
            className="w-full h-14 rounded-2xl bg-[#01796F] hover:bg-[#01635B] text-white text-base font-semibold shadow-[0_8px_22px_rgba(1,121,111,0.28)] transition-all flex items-center justify-center gap-2.5"
          >
            <LogIn className="w-5 h-5" />
            <span>{lang === 'bn' ? 'সাইন ইন' : 'Sign In'}</span>
          </button>
        )}
      </div>

      {/* SERVICES Card with 4x2 Grid */}
      <section className="pt-3">
        <div className="bg-white rounded-[28px] px-5 sm:px-7 py-7 shadow-[0_8px_28px_rgba(15,23,42,0.06)] border border-slate-100">
          <div className="flex items-center gap-4 mb-7">
            <div className="flex-1 h-px bg-slate-200" />
            <h3 className="text-[13px] font-extrabold tracking-[0.16em] text-slate-500 uppercase whitespace-nowrap">
              {lang === 'bn' ? 'সেবাসমূহ' : 'SERVICES'}
            </h3>
            <div className="flex-1 h-px bg-slate-200" />
          </div>

          <div className="grid grid-cols-4 gap-x-2 gap-y-7">
            {services.map((svc) => (
              <button
                key={svc.id}
                type="button"
                onClick={svc.onClick}
                className="flex flex-col items-center gap-2.5 text-center group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#01796F] rounded-xl p-1"
              >
                <div className="transition-transform duration-150 group-hover:-translate-y-0.5 group-active:scale-95">
                  {svc.icon}
                </div>
                <span className="text-[12px] sm:text-[13px] font-semibold text-[#063B37] leading-tight">
                  {lang === 'bn' ? svc.labelBn : svc.labelEn}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Floating Circular Chat Support Button (Bottom-Right) */}
      <button
        type="button"
        onClick={() => setActiveModal('support')}
        aria-label={lang === 'bn' ? 'সাপোর্ট চ্যাট ও জরুরি সহায়তা' : 'Support Chat & Emergency Help'}
        className="fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full bg-[#01796F] hover:bg-[#01635B] text-white shadow-[0_10px_28px_rgba(1,121,111,0.42)] flex items-center justify-center transition-transform hover:scale-105 active:scale-95"
      >
        <MessageCircle className="w-6 h-6" strokeWidth={2.2} />
      </button>

      {/* Interactive Service Modals */}
      {activeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#063B37]/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <h3 className="text-base font-bold text-[#063B37]">
                {activeModal === 'community' && (lang === 'bn' ? 'Tuition Media কমিউনিটি' : 'Tuition Media Community')}
                {activeModal === 'rate' && (lang === 'bn' ? 'আমাদের রেটিং দিন' : 'Rate Tuition Media')}
                {activeModal === 'tutorials' && (lang === 'bn' ? 'ব্যবহার নির্দেশিকা ও টিউটোরিয়াল' : 'Tutorials & How It Works')}
                {activeModal === 'support' && (lang === 'bn' ? 'কাস্টমার সাপোর্ট ও নিরাপত্তা সহায়তা' : 'Customer Support & Safety')}
              </h3>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-sm text-slate-700">
              {activeModal === 'community' && (
                <>
                  <p className="leading-relaxed">
                    {lang === 'bn'
                      ? 'আমাদের কমিউনিটি প্ল্যাটফর্মে যুক্ত হয়ে টিউটর ও অভিভাবকদের নিরাপত্তা নির্দেশিকা, ভেরিফিকেশন আপডেট এবং টিউশন বিজ্ঞপ্তি জানুন।'
                      : 'Join the Tuition Media community for verified tuition updates, tutor safety advisories, and guardian guidelines.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveModal(null);
                      onOpenPolicy('tutor_code_of_conduct');
                    }}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#01796F] text-white font-semibold hover:bg-[#01635B]"
                  >
                    {lang === 'bn' ? 'আচরণবিধি (Code of Conduct) পড়ুন' : 'Read Tutor Code of Conduct'}
                  </button>
                </>
              )}

              {activeModal === 'rate' && (
                <>
                  {ratingSent ? (
                    <p className="text-emerald-700 font-medium py-2">
                      {lang === 'bn'
                        ? 'আপনার মতামতের জন্য ধন্যবাদ! প্ল্যাটফর্ম উন্নয়নে এটি সাহায্য করবে।'
                        : 'Thank you for your feedback! It helps us improve Tuition Media.'}
                    </p>
                  ) : (
                    <>
                      <p className="text-slate-600">
                        {lang === 'bn'
                          ? 'আপনার অভিজ্ঞতা অনুযায়ী স্টার নির্বাচন করুন:'
                          : 'Select your rating for Tuition Media:'}
                      </p>
                      <div className="flex items-center gap-2 py-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setRating(star)}
                            className="p-1"
                            aria-label={`${star} star`}
                          >
                            <Star
                              className={`w-7 h-7 ${
                                star <= rating ? 'text-amber-400 fill-amber-400' : 'text-slate-300'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                      <textarea
                        rows={3}
                        value={feedbackNote}
                        onChange={(e) => setFeedbackNote(e.target.value)}
                        placeholder={lang === 'bn' ? 'আপনার পরামর্শ লিখুন...' : 'Share your feedback...'}
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setRatingSent(true);
                          setFeedbackNote('');
                        }}
                        className="w-full py-2.5 px-4 rounded-xl bg-[#01796F] text-white font-semibold hover:bg-[#01635B]"
                      >
                        {lang === 'bn' ? 'মতামত পাঠান' : 'Submit Feedback'}
                      </button>
                    </>
                  )}
                </>
              )}

              {activeModal === 'tutorials' && (
                <ul className="space-y-2.5 text-slate-700 leading-relaxed">
                  <li>
                    <strong>১. {lang === 'bn' ? 'ফোন নম্বর গোপনীয়তা:' : 'Phone Privacy:'}</strong>{' '}
                    {lang === 'bn'
                      ? 'উভয় পক্ষের সম্মতি ও Admin অনুমোদন ছাড়া কোনো নম্বর প্রকাশ করা হয় না।'
                      : 'Numbers stay locked until both parties consent and Admin approves.'}
                  </li>
                  <li>
                    <strong>২. {lang === 'bn' ? 'কমিশন নীতি:' : 'Commission Policy:'}</strong>{' '}
                    {lang === 'bn'
                      ? `প্রথম মাসে টিউটর ${settings.tutorMediaFeePercent}% ও অভিভাবক ${settings.guardianServiceFeePercent}% (দ্বিতীয় মাস থেকে ০%)।`
                      : `First month only: ${settings.tutorMediaFeePercent}% Tutor / ${settings.guardianServiceFeePercent}% Guardian (0% recurring).`}
                  </li>
                  <li>
                    <strong>৩. {lang === 'bn' ? 'রিফান্ড ও ওয়ালেট:' : 'Refunds & Wallet:'}</strong>{' '}
                    {lang === 'bn'
                      ? `অভিভাবক বেতন না দিলে সর্বোচ্চ ${settings.noPaymentDeadlineDays} দিনে ১০০% ওয়ালেট সমন্বয়।`
                      : `No guardian payment: 100% wallet adjustment within max ${settings.noPaymentDeadlineDays} days.`}
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveModal(null);
                        onOpenPolicy('refund_policy');
                      }}
                      className="mt-2 text-[#01796F] font-semibold hover:underline"
                    >
                      {lang === 'bn' ? 'বিস্তারিত রিফান্ড নীতিমালা দেখুন →' : 'View full refund policy →'}
                    </button>
                  </li>
                </ul>
              )}

              {activeModal === 'support' && (
                <div className="space-y-3">
                  <p className="text-slate-600 leading-relaxed">
                    {lang === 'bn'
                      ? 'যেকোনো অভিযোগ, পেমেন্ট যাচাই, অথবা জরুরি নিরাপত্তাজনিত সহায়তার জন্য নিচের যেকোনো মাধ্যম বেছে নিন:'
                      : 'Choose an option below for complaints, payment questions, or urgent safety help:'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveModal(null);
                      onOpenSupport();
                    }}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#01796F] text-white font-semibold hover:bg-[#01635B]"
                  >
                    {lang === 'bn' ? 'অভিযোগ / সাপোর্ট টিকেট জমা দিন' : 'Open Complaint / Support Ticket'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveModal(null);
                      onOpenEmergency();
                    }}
                    className="w-full py-2.5 px-4 rounded-xl bg-rose-700 text-white font-semibold hover:bg-rose-800"
                  >
                    {lang === 'bn' ? 'জরুরি নিরাপত্তা সহায়তা (৯৯৯ / Report)' : 'Emergency Safety Help (999 / Report)'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
