import { Database, ShieldAlert } from 'lucide-react';
import { isFirebaseConfigured } from '../lib/firebase';
import type { Language } from '../types/tuition';

export function FirebaseSetupBanner({ lang }: { lang: Language }) {
  if (isFirebaseConfigured) return null;

  return (
    <div className="bg-[#063B37] text-white border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="flex items-start sm:items-center gap-2.5">
          <Database className="w-4 h-4 text-[#80CBC4] shrink-0 mt-0.5 sm:mt-0" />
          <p className="text-slate-100 leading-relaxed">
            {lang === 'bn'
              ? 'Firebase এখনো সংযুক্ত নয় (প্রভিশনিং প্রিকন্ডিশন ত্রুটির কারণে)। কোনো ভুয়া ডেটা বা পেমেন্ট দেখানো হচ্ছে না—সব নীতিমালা, ফর্ম এবং কাঠামো প্রস্তুত রয়েছে; Firebase প্রজেক্ট সংযুক্ত হলেই লাইভ Auth, Firestore ও Cloud Functions সক্রিয় হবে।'
              : 'Firebase is not yet connected (provisioning returned a precondition error). No fake data or payments are shown—all policies, workflows, rules, and Cloud Functions are ready to connect as soon as credentials are configured.'}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-amber-300 font-medium whitespace-nowrap shrink-0">
          <ShieldAlert className="w-3.5 h-3.5" />
          {lang === 'bn' ? 'Gateway: Integration Pending' : 'Gateway: Integration Pending'}
        </span>
      </div>
    </div>
  );
}
