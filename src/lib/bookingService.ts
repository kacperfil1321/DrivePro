import { supabase } from './supabase';
import { createNotification } from './notificationService';

export interface Instructor {
  id: number;
  imie: string;
  nazwisko: string;
  telefon?: string | null;
  user_id?: string | null;
  etat?: 'pełny etat' | '1/4 etatu' | '1/2 etatu' | '3/4 etatu' | 'zlecenie' | null;
}

export interface StudentProfile {
  id: number;
  imie: string;
  nazwisko: string;
  telefon?: string | null;
  email?: string | null;
  kategoria?: string | null;
  pkk?: string | null;
  user_id?: string | null;
  id_instruktora?: number | null;
}

export async function fetchStudents(instructorId: number): Promise<StudentProfile[]> {
  if (!supabase) return [];

  const [{ data, error }, { data: instructorUserRows }] = await Promise.all([
    supabase
      .from('kursanci')
      .select('id, imie, nazwisko, telefon, email, kategoria, pkk, id_instruktora, user_id')
      .eq('id_instruktora', instructorId)
      .order('nazwisko', { ascending: true }),
    supabase
      .from('instruktorzy')
      .select('user_id'),
  ]);

  if (error) throw error;
  const instructorUserIds = new Set(
    (instructorUserRows || [])
      .map((row) => row.user_id)
      .filter((uid): uid is string => Boolean(uid)),
  );
  return (data || []).filter((student) => !student.user_id || !instructorUserIds.has(student.user_id));
}

// ─────────────────────────────────────────────────────────────────────────────
// JEDNA TABELA: DYSPOZYCJE I GRAFIK INSTRUKTORÓW
// ─────────────────────────────────────────────────────────────────────────────
// status: 'szkic' | 'oczekuje' (zgłoszona do admina) | 'zatwierdzona' (grafik) | 'odrzucona'
export type DispositionStatus = 'szkic' | 'oczekuje' | 'zatwierdzona' | 'odrzucona';

export interface InstructorDisposition {
  id?: number;
  id_instruktora: number;
  data: string; // YYYY-MM-DD
  godzina_od: string; // "08:00" lub "08:00:00"
  godzina_do: string; // "16:00" lub "16:00:00"
  status: DispositionStatus;
  uwagi?: string | null;
}

// Kompatybilność wsteczna typów
export type OfficialScheduleEntry = InstructorDisposition;
export interface WeeklyScheduleDay {
  id?: number;
  id_instruktora: number;
  dzien_tygodnia: number;
  godzina_od: string;
  godzina_do: string;
  aktywny: boolean;
}
export interface AvailabilityException {
  id: number;
  id_instruktora: number;
  data: string;
  typ: 'wolne' | 'praca';
  godzina_od?: string | null;
  godzina_do?: string | null;
  powod?: string | null;
}

export interface RideReservation {
  id: number;
  id_instruktora: number;
  id_kursanta?: number | null;
  data: string; // ISO date string e.g. "2026-11-06T10:00:00"
  godzina_do?: string | null;
  typ_jazdy?: string | null;
  uwagi?: string | null;
  kursant?: {
    imie: string;
    nazwisko: string;
    telefon?: string | null;
  };
}

const LEGACY_RIDE_DURATION_MINUTES = 120;

function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getMaxBookingDate(now: Date = new Date()): Date {
  const maxDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  maxDate.setFullYear(maxDate.getFullYear() + 100);
  return maxDate;
}

export function isBookingDateAllowed(dateStr: string, now: Date = new Date()): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;

  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return false;
  }

  return dateStr > toLocalDateKey(now);
}

