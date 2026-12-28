import { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import CalendarPanel from '../components/CalendarPanel';
import ContactScreen from './ContactScreen';
import DocumentsScreen from './DocumentsScreen';
import DrivingSchoolScreen from './DrivingSchoolScreen';
import AddAppointmentScreen from './AddAppointmentScreen';
import MyAppointmentsScreen from './MyAppointmentsScreen';
import MyDataScreen from './MyDataScreen';
import { COURSE_TOTAL_HOURS, getCourseHoursForEmail } from '../lib/courseProgress';
import { getDrivingLessonsForEmail } from '../lib/drivingLessons';
import styles from '../styles/UserStyles';
import type { Appointment } from '../types/appointment';
import type { DrivingLesson } from '../types/drivingLesson';
import type { ProfileUpdate } from '../types/profile';

type SectionId =
  | 'contact'
  | 'documents'
  | 'school'
  | 'data'
  | 'addAppointment'
  | 'appointments';

type UserScreenProps = {
  email?: string;
  name?: string;
  surname?: string;
  phone?: string;
  onLogout: () => Promise<void>;
  onUpdateProfile: (profile: ProfileUpdate) => Promise<void>;
};

type DrivingLessonsResult = {
  email: string;
  lessons?: DrivingLesson[];
  error?: string;
};

const noDrivingLessons: DrivingLesson[] = [];

const shortcuts: { id: SectionId; title: string; code: string }[] = [
  { id: 'contact', title: 'Kontakt', code: 'TEL' },
  { id: 'documents', title: 'Moje dokumenty', code: 'DOC' },
  { id: 'school', title: 'Moja szkoła jazdy', code: 'OSK' },
  { id: 'data', title: 'Moje dane', code: 'JA' },
];

export default function UserScreen({
  email,
  name,
  surname,
  phone,
  onLogout,
  onUpdateProfile,
}: UserScreenProps) {
  const { height: windowHeight } = useWindowDimensions();
  const [activeSection, setActiveSection] = useState<SectionId | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [courseHours, setCourseHours] = useState<number | null>(null);
  const [progressError, setProgressError] = useState('');
  const [drivingLessonsResult, setDrivingLessonsResult] = useState<DrivingLessonsResult | null>(null);
  const currentDrivingLessonsResult = drivingLessonsResult?.email === email
    ? drivingLessonsResult
    : null;
  const drivingLessons = currentDrivingLessonsResult?.lessons ?? noDrivingLessons;
  const isLoadingDrivingLessons = Boolean(email) && !currentDrivingLessonsResult;
  const displayName = name?.trim() || 'Kursancie';
  const initial = name?.trim().charAt(0).toLocaleUpperCase('pl-PL') || 'U';
  const shortcutHeight = Math.max(72, Math.min(150, (windowHeight - 430) / 2));
  useEffect(() => {
    let isActive = true;

    if (!email) {
      return () => {
        isActive = false;
      };
    }

    getCourseHoursForEmail(email)
      .then((hours) => {
        if (isActive) setCourseHours(hours);
      })
      .catch((error: unknown) => {
        if (!isActive) return;
        setCourseHours(null);
        setProgressError(error instanceof Error ? error.message : 'Nie udało się pobrać postępu kursu.');
      });

    return () => {
      isActive = false;
    };
  }, [email]);

  useEffect(() => {
    let isActive = true;

    if (!email) {
      return () => {
        isActive = false;
      };
    }

    getDrivingLessonsForEmail(email)
      .then((lessons) => {
        if (isActive) setDrivingLessonsResult({ email, lessons });
      })
      .catch((error: unknown) => {
        if (!isActive) return;
        setDrivingLessonsResult({
          email,
          error: error instanceof Error ? error.message : 'Nie udało się pobrać terminów jazd.',
        });
      });

    return () => {
      isActive = false;
    };
  }, [email]);

  useEffect(() => {
    if (!email || drivingLessons.length === 0) return undefined;

    const now = Date.now();
    const nextEndTime = drivingLessons.reduce<number | null>((nextEnd, lesson) => {
      const endTime = Date.parse(lesson.endsAt);
      return endTime > now && (nextEnd === null || endTime < nextEnd)
        ? endTime
        : nextEnd;
    }, null);

    if (nextEndTime === null) return undefined;

    const timeout = setTimeout(() => {
      getCourseHoursForEmail(email)
        .then((hours) => {
          setCourseHours(hours);
          setProgressError('');
        })
        .catch((error: unknown) => {
          setCourseHours(null);
          setProgressError(
            error instanceof Error ? error.message : 'Nie udało się pobrać postępu kursu.',
          );
        });
    }, Math.max(nextEndTime - now + 100, 0));

    return () => clearTimeout(timeout);
  }, [courseHours, drivingLessons, email]);

  const progressPercent = courseHours === null
    ? 0
    : Math.min(Math.round((courseHours / COURSE_TOTAL_HOURS) * 100), 100);
  const progressErrorMessage = email
    ? progressError
    : 'Brak adresu e-mail do pobrania postępu kursu.';
  const drivingLessonsErrorMessage = email
    ? currentDrivingLessonsResult?.error ?? ''
    : 'Brak adresu e-mail do pobrania jazd.';

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.screenContent}
      scrollEnabled={activeSection !== null}
      bounces={false}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View style={styles.brandRow}>
            <Text style={styles.brand}>ProDrive</Text>
            <Pressable
              accessibilityRole="button"
              onPress={onLogout}
              style={styles.logoutButton}
            >
              <Text style={styles.logoutText}>Wyloguj</Text>
            </Pressable>
          </View>

          <View style={styles.profileRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initial}</Text>
            </View>
            <View style={styles.profileCopy}>
              <Text style={styles.greeting}>Cześć, {displayName}!</Text>
              <Text style={styles.profileSubtitle}>
                {email || 'Panel kursanta'}
              </Text>
              <View style={styles.courseProgress}>
                <View style={styles.progressHeader}>
                  <Text style={styles.progressLabel}>POSTĘP KURSU</Text>
                  <Text style={styles.progressHint}>
                    {courseHours === null ? 'Ładowanie...' : `${progressPercent}%`}
                  </Text>
                </View>
                <View
                  accessibilityRole="progressbar"
                  accessibilityValue={{ min: 0, max: 100, now: progressPercent }}
                  style={styles.progressTrack}
                >
                  <View style={[styles.progressFill, { width: `${progressPercent}%` }]} />
                </View>
                {courseHours !== null ? (
                  <Text style={styles.progressHours}>
                    {courseHours.toLocaleString('pl-PL', { maximumFractionDigits: 2 })} / {COURSE_TOTAL_HOURS} godzin
                  </Text>
                ) : null}
                {progressErrorMessage ? (
                  <Text style={styles.progressError}>{progressErrorMessage}</Text>
                ) : null}
              </View>
            </View>
          </View>
        </View>
      </View>

      {activeSection === 'addAppointment' ? (
        <AddAppointmentScreen
          onAddAppointment={(appointment) => {
            setAppointments((current) => [...current, appointment]);
            setActiveSection('appointments');
          }}
          onBack={() => setActiveSection(null)}
        />
      ) : activeSection === 'appointments' ? (
        <MyAppointmentsScreen
          appointments={appointments}
          onBack={() => setActiveSection(null)}
        />
      ) : activeSection === 'contact' ? (
        <ContactScreen onBack={() => setActiveSection(null)} />
      ) : activeSection === 'documents' ? (
        <DocumentsScreen onBack={() => setActiveSection(null)} />
      ) : activeSection === 'school' ? (
        <DrivingSchoolScreen onBack={() => setActiveSection(null)} />
      ) : activeSection === 'data' ? (
        <MyDataScreen
          email={email}
          name={name}
          onBack={() => setActiveSection(null)}
          onUpdateProfile={onUpdateProfile}
          phone={phone}
          surname={surname}
        />
      ) : (
        <>
          <CalendarPanel
            drivingLessons={drivingLessons}
            error={drivingLessonsErrorMessage}
            isLoading={isLoadingDrivingLessons && Boolean(email)}
          />

          <View style={styles.appointmentActions}>
            <Pressable
              accessibilityRole="button"
              onPress={() => setActiveSection('addAppointment')}
              style={[styles.appointmentActionButton, styles.addAppointmentAction]}
            >
              <Text style={styles.addAppointmentActionText}>+  Dodaj termin</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => setActiveSection('appointments')}
              style={[styles.appointmentActionButton, styles.myAppointmentsAction]}
            >
              <Text style={styles.myAppointmentsActionText}>Moje terminy</Text>
            </Pressable>
          </View>

          <View style={[styles.shortcutBlock, { height: shortcutHeight * 2 }]}>
            {shortcuts.map((shortcut, index) => (
              <Pressable
                key={shortcut.id}
                accessibilityLabel={`Otwórz: ${shortcut.title}`}
                accessibilityRole="button"
                onPress={() => setActiveSection(shortcut.id)}
                style={[
                  styles.shortcutButton,
                  { height: '50%' },
                  (index === 0 || index === 3) && styles.shortcutBlue,
                  (index === 1 || index === 2) && styles.shortcutPale,
                  index % 2 === 0 && styles.shortcutRightBorder,
                  index < 2 && styles.shortcutBottomBorder,
                ]}
              >
                <View style={styles.shortcutIcon}>
                  <Text style={styles.shortcutCode}>{shortcut.code}</Text>
                </View>
                <Text style={styles.shortcutTitle}>{shortcut.title}</Text>
              </Pressable>
            ))}
          </View>
        </>
      )}
    </ScrollView>
  );
}
