import React, { useState } from 'react';
import type { Student, Termin, Drive, Document, School, NavSection } from '../types';

interface Props {
  student: Student;
  school: School;
  terminy: Termin[];
  drives: Drive[];
  documents?: Document[];
  onAddTermin?: () => void;
  onNavigate: (section: NavSection) => void;
}

const POLISH_MONTHS_SHORT = [
  'sty', 'lut', 'mar', 'kwi', 'maj', 'cze',
  'lip', 'sie', 'wrz', 'paź', 'lis', 'gru',
];

const MONTH_NAMES = [
  'Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec',
  'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień',
];

function formatDateShort(dateStr: string, time?: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return `${d} ${POLISH_MONTHS_SHORT[m - 1]} ${y}${time ? ` · ${time}` : ''}`;
}

interface WeekDay {
  dayName: string;
  dayNumber: number;
  dateStr: string;
  isToday: boolean;
  hasRide: boolean;
  rideInfo?: string;
}

function getCurrentWeekDays(today: Date, terminy: Termin[]): WeekDay[] {
  const currentDay = today.getDay();
  const mondayOffset = currentDay === 0 ? -6 : 1 - currentDay;
  const daysShort = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'Sb', 'Nd'];
  const weekDays: WeekDay[] = [];

  for (let i = 0; i < 7; i++) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + mondayOffset + i);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const dayNum = String(d.getDate()).padStart(2, '0');
    const dateStr = `${y}-${m}-${dayNum}`;

    const rideTermin = terminy.find((t) => t.date === dateStr);
    const isToday =
      d.getDate() === today.getDate() &&
      d.getMonth() === today.getMonth() &&
      d.getFullYear() === today.getFullYear();

    weekDays.push({
      dayName: daysShort[i],
      dayNumber: d.getDate(),
      dateStr,
      isToday,
      hasRide: Boolean(rideTermin),
      rideInfo: rideTermin ? rideTermin.time : undefined,
    });
  }

  return weekDays;
}

