import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  Lock,
  MapPin,
  PlusCircle,
  Send,
  Wallet,
} from 'lucide-react';
import { isFirebaseConfigured } from '../lib/firebase';
import {
  applyToTuitionPost,
  createTuitionPost,
  updateTuitionPostStatus,
} from '../lib/firestoreService';
import type { Language, TuitionApplicationDoc, TuitionPostDoc } from '../types/tuition';
import { StatusBadge } from './StatusBadge';

interface TuitionBoardPanelProps {
  role: 'guardian' | 'tutor';
  lang: Language;
  userId?: string;
  posts: TuitionPostDoc[];
  applications: TuitionApplicationDoc[];
  searchQuery?: string;
  onRefresh?: () => void;
}

export function TuitionBoardPanel({
  role,
  lang,
  userId,
  posts,
  applications,
  searchQuery = '',
  onRefresh,
}: TuitionBoardPanelProps) {
  // Guardian post form state
  const [title, setTitle] = useState('');
  const [studentClass, setStudentClass] = useState('');
  const [subjectsText, setSubjectsText] = useState('');
  const [area, setArea] = useState('');
  const [preferredTime, setPreferredTime] = useState('');
  const [daysLabel, setDaysLabel] = useState('');
  const [weeklyClassCount, setWeeklyClassCount] = useState('3');
  const [durationMinutes, setDurationMinutes] = useState('90');
  const [monthlySalary, setMonthlySalary] = useState('');
  const [preferredGender, setPreferredGender] = useState<'any' | 'female' | 'male'>('any');
  const [submitting, setSubmitting] = useState(false);

  // Tutor apply note state
  const [activePostId, setActivePostId] = useState<string | null>(null);
  const [coverNote, setCoverNote] = useState('');
  const [applyingPostId, setApplyingPostId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return posts;
    return posts.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.studentClass.toLowerCase().includes(q) ||
        p.area.toLowerCase().includes(q) ||
        (p.subjects || []).some((s) => s.toLowerCase().includes(q))
    );
  }, [posts, searchQuery]);

  const appliedMap = useMemo(() => {
    const m = new Map<string, TuitionApplicationDoc>();
    applications.forEach((a) => m.set(a.postId, a));
    return m;
  }, [applications]);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!userId || !isFirebaseConfigured) {
      setFeedback({
        type: 'err',
        text:
          lang === 'bn'
            ? 'টিউশন পোস্ট করতে Firebase সংযোগ ও লগইন প্রয়োজন।'
            : 'Firebase connection and sign-in are required to post a tuition.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const subjects = subjectsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 15);
      await createTuitionPost({
        guardianId: userId,
        title: title.trim() || `Class ${studentClass.trim()} Tuition — ${area.trim()}`,
        studentClass: studentClass.trim(),
        subjects,
        area: area.trim(),
        preferredTime: preferredTime.trim(),
        daysLabel: daysLabel.trim(),
        monthlySalary: Number(monthlySalary),
        weeklyClassCount: Number(weeklyClassCount),
        dailyClassDurationMinutes: Number(durationMinutes),
        preferredTutorGender: preferredGender,
      });
      setTitle('');
      setStudentClass('');
      setSubjectsText('');
      setArea('');
      setPreferredTime('');
      setDaysLabel('');
      setMonthlySalary('');
      setFeedback({
        type: 'ok',
        text:
          lang === 'bn'
            ? 'আপনার টিউশন পোস্ট প্রকাশিত হয়েছে! সব নিবন্ধিত শিক্ষক এটি দেখতে পাবেন এবং আগ্রহ জানালে Admin জানতে পারবেন।'
            : 'Your tuition post is live! Registered teachers can view it and express interest for Admin review.',
      });
      onRefresh?.();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to create tuition post.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleExpressInterest = async (post: TuitionPostDoc) => {
    setFeedback(null);
    if (!userId || !isFirebaseConfigured) {
      setFeedback({
        type: 'err',
        text:
          lang === 'bn'
            ? 'আগ্রহ জানাতে Firebase সংযোগ ও শিক্ষক লগইন প্রয়োজন।'
            : 'Sign in as a registered teacher to express interest.',
      });
      return;
    }

    setApplyingPostId(post.postId);
    try {
      await applyToTuitionPost({
        postId: post.postId,
        guardianId: post.guardianId,
        tutorId: userId,
        coverNote: coverNote.trim() || undefined,
      });
      setCoverNote('');
      setActivePostId(null);
      setFeedback({
        type: 'ok',
        text:
          lang === 'bn'
            ? 'আপনার আগ্রহ Admin-এর কাছে সফলভাবে পাঠানো হয়েছে! Admin যাচাই করে পরবর্তী ব্যবস্থা নিবেন।'
            : 'Your interest has been sent to Admin! Admin will review your profile for this tuition.',
      });
      onRefresh?.();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Could not submit interest.',
      });
    } finally {
      setApplyingPostId(null);
    }
  };

  const inputClass =
    'w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#01796F]/25 focus:border-[#01796F] bg-white';
  const labelClass = 'block text-xs font-semibold text-slate-700 mb-1';

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`px-4 py-3 rounded-xl border text-sm font-medium ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {role === 'guardian' && (
        <form
          onSubmit={handleCreatePost}
          className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-[#063B37] flex items-center gap-2">
                <PlusCircle className="w-5 h-5 text-[#01796F]" />
                {lang === 'bn' ? 'নতুন টিউশন পোস্ট করুন' : 'Post a New Tuition'}
              </h3>
              <p className="text-xs text-slate-600 mt-1 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[#01796F] shrink-0" />
                {lang === 'bn'
                  ? 'পোস্ট করলে সব নিবন্ধিত শিক্ষক দেখতে পাবেন। আপনার মোবাইল, WhatsApp ও সঠিক ঠিকানা গোপন থাকবে।'
                  : 'All registered teachers will see this post. Your mobile, WhatsApp, and exact address remain strictly private.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="md:col-span-2 lg:col-span-2">
              <label className={labelClass}>
                {lang === 'bn' ? 'পোস্টের শিরোনাম (Title) *' : 'Tuition Title *'}
              </label>
              <input
                type="text"
                required
                minLength={4}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={lang === 'bn' ? 'যেমন: Class 8 Math & English Tutor Needed' : 'e.g., Class 8 Math & English Tutor Needed'}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>{lang === 'bn' ? 'শ্রেণি (Class) *' : 'Student Class *'}</label>
              <input
                type="text"
                required
                value={studentClass}
                onChange={(e) => setStudentClass(e.target.value)}
                placeholder="e.g., Class 8 / HSC"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>{lang === 'bn' ? 'বিষয়সমূহ (কমা দিয়ে)' : 'Subjects (comma-separated)'}</label>
              <input
                type="text"
                value={subjectsText}
                onChange={(e) => setSubjectsText(e.target.value)}
                placeholder="Math, English, Science"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>{lang === 'bn' ? 'এলাকা (Area) *' : 'Area *'}</label>
              <input
                type="text"
                required
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="e.g., Dhanmondi"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>{lang === 'bn' ? 'সময় (Time) *' : 'Preferred Time *'}</label>
              <input
                type="text"
                required
                value={preferredTime}
                onChange={(e) => setPreferredTime(e.target.value)}
                placeholder="e.g., 4:00 PM – 5:30 PM"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>{lang === 'bn' ? 'বার / দিন (Days) *' : 'Days (Label) *'}</label>
              <input
                type="text"
                required
                value={daysLabel}
                onChange={(e) => setDaysLabel(e.target.value)}
                placeholder="e.g., Sat, Mon, Wed"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>{lang === 'bn' ? 'সপ্তাহে কত দিন *' : 'Days / Week *'}</label>
              <select
                value={weeklyClassCount}
                onChange={(e) => setWeeklyClassCount(e.target.value)}
                className={inputClass}
              >
                {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                  <option key={d} value={String(d)}>
                    {d} day{d > 1 ? 's' : ''} / week
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>{lang === 'bn' ? 'মাসিক বেতন (BDT) *' : 'Monthly Salary (BDT) *'}</label>
              <input
                type="number"
                required
                min={1}
                max={500000}
                value={monthlySalary}
                onChange={(e) => setMonthlySalary(e.target.value)}
                placeholder="5000"
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
            <div>
              <label className={labelClass}>{lang === 'bn' ? 'ক্লাসের সময়কাল (মিনিট)' : 'Duration (Minutes)'}</label>
              <input
                type="number"
                min={30}
                max={240}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
            <div>
              <label className={labelClass}>{lang === 'bn' ? 'পছন্দের টিউটর' : 'Preferred Tutor'}</label>
              <select
                value={preferredGender}
                onChange={(e) => setPreferredGender(e.target.value as 'any' | 'female' | 'male')}
                className={inputClass}
              >
                <option value="any">{lang === 'bn' ? 'যেকোনো' : 'Any'}</option>
                <option value="female">{lang === 'bn' ? 'মহিলা' : 'Female'}</option>
                <option value="male">{lang === 'bn' ? 'পুরুষ' : 'Male'}</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#01796F] text-white text-sm font-semibold rounded-xl hover:bg-[#01635B] disabled:opacity-50 transition-colors"
          >
            <Send className="w-4 h-4" />
            {submitting
              ? lang === 'bn'
                ? 'পোস্ট হচ্ছে...'
                : 'Publishing...'
              : lang === 'bn'
                ? 'টিউশন পোস্ট প্রকাশ করুন'
                : 'Publish Tuition Post'}
          </button>
        </form>
      )}

      {/* Tuition Posts List */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-[#063B37] flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#01796F]" />
            {role === 'guardian'
              ? lang === 'bn'
                ? 'আমার টিউশন পোস্ট সমূহ'
                : 'My Tuition Posts'
              : lang === 'bn'
                ? 'পাওয়া টিউশন পোস্ট সমূহ (আগ্রহী হলে ক্লিক করুন)'
                : 'Available Tuition Posts'}
          </h3>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {filteredPosts.length} {lang === 'bn' ? 'টি' : 'posts'}
          </span>
        </div>

        {filteredPosts.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-slate-500">
            {role === 'guardian'
              ? lang === 'bn'
                ? 'আপনি এখনো কোনো টিউশন পোস্ট করেননি।'
                : 'You have not posted any tuition requests yet.'
              : lang === 'bn'
                ? 'বর্তমানে কোনো নতুন টিউশন পোস্ট খোলা নেই।'
                : 'No open tuition posts available right now.'}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredPosts.map((post) => {
              const existingApp = appliedMap.get(post.postId);
              const isExpanded = activePostId === post.postId;

              return (
                <div key={post.postId} className="p-5 sm:p-6 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <h4 className="text-base font-bold text-[#063B37]">{post.title}</h4>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                        <span>Class: <strong className="text-[#063B37]">{post.studentClass}</strong></span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#01796F]" />
                          {post.area}
                        </span>
                        {post.preferredTime && (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-[#01796F]" />
                            {post.preferredTime}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays className="w-3.5 h-3.5 text-[#01796F]" />
                          {post.daysLabel || `${post.weeklyClassCount} days/wk`}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono font-bold text-[#063B37] tabular-nums">
                          <Wallet className="w-3.5 h-3.5 text-amber-600" />
                          ৳{Number(post.monthlySalary).toLocaleString()}/mo
                        </span>
                      </div>
                      {post.subjects && post.subjects.length > 0 && (
                        <p className="text-xs text-slate-500">
                          Subjects: {post.subjects.join(', ')}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <StatusBadge status={existingApp ? existingApp.status : post.status} lang={lang} />
                      {role === 'guardian' && post.status === 'open' && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await updateTuitionPostStatus({ postId: post.postId, status: 'closed' });
                              onRefresh?.();
                            } catch (err) {
                              setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Update failed.' });
                            }
                          }}
                          className="px-3 py-1.5 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50"
                        >
                          {lang === 'bn' ? 'বন্ধ করুন' : 'Close Post'}
                        </button>
                      )}
                      {role === 'guardian' && post.status === 'closed' && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await updateTuitionPostStatus({ postId: post.postId, status: 'open' });
                              onRefresh?.();
                            } catch (err) {
                              setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Update failed.' });
                            }
                          }}
                          className="px-3 py-1.5 text-xs font-semibold text-[#01796F] border border-[#B2DFDB] bg-[#E6F4F2] rounded-lg hover:bg-[#CDEAE6]"
                        >
                          {lang === 'bn' ? 'পুনরায় চালু' : 'Reopen'}
                        </button>
                      )}
                      {role === 'tutor' && !existingApp && (
                        <button
                          type="button"
                          onClick={() => setActivePostId(isExpanded ? null : post.postId)}
                          className="px-4 py-1.5 text-xs font-semibold text-white bg-[#01796F] rounded-lg hover:bg-[#01635B] transition-colors"
                        >
                          {lang === 'bn' ? 'আমি আগ্রহী' : "I'm Interested"}
                        </button>
                      )}
                      {role === 'tutor' && existingApp && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="w-4 h-4" />
                          {lang === 'bn' ? 'Admin-কে জানানো হয়েছে' : 'Interest Sent to Admin'}
                        </span>
                      )}
                    </div>
                  </div>

                  {role === 'tutor' && isExpanded && !existingApp && (
                    <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row gap-3">
                      <input
                        type="text"
                        maxLength={600}
                        value={coverNote}
                        onChange={(e) => setCoverNote(e.target.value)}
                        placeholder={
                          lang === 'bn'
                            ? 'সংক্ষিপ্ত বার্তা (ঐচ্ছিক, যেমন: আপনার অভিজ্ঞতা বা সময়)...'
                            : 'Optional short note for Admin (experience, availability)...'
                        }
                        className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#01796F]"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={applyingPostId === post.postId}
                          onClick={() => handleExpressInterest(post)}
                          className="px-4 py-2 text-xs font-semibold text-white bg-[#01796F] rounded-lg hover:bg-[#01635B] disabled:opacity-50"
                        >
                          {applyingPostId === post.postId
                            ? lang === 'bn'
                              ? 'পাঠানো হচ্ছে...'
                              : 'Sending...'
                            : lang === 'bn'
                              ? 'আগ্রহ নিশ্চিত করুন'
                              : 'Confirm Interest'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActivePostId(null);
                            setCoverNote('');
                          }}
                          className="px-3 py-2 text-xs font-semibold text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50"
                        >
                          {lang === 'bn' ? 'বাতিল' : 'Cancel'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
