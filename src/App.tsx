import React, { useState, useCallback, useEffect } from 'react';
import type { NavSection, Termin, Drive, Student, School } from './types';
import { MOCK_STUDENT, MOCK_DOCUMENTS } from './mockData';

import Topbar from './components/Topbar';
import Sidebar from './components/Sidebar';
import SectionStart from './components/SectionStart';
import SectionDokumenty from './components/SectionDokumenty';
import SectionSzkola from './components/SectionSzkola';
import SectionInfo from './components/SectionInfo';
import SectionJazdy from './components/SectionJazdy';
import SectionDane from './components/SectionDane';
import Modal from './components/Modal';
import Toast, { type ToastMessage } from './components/Toast';
import LoginScreen, { type UserSession } from './components/LoginScreen';
import AdminLoginScreen from './components/AdminLoginScreen';
import { InstructorPanel } from './components/InstructorPanel';
import { OwnerPanel } from './components/OwnerPanel';
import { supabase } from './lib/supabase';
import NotificationCenter from './components/NotificationCenter';
import { fetchSchool } from './lib/schoolService';
import {
  fetchInstructors,
  fetchBookedRides,
  parseRideTimestamp,
  formatRideTimeRange,
  getRideDurationMinutes,
  type Instructor,
  type RideReservation,
} from './lib/bookingService';

// ─── Helpers ───────────────────────────────────────────────────────────────
function uid() {
  return Math.random().toString(36).slice(2, 9);
}

function withTimeout<T>(promise: Promise<T>, milliseconds: number): Promise<T> {
  let timeoutId: number | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timeoutId = window.setTimeout(
      () => reject(new Error(`Operacja przekroczyła limit czasu (${milliseconds} ms).`)),
      milliseconds,
    );
  });

  return Promise.race([promise, timeout]).finally(() => {
    if (timeoutId !== undefined) window.clearTimeout(timeoutId);
  });
}

function clearStaleSupabaseAuthStorage() {
  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index);
    if (key?.startsWith('sb-') && key.endsWith('-auth-token')) {
      localStorage.removeItem(key);
      index -= 1;
    }
  }
}

const STUDENT_SECTION_STORAGE_KEY = 'drivepro_student_section';

