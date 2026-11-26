import { Suspense } from 'react';

import { cookies } from 'next/headers';

import { AdminHeader } from '@/components/admin/admin-header';
import { AppSidebar } from '@/components/admin/app-sidebar';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { requireAdmin } from '@/lib/auth-guard';

export const instant = false;

type AdminShellProps = {
  cookiePromise: ReturnType<typeof cookies>;
  children: React.ReactNode;
};

async function AdminShell({ cookiePromise, children }: AdminShellProps) {
  const [cookieStore, session] = await Promise.all([cookiePromise, requireAdmin()]);
  const defaultOpen = cookieStore.get('sidebar_state')?.value !== 'false';

  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <AppSidebar
        user={{
          name: session.user.name,
          email: session.user.email,
          image: session.user.image,
        }}
      />

      <SidebarInset>
        <AdminHeader />
        <div className="flex flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}

export default function AdminDashboardLayout({ children }: LayoutProps<'/dashboard'>) {
  const cookiePromise = cookies();

  return (
    <Suspense fallback={<div className="bg-background min-h-svh" />}>
      <AdminShell cookiePromise={cookiePromise}>{children}</AdminShell>
    </Suspense>
  );
}
