'use client';

import Link from 'next/link';
import { ArrowRight, ArrowUpRight, BriefcaseBusiness, CalendarDays, ChevronDown, FileLock2, FolderClosed, House, Landmark, LockKeyhole, MessageSquare, ShieldCheck, UsersRound } from 'lucide-react';
import { useLocale } from '@/lib/i18n/locale';
import { LANDING_TOPICS } from '@/lib/ai/landing-topics';
import { buttonClass } from '@/components/primitives/styles';
import { HowItWorks } from './HowItWorks';

const wrap = 'mx-auto w-full max-w-page px-5 sm:px-8';

export function HomeSections() {
  const { locale } = useLocale();
  const say = (en: string, hi: string) => locale === 'hi' ? hi : en;
  const privacy = [
    { icon: MessageSquare, title: say('Your words, your choice.', 'आपके शब्द, आपकी पसंद।'), text: say('Unsaved conversations stay in temporary server memory for up to one idle hour. Saving is off by default.', 'बिना सेव की बातचीत निष्क्रिय रहने पर अधिकतम एक घंटे तक अस्थायी सर्वर मेमोरी में रहती है। सेव करना डिफ़ॉल्ट रूप से बंद है।') },
    { icon: FileLock2, title: say('Save only what you choose.', 'केवल वही सेव करें जो आप चाहें।'), text: say('Choose to save a conversation for 30 days. Turn saving off to delete the stored turns. Voice audio is never stored.', 'चाहें तो बातचीत 30 दिनों के लिए सेव करें। सेव करना बंद करने पर संग्रहीत संदेश मिट जाते हैं। आवाज़ का ऑडियो कभी संग्रहीत नहीं होता।') },
    { icon: LockKeyhole, title: say('Contact stays hidden.', 'संपर्क गोपनीय रहता है।'), text: say('An advocate sees your name and phone only after accepting your request. Sharing your case summary is a separate choice.', 'आपका अनुरोध स्वीकार करने के बाद ही अधिवक्ता आपका नाम और फ़ोन देखता है। मामले का सार साझा करना अलग विकल्प है।') },
  ];
  const faq = [
    [say('Do I need an account to ask?', 'क्या प्रश्न पूछने के लिए खाता चाहिए?'), say('No. You can ask anonymously by voice or text. An account lets you keep your bookings and documents together.', 'नहीं। आप बिना पहचान बताए बोलकर या लिखकर पूछ सकते हैं। खाते में अपनी बुकिंग और दस्तावेज़ साथ रख सकते हैं।')],
    [say('Is this legal advice?', 'क्या यह कानूनी सलाह है?'), say('NyayLink gives general information to help you understand possible next steps. It does not replace advice from a qualified advocate who knows your circumstances.', 'NyayLink संभावित अगले कदम समझने के लिए सामान्य जानकारी देता है। यह आपकी परिस्थितियाँ जानने वाले योग्य अधिवक्ता की सलाह का विकल्प नहीं है।')],
    [say('How are advocates listed?', 'अधिवक्ताओं को कैसे दिखाया जाता है?'), say('Only enrollment-verified advocates appear in the public directory. Matching considers your need, language, location and availability, and shows the reasons. Nobody can pay for a higher position.', 'सार्वजनिक निर्देशिका में केवल सत्यापित नामांकन वाले अधिवक्ता दिखते हैं। मिलान आपकी ज़रूरत, भाषा, स्थान और उपलब्धता पर आधारित है और कारण दिखाता है। कोई ऊँचे स्थान के लिए भुगतान नहीं कर सकता।')],
    [say('What will a consultation cost?', 'परामर्श का खर्च कितना होगा?'), say('Profiles show an indicative consultation fee. The final fee is agreed directly with the advocate before you proceed.', 'प्रोफ़ाइल में अनुमानित परामर्श शुल्क दिखता है। आगे बढ़ने से पहले अंतिम शुल्क सीधे अधिवक्ता से तय होता है।')],
    [say('Can I get free legal aid?', 'क्या मुझे निःशुल्क कानूनी सहायता मिल सकती है?'), say('Call NALSA on 15100 or contact your District Legal Services Authority (DLSA) to ask about eligibility and available assistance.', 'पात्रता और उपलब्ध सहायता के बारे में पूछने के लिए NALSA को 15100 पर कॉल करें या अपने जिला विधिक सेवा प्राधिकरण (DLSA) से संपर्क करें।')],
    [say('Who processes my voice and messages?', 'मेरी आवाज़ और संदेश कौन संसाधित करता है?'), say('AI services including Groq and Sarvam process requests to answer you. Chrome may also use Google speech recognition. You review the transcript before sending it for guidance. Read our privacy policy for details.', 'उत्तर देने के लिए Groq और Sarvam सहित AI सेवाएँ अनुरोध संसाधित करती हैं। Chrome में Google की वाक् पहचान भी इस्तेमाल हो सकती है। मार्गदर्शन के लिए भेजने से पहले आप प्रतिलेख जाँचते हैं। विवरण हमारी गोपनीयता नीति में पढ़ें।')],
  ];
  return <>
    <section id="topics" className={`${wrap} pb-16 pt-1 text-center lg:pb-24`}>
      <h2 className="mx-auto max-w-4xl font-display text-h2 font-semibold lg:text-[44px]">{say('Legal questions start with everyday life.', 'कानूनी प्रश्न रोज़मर्रा की ज़िंदगी से शुरू होते हैं।')}</h2>
      <div className="mx-auto mt-7 grid max-w-5xl divide-y divide-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">{LANDING_TOPICS.slice(0,3).map((topic,index)=>{const Icon=[House,BriefcaseBusiness,UsersRound][index];return <Link key={topic.id} href={`/ask?topic=${topic.id}`} className="group flex min-h-20 items-center justify-center gap-4 rounded-control px-4 py-3 text-body font-medium text-ink hover:text-forest"><span className="flex h-12 w-12 items-center justify-center rounded-tile bg-sage text-forest transition-colors group-hover:bg-sage-deep"><Icon className="h-6 w-6" aria-hidden /></span>{locale==='hi'?topic.hi:topic.en}</Link>;})}</div>
      <div className="mt-5 flex flex-wrap justify-center gap-2 sm:gap-3">{LANDING_TOPICS.slice(3).map(topic=><Link key={topic.id} href={`/ask?topic=${topic.id}`} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-field px-4 text-small text-muted transition-colors hover:bg-sage hover:text-forest">{topic.id==='other'?say('More questions','अन्य प्रश्न'):locale==='hi'?topic.hi:topic.en}<ArrowUpRight className="h-3.5 w-3.5" aria-hidden /></Link>)}</div>
    </section>

    <HowItWorks />

    <section id="for-advocates" className="scroll-mt-24 border-y border-line bg-sage/40 py-16 lg:py-24">
      <div className={`${wrap} grid items-center gap-10 lg:grid-cols-2 lg:gap-20`}>
        <div><p className="mb-4 text-eyebrow font-semibold uppercase text-bronze">{say('For advocates', 'अधिवक्ताओं के लिए')}</p><h2 className="max-w-[16ch] font-display text-h1 font-semibold">{say('Your practice. A little more organised.', 'आपका पेशा। थोड़ा और व्यवस्थित।')}</h2><p className="mt-5 max-w-lg text-lead text-muted">{say('Spend less time keeping track, and more time on the work that matters.', 'हिसाब रखने में कम समय, ज़रूरी काम में अधिक समय दें।')}</p><Link href="/signup?role=advocate" className={buttonClass({className:'mt-7'})}>{say('Set up your workspace', 'अपना कार्यक्षेत्र बनाएँ')}<ArrowRight className="h-4 w-4" aria-hidden /></Link><p className="mt-4 max-w-md text-caption text-muted">{say('Software for managing your practice. A neutral directory, with no paid ranking or visibility.', 'आपके काम के प्रबंधन का सॉफ़्टवेयर। निष्पक्ष निर्देशिका, जहाँ रैंकिंग या दृश्यता के लिए भुगतान नहीं होता।')}</p></div>
        <div className="rounded-sheet border border-line-strong bg-raised px-5 py-2 shadow-paper sm:px-7">
          {[
            { icon: MessageSquare, title:say('Enquiries, with boundaries.', 'पूछताछ, गोपनीयता के साथ।'), text:say('Review a shared summary. Contact stays hidden until you accept.', 'साझा सार जाँचें। स्वीकार करने तक संपर्क गोपनीय रहता है।') },
            { icon: CalendarDays, title:say('A clearer calendar.', 'एक स्पष्ट कैलेंडर।'), text:say('Consultations, availability and reminders in one workspace.', 'परामर्श, उपलब्धता और अनुस्मारक एक कार्यक्षेत्र में।') },
            { icon: FolderClosed, title:say('Every file in its place.', 'हर फ़ाइल अपनी जगह।'), text:say('An encrypted document vault for your practice.', 'आपके काम के लिए एन्क्रिप्टेड दस्तावेज़ भंडार।') },
          ].map(({icon:Icon,title,text})=><div key={title} className="flex gap-4 border-b border-line py-6 last:border-0"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-tile bg-sage text-forest"><Icon className="h-6 w-6" aria-hidden /></span><div><h3 className="font-display text-h3 font-semibold">{title}</h3><p className="mt-2 text-small text-muted">{text}</p></div></div>)}
        </div>
      </div>
    </section>

    <section id="privacy" className={`${wrap} py-16 lg:py-24`}>
      <div className="flex flex-wrap items-end justify-between gap-5"><div><p className="mb-4 text-eyebrow font-semibold uppercase text-bronze">{say('Trust & privacy', 'भरोसा और गोपनीयता')}</p><h2 className="max-w-xl font-display text-h1 font-semibold">{say('Your story deserves care.', 'आपकी बात सावधानी की हकदार है।')}</h2></div><Link href="/privacy" className={buttonClass({variant:'link',size:'md'})}>{say('Read our privacy policy', 'हमारी गोपनीयता नीति पढ़ें')}<ArrowUpRight className="h-4 w-4" aria-hidden /></Link></div>
      <div className="mt-9 grid gap-8 border-t border-line pt-8 md:grid-cols-3 md:gap-10">{privacy.map(({icon:Icon,title,text})=><div key={title}><Icon className="mb-5 h-7 w-7 text-bronze" aria-hidden /><h3 className="font-display text-h3 font-semibold">{title}</h3><p className="mt-3 text-small leading-relaxed text-muted">{text}</p></div>)}</div>
      <div className="mt-9 flex items-start gap-3 rounded-panel bg-sage px-5 py-4 text-small text-forest"><ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden /><p>{say('Your documents are encrypted. You choose which files to share with an advocate after your request is accepted.', 'आपके दस्तावेज़ एन्क्रिप्टेड हैं। अनुरोध स्वीकार होने के बाद आप चुनते हैं कि अधिवक्ता से कौन-सी फ़ाइलें साझा करनी हैं।')}</p></div>
    </section>

    <section id="faq" className="border-y border-line bg-raised py-16 lg:py-20"><div className={`${wrap} grid gap-8 lg:grid-cols-[.7fr_1fr] lg:gap-20`}><div><p className="mb-4 text-eyebrow font-semibold uppercase text-bronze">{say('Before you begin', 'शुरू करने से पहले')}</p><h2 className="font-display text-h1 font-semibold">{say('A few things to know.', 'कुछ बातें जान लें।')}</h2><p className="mt-4 max-w-sm text-body text-muted">{say('Clear answers, so you can take your next step with confidence.', 'स्पष्ट उत्तर, ताकि आप भरोसे के साथ अगला कदम उठा सकें।')}</p></div><div className="divide-y divide-line border-y border-line">{faq.map(([question,answer])=><details key={question} className="group py-1"><summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-5 rounded-control py-4 text-body font-medium text-ink [&::-webkit-details-marker]:hidden">{question}<ChevronDown className="h-5 w-5 shrink-0 text-bronze transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden /></summary><p className="pb-5 pr-5 text-small leading-relaxed text-muted">{answer}</p></details>)}</div></div></section>

    <section className={`${wrap} py-16 text-center lg:py-24`}><Landmark className="mx-auto mb-6 h-8 w-8 text-bronze" aria-hidden /><h2 className="mx-auto max-w-3xl font-display text-h1 font-semibold">{say('You don’t need to know the law to take the first step.', 'पहला कदम उठाने के लिए क़ानून जानना ज़रूरी नहीं।')}</h2><p className="mx-auto mt-5 max-w-xl text-lead text-muted">{say('Start with what happened. We’ll help you understand what could come next.', 'जो हुआ, उससे शुरुआत करें। आगे क्या हो सकता है, हम समझने में मदद करेंगे।')}</p><Link href="/ask" className={buttonClass({className:'mt-7'})}>{say('Ask a legal question', 'कानूनी प्रश्न पूछें')}<ArrowRight className="h-4 w-4" aria-hidden /></Link><p className="mt-4 text-caption text-muted">{say('General information, not legal advice.', 'सामान्य जानकारी, कानूनी सलाह नहीं।')}</p></section>
  </>;
}
