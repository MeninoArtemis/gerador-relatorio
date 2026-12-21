'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { AppShellTemplate } from '@/components/templates/AppShellTemplate';
import { useSession, useLogout } from '@/features/auth/use-auth';
import { TABS } from '@/lib/constants';
import { setUnauthorizedHandler } from '@/lib/api-client';

function resolveTabLabel(pathname: string): string {
  if (pathname === '/reports/new') return 'Novo relatório';
  if (pathname.startsWith('/reports/')) return 'Editar relatório';
  const matched = TABS.find(
    (tab) => pathname === tab.href || pathname.startsWith(`${tab.href}/`),
  );
  return matched?.label ?? 'Eletrobomba';
}

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const sessionQuery = useSession();
  const logoutMutation = useLogout();

  useEffect(() => {
    setUnauthorizedHandler(() => {
      router.replace('/login?reason=expired');
    });
    return () => setUnauthorizedHandler(null);
  }, [router]);

  useEffect(() => {
    if (sessionQuery.isError) {
      router.replace('/login');
    }
  }, [sessionQuery.isError, router]);

  if (sessionQuery.isLoading || !sessionQuery.data) {
    return (
      <div className="auth-root">
        <div className="card" style={{ padding: '18px 22px' }}>
          Carregando sessão...
        </div>
      </div>
    );
  }

  const handleLogout = () => {
    logoutMutation.mutate(undefined, {
      onSuccess: () => {
        router.replace('/login');
        router.refresh();
      },
    });
  };

  return (
    <AppShellTemplate
      activeHref={pathname}
      activeTabLabel={resolveTabLabel(pathname)}
      userName={sessionQuery.data.user.name}
      onLogout={handleLogout}
      isLoggingOut={logoutMutation.isPending}
    >
      {children}
    </AppShellTemplate>
  );
}
