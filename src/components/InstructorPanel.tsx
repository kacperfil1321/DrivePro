import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  type Instructor,
  type RideReservation,
  type DispositionStatus,
  type InstructorDisposition,
  type StudentProfile,
  isRideTimeAvailable,
  bookRideInDatabase,
  updateRideInDatabase,
  deleteRideInDatabase,
  fetchStudents,
  fetchBookedRides,
  fetchDispositionsForMonth,
  saveDispositionsForMonth,
  fetchOfficialSchedule,
  formatRideTimeRange,
  parseRideTimestamp,
  getRideDurationMinutes,
} from '../lib/bookingService';
import Modal from './Modal';
import NotificationCenter from './NotificationCenter';

interface Props {
  instructor: Instructor;
  onLogout: () => void;
  onNotify?: (msg: string, type?: 'success' | 'info' | 'error') => void;
}

interface StudentPickerProps {
  id: string;
  students: StudentProfile[];
  selectedId: string;
  loading: boolean;
  onChange: (studentId: string) => void;
}

const StudentPicker: React.FC<StudentPickerProps> = ({
  id,
  students,
  selectedId,
  loading,
  onChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);
  const selectedStudent = students.find((student) => String(student.id) === selectedId);
  const filteredStudents = students.filter((student) =>
    `${student.imie} ${student.nazwisko} ${student.email || ''} ${student.telefon || ''}`
      .toLocaleLowerCase('pl')
      .includes(search.toLocaleLowerCase('pl')),
  );

  useEffect(() => {
    if (!isOpen) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [isOpen]);

  const closeAndSelect = (studentId: string) => {
    onChange(studentId);
    setIsOpen(false);
    setSearch('');
  };

  return (
    <div className={`instructor-student-picker${isOpen ? ' open' : ''}`} ref={rootRef}>
      <button
        id={id}
        type="button"
        className="instructor-student-picker-trigger"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={`${id}-options`}
        disabled={loading || students.length === 0}
        onClick={() => setIsOpen((open) => !open)}
      >
        <span className="instructor-student-picker-avatar" aria-hidden="true">
          {selectedStudent
            ? `${selectedStudent.imie[0] || ''}${selectedStudent.nazwisko[0] || ''}`.toUpperCase()
            : 'K'}
        </span>
        <span className="instructor-student-picker-copy">
          <strong>
            {loading
              ? 'Wczytywanie kursantów...'
              : selectedStudent
                ? `${selectedStudent.imie} ${selectedStudent.nazwisko}`
                : 'Wybierz kursanta'}
          </strong>
          <small>
            {selectedStudent
              ? [selectedStudent.kategoria && `Kategoria ${selectedStudent.kategoria}`, selectedStudent.telefon]
                .filter(Boolean)
                .join(' · ') || 'Kursant przypisany do Ciebie'
              : students.length === 0 && !loading
                ? 'Brak przypisanych kursantów'
                : 'Kliknij, aby rozwinąć listę'}
          </small>
        </span>
        <span className="instructor-student-picker-chevron" aria-hidden="true" />
      </button>
      {isOpen && (
        <div className="instructor-student-picker-menu">
          <label className="instructor-student-picker-search">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m16 16 4 4" />
            </svg>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Szukaj kursanta..."
              aria-label="Szukaj kursanta"
            />
          </label>
          <div
            id={`${id}-options`}
            className="instructor-student-picker-options"
            role="listbox"
            aria-label="Lista przypisanych kursantów"
          >
            {filteredStudents.length > 0 ? filteredStudents.map((student) => {
              const value = String(student.id);
              const isSelected = value === selectedId;
              return (
                <button
                  type="button"
                  className={`instructor-student-picker-option${isSelected ? ' selected' : ''}`}
                  key={student.id}
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => closeAndSelect(value)}
                >
                  <span className="instructor-student-picker-avatar" aria-hidden="true">
                    {`${student.imie[0] || ''}${student.nazwisko[0] || ''}`.toUpperCase()}
                  </span>
                  <span className="instructor-student-picker-copy">
                    <strong>{student.imie} {student.nazwisko}</strong>
                    <small>{student.email || student.telefon || 'Kursant przypisany do Ciebie'}</small>
                  </span>
                  {isSelected && <span className="instructor-student-picker-check" aria-hidden="true">✓</span>}
                </button>
              );
            }) : (
              <p className="instructor-student-picker-empty">
                {students.length === 0 ? 'Brak przypisanych kursantów.' : 'Nie znaleziono kursanta.'}
              </p>
            )}
          </div>
          <div className="instructor-student-picker-footer">
            {filteredStudents.length} {filteredStudents.length === 1 ? 'kursant' : 'kursantów'}
          </div>
        </div>
      )}
    </div>
  );
};

interface TimePickerProps {
  id: string;
  value: string;
  options: string[];
  placeholder: string;
  disabled?: boolean;
  onChange: (time: string) => void;
}

