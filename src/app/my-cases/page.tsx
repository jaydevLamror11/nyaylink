import { redirect } from 'next/navigation';

/** The client area lives at /account; this is the old name for its "My cases" section. */
export default function MyCasesPage() {
  redirect('/account');
}
