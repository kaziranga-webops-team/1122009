'use client';

import type { SignInProblem, SignInProblemKind } from '@/lib/auth/signIn';
import { HOUSE_EMAIL } from '@/lib/core/contact';

const TITLES: Record<SignInProblemKind, string> = {
  'wrong-account': 'That is not your study account',
  'not-member': 'You are not on our list',
  'check-failed': 'We could not check your account',
  'not-finished': 'Sign-in was not finished',
  'needs-help': 'Your account needs a quick fix',
};

/** What to do about it, when the button below is not the whole answer. */
const NEXT: Partial<Record<SignInProblemKind, string>> = {
  'wrong-account': 'Choose the one IIT Madras gave you, like 24f2000001@ds.study.iitm.ac.in.',
  'not-member': 'If you are in Kaziranga House, write to us and we will look into it:',
  'needs-help': 'Write to us and we will sort it out:',
};

/** Why sign-in stopped, in plain words, with the way forward. */
export function ProblemNote({ problem }: { problem: SignInProblem }) {
  const writeToUs = problem.kind === 'not-member' || problem.kind === 'needs-help';
  return (
    <div role="alert" className="mt-6 rounded-xl border border-[#c8102e]/35 bg-[#c8102e]/[0.07] px-4 py-3.5 text-[0.95rem] leading-snug text-[#1c130c]">
      <p className="font-semibold text-[#8f0b20]">{TITLES[problem.kind]}</p>
      <p className="mt-1 break-words">{problem.message}</p>
      {NEXT[problem.kind] && <p className="mt-1">{NEXT[problem.kind]}</p>}
      {writeToUs && (
        <a
          href={`mailto:${HOUSE_EMAIL}?subject=${encodeURIComponent('I cannot sign in to the portal')}`}
          className="kz-focus mt-1 inline-flex min-h-11 items-center break-all font-semibold underline underline-offset-2"
        >
          {HOUSE_EMAIL}
        </a>
      )}
    </div>
  );
}
