import React from 'react';
import type { NavSection } from '../types';

interface NavItemDef {
  id: NavSection;
  label: string;
  badge?: number;
  badgeVariant?: 'orange' | 'blue';
  icon: React.ReactNode;
}

interface Props {
  active: NavSection;
  onSelect: (section: NavSection) => void;
  upcomingRidesCount?: number;
  pendingDocsCount?: number;
  hoursCompleted?: number;
  hoursTotal?: number;
  category?: string;
}

const Sidebar: React.FC<Props> = ({
  active,
  onSelect,
  upcomingRidesCount = 0,
  pendingDocsCount = 0,
  hoursCompleted = 0,
  hoursTotal = 30,
  category = 'B',
}) => {
  const mainItems: NavItemDef[] = [
    {
      id: 'start',
      label: 'Pulpit',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1z" />
        </svg>
      ),
    },
    {
      id: 'jazdy',
      label: 'Moje jazdy',
      badge: upcomingRidesCount > 0 ? upcomingRidesCount : undefined,
      badgeVariant: 'blue',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="17" rx="2" />
          <path d="M16 2v4M8 2v4M3 10h18" />
          <path d="M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01" />
        </svg>
      ),
    },
    {
      id: 'dokumenty',
      label: 'Moje dokumenty',
      badge: pendingDocsCount > 0 ? pendingDocsCount : undefined,
      badgeVariant: 'orange',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
        </svg>
      ),
    },
    {
      id: 'szkola',
      label: 'Szkoła jazdy',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 21h18" />
          <path d="M5 21V7l8-4v18" />
          <path d="M19 21V11l-6-4" />
          <path d="M9 9v.01M9 12v.01M9 15v.01M9 18v.01M16 14v.01M16 17v.01" />
        </svg>
      ),
    },
    {
      id: 'info',
      label: 'Ważne informacje',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="16" x2="12" y2="12" />
          <line x1="12" y1="8" x2="12.01" y2="8" />
        </svg>
      ),
    },
  ];

  const accountItem: NavItemDef = {
    id: 'dane',
    label: 'Moje dane',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="8" r="4" />
        <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
      </svg>
    ),
  };

  const progressPct = hoursTotal > 0 ? Math.min(100, Math.round((hoursCompleted / hoursTotal) * 100)) : 0;

  return (
    <aside className="student-sidebar" aria-label="Nawigacja panelu kursanta">
      <div className="student-sidebar-group">
        <span className="student-sidebar-heading">MENU KURSU</span>
        <nav className="student-sidebar-nav">
          {mainItems.map((item) => (
            <button
              key={item.id}
              type="button"
              id={`nav-${item.id}`}
              className={`student-nav-tab${active === item.id ? ' active' : ''}`}
              onClick={() => onSelect(item.id)}
            >
              <span className="student-nav-icon" aria-hidden="true">{item.icon}</span>
              <span className="student-nav-label">{item.label}</span>
              {item.badge !== undefined && (
                <span className={`owner-tab-badge${item.badgeVariant === 'blue' ? ' student-badge-blue' : ''}`}>
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>

      <div className="student-sidebar-group student-sidebar-account">
        <span className="student-sidebar-heading">KONTO</span>
        <nav className="student-sidebar-nav">
          <button
            type="button"
            id={`nav-${accountItem.id}`}
            className={`student-nav-tab${active === accountItem.id ? ' active' : ''}`}
            onClick={() => onSelect(accountItem.id)}
          >
            <span className="student-nav-icon" aria-hidden="true">{accountItem.icon}</span>
            <span className="student-nav-label">{accountItem.label}</span>
          </button>
        </nav>
      </div>

      <div className="student-sidebar-summary">
        <div className="student-sidebar-summary-top">
          <span>Kurs kat. {category}</span>
          <strong>{hoursCompleted}/{hoursTotal} h</strong>
        </div>
        <div className="student-sidebar-track">
          <div className="student-sidebar-fill" style={{ width: `${progressPct}%` }} />
        </div>
        <small>Pozostało {Math.max(0, hoursTotal - hoursCompleted)} godz. praktycznych</small>
      </div>
    </aside>
  );
};

export default Sidebar;
