'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { type AppRole, type GoogleOnboarding, type GoogleSignInResult, type Role, type Session } from '@/lib/api';
import { homeForRole, safeNext } from '@/lib/auth/redirect';
import { useAuthT } from '@/lib/i18n/auth';
import { useT } from '@/lib/i18n/locale';
import { useAuthSchemas } from '@/lib/validation/auth';
import { AdvocateSignup } from './AdvocateSignup';
import { GoogleRoleMismatchNotice, GoogleSignIn } from './GoogleSignIn';
import { ClientGoogleSignup } from './SignupView';
import { AuthShell } from './AuthShell';
import {
  AuthHeading,
  RoleToggle,
  linkCls,
  quietLinkCls,
} from './controls';
import { useAuthForm } from './use-auth-form';
import { useRoleParam } from './use-role-param';

export function LoginView() {
  const t = useAuthT();
  const tr = useT();
  const { googleClientSignupSchema } = useAuthSchemas();
  const { role, next, setRole, withParams } = useRoleParam();
  const router = useRouter();
  const [googleOnboarding, setGoogleOnboarding] = useState<GoogleOnboarding | null>(null);
  const [mismatchedSession, setMismatchedSession] = useState<Session | null>(null);
  const [advStep, setAdvStep] = useState<1 | 2>(1);
  const [advDirty, setAdvDirty] = useState(false);

  const googleClientForm = useAuthForm(googleClientSignupSchema, { name: '', language: 'hi-IN', terms: false });

  const done = (r: Role) => router.push(safeNext(next, homeForRole(r)));

  const switchRole = (r: AppRole) => {
    setRole(r);
    setGoogleOnboarding(null);
    setMismatchedSession(null);
  };

  const handleGoogleResult = (result: GoogleSignInResult) => {
    setMismatchedSession(null);
    if (result.status === 'onboarding_required') {
      setGoogleOnboarding(result.onboarding);
      if (result.onboarding.role === 'client') {
        googleClientForm.set('name', result.onboarding.name);
      }
      return;
    }
    if (result.session.role !== role && result.session.role !== 'admin') {
      setMismatchedSession(result.session);
      return;
    }
    done(result.session.role);
  };

  if (googleOnboarding) {
    const onboardingRole = googleOnboarding.role;
    const stepLabel = advStep === 1 ? t.signup.step1 : t.signup.step2;
    return (
      <AuthShell wide={onboardingRole === 'advocate'} dirty={onboardingRole === 'advocate' ? advDirty : false}>
        <AuthHeading
          title={tr('Complete your profile')}
          subtitle={onboardingRole === 'advocate' ? <span aria-live="polite">{stepLabel}</span> : t.signup.clientSubtitle}
        />
        {onboardingRole === 'client' ? (
          <ClientGoogleSignup
            form={googleClientForm}
            next={next}
            googleOnboarding={googleOnboarding}
            onCancelGoogle={() => setGoogleOnboarding(null)}
          />
        ) : (
          <AdvocateSignup
            key={googleOnboarding.token}
            next={next}
            onDirtyChange={setAdvDirty}
            onStep={setAdvStep}
            googleOnboarding={googleOnboarding}
            onCancelGoogle={() => setGoogleOnboarding(null)}
          />
        )}
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <AuthHeading title={t.login.heading} subtitle={t.login.subtitle} />
      <RoleToggle value={role} onChange={switchRole} />

      <div id="auth-panel" role="tabpanel" aria-labelledby={`role-tab-${role}`}>
        {mismatchedSession && <GoogleRoleMismatchNotice session={mismatchedSession} next={next} />}

        <GoogleSignIn role={role} showDivider={false} onDone={handleGoogleResult} />

        <div className="mt-7 space-y-3 text-center text-small text-muted">
          {role === 'client' ? (
            <>
              <p>
                {t.login.noAccount}{' '}
                <Link href={withParams('/signup')} className={linkCls}>
                  {t.login.signUp}
                </Link>
              </p>
              <p>
                <Link href="/ask" className={quietLinkCls}>
                  {t.login.withoutAccount}
                </Link>
              </p>
            </>
          ) : (
            <p>
              {t.login.newAdvocate}{' '}
              <Link href={withParams('/signup')} className={linkCls}>
                {t.login.createAccount}
              </Link>
            </p>
          )}
        </div>
      </div>
    </AuthShell>
  );
}
