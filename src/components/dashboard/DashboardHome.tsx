'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { api, type AdvocateProfile, type ClientProfile } from '@/lib/api';
import { barCouncilName } from '@/lib/constants/bar-councils';
import { CONSULTATION_MODES, practiceAreaLabel } from '@/lib/constants/practice-areas';
import { languageLabel } from '@/lib/language-options';
import { DASHBOARD_BANNER_KEY } from '@/components/auth/AdvocateSignup';
import { DashboardFrame } from './DashboardFrame';

const isAdvocate = (p: AdvocateProfile | ClientProfile | null): p is AdvocateProfile =>
  !!p && 'enrollmentNumber' in p;

export function DashboardHome() {
  const [profile, setProfile] = useState<AdvocateProfile | null | undefined>(undefined);
  const [banner, setBanner] = useState(false);

  useEffect(() => {
    // One-time banner: read and clear the flag set at signup.
    if (window.sessionStorage.getItem(DASHBOARD_BANNER_KEY)) {
      window.sessionStorage.removeItem(DASHBOARD_BANNER_KEY);
      setBanner(true);
    }
    api.getProfile().then((p) => setProfile(isAdvocate(p) ? p : null));
  }, []);

  const firstName = profile?.name.split(' ')[0];

  return (
    <DashboardFrame>
      {banner && (
        <div role="status" className="nl-fade-up mb-8 flex items-start justify-between gap-4 rounded-lg border border-[rgba(201,164,106,0.4)] bg-[rgba(201,164,106,0.06)] px-4 py-3.5 text-[14px] text-[#F3EDE2]">
          <p>Your profile has been submitted. <span className="text-[#A39B8C]">(Demo: enrollment check auto-approved.)</span></p>
          <button type="button" onClick={() => setBanner(false)} aria-label="Dismiss" className="text-[#A39B8C] hover:text-[#F3EDE2]">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <p className="text-[12px] uppercase tracking-[0.2em] text-[#C9A46A]">Overview</p>
      <h1 className="mt-3 font-playfair text-[32px] font-medium leading-tight sm:text-[40px]">
        {profile === undefined ? <span className="inline-block h-10 w-64 animate-pulse rounded bg-[#111724] align-middle" /> : `Welcome, ${firstName ?? 'Advocate'}`}
      </h1>
      <p className="mt-2 max-w-xl text-[15px] text-[#A39B8C]">
        This is how your listing reads in the directory. Clients find you by practice area, language and mode — never by paid placement.
      </p>

      <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="rounded-xl border border-[rgba(243,237,226,0.12)] bg-[#111724] p-6 sm:p-8" aria-labelledby="profile-h">
          <div className="flex items-start justify-between gap-4">
            <h2 id="profile-h" className="font-playfair text-[22px] font-medium">Your listing</h2>
            {profile && (
              <span className="rounded-full border border-[rgba(201,164,106,0.35)] px-2.5 py-1 text-[11.5px] text-[#C9A46A]">
                Demo check · not Bar Council verified
              </span>
            )}
          </div>
          {profile === undefined ? (
            <div className="mt-6 space-y-3">
              {[0, 1, 2, 3].map((i) => <div key={i} className="h-5 animate-pulse rounded bg-[#0E1420]" />)}
            </div>
          ) : profile === null ? (
            <p className="mt-6 text-[14.5px] text-[#A39B8C]">
              No advocate profile is stored on this device. Profiles live in this browser while NyayLink runs in demo mode.
            </p>
          ) : (
            <dl className="mt-6 grid grid-cols-1 gap-x-8 gap-y-5 text-[14.5px] sm:grid-cols-2">
              <Item k="Name on roll" v={profile.name} />
              <Item k="City" v={profile.city} />
              <Item k="Bar Council" v={barCouncilName(profile.barCouncil)} />
              <Item k="Enrollment" v={`${profile.enrollmentNumber} · ${profile.enrollmentYear}`} mono />
              <Item k="Indicative fee" v={`₹${profile.feeInr.toLocaleString('en-IN')}`} />
              <Item k="Modes" v={profile.modes.map((m) => CONSULTATION_MODES.find((c) => c.id === m)?.label ?? m).join(', ')} />
              <div className="sm:col-span-2">
                <dt className="text-[12.5px] text-[#A39B8C]">Practice areas</dt>
                <dd className="mt-2 flex flex-wrap gap-1.5">
                  {profile.practiceAreas.map((p) => (
                    <span key={p} className="rounded-full border border-[rgba(243,237,226,0.12)] px-2.5 py-1 text-[13px]">{practiceAreaLabel(p)}</span>
                  ))}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-[12.5px] text-[#A39B8C]">Languages</dt>
                <dd className="mt-2 flex flex-wrap gap-1.5">
                  {profile.languages.map((l) => (
                    <span key={l} lang={l} className="rounded-full border border-[rgba(243,237,226,0.12)] px-2.5 py-1 text-[13px]">{languageLabel(l)}</span>
                  ))}
                </dd>
              </div>
            </dl>
          )}
        </section>

        <div className="space-y-6">
          <section className="rounded-xl border border-[rgba(243,237,226,0.12)] bg-[#111724] p-6" aria-labelledby="req-h">
            <h2 id="req-h" className="font-playfair text-[20px] font-medium">Consultation requests</h2>
            <div className="mt-5 rounded-lg border border-dashed border-[rgba(243,237,226,0.14)] px-4 py-6 text-center">
              <p className="font-playfair text-[30px] text-[#C9A46A]">0</p>
              <p className="mt-1 text-[13.5px] text-[#A39B8C]">
                No requests yet. In demo mode, booking requests from the directory are not sent to advocates.
              </p>
            </div>
          </section>
          <section className="rounded-xl border border-[rgba(243,237,226,0.12)] p-6" aria-labelledby="ethics-h">
            <h2 id="ethics-h" className="text-[13px] uppercase tracking-[0.16em] text-[#A39B8C]">Directory rules</h2>
            <ul className="mt-4 space-y-2.5 text-[14px] leading-relaxed text-[#F3EDE2]/85">
              <li>Listings are neutral: no ranking for payment, no ratings, no testimonials.</li>
              <li>Fees are indicative and set by you.</li>
              <li>Clients contact you; NyayLink does not solicit on your behalf.</li>
            </ul>
            <Link href="/discover" className="mt-5 inline-block text-[14px] text-[#C9A46A] underline-offset-4 hover:underline">
              See the directory
            </Link>
          </section>
        </div>
      </div>
    </DashboardFrame>
  );
}

function Item({ k, v, mono }: { k: string; v: string; mono?: boolean }) {
  return (
    <div>
      <dt className="text-[12.5px] text-[#A39B8C]">{k}</dt>
      <dd className={`mt-1 text-[#F3EDE2] ${mono ? 'font-mono text-[13.5px]' : ''}`}>{v}</dd>
    </div>
  );
}
