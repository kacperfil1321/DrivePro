import React, { useMemo, useState } from 'react';
import type { Drive, Student } from '../types';

interface Props {
  drives: Drive[];
  student?: Student;
}

const MONTH_NAMES = [
  'Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec',
  'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień',
];
const POLISH_MONTHS_SHORT = [
  'sty', 'lut', 'mar', 'kwi', 'maj', 'cze',
  'lip', 'sie', 'wrz', 'paź', 'lis', 'gru',
];
const DAY_NAMES = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'Sb', 'Nd'];

function toDateKey(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function buildCalendarCells(year: number, month: number): (number | null)[] {
  const firstDay = new Date(year, month, 1).getDay();
  const offset = firstDay === 0 ? 6 : firstDay - 1;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [];
  for (let i = 0; i < offset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  return cells;
}

function formatDriveDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return `${d} ${POLISH_MONTHS_SHORT[m - 1]} ${y}`;
}

function getDrivesForMonth(drives: Drive[], year: number, month: number): Map<number, Drive[]> {
  const map = new Map<number, Drive[]>();
  drives.forEach((d) => {
    const [dy, dm, dd] = d.date.split('-').map(Number);
    if (dy === year && dm - 1 === month) {
      if (!map.has(dd)) map.set(dd, []);
      map.get(dd)!.push(d);
    }
  });
  return map;
}

const SectionJazdy: React.FC<Props> = ({ drives, student }) => {
  const [today] = useState(() => new Date());
  const [calYear, setCalYear] = useState(today.getFullYear());
  const [calMonth, setCalMonth] = useState(today.getMonth());
  const [selectedDayKey, setSelectedDayKey] = useState<string>(
    toDateKey(today.getFullYear(), today.getMonth(), today.getDate()),
  );

  const handlePrev = () => {
    if (calMonth === 0) {
      setCalYear((y) => y - 1);
      setCalMonth(11);
    } else {
      setCalMonth((m) => m - 1);
    }
  };
  const handleNext = () => {
    if (calMonth === 11) {
      setCalYear((y) => y + 1);
      setCalMonth(0);
    } else {
      setCalMonth((m) => m + 1);
    }
  };

  const cells = buildCalendarCells(calYear, calMonth);
  const driveMap = getDrivesForMonth(drives, calYear, calMonth);

  const completedDrives = drives
    .filter((d) => d.status === 'completed')
    .sort((a, b) => b.date.localeCompare(a.date));
  const upcomingDrives = drives
    .filter((d) => d.status === 'upcoming')
    .sort((a, b) => a.date.localeCompare(b.date));

  const completedHours = completedDrives.reduce((acc, d) => acc + d.duration / 60, 0);
  const totalHours = student?.hoursTotal || 30;
  const remainingHours = Math.max(0, totalHours - completedHours);
  const progressPct = totalHours > 0 ? Math.min(100, Math.round((completedHours / totalHours) * 100)) : 0;

  const selectedDayDrives = useMemo(
    () => drives.filter((d) => d.date === selectedDayKey),
    [drives, selectedDayKey],
  );

  return (
    <section id="section-jazdy" className="student-section-stack">
      {/* KPI licznik godzin w spójnym stylu owner-stat-grid */}
      <div className="owner-stat-grid">
        <div className="owner-stat-card">
          <span className="owner-stat-icon blue">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
          </span>
          <span className="owner-stat-copy">
            <small>Odbyte godziny</small>
            <strong>{completedHours} h <em>z {totalHours} h</em></strong>
          </span>
        </div>

        <div className="owner-stat-card">
          <span className="owner-stat-icon cyan">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </span>
          <span className="owner-stat-copy">
            <small>Odbyte spotkania</small>
            <strong>{completedDrives.length} <em>lekcji</em></strong>
          </span>
        </div>

        <div className="owner-stat-card">
          <span className="owner-stat-icon orange">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </span>
          <span className="owner-stat-copy">
            <small>Pozostało do wyjeżdżenia</small>
            <strong>{remainingHours} h <em>do minimum</em></strong>
          </span>
        </div>

        <div className="owner-stat-card">
          <span className="owner-stat-icon violet">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
            </svg>
          </span>
          <span className="owner-stat-copy" style={{ flex: 1 }}>
            <small>Postęp kursu ({progressPct}%)</small>
            <div className="owner-progress-track" style={{ width: '100%', marginTop: 4 }}>
              <span style={{ width: `${progressPct}%` }} />
            </div>
          </span>
        </div>
      </div>

      {/* Kalendarz i listy jazd */}
      <div className="owner-calendar-layout student-jazdy-layout">
        {/* ─── Kalendarz interaktywny ─────────────────────────────────── */}
        <section className="owner-card">
          <div className="owner-calendar-toolbar">
            <div>
              <h2>Kalendarz jazd</h2>
              <p>Kliknij dzień w kalendarzu, aby sprawdzić zaplanowane lub odbyte jazdy.</p>
            </div>
            <div className="owner-month-controls">
              <button type="button" aria-label="Poprzedni miesiąc" onClick={handlePrev}>‹</button>
              <strong>{MONTH_NAMES[calMonth]} {calYear}</strong>
              <button type="button" aria-label="Następny miesiąc" onClick={handleNext}>›</button>
            </div>
          </div>

          <div className="cal-day-names">
            {DAY_NAMES.map((d) => <div key={d} className="cal-day-name">{d}</div>)}
          </div>

          <div className="cal-days">
            {cells.map((day, idx) => {
              if (day === null) return <div key={`e-${idx}`} className="cal-day cal-empty" />;
              const dateKey = toDateKey(calYear, calMonth, day);
              const isToday =
                today.getFullYear() === calYear &&
                today.getMonth() === calMonth &&
                today.getDate() === day;
              const isSelected = dateKey === selectedDayKey;
              const dayDrives = driveMap.get(day) ?? [];
              const hasCompleted = dayDrives.some((d) => d.status === 'completed');
              const hasUpcoming = dayDrives.some((d) => d.status === 'upcoming');

              return (
                <button
                  type="button"
                  key={day}
                  onClick={() => setSelectedDayKey(dateKey)}
                  className={[
                    'cal-day',
                    'student-cal-day-btn',
                    isToday ? 'cal-today' : '',
                    isSelected ? 'student-cal-selected' : '',
                    hasCompleted && !isToday ? 'cal-has-ride' : '',
                    hasUpcoming && !isToday ? 'cal-has-upcoming' : '',
                  ].filter(Boolean).join(' ')}
                  title={dayDrives.length ? `${dayDrives.length} jazd w tym dniu` : dateKey}
                >
                  {day}
                </button>
              );
            })}
          </div>

          <div className="cal-legend">
            <span className="legend-dot dot-upcoming" /><span>Planowana</span>
            <span className="legend-dot dot-blue" /><span>Jazda odbyta</span>
          </div>

          {/* Szczegóły wybranego dnia */}
          <div className="student-selected-day-box">
            <span className="owner-day-eyebrow">WYBRANY DZIEŃ</span>
            <h4>
              {new Date(`${selectedDayKey}T12:00:00`).toLocaleDateString('pl-PL', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              })}
            </h4>
            {selectedDayDrives.length === 0 ? (
              <p className="student-empty-inline" style={{ marginTop: 8 }}>
                Brak jazd zaplanowanych na ten dzień.
              </p>
            ) : (
              <div className="student-selected-day-list">
                {selectedDayDrives.map((d) => (
                  <div key={d.id} className="student-selected-day-item">
                    <div>
                      <span className="owner-shift-time">{d.timeRange}</span>
                      <span className="student-selected-day-ins">{d.instructor}</span>
                    </div>
                    <span className={`owner-status-pill ${d.status === 'upcoming' ? 'owner-status-pending' : 'owner-status-active'}`}>
                      <span />
                      {d.status === 'upcoming' ? 'Zaplanowana' : 'Odbyta'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ─── Listy jazd ────────────────────────────────────────────── */}
        <div className="jazdy-lists">
          {/* Nadchodzące */}
          <section className="owner-card">
            <div className="owner-card-heading" style={{ marginBottom: 14 }}>
              <div className="owner-heading-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="4" width="18" height="17" rx="2" />
                  <path d="M16 2v4M8 2v4M3 10h18" />
                </svg>
              </div>
              <div>
                <h2>Nadchodzące jazdy</h2>
                <p>Wszystkie przyszłe lekcje przypisane do Twojego grafiku.</p>
              </div>
              <span className="owner-tab-badge" style={{ marginLeft: 'auto' }}>{upcomingDrives.length}</span>
            </div>

            {upcomingDrives.length === 0 ? (
              <div className="student-empty-inline">
                Nie masz obecnie zaplanowanych jazd. Terminy są ustalane bezpośrednio z instruktorem.
              </div>
            ) : (
              <div className="jazdy-drive-list">
                {upcomingDrives.map((d) => (
                  <div key={d.id} className="jazdy-drive-row jazdy-row-upcoming">
                    <div className="jazdy-drive-dot dot-upcoming-sm" />
                    <div className="jazdy-drive-info">
                      <span className="jazdy-drive-date">{formatDriveDate(d.date)}</span>
                      <span className="jazdy-drive-time-badge">{d.timeRange}</span>
                    </div>
                    <div className="jazdy-drive-instructor">{d.instructor}</div>
                    <span className="owner-status-pill owner-status-pending"><span />Planowana</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Historia */}
          <section className="owner-card">
            <div className="owner-card-heading" style={{ marginBottom: 14 }}>
              <div className="owner-heading-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
              </div>
              <div>
                <h2>Historia odbytych jazd</h2>
                <p>Zrealizowane godziny praktyczne wliczane do wymaganego minimum.</p>
              </div>
              <span className="owner-tab-badge student-badge-blue" style={{ marginLeft: 'auto' }}>
                {completedDrives.length}
              </span>
            </div>

            {completedDrives.length === 0 ? (
              <div className="student-empty-inline">
                Historia jazd jest jeszcze pusta — pojawią się tutaj po zakończeniu pierwszej lekcji.
              </div>
            ) : (
              <div className="jazdy-drive-list">
                {completedDrives.map((d) => (
                  <div key={d.id} className="jazdy-drive-row">
                    <div className="jazdy-drive-dot dot-completed-sm" />
                    <div className="jazdy-drive-info">
                      <span className="jazdy-drive-date">{formatDriveDate(d.date)}</span>
                      <span className="jazdy-drive-time-badge jazdy-time-gray">{d.timeRange}</span>
                    </div>
                    <div className="jazdy-drive-instructor">{d.instructor}</div>
                    <span className="owner-status-pill owner-status-active"><span />Zakończona</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </section>
  );
};

export default SectionJazdy;