function timeToMinutes(time: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?$/.exec(time);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function addMinutesToTime(time: string, minutes: number): string {
  const startMinutes = timeToMinutes(time);
  if (startMinutes === null) return time;
  const endMinutes = (startMinutes + minutes) % (24 * 60);
  return `${String(Math.floor(endMinutes / 60)).padStart(2, '0')}:${String(endMinutes % 60).padStart(2, '0')}`;
}

export function getRideDurationMinutes(startTime: string, endTime?: string | null): number {
  const startMinutes = timeToMinutes(startTime);
  const endMinutes = timeToMinutes(endTime || addMinutesToTime(startTime, LEGACY_RIDE_DURATION_MINUTES));
  if (startMinutes === null || endMinutes === null) return LEGACY_RIDE_DURATION_MINUTES;
  const duration = endMinutes > startMinutes
    ? endMinutes - startMinutes
    : endMinutes + 24 * 60 - startMinutes;
  return duration || LEGACY_RIDE_DURATION_MINUTES;
}

export function formatRideTimeRange(startTime: string, endTime?: string | null): string {
  const start = startTime.slice(0, 5);
  const end = (endTime || addMinutesToTime(start, LEGACY_RIDE_DURATION_MINUTES)).slice(0, 5);
  return `${start}–${end}`;
}

export function parseRideTimestamp(dataStr?: string | null): { dateStr: string; timeStr: string } {
  if (!dataStr) {
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    return { dateStr: `${y}-${m}-${d}`, timeStr: '10:00' };
  }

  const str = String(dataStr).trim().replace(' ', 'T');
  if (str.includes('T')) {
    const parts = str.split('T');
    const dateStr = parts[0];
    const timePart = parts[1] || '10:00';
    const timeStr = timePart.slice(0, 5);
    return { dateStr, timeStr };
  }

  const d = new Date(str);
  if (!isNaN(d.getTime())) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return { dateStr: `${y}-${m}-${day}`, timeStr: `${hh}:${mm}` };
  }

  return { dateStr: String(dataStr).slice(0, 10), timeStr: '10:00' };
}

export const DAYS_OF_WEEK = [
  { id: 1, name: 'Poniedziałek', short: 'Pn' },
  { id: 2, name: 'Wtorek', short: 'Wt' },
  { id: 3, name: 'Środa', short: 'Śr' },
  { id: 4, name: 'Czwartek', short: 'Cz' },
  { id: 5, name: 'Piątek', short: 'Pt' },
  { id: 6, name: 'Sobota', short: 'Sb' },
  { id: 7, name: 'Niedziela', short: 'Nd' },
];

export const DEFAULT_INSTRUCTORS: Instructor[] = [
  { id: 2, imie: 'Marek', nazwisko: 'Nowak', telefon: '601 234 567' },
  { id: 3, imie: 'Anna', nazwisko: 'Wiśniewska', telefon: '602 345 678' },
  { id: 4, imie: 'Piotr', nazwisko: 'Kowalski', telefon: '603 456 789' },
];

