import { N } from '@/lib/i18n/translate';
import type { LegalSection } from './types';

export const PRIVACY_TITLE = N('Privacy Policy');
export const PRIVACY_INTRO = N(
  'This notice explains what personal data NyayLink collects, why, who else receives it, and how you can exercise your rights under the Digital Personal Data Protection Act, 2023. NyayLink is currently a preview, so this notice describes what actually happens today, not what a finished service may do later.',
);

export const PRIVACY_SECTIONS: LegalSection[] = [
  {
    id: 'collect',
    title: N('What we collect'),
    blocks: [
      {
        ul: [
          N('Your questions. Text you type, or speech you record, on the Ask page. These can describe sensitive personal situations.'),
          N('Voice audio. Only if you use the microphone. It is turned into text so you can review it before sending.'),
          N('Account details for clients. Name, mobile number and preferred language.'),
          N('Account details for advocates. Name, mobile number, email, Bar Council, enrolment number and year, city, practice areas, languages, indicative fee, consultation modes and a password (kept as a hash, never as plain text).'),
          N('Calendar entries that an advocate adds to their dashboard.'),
          N('Documents you add to your document vault, with their names, categories and notes.'),
          N('A language cookie (nl_lang) that remembers whether you chose Hindi or English.'),
          N('Request counters. To stop abuse, the server counts requests per hour against a session identifier or your IP address.'),
        ],
      },
    ],
  },
  {
    id: 'accounts',
    title: N('Where account data is kept'),
    blocks: [
      {
        p: N('In this preview, sign-up and sign-in are a demonstration. Account details, advocate profiles, calendar entries and vault documents are saved only in your own browser’s storage. They are not sent to NyayLink servers, and they are visible only on the device and browser where you created them. Mobile verification codes are also a demonstration and no SMS is sent.'),
      },
      {
        p: N('Clearing your browser data deletes these records. Signing out does not. Anyone who can use your browser may be able to see them.'),
      },
    ],
  },
  {
    id: 'questions',
    title: N('Your questions and voice'),
    blocks: [
      {
        p: N('NyayLink does not store your questions, your conversation or your recordings. The conversation exists in your browser tab and is gone when you close or refresh the page.'),
      },
      { p: N('To answer you, the text has to be processed by outside services that act for NyayLink:') },
      {
        ul: [
          N('Reply generation: Groq, Cerebras, Google (Gemini) and OpenRouter. We use one at a time and may switch between them.'),
          N('Speech to text: Groq or Sarvam receives your recorded audio.'),
          N('Text to speech: Microsoft Azure or Sarvam receives the text of a reply you ask to hear.'),
        ],
      },
      {
        p: N('These providers handle data under their own terms. Some may keep it briefly to prevent abuse, and some may use it to improve their models. Their servers may be outside India.'),
      },
      {
        p: N('Before text goes to a provider that may use data to improve its models, NyayLink automatically replaces phone numbers, email addresses, Aadhaar and PAN numbers, vehicle numbers, PIN codes and common address patterns with placeholders. This automatic step is not perfect. Please do not type anything you would not want a third party to see.'),
      },
      {
        p: N('NyayLink gives general legal information. Do not enter passwords, bank details or identity document numbers.'),
      },
    ],
  },
  {
    id: 'purposes',
    title: N('Why we use your data'),
    blocks: [
      {
        ul: [
          N('To answer your question and show a summary of your situation.'),
          N('To create and run your account, and to list advocates in the directory.'),
          N('To keep the service working and to limit abuse.'),
          N('To remember your language choice.'),
        ],
      },
      { p: N('We do not sell personal data, and we do not use it for advertising.') },
    ],
  },
  {
    id: 'consent',
    title: N('Consent and how to withdraw it'),
    blocks: [
      {
        p: N('We process your data on the basis of your consent. You give it when you sign up or when you use the Ask page after reading this notice. You can withdraw consent at any time by stopping use of the service, deleting your browser data, or writing to the grievance officer below. Withdrawing does not affect processing done before you withdrew.'),
      },
    ],
  },
  {
    id: 'retention',
    title: N('How long we keep it'),
    blocks: [
      {
        ul: [
          N('Questions, conversations and recordings: not kept by NyayLink.'),
          N('Account data in your browser: until you delete it.'),
          N('Request counters: kept only briefly, and they do not contain the content of your questions.'),
        ],
      },
    ],
  },
  {
    id: 'rights',
    title: N('Your rights'),
    blocks: [
      { p: N('Under the Digital Personal Data Protection Act, 2023, you have the right to:') },
      {
        ul: [
          N('know what personal data is processed and get a summary of it;'),
          N('ask for your data to be corrected, completed or erased;'),
          N('have your grievance heard and resolved;'),
          N('nominate another person to exercise these rights if you die or become unable to do so.'),
        ],
      },
      { p: N('To use any of these rights, write to the grievance officer below and tell us what you want and which account or phone number it concerns.') },
    ],
  },
  {
    id: 'children',
    title: N('Children'),
    blocks: [
      {
        p: N('NyayLink is meant for people aged 18 and over. If you are under 18, please use it only with a parent or guardian, who must give consent for you. We do not knowingly collect a child’s data and we do not track or profile children.'),
      },
    ],
  },
  {
    id: 'security',
    title: N('Security'),
    blocks: [
      {
        p: N('We use encrypted connections, we do not store your questions, and passwords are kept only as hashes. No system is completely secure, and in this preview the account data kept in your browser is only as safe as your device.'),
      },
    ],
  },
  {
    id: 'grievance',
    title: N('Grievance officer and complaints'),
    blocks: [
      { grievance: true },
      {
        p: N('We will acknowledge your request and reply within the time the law allows. If you are not satisfied with our reply, you may complain to the Data Protection Board of India once it is operating.'),
      },
    ],
  },
  {
    id: 'changes',
    title: N('Changes to this notice'),
    blocks: [
      {
        p: N('When NyayLink moves beyond this preview, for example by storing accounts on a server, this notice will be updated before that happens. The date at the top shows when it last changed.'),
      },
    ],
  },
];
