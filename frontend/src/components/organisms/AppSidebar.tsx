'use client';

import { Icon } from '@/components/atoms/Icon';
import { SidebarNavGroup } from '@/components/molecules/SidebarNavGroup';
import { SidebarNavItem } from '@/components/molecules/SidebarNavItem';
import { NAV_GROUPS, TABS, type TabDefinition } from '@/lib/constants';

export interface AppSidebarProps {
  activeHref: string;
  collapsed: boolean;
  mobileOpen: boolean;
  userName?: string;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
}

function isTabActive(tab: TabDefinition, activeHref: string): boolean {
  if (tab.href === '/reports') {
    return (
      activeHref === '/reports' ||
      (activeHref.startsWith('/reports/') && activeHref !== '/reports/new')
    );
  }
  return activeHref === tab.href || activeHref.startsWith(`${tab.href}/`);
}

export function AppSidebar({
  activeHref,
  collapsed,
  mobileOpen,
  userName,
  onToggleCollapse,
  onCloseMobile,
}: AppSidebarProps) {
  const sidebarClasses = [
    'sidebar',
    collapsed ? 'is-collapsed' : null,
    mobileOpen ? 'is-mobile-open' : null,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <aside id="app-sidebar" className={sidebarClasses} aria-label="Menu lateral">
      <div className="sidebar-head">
        <div className="sidebar-brand">
          <span className="brand-icon" aria-hidden="true">
            <Icon name="brand" />
          </span>
          <div className="brand-text">
            <strong className="sidebar-brand-title">Eletrobomba</strong>
            <span className="sidebar-brand-sub">Relatórios de rebobinamento</span>
          </div>
        </div>

        <button
          type="button"
          id="sidebar-collapse-toggle"
          className="sidebar-icon-btn sidebar-collapse-btn"
          aria-label={collapsed ? 'Expandir menu lateral' : 'Recolher menu lateral'}
          aria-pressed={collapsed}
          title={collapsed ? 'Expandir menu' : 'Recolher menu'}
          onClick={onToggleCollapse}
        >
          <Icon name={collapsed ? 'sidebar-expand' : 'sidebar-collapse'} />
        </button>

        <button
          type="button"
          id="sidebar-close-btn"
          className="sidebar-icon-btn sidebar-close-btn"
          aria-label="Fechar menu de navegação"
          onClick={onCloseMobile}
        >
          <Icon name="close" />
        </button>
      </div>

      <nav
        id="main-nav-list"
        className="sidebar-nav"
        aria-label="Navegação principal"
      >
        {NAV_GROUPS.map((group) => {
          const groupTabs = TABS.filter((tab) => tab.group === group.key);
          return (
            <SidebarNavGroup
              key={group.key}
              label={group.label}
              collapsed={collapsed}
            >
              {groupTabs.map((tab) => (
                <SidebarNavItem
                  key={tab.key}
                  href={tab.href}
                  label={tab.label}
                  icon={tab.icon}
                  isActive={isTabActive(tab, activeHref)}
                  collapsed={collapsed}
                  badge={null}
                  onNavigate={onCloseMobile}
                />
              ))}
            </SidebarNavGroup>
          );
        })}
      </nav>

      {userName ? (
        <div className="sidebar-mobile-footer">
          <span className="sidebar-user-label">{userName}</span>
        </div>
      ) : null}
    </aside>
  );
}