export async function fetchInstructors(): Promise<Instructor[]> {
  if (!supabase) return DEFAULT_INSTRUCTORS;
  try {
    const { data, error } = await supabase.from('instruktorzy').select('*').order('id', { ascending: true });
    if (error || !data || data.length === 0) return DEFAULT_INSTRUCTORS;
    return data;
  } catch {
    return DEFAULT_INSTRUCTORS;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// OPERACJE NA JEDNEJ TABELI: dyspozycje_instruktorow
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Pobiera wszystkie dyspozycje dla wszystkich instruktorów na dany miesiąc (widok panelu administratora)
 */
export async function fetchAllDispositionsForMonth(
  year: number,
  month: number
): Promise<InstructorDisposition[]> {
  const monthStr = String(month).padStart(2, '0');
  const startDate = `${year}-${monthStr}-01`;
  const lastDay = new Date(year, month, 0).getDate();
  const endDate = `${year}-${monthStr}-${String(lastDay).padStart(2, '0')}`;

  const getLocal = (): InstructorDisposition[] => {
    const list: InstructorDisposition[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('disp_list_') && key.endsWith(`_${year}_${month}`)) {
        try {
          const arr = JSON.parse(localStorage.getItem(key) || '[]');
          list.push(...arr);
        } catch {
          // ignore
        }
      }
    }
    return list;
  };

  if (!supabase) return getLocal();

  try {
    const { data, error } = await supabase
      .from('dyspozycje_instruktorow')
      .select('*')
      .gte('data', startDate)
      .lte('data', endDate)
      .order('data', { ascending: true });

    if (error || !data) return getLocal();
    // Dołącz dane z localStorage jeśli były wprowadzane w sesji demo
    const local = getLocal();
    const map = new Map<string, InstructorDisposition>();
    data.forEach((d) => map.set(`${d.id_instruktora}_${d.data}`, d));
    local.forEach((l) => map.set(`${l.id_instruktora}_${l.data}`, l));
    return Array.from(map.values());
  } catch {
    return getLocal();
  }
}

export async function fetchDispositionsForMonth(
  instructorId: number,
  year: number,
  month: number
): Promise<InstructorDisposition[]> {
  const monthStr = String(month).padStart(2, '0');
  const startDate = `${year}-${monthStr}-01`;
  const lastDay = new Date(year, month, 0).getDate();
  const endDate = `${year}-${monthStr}-${String(lastDay).padStart(2, '0')}`;

  const getLocal = (): InstructorDisposition[] => {
    const local = localStorage.getItem(`disp_list_${instructorId}_${year}_${month}`);
    return local ? JSON.parse(local) : [];
  };

  if (!supabase) return getLocal();

  try {
    const { data, error } = await supabase
      .from('dyspozycje_instruktorow')
      .select('*')
      .eq('id_instruktora', instructorId)
      .gte('data', startDate)
      .lte('data', endDate)
      .order('data', { ascending: true });

    if (error || !data || data.length === 0) return getLocal();
    return data;
  } catch {
    return getLocal();
  }
}

/**
 * Zapisuje lub aktualizuje dyspozycje na dany miesiąc (np. wysłanie ze statusem 'oczekuje')
 */
export async function saveDispositionsForMonth(params: {
  instructorId: number;
  year: number;
  month: number;
  days: { data: string; godzina_od: string; godzina_do: string }[];
  status: DispositionStatus;
  uwagi?: string;
}): Promise<{ success: boolean; error?: string; savedToDatabase: boolean }> {
  const monthStr = String(params.month).padStart(2, '0');
  const startDate = `${params.year}-${monthStr}-01`;
  const lastDay = new Date(params.year, params.month, 0).getDate();
  const endDate = `${params.year}-${monthStr}-${String(lastDay).padStart(2, '0')}`;
  const today = new Date();
  const todayKey = toLocalDateKey(today);

  if (endDate < todayKey) {
    return {
      success: false,
      savedToDatabase: false,
      error: 'Nie można zapisać dyspozycji za miniony miesiąc.',
    };
  }
  if (params.days.some((day) => day.data < todayKey)) {
    return {
      success: false,
      savedToDatabase: false,
      error: 'Nie można zapisać dyspozycji dla minionych dni.',
    };
  }

  const rows: InstructorDisposition[] = params.days.map((d, idx) => ({
    id: Date.now() + idx,
    id_instruktora: params.instructorId,
    data: d.data,
    godzina_od: d.godzina_od.length === 5 ? `${d.godzina_od}:00` : d.godzina_od,
    godzina_do: d.godzina_do.length === 5 ? `${d.godzina_do}:00` : d.godzina_do,
    status: params.status,
    uwagi: params.uwagi || null,
  }));

  // Zapisz lokalnie w pamięci przeglądarki (fallback offline)
  const localKey = `disp_list_${params.instructorId}_${params.year}_${params.month}`;
  let existingLocalRows: InstructorDisposition[] = [];
  try {
    const storedRows: unknown = JSON.parse(localStorage.getItem(localKey) || '[]');
    if (Array.isArray(storedRows)) {
      existingLocalRows = storedRows;
    }
  } catch {
    existingLocalRows = [];
  }
  const preservedPastRows = existingLocalRows.filter((item) => item.data < todayKey);
  localStorage.setItem(localKey, JSON.stringify([...preservedPastRows, ...rows]));

  if (!supabase) {
    return { success: true, savedToDatabase: false, error: 'Brak konfiguracji klienta Supabase' };
  }

  try {
    // Zachowaj minione dni i zastąp wyłącznie bieżące/przyszłe wpisy.
    const replaceFromDate = startDate < todayKey ? todayKey : startDate;
    const { error: delError } = await supabase
      .from('dyspozycje_instruktorow')
      .delete()
      .eq('id_instruktora', params.instructorId)
      .gte('data', replaceFromDate)
      .lte('data', endDate);

    if (delError) {
      console.error('Błąd usuwania poprzednich dyspozycji z Supabase:', delError);
      return { success: true, savedToDatabase: false, error: delError.message };
    }

    // 2. Wstaw nowe wpisy
    if (rows.length > 0) {
      const insertData = rows.map(({ id: _ignored, ...rest }) => rest);
      const { error: insError } = await supabase.from('dyspozycje_instruktorow').insert(insertData);
      if (insError) {
        console.error('Błąd wstawiania dyspozycji do Supabase:', insError);
        return { success: true, savedToDatabase: false, error: insError.message };
      }
    }

    return { success: true, savedToDatabase: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn('Błąd połączenia z bazą Supabase przy zapisie dyspozycji:', msg);
    return { success: true, savedToDatabase: false, error: msg };
  }
}

/**
 * Pobiera zatwierdzony grafik (status = 'zatwierdzona') dla instruktora
 */
export async function fetchOfficialSchedule(
  instructorId: number,
  startDate?: string,
  endDate?: string
): Promise<InstructorDisposition[]> {
  const getLocal = (): InstructorDisposition[] => {
    const list: InstructorDisposition[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(`disp_list_${instructorId}_`)) {
        try {
          const arr: InstructorDisposition[] = JSON.parse(localStorage.getItem(key) || '[]');
          list.push(...arr.filter((item) => item.status === 'zatwierdzona'));
        } catch {
          // ignore
        }
      }
    }
    return list;
  };

  if (!supabase) return getLocal();

  try {
    let query = supabase
      .from('dyspozycje_instruktorow')
      .select('*')
      .eq('id_instruktora', instructorId)
      .eq('status', 'zatwierdzona')
      .order('data', { ascending: true });

    if (startDate) query = query.gte('data', startDate);
    if (endDate) query = query.lte('data', endDate);

    const { data, error } = await query;
    if (error || !data || data.length === 0) return getLocal();
    return data;
  } catch {
    return getLocal();
  }
}

/**
 * Administrator zatwierdza lub modyfikuje godziny konkretnego dnia dyspozycji
 */
export async function updateDispositionStatusByAdmin(
  instructorId: number,
  dateStr: string,
  newStatus: DispositionStatus,
  hours?: { start: string; end: string }
): Promise<boolean> {
  // Aktualizacja w localStorage
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith(`disp_list_${instructorId}_`)) {
      try {
        const arr: InstructorDisposition[] = JSON.parse(localStorage.getItem(key) || '[]');
        const updated = arr.map((item) => {
          if (item.data === dateStr) {
            return {
              ...item,
              status: newStatus,
              godzina_od: hours?.start ? `${hours.start}:00` : item.godzina_od,
              godzina_do: hours?.end ? `${hours.end}:00` : item.godzina_do,
            };
          }
          return item;
        });
        localStorage.setItem(key, JSON.stringify(updated));
      } catch {
        // ignore
      }
    }
  }

  if (!supabase) return true;

  try {
    const updatePayload: Partial<InstructorDisposition> = {
      status: newStatus,
    };
    if (hours) {
      updatePayload.godzina_od = hours.start.length === 5 ? `${hours.start}:00` : hours.start;
      updatePayload.godzina_do = hours.end.length === 5 ? `${hours.end}:00` : hours.end;
    }

    const { error } = await supabase
      .from('dyspozycje_instruktorow')
      .update(updatePayload)
      .eq('id_instruktora', instructorId)
      .eq('data', dateStr);

    if (error) throw error;

    const { data: instructor } = await supabase
      .from('instruktorzy')
      .select('user_id')
      .eq('id', instructorId)
      .maybeSingle();
    if (instructor?.user_id) {
      await createNotification({
        recipientUserId: instructor.user_id,
        recipientRole: 'instructor',
        type: newStatus === 'zatwierdzona' ? 'disposition_approved' : 'disposition_rejected',
        title: newStatus === 'zatwierdzona'
          ? 'Dyspozycja została zaakceptowana'
          : 'Dyspozycja została odrzucona',
        message: newStatus === 'zatwierdzona'
          ? `Administrator zaakceptował grafik na dzień ${dateStr}.`
          : `Administrator odrzucił dyspozycję na dzień ${dateStr}.`,
        referenceId: `${instructorId}-${dateStr}`,
      });
    }
    return true;
  } catch (err) {
    console.warn('Błąd updateDispositionStatusByAdmin:', err);
    return true;
  }
}

