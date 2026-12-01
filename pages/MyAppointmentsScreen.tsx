import { Pressable, Text, View } from 'react-native';
import styles from '../styles/UserStyles';
import type { Appointment } from '../types/appointment';

type MyAppointmentsScreenProps = {
  appointments: Appointment[];
  onBack: () => void;
};

function formatLessonDate(timestamp: string): string {
  return new Date(timestamp).toLocaleDateString('pl-PL', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function formatLessonTime(timestamp: string): string {
  return new Date(timestamp).toLocaleTimeString('pl-PL', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function MyAppointmentsScreen({
  appointments,
  onBack,
}: MyAppointmentsScreenProps) {
  const orderedAppointments = [...appointments].sort(
    (first, second) => Date.parse(first.startsAt) - Date.parse(second.startsAt),
  );

  return (
    <View style={styles.sectionScreen}>
      <Pressable accessibilityRole="button" onPress={onBack} style={styles.backButton}>
        <Text style={styles.backButtonText}>‹  Wróć</Text>
      </Pressable>
      <Text style={styles.sectionTitle}>Moje terminy</Text>

      {orderedAppointments.length === 0 ? (
        <View style={styles.placeholderCard}>
          <Text style={styles.placeholderText}>Nie dodałeś jeszcze żadnych terminów.</Text>
        </View>
      ) : (
        <View style={styles.appointmentListCard}>
          {orderedAppointments.map((appointment, index) => (
            <View
              key={appointment.id}
              style={[styles.appointmentListItem, index === 0 && styles.appointmentFirstItem]}
            >
              <Text style={styles.appointmentDate}>
                {formatLessonDate(appointment.startsAt)}
              </Text>
              <Text style={styles.appointmentTime}>
                {formatLessonTime(appointment.startsAt)}–{formatLessonTime(appointment.endsAt)}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
