import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { getInstructors } from '../lib/instructors';
import styles from '../styles/UserStyles';
import type { Instructor } from '../types/instructor';

type ContactScreenProps = {
  onBack: () => void;
};

type InstructorResult =
  | { instructors: Instructor[] }
  | { error: string };

export default function ContactScreen({ onBack }: ContactScreenProps) {
  const [result, setResult] = useState<InstructorResult | null>(null);

  useEffect(() => {
    let isActive = true;

    getInstructors()
      .then((instructors) => {
        if (isActive) setResult({ instructors });
      })
      .catch((error: unknown) => {
        if (!isActive) return;
        setResult({
          error: error instanceof Error
            ? error.message
            : 'Nie udało się pobrać listy instruktorów.',
        });
      });

    return () => {
      isActive = false;
    };
  }, []);

  return (
    <View style={styles.sectionScreen}>
      <Pressable accessibilityRole="button" onPress={onBack} style={styles.backButton}>
        <Text style={styles.backButtonText}>‹  Wróć</Text>
      </Pressable>
      <Text style={styles.sectionTitle}>Kontakt</Text>
      {result === null ? (
        <View style={styles.placeholderCard}>
          <Text style={styles.placeholderText}>Ładowanie instruktorów...</Text>
        </View>
      ) : 'error' in result ? (
        <View style={styles.placeholderCard}>
          <Text style={styles.drivingError}>{result.error}</Text>
        </View>
      ) : result.instructors.length === 0 ? (
        <View style={styles.placeholderCard}>
          <Text style={styles.placeholderText}>Brak instruktorów w bazie danych.</Text>
        </View>
      ) : (
        result.instructors.map((instructor) => (
          <View key={instructor.id} style={styles.instructorCard}>
            <Text style={styles.instructorName}>
              {instructor.imie} {instructor.nazwisko}
            </Text>
            <Text style={styles.detailLabel}>TELEFON</Text>
            <Text style={styles.detailValue}>{instructor.telefon || 'Nie podano'}</Text>
            <View style={styles.detailDivider} />
            <Text style={styles.detailLabel}>E-MAIL</Text>
            <Text style={styles.detailValue}>{instructor.email || 'Nie podano'}</Text>
          </View>
        ))
      )}
    </View>
  );
}