// Pomocnicze funkcje kompatybilności
export async function fetchWeeklySchedule(_instructorId: number): Promise<WeeklyScheduleDay[]> {
  return [];
}

export async function fetchExceptions(_instructorId?: number): Promise<AvailabilityException[]> {
  return [];
}

// ─────────────────────────────────────────────────────────────────────────────
// REZERWACJE JAZD I SLOTY
// ─────────────────────────────────────────────────────────────────────────────

export async function fetchBookedRides(instructorId?: number): Promise<RideReservation[]> {
  if (!supabase) return [];
  try {
    let query = supabase.from('jazdy').select('*').order('data', { ascending: true });
    if (instructorId) {
      query = query.eq('id_instruktora', instructorId);
    }
    const { data: rides, error } = await query;
    if (error || !rides) return [];

    const studentIds = Array.from(new Set(rides.map((r) => r.id_kursanta).filter(Boolean)));
    const studentsMap = new Map<number, { imie: string; nazwisko: string; telefon?: string | null }>();

    if (studentIds.length > 0) {
      const { data: students } = await supabase
        .from('kursanci')
        .select('id, imie, nazwisko, telefon')
        .in('id', studentIds);

      if (students) {
        students.forEach((s) => studentsMap.set(s.id, s));
      }
    }

    return rides.map((r) => ({
      ...r,
      kursant: r.id_kursanta ? studentsMap.get(r.id_kursanta) : undefined,
    }));
  } catch {
    return [];
  }
}

