import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import styles from '../styles/UserStyles';
import type { Appointment } from '../types/appointment';

type AddAppointmentScreenProps = {
  onAddAppointment: (appointment: Appointment) => void;
  onBack: () => void;
};

function parseLocalDateTime(dateValue: string, timeValue: string): Date | null {
  const dateParts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateValue);
  const timeParts = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(timeValue);
  if (!dateParts || !timeParts) return null;

  const [, yearValue, monthValue, dayValue] = dateParts;
  const [, hourValue, minuteValue] = timeParts;
  const year = Number(yearValue);
  const month = Number(monthValue);
  const day = Number(dayValue);
  const hour = Number(hourValue);
  const minute = Number(minuteValue);
  const date = new Date(year, month - 1, day, hour, minute);

  if (
    date.getFullYear() !== year
    || date.getMonth() !== month - 1
    || date.getDate() !== day
    || date.getHours() !== hour
    || date.getMinutes() !== minute
  ) {
    return null;
  }

  return date;
}

export default function AddAppointmentScreen({
  onAddAppointment,
  onBack,
}: AddAppointmentScreenProps) {
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  function addAppointment() {
    const startsAt = parseLocalDateTime(date.trim(), startTime.trim());
    const endsAt = parseLocalDateTime(date.trim(), endTime.trim());

    if (!startsAt || !endsAt) {
      setErrorMessage('Wpisz poprawną datę w formacie RRRR-MM-DD i godziny w formacie HH:MM.');
      return;
    }

    if (endsAt <= startsAt) {
      setErrorMessage('Godzina zakończenia musi być późniejsza niż godzina rozpoczęcia.');
      return;
    }

    onAddAppointment({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      startsAt: startsAt.toISOString(),
      endsAt: endsAt.toISOString(),
    });
  }

  return (
    <View style={styles.sectionScreen}>
      <Pressable accessibilityRole="button" onPress={onBack} style={styles.backButton}>
        <Text style={styles.backButtonText}>‹  Wróć</Text>
      </Pressable>
      <Text style={styles.sectionTitle}>Dodaj termin</Text>

      <View style={styles.detailsCard}>
        <Text style={styles.editLabel}>DATA</Text>
        <TextInput
          maxLength={10}
          onChangeText={setDate}
          placeholder="RRRR-MM-DD"
          style={styles.editInput}
          value={date}
        />
        <Text style={styles.editLabel}>GODZINA OD</Text>
        <TextInput
          keyboardType="numbers-and-punctuation"
          maxLength={5}
          onChangeText={setStartTime}
          placeholder="HH:MM"
          style={styles.editInput}
          value={startTime}
        />
        <Text style={styles.editLabel}>GODZINA DO</Text>
        <TextInput
          keyboardType="numbers-and-punctuation"
          maxLength={5}
          onChangeText={setEndTime}
          placeholder="HH:MM"
          style={styles.editInput}
          value={endTime}
        />
        {errorMessage ? <Text style={styles.profileError}>{errorMessage}</Text> : null}
        <Text style={styles.appointmentFormNote}>
          Termin pojawi się na liście w tej sesji. Na razie nie jest zapisywany w Supabase.
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={addAppointment}
          style={styles.editButton}
        >
          <Text style={styles.editButtonText}>Dodaj do moich terminów</Text>
        </Pressable>
      </View>
    </View>
  );
}