// ─── App ───────────────────────────────────────────────────────────────────
const App: React.FC = () => {
  const [today] = useState(() => new Date());
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);
  const [adminPanelRequested, setAdminPanelRequested] = useState(
    () => import.meta.env.DEV && new URLSearchParams(window.location.search).has('owner-preview'),
  );
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [isRestoringSession, setIsRestoringSession] = useState<boolean>(() => Boolean(supabase));
  const [activeSection, setActiveSection] = useState<NavSection>(() => {
    const saved = sessionStorage.getItem(STUDENT_SECTION_STORAGE_KEY);
    if (
      saved === 'start' ||
      saved === 'jazdy' ||
      saved === 'dokumenty' ||
      saved === 'szkola' ||
      saved === 'info' ||
      saved === 'dane'
    ) {
      return saved;
    }
    return 'start';
  });
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [school, setSchool] = useState<School | null>(null);
  const [schoolLoadedForUserId, setSchoolLoadedForUserId] = useState<string | null>(null);
  const [schoolError, setSchoolError] = useState<string | null>(null);
  const [drives, setDrives] = useState<Drive[]>([]);
  const [terminy, setTerminy] = useState<Termin[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // ── Zapis aktywnej zakładki kursanta w sessionStorage ───────────────────
  useEffect(() => {
    sessionStorage.setItem(STUDENT_SECTION_STORAGE_KEY, activeSection);
  }, [activeSection]);

  // ── Przywracanie zalogowanej sesji Supabase po odświeżeniu strony ─────────
  useEffect(() => {
    const client = supabase;
    if (!client) return;
    let isMounted = true;

    const restoreSession = async () => {
      try {
        let sessionResult: Awaited<ReturnType<typeof client.auth.getSession>>;
        try {
          sessionResult = await withTimeout(client.auth.getSession(), 6000);
        } catch (error) {
          clearStaleSupabaseAuthStorage();
          throw error;
        }
        const { data: { session }, error } = sessionResult;
        if (!isMounted) return;

        if (error || !session?.user) {
          if (error) clearStaleSupabaseAuthStorage();
          setCurrentUser(null);
          setIsAdminAuthenticated(false);
          return;
        }

        const user = session.user;

        // 1. Panel właściciela / administratora
        if (user.app_metadata?.role === 'admin') {
          setCurrentUser(null);
          setAdminPanelRequested(true);
          setIsAdminAuthenticated(true);
          return;
        }

        // 2. Instruktor lub Kursant
        const [{ data: insData }, { data: studentData }] = await Promise.all([
          client
            .from('instruktorzy')
            .select('*')
            .eq('user_id', user.id)
            .maybeSingle(),
          client
            .from('kursanci')
            .select('*')
            .eq('user_id', user.id)
            .maybeSingle(),
        ]);

        if (!isMounted) return;

        if (insData) {
          setCurrentUser({
            role: 'instructor',
            id: insData.id,
            name: `${insData.imie} ${insData.nazwisko}`,
            email: user.email || undefined,
            phone: insData.telefon || undefined,
            instructor: insData,
          });
          setIsAdminAuthenticated(false);
          setAdminPanelRequested(false);
          return;
        }

        if (studentData) {
          setCurrentUser({
            role: 'student',
            id: studentData.id,
            name: `${studentData.imie} ${studentData.nazwisko}`,
            email: studentData.email || user.email || undefined,
            phone: studentData.telefon || undefined,
            student: studentData,
          });
          setIsAdminAuthenticated(false);
          setAdminPanelRequested(false);
        }
      } catch (err) {
        console.error('Błąd przywracania sesji:', err);
      } finally {
        if (isMounted) {
          setIsRestoringSession(false);
        }
      }
    };

    void restoreSession();

    const { data: { subscription } } = client.auth.onAuthStateChange((event) => {
      if (!isMounted) return;
      if (event === 'SIGNED_OUT') {
        setCurrentUser(null);
        setIsAdminAuthenticated(false);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (currentUser?.role !== 'student') return;

    let isActive = true;

    fetchSchool()
      .then((loadedSchool) => {
        if (!isActive) return;
        if (!loadedSchool) {
          setSchoolError('Nie znaleziono danych szkoły. Uruchom migrację Supabase i spróbuj ponownie.');
          setSchool(null);
          return;
        }
        setSchoolError(null);
        setSchool(loadedSchool);
      })
      .catch((error: unknown) => {
        if (!isActive) return;
        setSchool(null);
        setSchoolError(
          error instanceof Error ? `Nie udało się pobrać danych szkoły: ${error.message}` : 'Nie udało się pobrać danych szkoły.',
        );
      })
      .finally(() => {
        if (isActive) setSchoolLoadedForUserId(String(currentUser.id));
      });

    return () => {
      isActive = false;
    };
  }, [currentUser]);

  // ── Dynamiczny tytuł strony zależny od roli/panelu ─────────────────────────
  useEffect(() => {
    if (isRestoringSession) {
      document.title = 'DrivePro · Ładowanie...';
      return;
    }

    if (!currentUser) {
      if (adminPanelRequested) {
        document.title = 'DrivePro · Panel właściciela';
      } else {
        document.title = 'DrivePro · Logowanie';
      }
      return;
    }

    if (currentUser.role === 'instructor') {
      document.title = 'DrivePro · Panel instruktora';
      return;
    }

    document.title = 'DrivePro · Panel kursanta';
  }, [currentUser, adminPanelRequested, isRestoringSession]);

  // Pobieranie danych z Supabase przy zmianie użytkownika / starcie
  useEffect(() => {
    async function loadData() {
      const [insData, allRidesData] = await Promise.all([
        fetchInstructors(),
        fetchBookedRides(), // wszystkie rezerwacje (do weryfikacji zajętych slotów w kalendarzu rezerwacji)
      ]);

      setInstructors(insData);

      // Dla zalogowanego kursanta pokazujemy tylko JEGO jazdy
      const studentId = currentUser?.role === 'student' ? currentUser.id : undefined;
      const userRides = studentId
        ? allRidesData.filter((r) => r.id_kursanta === studentId)
        : [];

      const loadedDrives: Drive[] = userRides.map((r: RideReservation) => {
        const parsed = parseRideTimestamp(r.data);
        const ins = insData.find((i: Instructor) => i.id === r.id_instruktora);
        const insName = ins ? `${ins.imie} ${ins.nazwisko}` : 'Instruktor';
        const rDate = new Date(r.data);

        return {
          id: r.id,
          date: parsed.dateStr,
          timeRange: formatRideTimeRange(parsed.timeStr, r.godzina_do),
          instructor: insName,
          duration: getRideDurationMinutes(parsed.timeStr, r.godzina_do),
          status: rDate < new Date() ? 'completed' : 'upcoming',
        };
      });

      const loadedTerminy: Termin[] = userRides
        .filter((r: RideReservation) => new Date(r.data) >= new Date())
        .map((r: RideReservation) => {
          const parsed = parseRideTimestamp(r.data);
          const ins = insData.find((i: Instructor) => i.id === r.id_instruktora);
          const insName = ins ? `${ins.imie} ${ins.nazwisko}` : 'Instruktor';

          return {
            id: `db-${r.id}`,
            title: `${r.typ_jazdy || 'Jazda'} (${insName})`,
            date: parsed.dateStr,
            time: formatRideTimeRange(parsed.timeStr, r.godzina_do),
            type: 'ride',
          };
        });

      setDrives(loadedDrives);
      setTerminy(loadedTerminy);
    }

    loadData();
  }, [currentUser]);

  // ── Modals ──────────────────────────────────────────────────────────────
  const [terminOpen, setTerminOpen] = useState(false);

  // Add termin form state
  const [terminName, setTerminName] = useState('');
  const [terminDate, setTerminDate] = useState('');
  const [terminHour, setTerminHour] = useState('');

  // ── Toast helper ────────────────────────────────────────────────────────
  const addToast = useCallback((text: string, type: ToastMessage['type'] = 'success') => {
    const id = uid();
    setToasts((prev) => [...prev, { id, text, type }]);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleLogout = useCallback(async () => {
    if (supabase) {
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error('Błąd wylogowania:', error);
        addToast('Nie udało się wylogować z sesji.', 'error');
        return;
      }
    }
    sessionStorage.removeItem(STUDENT_SECTION_STORAGE_KEY);
    setActiveSection('start');
    setCurrentUser(null);
    setIsAdminAuthenticated(false);
    setAdminPanelRequested(false);
  }, [addToast]);

  if (isRestoringSession) {
    return (
      <main className="login-page">
        <div className="session-loading-card" role="status" aria-live="polite">
          <div className="owner-brand-icon">
            <svg viewBox="0 0 36 36" fill="none">
              <circle cx="18" cy="18" r="15.5" stroke="currentColor" strokeWidth="2.5" />
              <circle cx="18" cy="18" r="4.5" stroke="currentColor" strokeWidth="2.5" />
              <path d="M18 2.5v11m-11.5 13 8-6m14.5 6-8-6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
          </div>
          <div>
            <strong>DrivePro</strong>
            <span>Przywracanie sesji…</span>
          </div>
        </div>
      </main>
    );
  }

  // Jeśli brak zalogowanego użytkownika -> ekran logowania
  if (!currentUser) {
    if (adminPanelRequested) {
      if (isAdminAuthenticated) {
        return (
          <>
            <OwnerPanel onExit={handleLogout} />
            <Toast toasts={toasts} onRemove={removeToast} />
          </>
        );
      }

      return (
        <AdminLoginScreen
          onAuthenticated={() => setIsAdminAuthenticated(true)}
          onCancel={() => setAdminPanelRequested(false)}
        />
      );
    }
    return (
      <LoginScreen
        onLogin={(session) => setCurrentUser(session)}
        onOpenAdmin={() => setAdminPanelRequested(true)}
      />
    );
  }

  // Jeśli zalogowano jako Instruktor -> dedykowany Panel Instruktora
  if (currentUser.role === 'instructor') {
    const activeInstructor: Instructor = currentUser.instructor || {
      id: currentUser.id,
      imie: currentUser.name.split(' ')[0] || 'Instruktor',
      nazwisko: currentUser.name.split(' ').slice(1).join(' ') || '',
      telefon: currentUser.phone,
    };

    return (
      <>
        <InstructorPanel
          instructor={activeInstructor}
          onLogout={handleLogout}
          onNotify={addToast}
        />
        <Toast toasts={toasts} onRemove={removeToast} />
      </>
    );
  }

  const isLoadingSchool = schoolLoadedForUserId !== String(currentUser.id);
  if (isLoadingSchool || !school) {
    return (
      <main className="login-page">
        <div className="session-loading-card" role={schoolError ? 'alert' : 'status'} aria-live="polite">
          <strong>{isLoadingSchool ? 'Pobieranie danych szkoły…' : 'Brak danych szkoły'}</strong>
          <span>{isLoadingSchool ? 'Poczekaj chwilę.' : schoolError || 'Poczekaj chwilę.'}</span>
        </div>
      </main>
    );
  }

  // Zalogowano jako Kursant -> student profile obliczany dynamicznie z faktycznych jazd
  const completedDrives = drives.filter((d) => d.status === 'completed');
  const dynamicHoursCompleted = completedDrives.reduce((acc, d) => acc + d.duration / 60, 0);
  const totalCourseHours = MOCK_STUDENT.hoursTotal || 30;
  const dynamicProgress = totalCourseHours > 0 ? Math.round((dynamicHoursCompleted / totalCourseHours) * 100) : 0;

  const baseStudent = currentUser.student
    ? {
        ...MOCK_STUDENT,
        firstName: currentUser.student.imie,
        lastName: currentUser.student.nazwisko,
        email: currentUser.student.email || currentUser.email || MOCK_STUDENT.email,
        phone: currentUser.student.telefon || MOCK_STUDENT.phone,
        category: currentUser.student.kategoria || MOCK_STUDENT.category,
        pkk: currentUser.student.pkk || undefined,
      }
    : {
        ...MOCK_STUDENT,
        firstName: currentUser.name.split(' ')[0] || MOCK_STUDENT.firstName,
        lastName: currentUser.name.split(' ').slice(1).join(' ') || MOCK_STUDENT.lastName,
        email: currentUser.email || MOCK_STUDENT.email,
      };

  const studentData: Student = {
    ...baseStudent,
    schoolName: school.name,
    hoursCompleted: dynamicHoursCompleted,
    hoursTotal: totalCourseHours,
    courseProgress: dynamicProgress,
  };

  const upcomingDrivesCount = drives.filter((d) => d.status === 'upcoming').length;
  const pendingDocsCount = MOCK_DOCUMENTS.filter((d) => d.status !== 'verified').length;
  const customTerminyCount = terminy.filter((t) => t.type !== 'ride').length;

  const sectionMeta: Record<NavSection, { breadcrumb: string; title: string; subtitle?: string }> = {
    start: {
      breadcrumb: 'PULPIT GŁÓWNY',
      title: `Cześć, ${studentData.firstName}!`,
      subtitle: `Masz ukończone ${studentData.hoursCompleted} z ${studentData.hoursTotal} godz. jazdy — do minimum egzaminacyjnego pozostało ${Math.max(0, studentData.hoursTotal - studentData.hoursCompleted)} godz.`,
    },
    jazdy: {
      breadcrumb: 'MOJE JAZDY',
      title: 'Moje jazdy',
      subtitle: 'Kalendarz zaplanowanych lekcji, nadchodzące terminy i historia odbytych jazd.',
    },
    dokumenty: {
      breadcrumb: 'MOJE DOKUMENTY',
      title: 'Moje dokumenty',
      subtitle: 'Status wymaganych dokumentów i zaświadczeń do kursu.',
    },
    szkola: {
      breadcrumb: 'SZKOŁA JAZDY',
      title: 'Szkoła jazdy',
      subtitle: 'Dane kontaktowe ośrodka, pojazd egzaminacyjny i zespół instruktorów.',
    },
    info: {
      breadcrumb: 'WAŻNE INFORMACJE',
      title: 'Ważne informacje',
      subtitle: 'Regulamin kursu, zasady odwoływania jazd, płatności i wymagania egzaminacyjne.',
    },
    dane: {
      breadcrumb: 'MOJE DANE',
      title: 'Moje dane',
      subtitle: 'Dane osobowe przypisane do profilu kursanta oraz statystyki kursu.',
    },
  };

  const currentSectionMeta = sectionMeta[activeSection];
  const todayFormatted = today.toLocaleDateString('pl-PL', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const handleConfirmTermin = () => {
    if (!terminName || !terminDate || !terminHour) return;
    const newTermin: Termin = {
      id: uid(),
      title: terminName,
      date: terminDate,
      time: terminHour,
      type: 'other',
    };
    setTerminy((prev) => [...prev, newTermin]);
    setTerminOpen(false);
    setTerminName('');
    setTerminDate('');
    setTerminHour('');
    addToast('Termin dodany!', 'success');
  };

  // ── Render sekcji kursanta ───────────────────────────────────────────────
  const renderSection = () => {
    switch (activeSection) {
      case 'start':
        return (
          <SectionStart
            student={studentData}
            school={school}
            terminy={terminy}
            drives={drives}
            documents={MOCK_DOCUMENTS}
            onAddTermin={() => setTerminOpen(true)}
            onNavigate={setActiveSection}
          />
        );
      case 'dokumenty':
        return (
          <SectionDokumenty
            documents={MOCK_DOCUMENTS}
            onAddDocument={() => addToast('Funkcja wgrywania dokumentów wkrótce dostępna', 'info')}
          />
        );
      case 'szkola':
        return <SectionSzkola school={school} instructors={instructors} />;
      case 'info':
        return <SectionInfo />;
      case 'jazdy':
        return (
          <SectionJazdy
            drives={drives}
            student={studentData}
          />
        );
      case 'dane':
        return (
          <SectionDane
            student={studentData}
            documents={MOCK_DOCUMENTS}
            upcomingCount={upcomingDrivesCount}
            examsCount={customTerminyCount}
          />
        );
    }
  };

  return (
    <div className="owner-app-shell student-app-shell">
      <NotificationCenter />
      {/* Topbar */}
      <Topbar
        student={studentData}
        courseProgress={studentData.courseProgress}
        onNavigateDane={() => setActiveSection('dane')}
        onLogout={handleLogout}
      />

      {/* Layout: boczny pasek w stylu zakładek instruktora/admina + główna treść */}
      <div className="student-layout">
        <Sidebar
          active={activeSection}
          onSelect={setActiveSection}
          upcomingRidesCount={upcomingDrivesCount}
          pendingDocsCount={pendingDocsCount}
          hoursCompleted={studentData.hoursCompleted}
          hoursTotal={studentData.hoursTotal}
          category={studentData.category}
        />

        <main className="student-main">
          <div className="student-main-inner">
            <div className="owner-page-heading student-page-heading">
              <div>
                <span className="owner-breadcrumb">
                  PANEL KURSANTA <b>/</b> {currentSectionMeta.breadcrumb}
                </span>
                <h1>{currentSectionMeta.title}</h1>
                {currentSectionMeta.subtitle && (
                  <p className="student-page-subtitle">{currentSectionMeta.subtitle}</p>
                )}
              </div>
              <span className="owner-current-date">{todayFormatted}</span>
            </div>

            {renderSection()}

            <footer className="owner-footer">
              <span>DrivePro</span>
              <i />
              <span>Panel kursanta · {studentData.schoolName}</span>
              <span className="owner-footer-date">{todayFormatted}</span>
            </footer>
          </div>
        </main>
      </div>

      {/* Modal: Dodaj termin */}
      <Modal
        isOpen={terminOpen}
        onClose={() => setTerminOpen(false)}
        title="Dodaj Termin"
        footer={
          <>
            <button className="btn-outline" onClick={() => setTerminOpen(false)}>
              Anuluj
            </button>
            <button className="btn-primary" id="confirmTerminBtn" onClick={handleConfirmTermin}>
              Dodaj termin
            </button>
          </>
        }
      >
        <div>
          <label className="field-label" htmlFor="terminName">
            Nazwa terminu
          </label>
          <input
            className="field-input"
            type="text"
            id="terminName"
            placeholder="np. Egzamin wewnętrzny"
            value={terminName}
            onChange={(e) => setTerminName(e.target.value)}
          />
        </div>
        <div>
          <label className="field-label" htmlFor="terminDate">
            Data
          </label>
          <input
            className="field-input"
            type="date"
            id="terminDate"
            value={terminDate}
            onChange={(e) => setTerminDate(e.target.value)}
          />
        </div>
        <div>
          <label className="field-label" htmlFor="terminHour">
            Godzina
          </label>
          <input
            className="field-input"
            type="time"
            id="terminHour"
            value={terminHour}
            onChange={(e) => setTerminHour(e.target.value)}
          />
        </div>
      </Modal>

      {/* Toasts */}
      <Toast toasts={toasts} onRemove={removeToast} />
    </div>
  );
};

export default App;