export function isRideTimeAvailable(
  dateStr: string,
  instructorId: number,
  startTime: string,
  endTime: string,
  bookedRides: RideReservation[] = [],
  officialSchedules: InstructorDisposition[] = [],
  now: Date = new Date(),
): boolean {
  if (!instructorId || !isBookingDateAllowed(dateStr, now)) return false;

  const startMinutes = timeToMinutes(startTime);
  const endMinutes = timeToMinutes(endTime);
  if (startMinutes === null || endMinutes === null || endMinutes <= startMinutes) return false;

  const dayEntry = officialSchedules.find(
    (e) => e.id_instruktora === instructorId && e.data === dateStr && e.status === 'zatwierdzona'
  );
  if (!dayEntry) return false;

  const shiftStart = timeToMinutes(dayEntry.godzina_od);
  const shiftEnd = timeToMinutes(dayEntry.godzina_do);
  if (
    shiftStart === null
    || shiftEnd === null
    || shiftEnd <= shiftStart
    || startMinutes < shiftStart
    || endMinutes > shiftEnd
  ) {
    return false;
  }

  return !bookedRides.some((ride) => {
    if (ride.id_instruktora !== instructorId) return false;
    const parsed = parseRideTimestamp(ride.data);
    if (parsed.dateStr !== dateStr) return false;

    const rideStart = timeToMinutes(parsed.timeStr);
    if (rideStart === null) return false;
    let rideEnd = timeToMinutes(
      ride.godzina_do || addMinutesToTime(parsed.timeStr, LEGACY_RIDE_DURATION_MINUTES),
    );
    if (rideEnd === null) return false;
    if (rideEnd <= rideStart) rideEnd += 24 * 60;
    return startMinutes < rideEnd && endMinutes > rideStart;
  });
}