const SectionStart: React.FC<Props> = ({
  student,
  school,
  terminy,
  drives,
  documents = [],
  onAddTermin,
  onNavigate,
}) => {
  const [today] = useState(() => new Date());
  const weekDays = getCurrentWeekDays(today, terminy);

  const sortedUpcoming = [...terminy].sort((a, b) => a.date.localeCompare(b.date));
  const upcomingList = sortedUpcoming.slice(0, 4);
  const nextTermin = sortedUpcoming[0];

  const completedDrives = drives.filter((d) => d.status === 'completed');
  const hoursCompleted = completedDrives.reduce((sum, d) => sum + d.duration / 60, 0);
  const hoursTotal = student.hoursTotal || 30;
  const hoursLeft = Math.max(0, hoursTotal - hoursCompleted);
  const progressPercent = hoursTotal > 0 ? Math.min(100, Math.round((hoursCompleted / hoursTotal) * 100)) : 0;

  const verifiedDocsCount = documents.filter((d) => d.status === 'verified').length;
  const totalDocsCount = documents.length;
  const allDocsVerified = totalDocsCount > 0 && verifiedDocsCount === totalDocsCount;

  return (
    <section id="section-start" className="student-section-stack">
      {/* KPI Stat Strip — w stylu Panelu Właściciela/Instruktora */}
      <div className="owner-stat-grid">
        <button type="button" className="owner-stat-card owner-stat-action" onClick={() => onNavigate('jazdy')}>
          <span className="owner-stat-icon blue">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
          </span>
          <span className="owner-stat-copy">
            <small>Ukończone jazdy</small>
            <strong>{hoursCompleted} / {hoursTotal} h <em>praktyki</em></strong>
          </span>
          <span className="owner-stat-arrow">›</span>
        </button>

        <div className="owner-stat-card">
          <span className="owner-stat-icon cyan">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </span>
          <span className="owner-stat-copy">
            <small>Postęp kursu</small>
            <strong>{progressPercent}% <em>zostało {hoursLeft} h</em></strong>
          </span>
        </div>

        <button type="button" className="owner-stat-card owner-stat-action" onClick={() => onNavigate('jazdy')}>
          <span className="owner-stat-icon violet">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="17" rx="2" />
              <path d="M16 2v4M8 2v4M3 10h18" />
            </svg>
          </span>
          <span className="owner-stat-copy">
            <small>Następna jazda</small>
            <strong>
              {nextTermin ? formatDateShort(nextTermin.date, nextTermin.time) : 'Brak zaplanowanych'}
            </strong>
          </span>
          <span className="owner-stat-arrow">›</span>
        </button>

        <button type="button" className="owner-stat-card owner-stat-action" onClick={() => onNavigate('dokumenty')}>
          <span className="owner-stat-icon orange">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
          </span>
          <span className="owner-stat-copy">
            <small>Dokumenty</small>
            <strong>{verifiedDocsCount} / {totalDocsCount || 0} <em>zweryfikowane</em></strong>
          </span>
          <span className="owner-stat-arrow">›</span>
        </button>
      </div>

      {/* Główny układ 2-kolumnowy */}
      <div className="student-start-grid">
        {/* Lewa kolumna: Ten tydzień + Nadchodzące jazdy + Ścieżka do egzaminu */}
        <div className="student-start-col">
          <section className="owner-card">
            <div className="owner-card-heading">
              <div className="owner-heading-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="4" width="18" height="17" rx="2" />
                  <path d="M16 2v4M8 2v4M3 10h18" />
                </svg>
              </div>
              <div>
                <h2>Plan na ten tydzień · {MONTH_NAMES[today.getMonth()]} {today.getFullYear()}</h2>
                <p>Aktualny tydzień oraz najbliższe jazdy ustalone z instruktorem.</p>
              </div>
              <button type="button" className="owner-secondary-button" onClick={() => onNavigate('jazdy')}>
                Wszystkie jazdy
              </button>
            </div>

            <div className="week-cal-days">
              {weekDays.map((w) => (
                <button
                  type="button"
                  key={w.dateStr}
                  onClick={() => onNavigate('jazdy')}
                  className={[
                    'week-cal-col',
                    w.isToday ? 'week-col-today' : '',
                    w.hasRide ? 'week-col-ride' : '',
                  ].filter(Boolean).join(' ')}
                  title={w.hasRide ? `Jazda: ${w.rideInfo || ''}` : w.dateStr}
                >
                  <span className="week-col-name">{w.dayName}</span>
                  <span className="week-col-num">{w.dayNumber}</span>
                  <div className="week-col-badge-slot">
                    {w.isToday && <span className="week-badge-today">Dziś</span>}
                    {w.hasRide && !w.isToday && (
                      <span className="week-badge-ride">{w.rideInfo || 'Jazda'}</span>
                    )}
                  </div>
                </button>
              ))}
            </div>

            <div className="week-cal-footer-info" style={{ marginTop: 12 }}>
              <div className="week-cal-legend">
                <span className="cal-dot-today" /><span>Dzisiaj</span>
                <span className="cal-dot-ride" /><span>Zaplanowana jazda</span>
              </div>
              <span className="week-cal-hint">Terminy ustala Twój instruktor</span>
            </div>

            <div className="student-subsection-divider" />

            <div className="student-upcoming-header">
              <span>Nadchodzące terminy</span>
              <b>{terminy.length}</b>
            </div>

            {upcomingList.length === 0 ? (
              <div className="student-empty-inline">
                Brak zaplanowanych jazd. Nowe terminy pojawią się tutaj po ustaleniu ich przez instruktora.
              </div>
            ) : (
              <div className="student-upcoming-list">
                {upcomingList.map((t) => (
                  <div key={t.id} className="student-upcoming-row">
                    <div className="owner-ride-date">
                      <strong>{Number(t.date.split('-')[2])}</strong>
                      <span>{POLISH_MONTHS_SHORT[Number(t.date.split('-')[1]) - 1]}</span>
                    </div>
                    <div className="student-upcoming-info">
                      <strong>{t.title}</strong>
                      <small>{formatDateShort(t.date)}</small>
                    </div>
                    {t.time && <span className="owner-shift-time">{t.time}</span>}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="owner-card">
            <div className="owner-card-heading">
              <div className="owner-heading-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                  <path d="M6 12v5c3 3 9 3 12 0v-5" />
                </svg>
              </div>
              <div>
                <h2>Przygotowanie do egzaminu</h2>
                <p>Śledź postęp wymaganych etapów przed egzaminem państwowym.</p>
              </div>
              {onAddTermin && (
                <button type="button" className="owner-secondary-button" onClick={onAddTermin}>
                  + Dodaj termin
                </button>
              )}
            </div>

            <div className="egzamin-info-card">
              <div className="student-exam-progress-top">
                <span className="egzamin-info-title">Godziny praktyczne ({hoursCompleted} z {hoursTotal} godz.)</span>
                <span className="egzamin-badge-clean">{progressPercent}%</span>
              </div>
              <span className="egzamin-info-desc">
                {hoursLeft > 0
                  ? `Do ukończenia wymaganego minimum pozostało ${hoursLeft} godz. jazdy.`
                  : 'Wymagane godziny praktyczne zostały zrealizowane!'}
              </span>
              <div className="mini-bar-track" style={{ marginTop: 8, marginBottom: 0 }}>
                <div className="mini-bar-fill" style={{ width: `${progressPercent}%` }} />
              </div>
            </div>

            <div className="student-milestones">
              <div className="egzamin-action-item">
                <span className="egzamin-item-label">1. Dokumenty kursanta i badania</span>
                <span className={`owner-status-pill ${allDocsVerified ? 'owner-status-active' : 'owner-status-pending'}`}>
                  <span />
                  {allDocsVerified ? 'Komplet dokumentów' : `${verifiedDocsCount}/${totalDocsCount} gotowe`}
                </span>
              </div>
              <div className="egzamin-action-item">
                <span className="egzamin-item-label">2. Egzamin wewnętrzny teoretyczny</span>
                <span className="owner-status-pill owner-status-pending">
                  <span />
                  Do zaliczenia
                </span>
              </div>
              <div className="egzamin-action-item">
                <span className="egzamin-item-label">3. Egzamin wewnętrzny praktyczny</span>
                <span className={`owner-status-pill ${hoursLeft === 0 ? 'owner-status-done' : ''}`} style={hoursLeft > 0 ? { background: 'var(--gray-100)', color: 'var(--gray-600)' } : undefined}>
                  <span />
                  {hoursLeft === 0 ? 'Gotowy do podejścia' : `Wymaga ${hoursTotal}h jazd`}
                </span>
              </div>
            </div>
          </section>
        </div>

        {/* Prawa kolumna: Moja szkoła + Przydatne przypomnienia */}
        <div className="student-start-col">
          <section className="owner-card">
            <div className="owner-card-heading">
              <div className="owner-heading-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 21h18" />
                  <path d="M5 21V7l8-4v18" />
                  <path d="M19 21V11l-6-4" />
                </svg>
              </div>
              <div>
                <h2>Twoja szkoła jazdy</h2>
                <p>Kontakt do biura oraz informacje o pojeździe szkoleniowym.</p>
              </div>
            </div>

            <div className="student-school-compact-head">
              <div className="student-school-monogram">DP</div>
              <div>
                <div className="school-brand-title">{school.name}</div>
                <div className="school-brand-sub">Ośrodek Szkolenia Kierowców · Kat. {student.category}</div>
              </div>
            </div>

            <div className="owner-school-details" style={{ marginTop: 12 }}>
              <div className="owner-detail-row">
                <span>Adres</span>
                <strong>{school.address}, {school.city}</strong>
              </div>
              <div className="owner-detail-row">
                <span>Telefon</span>
                <strong>{school.phone}</strong>
              </div>
              <div className="owner-detail-row">
                <span>Biuro czynne</span>
                <strong>{school.openHours}</strong>
              </div>
              <div className="owner-detail-row">
                <span>Pojazd</span>
                <strong>{school.carModel || 'Toyota Yaris'}</strong>
              </div>
            </div>

            <button
              type="button"
              className="owner-secondary-button student-card-cta"
              onClick={() => onNavigate('szkola')}
            >
              Szczegóły szkoły i instruktorzy →
            </button>
          </section>

          <section className="owner-card">
            <div className="owner-card-heading">
              <div className="owner-heading-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="16" x2="12" y2="12" />
                  <line x1="12" y1="8" x2="12.01" y2="8" />
                </svg>
              </div>
              <div>
                <h2>Warto pamiętać</h2>
                <p>Najważniejsze zasady obowiązujące podczas kursu.</p>
              </div>
            </div>

            <ul className="student-tips-list">
              <li>
                <strong>Odwoływanie jazd:</strong>
                <span>Poinformuj instruktora najpóźniej 24 godziny przed lekcją.</span>
              </li>
              <li>
                <strong>Dokument na jazdę:</strong>
                <span>Miej przy sobie ważny dowód osobisty lub paszport.</span>
              </li>
              <li>
                <strong>Minimum praktyczne:</strong>
                <span>Do egzaminu państwowego wymagane jest ukończenie {hoursTotal} godzin jazdy.</span>
              </li>
            </ul>

            <button
              type="button"
              className="owner-secondary-button student-card-cta"
              onClick={() => onNavigate('info')}
            >
              Wszystkie ważne informacje →
            </button>
          </section>
        </div>
      </div>
    </section>
  );
};

export default SectionStart;
