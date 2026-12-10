import { redirect } from 'next/navigation';

export default function AllowedUsersRedirect() {
  redirect('/super-admin/roles');
}