export async function bookRideInDatabase(params: {
  instructorId: number;
  dateStr: string;
  startTime: string;
  endTime: string;
  type?: string;
  notes?: string;
  studentId?: number | null;
}): Promise<{ success: boolean; error?: string; ride?: RideReservation }> {
  if (!isBookingDateAllowed(params.dateStr)) {
    return { success: false, error: 'Można rezerwować wyłącznie przyszłe terminy.' };
  }
  if (!params.studentId) {
    return { success: false, error: 'Wybierz kursanta przypisanego do instruktora.' };
  }
  const startMinutes = timeToMinutes(params.startTime);
  const endMinutes = timeToMinutes(params.endTime);
  if (startMinutes === null || endMinutes === null || endMinutes <= startMinutes) {
    return { success: false, error: 'Godzina zakończenia musi być późniejsza niż godzina rozpoczęcia.' };
  }
  if (!supabase) {
    return {
      success: false,
      error: 'Brak połączenia z bazą. Jazdy nie zostały zapisane.',
    };
  }

  try {
    const { data: assignedStudent, error: assignmentError } = await supabase
      .from('kursanci')
      .select('id')
      .eq('id', params.studentId)
      .eq('id_instruktora', params.instructorId)
      .maybeSingle();

    if (assignmentError) {
      return { success: false, error: assignmentError.message };
    }
    if (!assignedStudent) {
      return {
        success: false,
        error: 'Możesz umówić jazdę tylko kursantowi przypisanemu do Ciebie.',
      };
    }
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Nie udało się sprawdzić przypisania kursanta.',
    };
  }

  const officialSchedules = await fetchOfficialSchedule(
    params.instructorId,
    params.dateStr,
    params.dateStr
  );
  if (!isRideTimeAvailable(
    params.dateStr,
    params.instructorId,
    params.startTime,
    params.endTime,
    [],
    officialSchedules
  )) {
    return { success: false, error: 'Wybrany przedział musi mieścić się w zatwierdzonym grafiku instruktora.' };
  }

  const timestamp = `${params.dateStr}T${params.startTime}:00`;

  try {
    if (params.studentId) {
      const start = `${params.dateStr}T00:00:00`;
      const end = `${params.dateStr}T23:59:59`;
      const { data: studentRides, error: studentRidesError } = await supabase
        .from('jazdy')
        .select('id')
        .eq('id_kursanta', params.studentId)
        .gte('data', start)
        .lte('data', end);

      if (studentRidesError) {
        return { success: false, error: studentRidesError.message };
      }
      if ((studentRides || []).length > 0) {
        return {
          success: false,
          error: 'Kursant ma już zaplanowaną jazdę tego dnia.',
        };
      }
    }

    const { data: existingRides, error: ridesError } = await supabase
      .from('jazdy')
      .select('id, data, godzina_do')
      .eq('id_instruktora', params.instructorId);

    if (ridesError) {
      return { success: false, error: ridesError.message };
    }

    const bookedRidesForInstructor: RideReservation[] = (existingRides || []).map((ride) => ({
      id: ride.id,
      id_instruktora: params.instructorId,
      data: ride.data,
      godzina_do: ride.godzina_do,
    }));
    if (!isRideTimeAvailable(
      params.dateStr,
      params.instructorId,
      params.startTime,
      params.endTime,
      bookedRidesForInstructor,
      officialSchedules
    )) {
      return {
        success: false,
        error: 'Wybrany przedział koliduje z inną jazdą instruktora.',
      };
    }

    const { data, error } = await supabase
      .from('jazdy')
      .insert({
        id_instruktora: params.instructorId,
        id_kursanta: params.studentId || null,
        data: timestamp,
        godzina_do: params.endTime,
        typ_jazdy: params.type || 'Jazda szkoleniowa',
        uwagi: params.notes || null,
      })
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        return { success: false, error: 'Termin u tego instruktora jest już zajęty.' };
      }
      return { success: false, error: error.message };
    }

    if (params.studentId) {
      const { data: student } = await supabase
        .from('kursanci')
        .select('user_id')
        .eq('id', params.studentId)
        .maybeSingle();
      if (student?.user_id) {
        await createNotification({
          recipientUserId: student.user_id,
          recipientRole: 'student',
          type: 'ride_assigned',
          title: 'Nowa jazda została przypisana',
          message: `Masz zaplanowaną jazdę: ${params.dateStr}, ${params.startTime}–${params.endTime}.`,
          referenceId: data.id,
        });
      }
    }

    return { success: true, ride: data };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Błąd zapisu' };
  }
}

