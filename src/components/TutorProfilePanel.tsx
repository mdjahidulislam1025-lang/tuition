import React, { useEffect, useState } from 'react';
import { Camera, FileBadge2, Lock, Save, UserCheck } from 'lucide-react';
import {
  fetchPrivateContact,
  fetchTutorProfile,
  getStorageFileUrl,
  updateTutorProfileAndContact,
  uploadTutorPhoto,
  uploadTutorStudentId,
} from '../lib/firestoreService';
import type { Language, PrivateContactDoc, TutorProfileDoc } from '../types/tuition';
import { StatusBadge } from './StatusBadge';

interface TutorProfilePanelProps {
  lang: Language;
  userId?: string;
}

const GROUPS = ['Science', 'Business Studies', 'Humanities', 'Madrasah / Alim', 'Other'];
const QUALIFICATIONS = [
  'Honours (Running)',
  'Honours (Completed)',
  'Masters (Running)',
  'Masters (Completed)',
  'Diploma',
  'MBBS / Medical',
  'Engineering (B.Sc)',
  'HSC Passed',
  'Other',
];
const RELIGIONS = ['Islam', 'Hinduism', 'Christianity', 'Buddhism', 'Other', 'Prefer not to say'];

export function TutorProfilePanel({ lang, userId }: TutorProfilePanelProps) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [profile, setProfile] = useState<Partial<TutorProfileDoc>>({
    fullName: '',
    gender: 'prefer_not_to_say',
    academicQualification: 'Honours (Running)',
    honoursDegree: '',
    university: '',
    department: '',
    runningYear: '',
    honoursResult: '',
    hscCollege: '',
    hscGroup: 'Science',
    hscResult: '',
    hscPassingYear: '',
    sscSchool: '',
    sscGroup: 'Science',
    sscResult: '',
    sscPassingYear: '',
    religion: 'Islam',
    homeDistrict: '',
    experience: '',
    verificationStatus: 'pending',
  });
  const [contact, setContact] = useState<Partial<PrivateContactDoc>>({
    email: '',
    phoneNumber: '',
    currentLocation: '',
    otherContactInfo: '',
    whatsappNumber: '',
    fbLink: '',
    studentIdNumber: '',
    studentIdPath: '',
  });
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [studentIdUrl, setStudentIdUrl] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [studentIdFile, setStudentIdFile] = useState<File | null>(null);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    setLoading(true);
    Promise.all([fetchTutorProfile(userId), fetchPrivateContact(userId)])
      .then(async ([p, c]) => {
        if (!active) return;
        if (p) {
          setProfile(p);
          if (p.photoPath) {
            const url = await getStorageFileUrl(p.photoPath);
            if (active) setPhotoUrl(url);
          }
        }
        if (c) {
          setContact(c);
          if (c.studentIdPath) {
            const url = await getStorageFileUrl(c.studentIdPath);
            if (active) setStudentIdUrl(url);
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [userId]);

  if (!userId) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-600">
        {lang === 'bn'
          ? 'প্রোফাইল দেখতে ও সম্পাদনা করতে অনুগ্রহ করে সাইন-ইন করুন।'
          : 'Please sign in to view and edit your tutor profile.'}
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);
    setSaving(true);
    try {
      let nextPhotoPath = profile.photoPath;
      let nextStudentIdPath = contact.studentIdPath;

      if (photoFile) {
        nextPhotoPath = await uploadTutorPhoto(userId, photoFile);
        const url = await getStorageFileUrl(nextPhotoPath);
        setPhotoUrl(url);
      }
      if (studentIdFile) {
        nextStudentIdPath = await uploadTutorStudentId(userId, studentIdFile);
        const url = await getStorageFileUrl(nextStudentIdPath);
        setStudentIdUrl(url);
      }

      await updateTutorProfileAndContact({
        uid: userId,
        profile: {
          ...profile,
          photoPath: nextPhotoPath,
          hasStudentId: Boolean(nextStudentIdPath || contact.studentIdNumber?.trim()),
        },
        contact: {
          ...contact,
          address: contact.currentLocation || contact.address,
          studentIdPath: nextStudentIdPath,
        },
      });
      setPhotoFile(null);
      setStudentIdFile(null);
      setStatus({
        type: 'ok',
        text:
          lang === 'bn'
            ? 'আপনার শিক্ষক প্রোফাইল সফলভাবে হালনাগাদ হয়েছে।'
            : 'Tutor profile updated successfully.',
      });
    } catch (err) {
      let msg = err instanceof Error ? err.message : 'Update failed.';
      if (msg.startsWith('{') && msg.includes('"error"')) {
        try {
          const parsed = JSON.parse(msg) as { error?: string };
          if (parsed.error) msg = parsed.error;
        } catch {
          // keep msg
        }
      }
      setStatus({ type: 'err', text: msg.slice(0, 200) });
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#01796F]/25 bg-white';
  const labelClass = 'block text-xs font-semibold text-slate-700 mb-1';

  return (
    <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <UserCheck className="w-5 h-5 text-[#01796F]" />
          <div>
            <h3 className="text-base font-bold text-[#063B37]">
              {lang === 'bn' ? 'টিউটর প্রোফাইল ও শিক্ষাগত তথ্য' : 'Tutor Profile & Academic Details'}
            </h3>
            <p className="text-xs text-slate-500 flex items-center gap-1">
              <Lock className="w-3 h-3" />
              {lang === 'bn'
                ? 'ব্যক্তিগত যোগাযোগ নম্বর, FB ও Student ID শুধু আপনি ও Admin দেখতে পারবেন।'
                : 'Private contact info, FB link & Student ID are strictly visible only to you and Admin.'}
            </p>
          </div>
        </div>
        <StatusBadge status={profile.verificationStatus || 'pending'} lang={lang} />
      </div>

      {loading ? (
        <div className="p-8 text-center text-sm text-slate-500">
          {lang === 'bn' ? 'প্রোফাইল লোড হচ্ছে...' : 'Loading profile...'}
        </div>
      ) : (
        <div className="p-6 space-y-6">
          {status && (
            <div
              className={`px-4 py-3 rounded-lg border text-sm font-medium ${
                status.type === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              {status.text}
            </div>
          )}

          {/* Photo & Student ID */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-center gap-4">
              {photoUrl ? (
                <img src={photoUrl} alt="Tutor" className="w-16 h-16 rounded-xl object-cover border border-slate-200" />
              ) : (
                <div className="w-16 h-16 rounded-xl bg-slate-200 flex items-center justify-center text-slate-500 shrink-0">
                  <Camera className="w-6 h-6" />
                </div>
              )}
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="text-xs font-bold text-[#063B37]">{lang === 'bn' ? 'প্রোফাইল ছবি (Photo)' : 'Profile Photo'}</p>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
                  className="block w-full text-xs text-slate-600 file:mr-2 file:py-1 file:px-2.5 file:rounded file:border-0 file:bg-[#01796F] file:text-white file:text-xs"
                />
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-center gap-4">
              <div className="w-16 h-16 rounded-xl bg-[#063B37] flex items-center justify-center text-white shrink-0">
                <FileBadge2 className="w-6 h-6" />
              </div>
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="text-xs font-bold text-[#063B37]">
                  {lang === 'bn' ? 'Student ID (গোপন)' : 'Student ID (Private)'}
                </p>
                {studentIdUrl && (
                  <div className="space-y-1">
                    {studentIdUrl.startsWith('data:image/') && (
                      <img
                        src={studentIdUrl}
                        alt="Student ID"
                        className="w-full max-w-[180px] rounded-lg border border-slate-200 object-cover"
                      />
                    )}
                    <a
                      href={studentIdUrl}
                      download={studentIdUrl.startsWith('data:application/pdf') ? 'student-id.pdf' : 'student-id.jpg'}
                      target={studentIdUrl.startsWith('data:') ? undefined : '_blank'}
                      rel="noreferrer"
                      className="inline-block text-xs font-semibold text-[#01796F] hover:underline"
                    >
                      {lang === 'bn' ? 'সংযুক্ত ফাইল ডাউনলোড / দেখুন' : 'Download / View uploaded ID'}
                    </a>
                  </div>
                )}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={(e) => setStudentIdFile(e.target.files?.[0] || null)}
                  className="block w-full text-xs text-slate-600 file:mr-2 file:py-1 file:px-2.5 file:rounded file:border-0 file:bg-[#063B37] file:text-white file:text-xs"
                />
              </div>
            </div>
          </div>

          {/* Basic & Honours */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Name</label>
              <input
                type="text"
                required
                value={profile.fullName || ''}
                onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Academic Qualification</label>
              <select
                value={profile.academicQualification || 'Honours (Running)'}
                onChange={(e) => setProfile({ ...profile, academicQualification: e.target.value })}
                className={inputClass}
              >
                {QUALIFICATIONS.map((q) => (
                  <option key={q} value={q}>{q}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Honours</label>
              <input
                type="text"
                value={profile.honoursDegree || ''}
                onChange={(e) => setProfile({ ...profile, honoursDegree: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>University / College</label>
              <input
                type="text"
                required
                value={profile.university || ''}
                onChange={(e) => setProfile({ ...profile, university: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Department</label>
              <input
                type="text"
                value={profile.department || ''}
                onChange={(e) => setProfile({ ...profile, department: e.target.value })}
                className={inputClass}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Running Year</label>
                <input
                  type="text"
                  value={profile.runningYear || ''}
                  onChange={(e) => setProfile({ ...profile, runningYear: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Result</label>
                <input
                  type="text"
                  value={profile.honoursResult || ''}
                  onChange={(e) => setProfile({ ...profile, honoursResult: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          {/* HSC & SSC */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4 border-t border-slate-200">
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">HSC</h4>
              <input
                type="text"
                placeholder="College"
                value={profile.hscCollege || ''}
                onChange={(e) => setProfile({ ...profile, hscCollege: e.target.value })}
                className={inputClass}
              />
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={profile.hscGroup || 'Science'}
                  onChange={(e) => setProfile({ ...profile, hscGroup: e.target.value })}
                  className={inputClass}
                >
                  {GROUPS.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="Result"
                  value={profile.hscResult || ''}
                  onChange={(e) => setProfile({ ...profile, hscResult: e.target.value })}
                  className={inputClass}
                />
                <input
                  type="text"
                  placeholder="Year"
                  maxLength={4}
                  value={profile.hscPassingYear || ''}
                  onChange={(e) => setProfile({ ...profile, hscPassingYear: e.target.value.replace(/\D/g, '') })}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">SSC</h4>
              <input
                type="text"
                placeholder="School"
                value={profile.sscSchool || ''}
                onChange={(e) => setProfile({ ...profile, sscSchool: e.target.value })}
                className={inputClass}
              />
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={profile.sscGroup || 'Science'}
                  onChange={(e) => setProfile({ ...profile, sscGroup: e.target.value })}
                  className={inputClass}
                >
                  {GROUPS.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="Result"
                  value={profile.sscResult || ''}
                  onChange={(e) => setProfile({ ...profile, sscResult: e.target.value })}
                  className={inputClass}
                />
                <input
                  type="text"
                  placeholder="Year"
                  maxLength={4}
                  value={profile.sscPassingYear || ''}
                  onChange={(e) => setProfile({ ...profile, sscPassingYear: e.target.value.replace(/\D/g, '') })}
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          {/* Location, Personal, Private Contact & Experience */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-200">
            <div className="sm:col-span-2">
              <label className={labelClass}>Correct Location (Private)</label>
              <input
                type="text"
                value={contact.currentLocation || ''}
                onChange={(e) => setContact({ ...contact, currentLocation: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Religion</label>
              <select
                value={profile.religion || 'Islam'}
                onChange={(e) => setProfile({ ...profile, religion: e.target.value })}
                className={inputClass}
              >
                {RELIGIONS.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Home District</label>
              <input
                type="text"
                value={profile.homeDistrict || ''}
                onChange={(e) => setProfile({ ...profile, homeDistrict: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Contact No (Private)</label>
              <input
                type="tel"
                required
                value={contact.phoneNumber || ''}
                onChange={(e) => setContact({ ...contact, phoneNumber: e.target.value })}
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <label className={labelClass}>Email (Private)</label>
              <input
                type="email"
                required
                value={contact.email || ''}
                onChange={(e) => setContact({ ...contact, email: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>WhatsApp Number (Private)</label>
              <input
                type="tel"
                value={contact.whatsappNumber || ''}
                onChange={(e) => setContact({ ...contact, whatsappNumber: e.target.value })}
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <label className={labelClass}>Other Contact Info (Private)</label>
              <input
                type="text"
                value={contact.otherContactInfo || ''}
                onChange={(e) => setContact({ ...contact, otherContactInfo: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>FB ID Link (Private)</label>
              <input
                type="url"
                value={contact.fbLink || ''}
                onChange={(e) => setContact({ ...contact, fbLink: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Student ID Number (Private)</label>
              <input
                type="text"
                value={contact.studentIdNumber || ''}
                onChange={(e) => setContact({ ...contact, studentIdNumber: e.target.value })}
                className={`${inputClass} font-mono`}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>Experience</label>
              <textarea
                rows={3}
                value={profile.experience || ''}
                onChange={(e) => setProfile({ ...profile, experience: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#01796F] text-white text-sm font-semibold rounded-lg hover:bg-[#01635B] disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving
              ? lang === 'bn'
                ? 'সংরক্ষণ হচ্ছে...'
                : 'Saving...'
              : lang === 'bn'
                ? 'প্রোফাইল সংরক্ষণ করুন'
                : 'Save Profile Changes'}
          </button>
        </div>
      )}
    </form>
  );
}
