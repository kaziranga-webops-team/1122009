import { redirect } from 'next/navigation';

export default function AccessDeniedRedirect() {
  redirect('/login');
}
