import { N } from '@/lib/i18n/translate';
import type { LegalSection } from './types';

export const TERMS_TITLE = N('Terms of Use');
export const TERMS_INTRO = N(
  'These terms apply when you use NyayLink. Please read them with the Privacy Policy. NyayLink is currently a preview, and several features are demonstrations, as described below.',
);

export const TERMS_SECTIONS: LegalSection[] = [
  {
    id: 'what',
    title: N('What NyayLink is'),
    blocks: [
      {
        p: N('NyayLink offers plain-language legal information and a neutral directory of advocates. NyayLink is not a law firm, does not give legal advice, and does not appear in court. Using NyayLink does not create an advocate-client relationship between you and NyayLink.'),
      },
      {
        p: N('Guidance on the Ask page is general information. It may be incomplete or wrong, and it may not fit your facts. Always check important matters with a qualified advocate before you act.'),
      },
    ],
  },
  {
    id: 'emergency',
    title: N('Emergencies'),
    blocks: [
      {
        p: N('If you or someone else is in immediate danger, call 112 first. For free legal aid you can contact the District Legal Services Authority or the NALSA helpline on 15100.'),
      },
    ],
  },
  {
    id: 'preview',
    title: N('Preview status'),
    blocks: [
      {
        ul: [
          N('Sign-up, sign-in and mobile verification are demonstrations. Accounts live only in your browser.'),
          N('Requests for a consultation are not sent and no advocate is contacted.'),
          N('Directory profiles are either sample data or demo sign-ups. None has been verified with a Bar Council.'),
          N('Features may change, pause or be removed without notice.'),
        ],
      },
    ],
  },
  {
    id: 'accounts',
    title: N('Accounts'),
    blocks: [
      {
        ul: [
          N('You must be 18 or older, or use NyayLink with a parent or guardian.'),
          N('Give accurate details. Advocates must give their real Bar Council enrolment details and must be entitled to practise.'),
          N('Keep your device and password safe. You are responsible for what happens under your account.'),
        ],
      },
    ],
  },
  {
    id: 'directory',
    title: N('The advocate directory'),
    blocks: [
      {
        p: N('The directory lists advocates newest first. Position is never sold. Profile details are provided by the advocates themselves, and fees shown are indicative only. NyayLink does not endorse, rank or recommend any advocate.'),
      },
      {
        p: N('Advocates are responsible for following the Bar Council of India Rules, including the rules on advertising and soliciting work, in everything they put on their profile.'),
      },
    ],
  },
  {
    id: 'dealings',
    title: N('Dealings with advocates'),
    blocks: [
      {
        p: N('Any engagement, fee or advice is a matter between you and the advocate. NyayLink is not a party to it and is not responsible for the advice given, the fees charged or the outcome of your matter.'),
      },
    ],
  },
  {
    id: 'use',
    title: N('Acceptable use'),
    blocks: [
      { p: N('You agree not to:') },
      {
        ul: [
          N('use NyayLink for anything unlawful, or to harass, threaten or deceive anyone;'),
          N('give false details or pretend to be another person or an enrolled advocate;'),
          N('submit another person’s personal data unless you have the right to do so;'),
          N('copy the directory in bulk, overload the service, or try to get around its limits or security.'),
        ],
      },
    ],
  },
  {
    id: 'content',
    title: N('What you submit'),
    blocks: [
      {
        p: N('You keep ownership of what you submit. You allow NyayLink and the providers described in the Privacy Policy to process it only to run the service for you.'),
      },
    ],
  },
  {
    id: 'liability',
    title: N('Disclaimer and liability'),
    blocks: [
      {
        p: N('NyayLink is provided as it is, without promises that it will be available, accurate or suitable for your purpose. To the extent the law allows, NyayLink is not liable for losses arising from your use of the service or from relying on its information. Nothing in these terms limits any right you have under law that cannot be limited.'),
      },
    ],
  },
  {
    id: 'law',
    title: N('Governing law'),
    blocks: [
      {
        p: N('These terms are governed by the laws of India, and the courts in India that have jurisdiction will decide any dispute about them.'),
      },
    ],
  },
  {
    id: 'changes',
    title: N('Changes and contact'),
    blocks: [
      {
        p: N('We may update these terms. The date at the top shows the latest version, and using NyayLink after a change means you accept it. For questions about these terms or your data, use the grievance contact in the Privacy Policy.'),
      },
    ],
  },
];
