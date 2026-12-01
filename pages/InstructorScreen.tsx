import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import CalendarPanel from '../components/CalendarPanel';
import {
  getApprovedInstructorAvailability,
  getInstructorAvailability,
  saveInstructorAvailability,
} from '../lib/instructorAvailability';
import AvailabilityScreen from './AvailabilityScreen';
import styles from '../styles/UserStyles';
import type { AvailabilityEntry, AvailabilityRange } from '../types/availability';
import type { DrivingLesson } from '../types/drivingLesson';
import type { Instructor } from '../types/instructor';

type InstructorScreenProps = {
  email?: string;
  instructor: Instructor;
  onLogout: () => Promise<void>;
};

type InstructorDrivingLessonsResult = {
  instructorId: string;
  lessons?: DrivingLesson[];
  error?: string;
};

const noDrivingLessons: DrivingLesson[] = [];

function getErrorMessage(error: unknown, fallback: string): string {
  if (typeof error === 'string' && error.trim()) return error;
  if (typeof error !== 'object' || error === null) return fallback;

  const details: string[] = [];
  if ('message' in error && typeof error.message === 'string') details.push(error.message);
  if ('details' in error && typeof error.details === 'string' && error.details) {
    details.push(error.details);
  }
  if ('hint' in error && typeof error.hint === 'string' && error.hint) {
    details.push(`Sugestia: ${error.hint}`);
  }
  if ('code' in error && typeof error.code === 'string' && error.code) {
    details.push(`Kod: ${error.code}`);
  }

  return details.length > 0 ? details.join('\n') : fallback;
}

export default function InstructorScreen({
  email,
  instructor,
  onLogout,
}: InstructorScreenProps) {
  const [isAvailabilityVisible, setIsAvailabilityVisible] = useState(false);
  const [availability, setAvailability] = useState<Record<string, AvailabilityRange>>({});
  const [savedAvailability, setSavedAvailability] = useState<Record<string, AvailabilityRange>>({});
  const [readyAvailabilityDates, setReadyAvailabilityDates] = useState<string[]>([]);
  const [isAvailabilityLoading, setIsAvailabilityLoading] = useState(false);
  const [availabilityLoadError, setAvailabilityLoadError] = useState('');
  const [hasLoadedAvailability, setHasLoadedAvailability] = useState(false);
  const [availabilityLoadAttempt, setAvailabilityLoadAttempt] = useState(0);
  const [drivingLessonsResult, setDrivingLessonsResult] = useState<InstructorDrivingLessonsResult | null>(null);
  const displayName = instructor.imie.trim() || 'Instruktorze';
  const initial = displayName.charAt(0).toLocaleUpperCase('pl-PL') || 'I';
  const currentDrivingLessonsResult = drivingLessonsResult?.instructorId === instructor.id
    ? drivingLessonsResult
    : null;
  const drivingLessons = currentDrivingLessonsResult?.lessons ?? noDrivingLessons;

  useEffect(() => {
    let isActive = true;

    getApprovedInstructorAvailability(instructor.id)
      .then((lessons) => {
        if (isActive) setDrivingLessonsResult({ instructorId: instructor.id, lessons });
      })
      .catch((error: unknown) => {
        if (!isActive) return;
        setDrivingLessonsResult({
          instructorId: instructor.id,
          error: getErrorMessage(error, 'Nie udało się pobrać terminów jazd.'),
        });
      });

    return () => {
      isActive = false;
    };
  }, [instructor.id]);

  useEffect(() => {
    if (!isAvailabilityVisible || hasLoadedAvailability) return undefined;

    let isActive = true;
    setIsAvailabilityLoading(true);
    setAvailabilityLoadError('');
    getInstructorAvailability(instructor.id)
      .then((loadedAvailability) => {
        if (!isActive) return;
        const loadedDates = Object.keys(loadedAvailability);
        setAvailability(loadedAvailability);
        setSavedAvailability(loadedAvailability);
        setReadyAvailabilityDates(loadedDates);
        setHasLoadedAvailability(true);
      })
      .catch((error: unknown) => {
        if (!isActive) return;
        setAvailabilityLoadError(
          error instanceof Error ? error.message : 'Nie udało się wczytać dyspozycji.',
        );
      })
      .finally(() => {
        if (isActive) setIsAvailabilityLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [availabilityLoadAttempt, hasLoadedAvailability, instructor.id, isAvailabilityVisible]);

  if (isAvailabilityVisible) {
    return (
      <AvailabilityScreen
        availability={availability}
        savedAvailability={savedAvailability}
        readyDateKeys={readyAvailabilityDates}
        isLoading={isAvailabilityLoading}
        loadError={availabilityLoadError}
        onBack={() => setIsAvailabilityVisible(false)}
        onChangeTime={(dateKey, field, value) => {
          setAvailability((current) => ({
            ...current,
            [dateKey]: {
              ...current[dateKey],
              [field]: value,
            },
          }));
        }}
        onAddDate={(dateKey) => {
          setAvailability((current) => ({
            ...current,
            [dateKey]: current[dateKey] ?? { from: '', to: '' },
          }));
        }}
        onMarkReady={(dateKey, ready) => {
          setReadyAvailabilityDates((dates) => (
            ready
              ? Array.from(new Set([...dates, dateKey]))
              : dates.filter((date) => date !== dateKey)
          ));
        }}
        onSave={async (entries: AvailabilityEntry[]) => {
          await saveInstructorAvailability(
            instructor.id,
            entries,
            Object.keys(savedAvailability),
          );
          setSavedAvailability((current) => ({
            ...current,
            ...Object.fromEntries(entries.map((entry) => [
              entry.date,
              { from: entry.from, to: entry.to },
            ])),
          }));
        }}
        onRetryLoad={() => {
          setAvailabilityLoadError('');
          setHasLoadedAvailability(false);
          setAvailabilityLoadAttempt((attempt) => attempt + 1);
        }}
      />
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.screenContent}
    >
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View style={styles.brandRow}>
            <Text style={styles.brand}>
              AUTO<Text style={styles.brandAccent}>-START</Text>
            </Text>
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
                {email || instructor.email || 'Panel instruktora'}
              </Text>
            </View>
          </View>
        </View>
      </View>

      <CalendarPanel
        drivingLessons={drivingLessons}
        error={currentDrivingLessonsResult?.error ?? ''}
        isLoading={!currentDrivingLessonsResult}
      />
      <Pressable
        accessibilityRole="button"
        onPress={() => setIsAvailabilityVisible(true)}
        style={styles.instructorAvailabilityButton}
      >
        <Text style={styles.instructorAvailabilityButtonText}>Moja dyspozycja</Text>
      </Pressable>
    </ScrollView>
  );
}