const TimePicker: React.FC<TimePickerProps> = ({
  id,
  value,
  options,
  placeholder,
  disabled = false,
  onChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [isOpen]);

  const selectTime = (time: string) => {
    onChange(time);
    setIsOpen(false);
  };

  return (
    <div className={`instructor-time-picker${isOpen ? ' open' : ''}`} ref={rootRef}>
      <button
        id={id}
        type="button"
        className="instructor-time-picker-trigger"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={`${id}-options`}
        disabled={disabled}
        onClick={() => setIsOpen((open) => !open)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
        <span className={value ? 'has-value' : ''}>{value || placeholder}</span>
        <span className="instructor-time-picker-chevron" aria-hidden="true" />
      </button>
      {isOpen && (
        <div className="instructor-time-picker-menu">
          <div className="instructor-time-picker-menu-heading">
            <strong>Wybierz godzinę</strong>
            <span>{options.length} opcji</span>
          </div>
          <div
            id={`${id}-options`}
            className="instructor-time-picker-options"
            role="listbox"
            aria-label="Dostępne godziny"
          >
            {options.length > 0 ? options.map((time) => (
              <button
                type="button"
                className={`instructor-time-picker-option${time === value ? ' selected' : ''}`}
                key={time}
                role="option"
                aria-selected={time === value}
                onClick={() => selectTime(time)}
              >
                {time}
                {time === value && <span aria-hidden="true">✓</span>}
              </button>
            )) : (
              <p className="instructor-time-picker-empty">Brak dostępnych godzin.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const MONTH_NAMES_PL = [
  'Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec',
  'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień'
];

const WEEKDAY_NAMES = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'Sb', 'Nd'];
const STANDARD_TIME_OPTIONS = Array.from({ length: 96 }, (_, index) => {
  const minutes = index * 15;
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
});

function toDateKey(year: number, month: number, day: number): string {
  const m = String(month).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

function getTimeOptions(
  start: string,
  end: string,
  includeEnd = true,
  includeStart = true,
  preserveTimes: string[] = [],
): string[] {
  const [startHour, startMinute] = start.split(':').map(Number);
  const [endHour, endMinute] = end.split(':').map(Number);
  const startValue = startHour * 60 + startMinute;
  const endValue = endHour * 60 + endMinute;
  if (!Number.isFinite(startValue) || !Number.isFinite(endValue) || endValue < startValue) return [];

  const minutesOptions = new Set<number>();
  if (includeStart) minutesOptions.add(startValue);
  let firstStep = Math.ceil(startValue / 15) * 15;
  if (!includeStart && firstStep === startValue) firstStep += 15;
  for (let minutes = firstStep; minutes < endValue; minutes += 15) {
    minutesOptions.add(minutes);
  }
  if (includeEnd) minutesOptions.add(endValue);
  preserveTimes.forEach((time) => {
    const [hour, minute] = time.split(':').map(Number);
    const minutes = hour * 60 + minute;
    if (Number.isFinite(minutes) && minutes >= startValue && minutes <= endValue) {
      minutesOptions.add(minutes);
    }
  });
  return Array.from(minutesOptions)
    .sort((left, right) => left - right)
    .map((minutes) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`);
}

function getAvailableStartTimes(
  date: string,
  instructorId: number,
  schedule: InstructorDisposition,
  rides: RideReservation[],
  officialSchedules: InstructorDisposition[],
  preserveTimes: string[] = [],
): string[] {
  const shiftStart = schedule.godzina_od.slice(0, 5);
  const shiftEnd = schedule.godzina_do.slice(0, 5);
  return getTimeOptions(shiftStart, shiftEnd, false, true, preserveTimes).filter((startTime) =>
    getTimeOptions(startTime, shiftEnd, true, false).some((endTime) =>
      isRideTimeAvailable(date, instructorId, startTime, endTime, rides, officialSchedules),
    ),
  );
}

function getAvailableEndTimes(
  date: string,
  instructorId: number,
  startTime: string,
  schedule: InstructorDisposition,
  rides: RideReservation[],
  officialSchedules: InstructorDisposition[],
  preserveTimes: string[] = [],
): string[] {
  return getTimeOptions(
    startTime,
    schedule.godzina_do.slice(0, 5),
    true,
    false,
    preserveTimes,
  ).filter((endTime) =>
    isRideTimeAvailable(date, instructorId, startTime, endTime, rides, officialSchedules),
  );
}

function getDayTimeOptions(selectedTime: string): string[] {
  if (!selectedTime || STANDARD_TIME_OPTIONS.includes(selectedTime)) return STANDARD_TIME_OPTIONS;
  return [...STANDARD_TIME_OPTIONS, selectedTime].sort();
}

function isValidTimeRange(start: string, end: string): boolean {
  return Boolean(start && end && start < end);
}

function isRideUpcoming(ride: RideReservation, now: Date): boolean {
  const start = new Date(ride.data);
  return !Number.isNaN(start.getTime()) && start > now;
}

export const InstructorPanel: React.FC<Props> = ({ instructor, onLogout, onNotify }) => {
  const [activeTab, setActiveTab] = useState<'dyspozycja' | 'grafik' | 'kursanci'>('grafik');

  useEffect(() => {
    document.title = 'DrivePro · Panel instruktora';
  }, []);

  const today = useMemo(() => new Date(), []);
  const todayDateKey = toDateKey(today.getFullYear(), today.getMonth() + 1, today.getDate());
  const [dispYear, setDispYear] = useState<number>(today.getFullYear());
  const [dispMonth, setDispMonth] = useState<number>(today.getMonth() + 1); // 1-12
  const [shiftsMap, setShiftsMap] = useState<Map<string, { start: string; end: string; status: DispositionStatus }>>(new Map());

  const [isLoadingDisp, setIsLoadingDisp] = useState<boolean>(false);
  const [isSavingDisp, setIsSavingDisp] = useState<boolean>(false);

  const [quickStart, setQuickStart] = useState('08:00');
  const [quickEnd, setQuickEnd] = useState('16:00');

  // Aktywnie zaznaczony dzień do bezpośredniej edycji godzin
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null);
  const [selectedScheduleDayKey, setSelectedScheduleDayKey] = useState<string | null>(null);

  // Grafik zatwierdzony przez administratora (status = 'zatwierdzona')
  const [officialSchedules, setOfficialSchedules] = useState<InstructorDisposition[]>([]);
  const [isLoadingSchedule, setIsLoadingSchedule] = useState<boolean>(false);
  const isPastMonth = dispYear < today.getFullYear()
    || (dispYear === today.getFullYear() && dispMonth < today.getMonth() + 1);

  // Kalendarz rezerwacji kursantów
  const [rides, setRides] = useState<RideReservation[]>([]);
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [isLoadingStudents, setIsLoadingStudents] = useState(false);
  const [studentSearch, setStudentSearch] = useState('');
  const [studentCategory, setStudentCategory] = useState('all');
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [scheduleDate, setScheduleDate] = useState('');
  const [scheduleStudentId, setScheduleStudentId] = useState('');
  const [scheduleStartTime, setScheduleStartTime] = useState('');
  const [scheduleEndTime, setScheduleEndTime] = useState('');
  const [isSchedulingRide, setIsSchedulingRide] = useState(false);
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [editingRideId, setEditingRideId] = useState<number | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editStudentId, setEditStudentId] = useState('');
  const [editStartTime, setEditStartTime] = useState('');
  const [editEndTime, setEditEndTime] = useState('');
  const [isSavingRideEdit, setIsSavingRideEdit] = useState(false);
  const [rideEditError, setRideEditError] = useState<string | null>(null);
  const [deletingRideId, setDeletingRideId] = useState<number | null>(null);

  // Wczytanie dyspozycji z jednej tabeli dyspozycje_instruktorow
  const loadDisposition = useCallback(async (year: number, month: number) => {
    setIsLoadingDisp(true);
    try {
      const items: InstructorDisposition[] = await fetchDispositionsForMonth(instructor.id, year, month);
      const newMap = new Map<string, { start: string; end: string; status: DispositionStatus }>();
      items.forEach((item) => {
        newMap.set(item.data, {
          start: item.godzina_od.slice(0, 5),
          end: item.godzina_do.slice(0, 5),
          status: item.status,
        });
      });
      setShiftsMap(newMap);

    } catch (err) {
      console.error('Błąd wczytywania dyspozycji:', err);
    } finally {
      setIsLoadingDisp(false);
    }
  }, [instructor.id]);

  // Wczytanie oficjalnego grafiku (zatwierdzonych dni)
  const loadOfficialSchedule = useCallback(async () => {
    setIsLoadingSchedule(true);
    try {
      const data = await fetchOfficialSchedule(instructor.id);
      setOfficialSchedules(data);
    } catch (err) {
      console.error('Błąd pobierania grafiku:', err);
    } finally {
      setIsLoadingSchedule(false);
    }
  }, [instructor.id]);

  // Wczytanie rezerwacji jazd
  const loadRides = useCallback(async () => {
    try {
      const data = await fetchBookedRides(instructor.id);
      setRides(data);
    } catch (err) {
      console.error('Błąd pobierania rezerwacji jazd:', err);
    }
  }, [instructor.id]);

  useEffect(() => {
    loadDisposition(dispYear, dispMonth);
    loadOfficialSchedule();
    loadRides();
  }, [loadDisposition, loadOfficialSchedule, loadRides, dispYear, dispMonth]);

  const loadStudents = useCallback(async () => {
    setIsLoadingStudents(true);
    try {
      setStudents(await fetchStudents(instructor.id));
    } catch (err: unknown) {
      console.error('Błąd pobierania kursantów:', err);
      onNotify?.('Nie udało się pobrać listy kursantów.', 'error');
    } finally {
      setIsLoadingStudents(false);
    }
  }, [instructor.id, onNotify]);

  useEffect(() => {
    if (activeTab === 'kursanci') void loadStudents();
  }, [activeTab, loadStudents]);

  const filteredStudents = useMemo(() => {
    const search = studentSearch.toLocaleLowerCase('pl');
    return students
      .filter((student) => studentCategory === 'all' || student.kategoria === studentCategory)
      .filter((student) =>
        `${student.imie} ${student.nazwisko} ${student.email || ''} ${student.telefon || ''} ${student.pkk || ''}`
          .toLocaleLowerCase('pl')
          .includes(search),
      )
      .sort((left, right) => `${left.nazwisko} ${left.imie}`.localeCompare(
        `${right.nazwisko} ${right.imie}`,
        'pl',
      ));
  }, [students, studentSearch, studentCategory]);

  const getStudentRideSummary = useCallback((studentId: number) => {
    const studentRides = rides.filter((ride) => ride.id_kursanta === studentId);
    const completedRides = studentRides.filter((ride) => isRideUpcoming(ride, today) === false);
    const completedMinutes = completedRides.reduce((total, ride) => {
      const parsed = parseRideTimestamp(ride.data);
      return total + getRideDurationMinutes(parsed.timeStr, ride.godzina_do);
    }, 0);
    const upcomingCount = studentRides.filter((ride) => isRideUpcoming(ride, today)).length;
    return {
      completedHours: completedMinutes / 60,
      completedCount: completedRides.length,
      upcomingCount,
    };
  }, [rides, today]);

  // Ogólny status miesiąca: jeśli choć 1 oczekuje -> 'oczekuje', jeśli wszystkie zatwierdzone -> 'zatwierdzona'
  const overallMonthStatus: DispositionStatus = useMemo(() => {
    if (shiftsMap.size === 0) return 'szkic';
    const statuses = Array.from(shiftsMap.values()).map((v) => v.status);
    if (statuses.some((s) => s === 'oczekuje')) return 'oczekuje';
    if (statuses.every((s) => s === 'zatwierdzona')) return 'zatwierdzona';
    if (statuses.some((s) => s === 'odrzucona')) return 'odrzucona';
    return 'szkic';
  }, [shiftsMap]);

  // Siatka kalendarza
  const calendarDays = useMemo(() => {
    const firstDay = new Date(dispYear, dispMonth - 1, 1);
    const lastDay = new Date(dispYear, dispMonth, 0);
    const daysCount = lastDay.getDate();
    const startOffset = (firstDay.getDay() + 6) % 7;

    const days: { dayNumber: number | null; dateKey: string | null }[] = [];
    for (let i = 0; i < startOffset; i++) {
      days.push({ dayNumber: null, dateKey: null });
    }
    for (let d = 1; d <= daysCount; d++) {
      days.push({ dayNumber: d, dateKey: toDateKey(dispYear, dispMonth, d) });
    }
    return days;
  }, [dispYear, dispMonth]);

  const handleToggleDayShift = (dateKey: string) => {
    if (isPastMonth || dateKey < todayDateKey) {
      onNotify?.('Nie można edytować dyspozycji dla minionych dni.', 'info');
      return;
    }

    if (overallMonthStatus === 'oczekuje') {
      onNotify?.('Dyspozycja na ten miesiąc została już wysłana do administratora.', 'info');
      setSelectedDayKey(dateKey);
      return;
    }

    setShiftsMap((prev) => {
      const next = new Map(prev);
      if (next.has(dateKey)) {
        // Jeśli dzień jest już zaznaczony:
        // - Jeśli to aktualnie edytowany dzień → odznacz go
        // - Jeśli to inny dzień → tylko przełącz edycję na ten dzień (nie odznaczaj)
        if (selectedDayKey === dateKey) {
          next.delete(dateKey);
          setSelectedDayKey(null);
        } else {
          setSelectedDayKey(dateKey);
        }
      } else {
        // Dzień niezaznaczony → zaznacz i otwórz do edycji
        next.set(dateKey, { start: quickStart, end: quickEnd, status: 'szkic' });
        setSelectedDayKey(dateKey);
      }
      return next;
    });
  };

  // Bezpośrednia zmiana godzin dla konkretnego dnia
  const handleUpdateDayHours = (dateKey: string, start: string, end: string) => {
    if (isPastMonth || dateKey < todayDateKey || overallMonthStatus === 'oczekuje') return;
    setShiftsMap((prev) => {
      const next = new Map(prev);
      const current = next.get(dateKey);
      next.set(dateKey, {
        start,
        end,
        status: current?.status || 'szkic',
      });
      return next;
    });
  };

  const applyWeekdayPreset = (start: string, end: string) => {
    if (isPastMonth) return;
    if (overallMonthStatus === 'oczekuje') {
      onNotify?.('Dyspozycja na ten miesiąc została już przekazana administratorowi.', 'info');
      return;
    }

    const next = new Map(
      Array.from(shiftsMap.entries()).filter(([date]) => date < todayDateKey),
    );
    const lastDay = new Date(dispYear, dispMonth, 0).getDate();
    for (let d = 1; d <= lastDay; d++) {
      const date = new Date(dispYear, dispMonth - 1, d);
      const dayOfWeek = date.getDay();
      const dateKey = toDateKey(dispYear, dispMonth, d);
      if (dayOfWeek >= 1 && dayOfWeek <= 5 && dateKey >= todayDateKey) {
        next.set(dateKey, { start, end, status: 'szkic' });
      }
    }
    setShiftsMap(next);
    onNotify?.(`Zastosowano szablon dni roboczych ${start}–${end} na cały miesiąc.`, 'info');
  };

  const handleClearAll = () => {
    if (isPastMonth || overallMonthStatus === 'oczekuje') return;
    setShiftsMap((previous) => new Map(
      Array.from(previous.entries()).filter(([date]) => date < todayDateKey),
    ));
  };

  const handleSaveOrSubmit = async (targetStatus: DispositionStatus) => {
    if (isPastMonth) {
      onNotify?.('Nie można wysłać ani zapisać dyspozycji za miniony miesiąc.', 'error');
      return;
    }

    const futureShifts = Array.from(shiftsMap.entries()).filter(([date]) => date >= todayDateKey);
    if (futureShifts.some(([, shift]) => !isValidTimeRange(shift.start, shift.end))) {
      onNotify?.('Godzina zakończenia musi być późniejsza niż godzina rozpoczęcia w każdym zaznaczonym dniu.', 'error');
      return;
    }

    if (futureShifts.length === 0 && targetStatus === 'oczekuje') {
      onNotify?.('Zaznacz przynajmniej jeden dzień dyspozycyjności przed wysłaniem do admina.', 'error');
      return;
    }

    setIsSavingDisp(true);
    const days = futureShifts.map(([date, val]) => ({
      data: date,
      godzina_od: val.start,
      godzina_do: val.end,
    }));

    const result = await saveDispositionsForMonth({
      instructorId: instructor.id,
      year: dispYear,
      month: dispMonth,
      days,
      status: targetStatus,
    });

    setIsSavingDisp(false);

    if (result.success) {
      setShiftsMap((prev) => {
        const next = new Map(prev);
        next.forEach((val, date) => {
          if (date >= todayDateKey) val.status = targetStatus;
        });
        return next;
      });

      if (targetStatus === 'oczekuje') {
        if (result.savedToDatabase) {
          onNotify?.(`Dyspozycja na ${MONTH_NAMES_PL[dispMonth - 1]} ${dispYear} została zapisana w Supabase i przesłana do admina!`, 'success');
        } else {
          onNotify?.(`Dyspozycja zapisana lokalnie. Supabase: ${result.error || 'błąd połączenia lub brak tabeli w bazie'}`, 'info');
        }
      } else {
        onNotify?.('Szkic dyspozycji został pomyślnie zapisany.', 'info');
      }
      loadOfficialSchedule();
    } else {
      onNotify?.(`Wystąpił problem przy zapisie dyspozycji: ${result.error}`, 'error');
    }
  };

  const handlePrevMonth = () => {
    setSelectedDayKey(null);
    if (dispMonth === 1) {
      setDispYear((y) => y - 1);
      setDispMonth(12);
    } else {
      setDispMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    setSelectedDayKey(null);
    if (dispMonth === 12) {
      setDispYear((y) => y + 1);
      setDispMonth(1);
    } else {
      setDispMonth((m) => m + 1);
    }
  };

  // Filtrowanie jazd
  const monthPrefix = toDateKey(dispYear, dispMonth, 1).slice(0, 7);
  const futureShiftsCount = Array.from(shiftsMap.keys())
    .filter((date) => date >= todayDateKey).length;
  const schedulesForMonth = officialSchedules.filter((entry) => entry.data.startsWith(monthPrefix));
  const ridesForMonth = rides.filter((ride) =>
    parseRideTimestamp(ride.data).dateStr.startsWith(monthPrefix),
  ).sort((left, right) => left.data.localeCompare(right.data));
  const canScheduleSelectedDay = Boolean(
    selectedScheduleDayKey
    && selectedScheduleDayKey > todayDateKey
    && officialSchedules.some(
      (entry) => entry.data === selectedScheduleDayKey
        && entry.id_instruktora === instructor.id
        && entry.status === 'zatwierdzona',
    ),
  );
  const selectedSchedule = officialSchedules.find(
    (entry) => entry.data === scheduleDate && entry.id_instruktora === instructor.id && entry.status === 'zatwierdzona',
  );
  const scheduleStartOptions = selectedSchedule
    ? getAvailableStartTimes(
        scheduleDate,
        instructor.id,
        selectedSchedule,
        rides,
        officialSchedules,
      )
    : [];
  const scheduleEndOptions = selectedSchedule && scheduleStartTime
    ? getAvailableEndTimes(
        scheduleDate,
        instructor.id,
        scheduleStartTime,
        selectedSchedule,
        rides,
        officialSchedules,
      )
    : [];
  const selectedRideTimeAvailable = Boolean(
    scheduleStartTime
    && scheduleEndTime
    && isRideTimeAvailable(
      scheduleDate,
      instructor.id,
      scheduleStartTime,
      scheduleEndTime,
      rides,
      officialSchedules,
    ),
  );
  const editingSchedule = officialSchedules.find(
    (entry) => entry.data === editDate && entry.id_instruktora === instructor.id && entry.status === 'zatwierdzona',
  );
  const ridesAvailableForEdit = rides.filter((ride) => ride.id !== editingRideId);
  const editStartOptions = editingSchedule
    ? getAvailableStartTimes(
        editDate,
        instructor.id,
        editingSchedule,
        ridesAvailableForEdit,
        officialSchedules,
        [editStartTime],
      )
    : [];
  const editEndOptions = editingSchedule && editStartTime
    ? getAvailableEndTimes(
        editDate,
        instructor.id,
        editStartTime,
        editingSchedule,
        ridesAvailableForEdit,
        officialSchedules,
        [editEndTime],
      )
    : [];
  const editRideTimeAvailable = Boolean(
    editingRideId !== null
    && editStudentId
    && editStartTime
    && editEndTime
    && isRideTimeAvailable(
      editDate,
      instructor.id,
      editStartTime,
      editEndTime,
      ridesAvailableForEdit,
      officialSchedules,
    ),
  );

  const openScheduleModal = () => {
    if (!selectedScheduleDayKey || selectedScheduleDayKey <= todayDateKey) {
      onNotify?.('Najpierw wybierz przyszły dzień w kalendarzu.', 'info');
      return;
    }
    if (!canScheduleSelectedDay) {
      onNotify?.('Wybrany dzień nie ma zatwierdzonego grafiku pracy.', 'info');
      return;
    }

    void loadStudents();
    setScheduleDate(selectedScheduleDayKey);
    setScheduleStudentId('');
    setScheduleStartTime('');
    setScheduleEndTime('');
    setScheduleError(null);
    setIsScheduleModalOpen(true);
  };

  const handleScheduleRide = async () => {
    if (!scheduleStudentId || !scheduleDate || !scheduleStartTime || !scheduleEndTime) {
      setScheduleError('Wybierz kursanta, datę oraz godzinę rozpoczęcia i zakończenia.');
      return;
    }
    if (!selectedRideTimeAvailable) {
      setScheduleError('Wybrany przedział musi mieścić się w grafiku i nie może kolidować z inną jazdą.');
      return;
    }

    setIsSchedulingRide(true);
    setScheduleError(null);
    const result = await bookRideInDatabase({
      instructorId: instructor.id,
      studentId: Number(scheduleStudentId),
      dateStr: scheduleDate,
      startTime: scheduleStartTime,
      endTime: scheduleEndTime,
      type: 'Jazda szkoleniowa',
    });
    setIsSchedulingRide(false);

    if (!result.success || !result.ride) {
      const message = result.error || 'Nie udało się umówić jazdy.';
      setScheduleError(message);
      return;
    }

    const student = students.find((item) => item.id === Number(scheduleStudentId));
    setRides((current) => [...current, {
      ...result.ride!,
      kursant: student ? {
        imie: student.imie,
        nazwisko: student.nazwisko,
        telefon: student.telefon,
      } : undefined,
    }]);
    const [year, month] = scheduleDate.split('-').map(Number);
    setDispYear(year);
    setDispMonth(month);
    setSelectedScheduleDayKey(scheduleDate);
    setIsScheduleModalOpen(false);
    onNotify?.('Jazda została umówiona. Termin jest widoczny dla kursanta.', 'success');
  };

  const openRideEditModal = (ride: RideReservation) => {
    if (!isRideUpcoming(ride, today)) return;
    void loadStudents();
    const parsed = parseRideTimestamp(ride.data);
    setEditingRideId(ride.id);
    setEditDate(parsed.dateStr);
    setEditStudentId(String(ride.id_kursanta || ''));
    setEditStartTime(parsed.timeStr);
    setEditEndTime(formatRideTimeRange(parsed.timeStr, ride.godzina_do).split('–')[1] || '');
    setRideEditError(null);
  };

  const handleSaveRideEdit = async () => {
    if (editingRideId === null || !editStudentId || !editDate || !editStartTime || !editEndTime) {
      setRideEditError('Wybierz kursanta, datę, godzinę rozpoczęcia i zakończenia.');
      return;
    }
    if (!editRideTimeAvailable) {
      setRideEditError('Wybrany przedział musi mieścić się w grafiku i nie może kolidować z inną jazdą.');
      return;
    }

    setIsSavingRideEdit(true);
    setRideEditError(null);
    const result = await updateRideInDatabase({
      instructorId: instructor.id,
      rideId: editingRideId,
      studentId: Number(editStudentId),
      dateStr: editDate,
      startTime: editStartTime,
      endTime: editEndTime,
    });
    setIsSavingRideEdit(false);

    if (!result.success || !result.ride) {
      setRideEditError(result.error || 'Nie udało się zapisać zmian.');
      return;
    }

    const student = students.find((item) => item.id === Number(editStudentId));
    setRides((current) => current.map((ride) => ride.id === editingRideId
      ? {
        ...result.ride!,
        kursant: student ? {
          imie: student.imie,
          nazwisko: student.nazwisko,
          telefon: student.telefon,
        } : undefined,
      }
      : ride));
    const [year, month] = editDate.split('-').map(Number);
    setDispYear(year);
    setDispMonth(month);
    setSelectedScheduleDayKey(editDate);
    setEditingRideId(null);
    onNotify?.('Dane jazdy zostały zaktualizowane.', 'success');
  };

  const handleDeleteRide = async (ride: RideReservation) => {
    const studentName = ride.kursant
      ? `${ride.kursant.imie} ${ride.kursant.nazwisko}`
      : 'tego kursanta';
    if (!window.confirm(`Usunąć jazdę ${formatRideTimeRange(parseRideTimestamp(ride.data).timeStr, ride.godzina_do)} dla ${studentName}?`)) {
      return;
    }

    setDeletingRideId(ride.id);
    const result = await deleteRideInDatabase({ instructorId: instructor.id, rideId: ride.id });
    setDeletingRideId(null);

    if (!result.success) {
      onNotify?.(result.error || 'Nie udało się usunąć jazdy.', 'error');
      return;
    }

    setRides((current) => current.filter((item) => item.id !== ride.id));
    onNotify?.('Jazda została usunięta.', 'success');
  };

  return (
    <div className="owner-app-shell">
      <NotificationCenter />
      {/* Topbar instruktora – wzorowany na panelu admina */}
      <header className="owner-topbar">
        <div className="owner-brand">
          <span className="owner-brand-icon">
            <svg viewBox="0 0 36 36" fill="none">
              <circle cx="18" cy="18" r="15.5" stroke="currentColor" strokeWidth="2.5" />
              <circle cx="18" cy="18" r="4.5" stroke="currentColor" strokeWidth="2.5" />
              <path d="M18 2.5v11m-11.5 13 8-6m14.5 6-8-6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
          </span>
          <span className="owner-brand-name">DrivePro</span>
          <span className="owner-brand-divider" />
          <span className="owner-panel-label">Panel Instruktora</span>
        </div>
        <div className="owner-topbar-actions">
          <div className="owner-profile">
            <span className="owner-profile-avatar">
              {instructor.imie[0]}{instructor.nazwisko[0]}
            </span>
            <span>
              <strong>{instructor.imie} {instructor.nazwisko}</strong>
              <small>Instruktor kat. B</small>
            </span>
          </div>
          <button type="button" className="owner-exit-button" onClick={onLogout}>Wyloguj się</button>
        </div>
      </header>

      {/* Nawigacja zakładek – wzorowana na panelu admina */}
      <nav className="owner-tabs" aria-label="Nawigacja panelu instruktora">
        <button
          type="button"
          className={`owner-tab${activeTab === 'grafik' ? ' active' : ''}`}
          onClick={() => setActiveTab('grafik')}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
          <span>Grafik pracy</span>
        </button>

        <button
          type="button"
          className={`owner-tab${activeTab === 'kursanci' ? ' active' : ''}`}
          onClick={() => setActiveTab('kursanci')}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
          <span>Moi kursanci</span>
          {students.length > 0 && <span className="owner-tab-badge">{students.length}</span>}
        </button>

        <button
          type="button"
          className={`owner-tab${activeTab === 'dyspozycja' ? ' active' : ''}`}
          onClick={() => setActiveTab('dyspozycja')}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" />
            <line x1="16" y1="17" x2="8" y2="17" />
          </svg>
          <span>Moja dyspozycja</span>
          {overallMonthStatus === 'oczekuje' && (
            <span className="owner-tab-badge">Wysłana</span>
          )}
        </button>

      </nav>

      {/* Główna zawartość */}
      <main className="owner-main">
        <div className="owner-page-heading">
          <div>
            <span className="owner-breadcrumb">
              PANEL INSTRUKTORA <b>/</b>{' '}
              {activeTab === 'kursanci' && 'MOI KURSANCI'}
              {activeTab === 'dyspozycja' && 'MOJA DYSPOZYCJA'}
              {activeTab === 'grafik' && 'GRAFIK PRACY'}
            </span>
            <h1>
              {activeTab === 'kursanci' && 'Moi kursanci'}
              {activeTab === 'dyspozycja' && 'Moja dyspozycja'}
              {activeTab === 'grafik' && 'Grafik pracy'}
            </h1>
          </div>
          {activeTab === 'grafik' && (
            <button
              type="button"
              className="btn-primary"
              onClick={openScheduleModal}
              disabled={!canScheduleSelectedDay}
              title={canScheduleSelectedDay
                ? 'Umów jazdę w wybranym dniu'
                : 'Wybierz przyszły dzień z zatwierdzonym grafikiem'}
            >
              Umów jazdę
            </button>
          )}
        </div>

        {/* ─── ZAKŁADKA: MOI KURSANCI ──────────────────────────────── */}
        {activeTab === 'kursanci' && (
          <section className="card instructor-card instructor-students-card">
            <div className="instructor-students-header">
              <div>
                <h2 className="card-title">Moi kursanci</h2>
                <p className="card-subtitle">Wszyscy kursanci przypisani do Twojego konta.</p>
              </div>
              <button
                type="button"
                className="owner-secondary-button"
                onClick={() => void loadStudents()}
                disabled={isLoadingStudents}
              >
                {isLoadingStudents ? 'Odświeżanie…' : 'Odśwież'}
              </button>
            </div>

            <div className="owner-student-filters" aria-label="Filtry kursantów">
              <label className="instructor-student-search">
                <span>Szukaj</span>
                <input
                  type="search"
                  value={studentSearch}
                  onChange={(event) => setStudentSearch(event.target.value)}
                  placeholder="Imię, nazwisko, e-mail, telefon lub PKK"
                />
              </label>
              <label>
                <span>Kategoria</span>
                <select value={studentCategory} onChange={(event) => setStudentCategory(event.target.value)}>
                  <option value="all">Wszystkie kategorie</option>
                  {['A', 'A1', 'A2', 'B', 'B1', 'C', 'C1', 'D', 'T'].map((category) => (
                    <option value={category} key={category}>Kat. {category}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="owner-table-wrap">
              <table className="owner-table owner-students-table instructor-students-table">
                <thead>
                  <tr>
                    <th>Numer kursanta</th>
                    <th>Kursant</th>
                    <th>Kontakt</th>
                    <th>Kategoria</th>
                    <th>Numer PKK</th>
                    <th>Odbytych godzin</th>
                    <th>Jazdy</th>
                    <th>Status kursu</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoadingStudents && (
                    <tr><td className="owner-empty-cell" colSpan={8}>Pobieranie kursantów…</td></tr>
                  )}
                  {!isLoadingStudents && filteredStudents.map((student) => {
                    const summary = getStudentRideSummary(student.id);
                    const isCompleted = summary.completedHours >= 30;
                    return (
                      <tr key={student.id}>
                        <td><strong className="owner-student-number">#{student.id}</strong></td>
                        <td>
                          <div className="owner-person-cell">
                            <span className="owner-person-avatar owner-student-avatar">
                              {`${student.imie[0] || ''}${student.nazwisko[0] || ''}`.toUpperCase()}
                            </span>
                            <strong>{student.imie} {student.nazwisko}</strong>
                          </div>
                        </td>
                        <td>
                          <span>{student.email || '—'}</span>
                          <small>{student.telefon || '—'}</small>
                        </td>
                        <td><strong>{student.kategoria ? `Kat. ${student.kategoria}` : '—'}</strong></td>
                        <td>{student.pkk || '—'}</td>
                        <td><strong>{summary.completedHours.toFixed(1)} h</strong></td>
                        <td>
                          <span>{summary.completedCount} zakończonych</span>
                          <small>{summary.upcomingCount} zaplanowanych</small>
                        </td>
                        <td>
                          <span className={`owner-status-pill ${isCompleted ? 'owner-status-completed' : 'owner-status-active'}`}>
                            <span />
                            {isCompleted ? 'Kurs zakończony' : 'Aktywny'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  {!isLoadingStudents && filteredStudents.length === 0 && (
                    <tr>
                      <td className="owner-empty-cell" colSpan={8}>
                        {students.length === 0 ? 'Brak przypisanych kursantów.' : 'Nie znaleziono kursantów.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* ─── ZAKŁADKA 1: DYSPOZYCJA MIESIĘCZNA ──────────────────────── */}
        {activeTab === 'dyspozycja' && (
          <div className="disp-layout-grid">
            <div className="card instructor-card">
              <div className="disp-header-bar">
                <div>
                  <h2 className="card-title">Zgłaszanie dyspozycji na miesiąc</h2>
                  <p className="card-subtitle">
                    Wybierz dni i godziny, w których jesteś dyspozycyjny. Po wysłaniu dyspozycja trafia do administratora, który ułoży grafik.
                  </p>
                </div>

                <div className="month-picker-controls">
                  <button type="button" className="cal-nav-btn" onClick={handlePrevMonth}>‹</button>
                  <span className="current-month-label">
                    {MONTH_NAMES_PL[dispMonth - 1]} {dispYear}
                  </span>
                  <button type="button" className="cal-nav-btn" onClick={handleNextMonth}>›</button>
                </div>
              </div>

              {isPastMonth && (
                <p className="side-hint-text" role="status">
                  Minione miesiące są tylko do wglądu — nie można w nich zmieniać ani wysyłać dyspozycji.
                </p>
              )}

              <div className={`disp-status-banner status-${overallMonthStatus}`}>
                <div className="disp-status-left">
                  <span className="disp-status-dot" />
                  <span>
                    Status dyspozycji na <strong>{MONTH_NAMES_PL[dispMonth - 1]} {dispYear}</strong>:{' '}
                    <strong>
                      {overallMonthStatus === 'szkic' && 'Szkic roboczy (niewysłana)'}
                      {overallMonthStatus === 'oczekuje' && 'Oczekuje na zatwierdzenie przez administratora'}
                      {overallMonthStatus === 'zatwierdzona' && 'Zatwierdzona przez administratora'}
                      {overallMonthStatus === 'odrzucona' && 'Wymaga poprawy / odrzucona'}
                    </strong>
                  </span>
                </div>
                <span className="disp-days-count">
                  Zaznaczono dni: <strong>{shiftsMap.size}</strong>
                </span>
              </div>

              {overallMonthStatus !== 'oczekuje' && !isPastMonth && (
                <div className="disp-templates-row">
                  <span className="template-label">Szybkie ustawienie:</span>
                  <button type="button" className="template-btn" onClick={() => applyWeekdayPreset('08:00', '16:00')}>
                    Pn–Pt 08:00–16:00
                  </button>
                  <button type="button" className="template-btn" onClick={() => applyWeekdayPreset('10:00', '18:00')}>
                    Pn–Pt 10:00–18:00
                  </button>
                  <button type="button" className="template-btn danger" onClick={handleClearAll}>
                    Wyczyść zaznaczenia
                  </button>
                </div>
              )}

              {isLoadingDisp ? (
                <div className="instructor-loading">Wczytywanie dyspozycji...</div>
              ) : (
                <div className="disp-calendar-grid">
                  <div className="disp-weekdays-row">
                    {WEEKDAY_NAMES.map((d) => (
                      <div key={d} className="disp-weekday-cell">{d}</div>
                    ))}
                  </div>

                  <div className="disp-days-grid">
                    {calendarDays.map((cell, idx) => {
                      if (!cell.dayNumber || !cell.dateKey) {
                        return <div key={`empty-${idx}`} className="disp-day-cell empty" />;
                      }

                      const isSelected = shiftsMap.has(cell.dateKey);
                      const shift = shiftsMap.get(cell.dateKey);
                      const isLocked = overallMonthStatus === 'oczekuje'
                        || isPastMonth
                        || cell.dateKey < todayDateKey;
                      const isCurrentlyActive = selectedDayKey === cell.dateKey;

                      return (
                        <div
                          key={cell.dateKey}
                          className={`disp-day-cell${isSelected ? ' selected' : ''}${isLocked ? ' locked' : ''}${isCurrentlyActive ? ' active-focus' : ''}`}
                          onClick={() => handleToggleDayShift(cell.dateKey!)}
                          title={isLocked
                            ? 'Minione dni są tylko do wglądu.'
                            : isSelected
                              ? `Dostępny: ${shift?.start}–${shift?.end}. Kliknij, aby zmienić lub usunąć.`
                              : 'Kliknij, aby dodać dyspozycję na ten dzień'}
                        >
                          <div className="disp-day-header">
                            <span className="disp-day-num">{cell.dayNumber}</span>
                            {isSelected && <span className="disp-check-icon">✓</span>}
                          </div>
                          {isSelected && shift ? (
                            <div className="disp-day-badge">
                              {shift.start}–{shift.end}
                            </div>
                          ) : (
                            <div className="disp-day-off">Wolne</div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="disp-submit-card">
                <div className="disp-action-buttons">
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={() => handleSaveOrSubmit('szkic')}
                    disabled={isSavingDisp || isPastMonth || overallMonthStatus === 'oczekuje'}
                  >
                    Zapisz jako szkic
                  </button>

                  {overallMonthStatus === 'oczekuje' ? (
                    <button
                      type="button"
                      className="btn-outline"
                      onClick={() => handleSaveOrSubmit('szkic')}
                      disabled={isSavingDisp || isPastMonth}
                    >
                      Cofnij wysłanie (edytuj)
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => handleSaveOrSubmit('oczekuje')}
                      disabled={isSavingDisp || isPastMonth || futureShiftsCount === 0}
                    >
                      {isSavingDisp ? 'Wysyłanie...' : 'Wyślij dyspozycję do admina'}
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="disp-side-col">
              {/* KARTA EDYCJI ZAZNACZONEGO DNIA */}
              {selectedDayKey && shiftsMap.has(selectedDayKey) ? (
                <div className="card instructor-card day-editor-card">
                  <div className="day-editor-header">
                    <div>
                      <span className="day-editor-tag">EDYCJA DNIA</span>
                      <h3 className="section-mini-title" style={{ margin: '4px 0 0', color: 'var(--blue-700)' }}>
                        {new Date(selectedDayKey + 'T12:00:00').toLocaleDateString('pl-PL', {
                          weekday: 'long',
                          day: 'numeric',
                          month: 'long',
                        })}
                      </h3>
                    </div>
                    <button
                      type="button"
                      className="day-remove-btn"
                      onClick={() => handleToggleDayShift(selectedDayKey)}
                      title="Ustaw ten dzień jako wolny"
                    >
                      ✕ Wolne
                    </button>
                  </div>
                  <p className="side-hint-text" style={{ marginTop: 6 }}>
                    Dostosuj godziny pracy dla tego konkretnego dnia; wybierz czas z listy co 15 minut:
                  </p>

                  <div className="quick-hours-box">
                    <div className="field-group">
                      <label className="field-label" htmlFor={`shift-start-${selectedDayKey}`}>Godzina od</label>
                      <TimePicker
                        id={`shift-start-${selectedDayKey}`}
                        value={shiftsMap.get(selectedDayKey)?.start || '08:00'}
                        options={getDayTimeOptions(shiftsMap.get(selectedDayKey)?.end || '16:00')
                          .filter((time) => time < (shiftsMap.get(selectedDayKey)?.end || '16:00'))}
                        placeholder="Wybierz godzinę"
                        disabled={overallMonthStatus === 'oczekuje'}
                        onChange={(time) =>
                          handleUpdateDayHours(
                            selectedDayKey,
                            time,
                            shiftsMap.get(selectedDayKey)?.end || '16:00'
                          )
                        }
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label" htmlFor={`shift-end-${selectedDayKey}`}>Godzina do</label>
                      <TimePicker
                        id={`shift-end-${selectedDayKey}`}
                        value={shiftsMap.get(selectedDayKey)?.end || '16:00'}
                        options={getDayTimeOptions(shiftsMap.get(selectedDayKey)?.start || '08:00')
                          .filter((time) => time > (shiftsMap.get(selectedDayKey)?.start || '08:00'))}
                        placeholder="Wybierz godzinę"
                        disabled={overallMonthStatus === 'oczekuje'}
                        onChange={(time) =>
                          handleUpdateDayHours(
                            selectedDayKey,
                            shiftsMap.get(selectedDayKey)?.start || '08:00',
                            time
                          )
                        }
                      />
                    </div>
                  </div>

                  <div className="day-editor-presets">
                    <span className="preset-mini-label">Szybkie przedziały:</span>
                    <button
                      type="button"
                      className="preset-pill-btn"
                      onClick={() => handleUpdateDayHours(selectedDayKey, '08:00', '16:00')}
                    >
                      08:00–16:00
                    </button>
                    <button
                      type="button"
                      className="preset-pill-btn"
                      onClick={() => handleUpdateDayHours(selectedDayKey, '10:00', '18:00')}
                    >
                      10:00–18:00
                    </button>
                    <button
                      type="button"
                      className="preset-pill-btn"
                      onClick={() => handleUpdateDayHours(selectedDayKey, '14:00', '20:00')}
                    >
                      14:00–20:00
                    </button>
                    <button
                      type="button"
                      className="preset-pill-btn"
                      onClick={() => handleUpdateDayHours(selectedDayKey, '07:00', '15:00')}
                    >
                      07:00–15:00
                    </button>
                  </div>
                </div>
              ) : (
                <div className="card instructor-card day-editor-placeholder">
                  <div className="placeholder-icon">📅</div>
                  <strong>Edycja godzin wybranego dnia</strong>
                  <p className="side-hint-text" style={{ textAlign: 'center', marginTop: 4 }}>
                    Kliknij dowolny dzień w kalendarzu, aby indywidualnie zmienić jego godziny rozpoczęcia i zakończenia.
                  </p>
                </div>
              )}

              {/* KARTA DOMYŚLNYCH GODZIN DLA NOWYCH KLIKNIĘĆ */}
              <div className="card instructor-card">
                <h3 className="section-mini-title">Domyślne godziny dla nowych dni</h3>
                <p className="side-hint-text">
                  Te godziny zostaną przypisane automatycznie do nowo klikniętych dni. Wybierz czas z listy co 15 minut.
                </p>

                <div className="quick-hours-box">
                  <div className="field-group">
                    <label className="field-label" htmlFor="quick-start-time">Godzina od</label>
                    <TimePicker
                      id="quick-start-time"
                      value={quickStart}
                      options={getDayTimeOptions(quickEnd).filter((time) => time < quickEnd)}
                      placeholder="Wybierz godzinę"
                      onChange={setQuickStart}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="quick-end-time">Godzina do</label>
                    <TimePicker
                      id="quick-end-time"
                      value={quickEnd}
                      options={getDayTimeOptions(quickStart).filter((time) => time > quickStart)}
                      placeholder="Wybierz godzinę"
                      onChange={setQuickEnd}
                    />
                  </div>
                </div>

                <div className="info-callout">
                  <div className="callout-icon">💡</div>
                  <div className="callout-body">
                    <strong>Wygodna edycja:</strong>
                    <ol>
                      <li>Kliknij dzień, aby go dodać lub zaznaczyć.</li>
                      <li>W panelu po prawej stronie możesz swobodnie zmienić godziny tylko dla tego konkretnego dnia.</li>
                      <li>Możesz też skorzystać z szybkich przycisków przedziałów czasowych.</li>
                    </ol>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ─── ZAKŁADKA 2: GRAFIK OD ADMINA ──────────────────── */}
        {activeTab === 'grafik' && (
          <div className="disp-layout-grid instructor-schedule-layout">
            <div className="card instructor-card">
              <div className="disp-header-bar">
                <div>
                  <h2 className="card-title">Grafik pracy</h2>
                  <p className="card-subtitle">Wybierz dzień w kalendarzu. Jazdę umówisz na przyszły dzień z zatwierdzonym grafikiem.</p>
                </div>
                <div className="month-picker-controls">
                  <button type="button" className="cal-nav-btn" onClick={handlePrevMonth}>‹</button>
                  <span className="current-month-label">{MONTH_NAMES_PL[dispMonth - 1]} {dispYear}</span>
                  <button type="button" className="cal-nav-btn" onClick={handleNextMonth}>›</button>
                </div>
              </div>

              {isLoadingSchedule ? (
                <div className="instructor-loading">Pobieranie grafiku pracy...</div>
              ) : (
                <div className="disp-calendar-grid">
                  <div className="disp-weekdays-row">
                    {WEEKDAY_NAMES.map((d) => <div key={d} className="disp-weekday-cell">{d}</div>)}
                  </div>
                  <div className="disp-days-grid">
                    {calendarDays.map((cell, idx) => {
                      if (!cell.dayNumber || !cell.dateKey) {
                        return <div key={`empty-${idx}`} className="disp-day-cell empty" />;
                      }
                      const entry = schedulesForMonth.find((item) => item.data === cell.dateKey);
                      const dayRides = ridesForMonth.filter((ride) =>
                        parseRideTimestamp(ride.data).dateStr === cell.dateKey,
                      );
                      return (
                        <div
                          key={cell.dateKey}
                          className={`disp-day-cell${entry ? ' selected' : ''}${dayRides.length > 0 ? ' instructor-ride-day' : ''}${selectedScheduleDayKey === cell.dateKey ? ' active-focus' : ''}`}
                          title={entry ? `${entry.godzina_od.slice(0, 5)}–${entry.godzina_do.slice(0, 5)} · Zatwierdzony grafik` : 'Brak zatwierdzonego grafiku'}
                          role="button"
                          tabIndex={0}
                          onClick={() => setSelectedScheduleDayKey(cell.dateKey)}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault();
                              setSelectedScheduleDayKey(cell.dateKey);
                            }
                          }}
                        >
                          <div className="disp-day-header">
                            <span className="disp-day-num">{cell.dayNumber}</span>
                            {dayRides.length > 0 && <span className="disp-check-icon">{dayRides.length}</span>}
                          </div>
                          {entry
                            ? <div className="disp-day-badge">{entry.godzina_od.slice(0, 5)}–{entry.godzina_do.slice(0, 5)}</div>
                            : <div className="disp-day-off">—</div>}
                          {dayRides.length > 0 && (
                            <div className="instructor-ride-events">
                              {dayRides.slice(0, 2).map((ride) => {
                                const parsed = parseRideTimestamp(ride.data);
                                const studentName = ride.kursant
                                  ? `${ride.kursant.imie} ${ride.kursant.nazwisko}`
                                  : ride.id_kursanta
                                    ? `Kursant #${ride.id_kursanta}`
                                    : 'Kursant';
                                return (
                                  <div className="instructor-ride-event" key={ride.id}>
                                    <span className="instructor-ride-event-time">
                                      {formatRideTimeRange(parsed.timeStr, ride.godzina_do)}
                                    </span>
                                    <span className="instructor-ride-event-student">{studentName}</span>
                                  </div>
                                );
                              })}
                              {dayRides.length > 2 && (
                                <div className="instructor-ride-more">+{dayRides.length - 2} więcej</div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <aside className="card instructor-card instructor-schedule-details">
              {selectedScheduleDayKey ? (
                (() => {
                  const selectedDate = new Date(`${selectedScheduleDayKey}T12:00:00`);
                  const entry = schedulesForMonth.find((item) => item.data === selectedScheduleDayKey);
                  const dayRides = ridesForMonth.filter((ride) =>
                    parseRideTimestamp(ride.data).dateStr === selectedScheduleDayKey,
                  );
                  return (
                    <>
                      <span className="owner-day-eyebrow">WYBRANY DZIEŃ</span>
                      <h3>{selectedDate.toLocaleDateString('pl-PL', {
                        weekday: 'long',
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}</h3>
                      <div className="instructor-detail-section">
                        <span>Godziny pracy</span>
                        {entry
                          ? <strong className="instructor-work-hours">{entry.godzina_od.slice(0, 5)}–{entry.godzina_do.slice(0, 5)}</strong>
                          : <p>Brak zatwierdzonych godzin pracy.</p>}
                      </div>
                      <div className="instructor-detail-section">
                        <div className="instructor-detail-heading">
                          <span>Jazdy kursantów</span>
                          <b>{dayRides.length}</b>
                        </div>
                        {dayRides.length === 0 ? (
                          <p>Brak zarezerwowanych jazd tego dnia.</p>
                        ) : (
                          <div className="instructor-detail-rides">
                            {dayRides.map((ride) => {
                              const parsed = parseRideTimestamp(ride.data);
                              const studentName = ride.kursant
                                ? `${ride.kursant.imie} ${ride.kursant.nazwisko}`
                                : ride.id_kursanta
                                  ? `Kursant #${ride.id_kursanta}`
                                  : 'Kursant';
                              return (
                                <div className="instructor-detail-ride" key={ride.id}>
                                  <div className="instructor-detail-ride-info">
                                    <strong>{formatRideTimeRange(parsed.timeStr, ride.godzina_do)}</strong>
                                    <span>{studentName}</span>
                                    {ride.kursant?.telefon && <small>{ride.kursant.telefon}</small>}
                                    {ride.uwagi && <small>Uwagi: {ride.uwagi}</small>}
                                  </div>
                                  {isRideUpcoming(ride, today) ? (
                                    <div className="instructor-ride-actions">
                                      <button
                                        type="button"
                                        className="instructor-ride-action edit"
                                        onClick={() => openRideEditModal(ride)}
                                        aria-label={`Edytuj jazdę ${studentName}`}
                                      >
                                        Edytuj
                                      </button>
                                      <button
                                        type="button"
                                        className="instructor-ride-action delete"
                                        onClick={() => void handleDeleteRide(ride)}
                                        disabled={deletingRideId !== null}
                                        aria-label={`Usuń jazdę ${studentName}`}
                                      >
                                        {deletingRideId === ride.id ? 'Usuwanie…' : 'Usuń'}
                                      </button>
                                    </div>
                                  ) : (
                                    <small className="instructor-ride-locked">Miniona jazda — edycja i usuwanie zablokowane</small>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </>
                  );
                })()
              ) : (
                <div className="instructor-schedule-empty">
                  <span className="instructor-schedule-empty-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="17" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></svg>
                  </span>
                  <strong>Wybierz dzień</strong>
                  <span>Kliknij dzień w kalendarzu, aby zobaczyć szczegóły grafiku i jazd.</span>
                </div>
              )}
            </aside>
          </div>
        )}

        <Modal
          isOpen={isScheduleModalOpen}
          wideClass="modal-with-dropdown"
          onClose={() => {
            if (!isSchedulingRide) setIsScheduleModalOpen(false);
          }}
          title="Umów jazdę dla kursanta"
          footer={
            <>
              <button
                type="button"
                className="btn-outline"
                onClick={() => setIsScheduleModalOpen(false)}
                disabled={isSchedulingRide}
              >
                Anuluj
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={handleScheduleRide}
                disabled={isSchedulingRide || !scheduleStudentId || !scheduleStartTime || !scheduleEndTime}
              >
                {isSchedulingRide ? 'Zapisywanie...' : 'Umów jazdę'}
              </button>
            </>
          }
        >
          <div className="booking-field-group">
            <label className="field-label" htmlFor="schedule-student">Kursant</label>
            <StudentPicker
              id="schedule-student"
              students={students}
              selectedId={scheduleStudentId}
              loading={isLoadingStudents}
              onChange={setScheduleStudentId}
            />
            {!isLoadingStudents && students.length === 0 && (
              <p className="side-hint-text">Brak kursantów na liście.</p>
            )}
          </div>
          <div className="booking-field-group">
            <span className="field-label">Wybrany dzień z kalendarza</span>
            <div className="instructor-selected-date">
              <span className="instructor-selected-date-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <rect x="3" y="5" width="18" height="16" rx="2" />
                  <path d="M16 3v4M8 3v4M3 10h18" />
                </svg>
              </span>
              <strong>{new Date(`${scheduleDate}T12:00:00`).toLocaleDateString('pl-PL', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}</strong>
            </div>
          </div>
          <div className="booking-field-group">
            <label className="field-label" htmlFor="schedule-start-time">Godzina rozpoczęcia</label>
            <TimePicker
              id="schedule-start-time"
              value={scheduleStartTime}
              options={scheduleStartOptions}
              placeholder={selectedSchedule ? 'Wybierz godzinę rozpoczęcia' : 'Brak grafiku'}
              onChange={(nextStartTime) => {
                setScheduleStartTime(nextStartTime);
                if (scheduleEndTime && scheduleEndTime <= nextStartTime) setScheduleEndTime('');
                setScheduleError(null);
              }}
              disabled={!selectedSchedule}
            />
          </div>
          <div className="booking-field-group">
            <label className="field-label" htmlFor="schedule-end-time">Godzina zakończenia</label>
            <TimePicker
              id="schedule-end-time"
              value={scheduleEndTime}
              options={scheduleEndOptions}
              placeholder={scheduleStartTime ? 'Wybierz godzinę zakończenia' : 'Najpierw wybierz początek'}
              onChange={(time) => {
                setScheduleEndTime(time);
                setScheduleError(null);
              }}
              disabled={!selectedSchedule || !scheduleStartTime}
            />
            <p className="side-hint-text">
              {selectedSchedule
                ? `Godziny co 15 minut, w ramach grafiku (${selectedSchedule.godzina_od.slice(0, 5)}–${selectedSchedule.godzina_do.slice(0, 5)}) i bez kolizji z inną jazdą.`
                : 'Brak zatwierdzonego grafiku na wybraną datę.'}
            </p>
            {scheduleStartTime && scheduleEndTime && !selectedRideTimeAvailable && (
              <p className="booking-alert-error" role="status">
                Ten przedział jest poza grafikiem albo koliduje z inną jazdą.
              </p>
            )}
          </div>
          {scheduleError && <div className="booking-alert-error" role="alert">{scheduleError}</div>}
        </Modal>

        <Modal
          isOpen={editingRideId !== null}
          wideClass="modal-with-dropdown"
          onClose={() => {
            if (!isSavingRideEdit) setEditingRideId(null);
          }}
          title="Edytuj zaplanowaną jazdę"
          footer={
            <>
              <button
                type="button"
                className="btn-outline"
                onClick={() => setEditingRideId(null)}
                disabled={isSavingRideEdit}
              >
                Anuluj
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={handleSaveRideEdit}
                disabled={isSavingRideEdit || !editStudentId || !editStartTime || !editEndTime}
              >
                {isSavingRideEdit ? 'Zapisywanie...' : 'Zapisz zmiany'}
              </button>
            </>
          }
        >
          <div className="booking-field-group">
            <label className="field-label" htmlFor="edit-ride-student">Kursant</label>
            <StudentPicker
              id="edit-ride-student"
              students={students}
              selectedId={editStudentId}
              loading={isLoadingStudents}
              onChange={setEditStudentId}
            />
          </div>
          <div className="booking-field-group">
            <span className="field-label">Data jazdy</span>
            <div className="instructor-selected-date">
              <span className="instructor-selected-date-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <rect x="3" y="5" width="18" height="16" rx="2" />
                  <path d="M16 3v4M8 3v4M3 10h18" />
                </svg>
              </span>
              <strong>{editDate ? new Date(`${editDate}T12:00:00`).toLocaleDateString('pl-PL', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              }) : 'Brak wybranej daty'}</strong>
            </div>
          </div>
          <div className="booking-field-group">
            <label className="field-label" htmlFor="edit-ride-start">Godzina rozpoczęcia</label>
            <TimePicker
              id="edit-ride-start"
              value={editStartTime}
              options={editStartOptions}
              placeholder={editingSchedule ? 'Wybierz godzinę rozpoczęcia' : 'Brak grafiku'}
              onChange={(nextStartTime) => {
                setEditStartTime(nextStartTime);
                if (editEndTime && editEndTime <= nextStartTime) setEditEndTime('');
                setRideEditError(null);
              }}
              disabled={!editingSchedule}
            />
          </div>
          <div className="booking-field-group">
            <label className="field-label" htmlFor="edit-ride-end">Godzina zakończenia</label>
            <TimePicker
              id="edit-ride-end"
              value={editEndTime}
              options={editEndOptions}
              placeholder={editStartTime ? 'Wybierz godzinę zakończenia' : 'Najpierw wybierz początek'}
              onChange={(time) => {
                setEditEndTime(time);
                setRideEditError(null);
              }}
              disabled={!editingSchedule || !editStartTime}
            />
            <p className="side-hint-text">
              {editingSchedule
                ? `Dostępny grafik: ${editingSchedule.godzina_od.slice(0, 5)}–${editingSchedule.godzina_do.slice(0, 5)}. Wybór co 15 minut.`
                : 'Brak zatwierdzonego grafiku na wybraną datę.'}
            </p>
            {editStartTime && editEndTime && !editRideTimeAvailable && (
              <p className="booking-alert-error" role="status">
                Ten przedział jest poza grafikiem albo koliduje z inną jazdą.
              </p>
            )}
          </div>
          {rideEditError && <div className="booking-alert-error" role="alert">{rideEditError}</div>}
        </Modal>

        <footer className="owner-footer">
          <span>DrivePro</span>
          <i />
          <span>Panel instruktora</span>
          <span className="owner-footer-date">{today.toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
        </footer>
      </main>
    </div>
  );
};