export async function updateRideInDatabase(params: {
  instructorId: number;
  rideId: number;
  studentId: number;
  dateStr: string;
  startTime: string;
  endTime: string;
}): Promise<{ success: boolean; error?: string; ride?: RideReservation }> {
  if (!isBookingDateAllowed(params.dateStr)) {
    return { success: false, error: 'Można ustawić jazdę wyłącznie na przyszły termin.' };
  }
  const startMinutes = timeToMinutes(params.startTime);
  const endMinutes = timeToMinutes(params.endTime);
  if (startMinutes === null || endMinutes === null || endMinutes <= startMinutes) {
    return { success: false, error: 'Godzina zakończenia musi być późniejsza niż godzina rozpoczęcia.' };
  }
  if (!supabase) {
    return { success: false, error: 'Brak połączenia z bazą. Zmiany nie zostały zapisane.' };
  }

  try {
    const { data: assignedStudent, error: assignmentError } = await supabase
      .from('kursanci')
      .select('id')
      .eq('id', params.studentId)
      .eq('id_instruktora', params.instructorId)
      .maybeSingle();

    if (assignmentError) return { success: false, error: assignmentError.message };
    if (!assignedStudent) {
      return { success: false, error: 'Możesz przypisać jazdę tylko kursantowi przypisanemu do Ciebie.' };
    }

    const officialSchedules = await fetchOfficialSchedule(
      params.instructorId,
      params.dateStr,
      params.dateStr,
    );
    if (!isRideTimeAvailable(
      params.dateStr,
      params.instructorId,
      params.startTime,
      params.endTime,
      [],
      officialSchedules,
    )) {
      return { success: false, error: 'Wybrany przedział musi mieścić się w zatwierdzonym grafiku instruktora.' };
    }

    const dayStart = `${params.dateStr}T00:00:00`;
    const dayEnd = `${params.dateStr}T23:59:59`;
    const { data: studentRides, error: studentRidesError } = await supabase
      .from('jazdy')
      .select('id')
      .eq('id_kursanta', params.studentId)
      .gte('data', dayStart)
      .lte('data', dayEnd);

    if (studentRidesError) return { success: false, error: studentRidesError.message };
    if ((studentRides || []).some((ride) => ride.id !== params.rideId)) {
      return { success: false, error: 'Kursant ma już zaplanowaną inną jazdę tego dnia.' };
    }

    const { data: existingRides, error: ridesError } = await supabase
      .from('jazdy')
      .select('id, data, godzina_do')
      .eq('id_instruktora', params.instructorId);

    if (ridesError) return { success: false, error: ridesError.message };

    const bookedRides: RideReservation[] = (existingRides || [])
      .filter((ride) => ride.id !== params.rideId)
      .map((ride) => ({
        id: ride.id,
        id_instruktora: params.instructorId,
        data: ride.data,
        godzina_do: ride.godzina_do,
      }));

    if (!isRideTimeAvailable(
      params.dateStr,
      params.instructorId,
      params.startTime,
      params.endTime,
      bookedRides,
      officialSchedules,
    )) {
      return { success: false, error: 'Wybrany przedział koliduje z inną jazdą instruktora.' };
    }

    const { data, error } = await supabase
      .from('jazdy')
      .update({
        id_kursanta: params.studentId,
        data: `${params.dateStr}T${params.startTime}:00`,
        godzina_do: params.endTime,
      })
      .eq('id', params.rideId)
      .eq('id_instruktora', params.instructorId)
      .select()
      .maybeSingle();

    if (error) return { success: false, error: error.message };
    if (!data) return { success: false, error: 'Nie znaleziono jazdy do edycji.' };

    const { data: student } = await supabase
      .from('kursanci')
      .select('user_id')
      .eq('id', params.studentId)
      .maybeSingle();
    if (student?.user_id) {
      await createNotification({
        recipientUserId: student.user_id,
        recipientRole: 'student',
        type: 'ride_updated',
        title: 'Termin jazdy został zmieniony',
        message: `Nowy termin: ${params.dateStr}, ${params.startTime}–${params.endTime}.`,
        referenceId: params.rideId,
      });
    }
    return { success: true, ride: data };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Nie udało się edytować jazdy.' };
  }
}

export async function deleteRideInDatabase(params: {
  instructorId: number;
  rideId: number;
}): Promise<{ success: boolean; error?: string }> {
  if (!supabase) {
    return { success: false, error: 'Brak połączenia z bazą. Jazda nie została usunięta.' };
  }

  try {
    const { data: rideBeforeDelete } = await supabase
      .from('jazdy')
      .select('id, id_kursanta, data')
      .eq('id', params.rideId)
      .eq('id_instruktora', params.instructorId)
      .maybeSingle();

    let studentUserId: string | null = null;
    if (rideBeforeDelete?.id_kursanta) {
      const { data: student } = await supabase
        .from('kursanci')
        .select('user_id')
        .eq('id', rideBeforeDelete.id_kursanta)
        .maybeSingle();
      studentUserId = student?.user_id || null;
    }

    const { data, error } = await supabase
      .from('jazdy')
      .delete()
      .eq('id', params.rideId)
      .eq('id_instruktora', params.instructorId)
      .select('id')
      .maybeSingle();

    if (error) return { success: false, error: error.message };
    if (!data) return { success: false, error: 'Nie znaleziono jazdy do usunięcia.' };

    if (studentUserId) {
      await createNotification({
        recipientUserId: studentUserId,
        recipientRole: 'student',
        type: 'ride_cancelled',
        title: 'Jazda została odwołana',
        message: rideBeforeDelete?.data
          ? `Odwołano wcześniej zaplanowaną jazdę (${rideBeforeDelete.data.slice(0, 16).replace('T', ' ')}).`
          : 'Odwołano wcześniej zaplanowaną jazdę.',
        referenceId: params.rideId,
      });
    }
    return { success: true };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Nie udało się usunąć jazdy.' };
  }
}
