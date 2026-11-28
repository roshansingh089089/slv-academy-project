import { notFound, redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/auth/require-admin';
import { CrmPortal } from './crm-portal';

export const dynamic = 'force-dynamic';
export default async function AdminDashboard() {
  const context = await requireAdmin();
  if (!context.allowed) {
    if (context.reason === 'unauthenticated') redirect('/admin/login');
    notFound();
  }
  return <CrmPortal email={context.email}/>;
}
