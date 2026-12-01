import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import TimeWheel from '../components/TimeWheel';
import styles from '../styles/UserStyles';
import type { AvailabilityEntry, AvailabilityRange } from '../types/availability';

type AvailabilityScreenProps = {
  availability: Record<string, AvailabilityRange>;
  savedAvailability: Record<string, AvailabilityRange>;
  readyDateKeys: string[];
  isLoading: boolean;
  loadError: string;
  onAddDate: (dateKey: string) => void;
  onChangeTime: (dateKey: string, field: keyof AvailabilityRange, value: string) => void;
  onMarkReady: (dateKey: string, ready: boolean) => void;
  onSave: (entries: AvailabilityEntry[]) => Promise<void>;
  onRetryLoad: () => void;
  onBack: () => void;
};

const weekDays = ['PN', 'WT', 'ŚR', 'CZ', 'PT', 'SO', 'ND'];

const getDateKey = (date: Date) => (
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
);

function formatAvailabilityDate(dateKey: string): string {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, month - 1, day, 12).toLocaleDateString('pl-PL', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export default function AvailabilityScreen({
  availability,
  savedAvailability,
  readyDateKeys,
  isLoading,
  loadError,
  onAddDate,
  onChangeTime,
  onMarkReady,
  onSave,
  onRetryLoad,
  onBack,
}: AvailabilityScreenProps) {
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const date = new Date();
    return new Date(date.getFullYear(), date.getMonth(), 1);
  });
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [editingDateKey, setEditingDateKey] = useState<string | null>(null);
  const [actionDateKey, setActionDateKey] = useState<string | null>(null);
  const today = new Date();
  const monthLabel = visibleMonth.toLocaleDateString('pl-PL', {
    month: 'long',
    year: 'numeric',
  });
  const monthOffset = (visibleMonth.getDay() + 6) % 7;
  const daysInMonth = new Date(
    visibleMonth.getFullYear(),
    visibleMonth.getMonth() + 1,
    0,
  ).getDate();
  const monthCells: (number | null)[] = [
    ...Array.from({ length: monthOffset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];
  const trailingEmptyCells = (7 - (monthCells.length % 7)) % 7;
  monthCells.push(...Array.from({ length: trailingEmptyCells }, () => null));
  const monthWeeks: (number | null)[][] = [];

  for (let index = 0; index < monthCells.length; index += 7) {
    monthWeeks.push(monthCells.slice(index, index + 7));
  }

  const selectedDateKeys = Object.keys(availability).sort();
  const pendingDateKeys = selectedDateKeys.filter((dateKey) => {
    if (!readyDateKeys.includes(dateKey)) return false;
    const savedRange = savedAvailability[dateKey];
    const currentRange = availability[dateKey];
    return !savedRange
      || savedRange.from !== currentRange.from
      || savedRange.to !== currentRange.to;
  });

  function changeMonth(offset: number) {
    setVisibleMonth((month) => new Date(
      month.getFullYear(),
      month.getMonth() + offset,
      1,
    ));
  }

  async function saveAvailability() {
    if (pendingDateKeys.length === 0 || editingDateKey !== null) return;

    const entries: AvailabilityEntry[] = [];
    for (const date of pendingDateKeys) {
      const { from, to } = availability[date];
      const timePattern = /^([01]\d|2[0-3]):([0-5]\d)$/;
      const fromParts = timePattern.exec(from);
      const toParts = timePattern.exec(to);

      if (!fromParts || !toParts) {
        setErrorMessage(`Ustaw prawidłowe godziny od i do dla ${formatAvailabilityDate(date)}.`);
        setSuccessMessage('');
        return;
      }

      const fromMinutes = Number(fromParts[1]) * 60 + Number(fromParts[2]);
      const toMinutes = Number(toParts[1]) * 60 + Number(toParts[2]);
      if (toMinutes <= fromMinutes) {
        setErrorMessage(`Godzina „do” musi być późniejsza dla ${formatAvailabilityDate(date)}.`);
        setSuccessMessage('');
        return;
      }

      entries.push({ date, from, to });
    }

    setIsSaving(true);
    setErrorMessage('');
    setSuccessMessage('');
    try {
      await onSave(entries);
      setSuccessMessage('Dyspozycja zapisana. Możesz wybrać kolejny dzień.');
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Nie udało się zapisać dyspozycji.',
      );
    } finally {
      setIsSaving(false);
    }
  }

  function finishEditing() {
    if (!editingDateKey) return;

    const { from, to } = availability[editingDateKey];
    const timePattern = /^([01]\d|2[0-3]):([0-5]\d)$/;
    const fromParts = timePattern.exec(from);
    const toParts = timePattern.exec(to);
    if (!fromParts || !toParts) {
      setErrorMessage(`Ustaw prawidłowe godziny od i do dla ${formatAvailabilityDate(editingDateKey)}.`);
      return;
    }

    const fromMinutes = Number(fromParts[1]) * 60 + Number(fromParts[2]);
    const toMinutes = Number(toParts[1]) * 60 + Number(toParts[2]);
    if (toMinutes <= fromMinutes) {
      setErrorMessage(`Godzina „do” musi być późniejsza dla ${formatAvailabilityDate(editingDateKey)}.`);
      return;
    }

    onMarkReady(editingDateKey, true);
    setEditingDateKey(null);
    setErrorMessage('');
  }

  function selectCalendarDate(dateKey: string) {
    if (isLoading || loadError || isSaving) return;
    if (editingDateKey && editingDateKey !== dateKey) {
      setErrorMessage('Najpierw zakończ ustawianie godzin przyciskiem „Gotowe”.');
      return;
    }

    if (!availability[dateKey]) {
      onAddDate(dateKey);
      setEditingDateKey(dateKey);
      setActionDateKey(null);
      setErrorMessage('');
      setSuccessMessage('');
      return;
    }

    setEditingDateKey(null);
    setActionDateKey(dateKey);
    setErrorMessage('');
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.availabilityPageContent}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.availabilityPage}>
        <Pressable accessibilityRole="button" onPress={onBack} style={styles.backButton}>
          <Text style={styles.backButtonText}>‹  Wróć</Text>
        </Pressable>
        <Text style={styles.sectionTitle}>Moja dyspozycja</Text>
        <Text style={styles.availabilityIntro}>
          Wybierz dni, ustaw godziny i zatwierdź cały plan jednym razem.
        </Text>

        {isLoading ? (
          <Text style={styles.availabilityNotice}>Wczytywanie zapisanych dyspozycji...</Text>
        ) : null}
        {loadError ? (
          <View>
            <Text style={styles.profileError}>{loadError}</Text>
            <Pressable accessibilityRole="button" onPress={onRetryLoad} style={styles.editButton}>
              <Text style={styles.editButtonText}>Spróbuj ponownie</Text>
            </Pressable>
          </View>
        ) : null}

        <View style={styles.calendarCard}>
          <View style={styles.monthHeader}>
            <Pressable
              accessibilityLabel="Poprzedni miesiąc"
              accessibilityRole="button"
              onPress={() => changeMonth(-1)}
              style={styles.monthNavButton}
            >
              <Text style={styles.monthNavText}>‹</Text>
            </Pressable>
            <Text style={styles.monthTitle}>
              {monthLabel.charAt(0).toLocaleUpperCase('pl-PL') + monthLabel.slice(1)}
            </Text>
            <Pressable
              accessibilityLabel="Następny miesiąc"
              accessibilityRole="button"
              onPress={() => changeMonth(1)}
              style={styles.monthNavButton}
            >
              <Text style={styles.monthNavText}>›</Text>
            </Pressable>
          </View>

          <View style={styles.monthWeekRow}>
            {weekDays.map((day) => (
              <Text key={day} style={styles.monthDayLabel}>{day}</Text>
            ))}
          </View>

          {monthWeeks.map((week, weekIndex) => (
            <View key={weekIndex} style={styles.monthWeekRow}>
              {week.map((day, dayIndex) => {
                const date = day
                  ? new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), day)
                  : null;
                const dateKey = date ? getDateKey(date) : null;
                const isSelected = dateKey !== null && Boolean(availability[dateKey]);
                const isToday = day === today.getDate()
                  && visibleMonth.getMonth() === today.getMonth()
                  && visibleMonth.getFullYear() === today.getFullYear();

                return (
                  <View key={`${weekIndex}-${dayIndex}`} style={styles.monthDayCell}>
                    {date && dateKey ? (
                      <Pressable
                        accessibilityLabel={`${date.toLocaleDateString('pl-PL')}${isSelected ? ', wybrany dzień' : ''}`}
                        accessibilityRole="button"
                        accessibilityState={{ disabled: isLoading || Boolean(loadError), selected: isSelected }}
                        disabled={isLoading || Boolean(loadError)}
                        onPress={() => selectCalendarDate(dateKey)}
                      >
                        <View
                          style={[
                            styles.availabilityDateSquare,
                            isSelected && styles.availabilitySelectedSquare,
                            isToday && (isSelected
                              ? styles.availabilityTodaySelectedSquare
                              : styles.monthTodaySquare),
                          ]}
                        >
                          <Text
                            style={[
                              styles.monthDateText,
                              isSelected && styles.availabilitySelectedText,
                              isToday && !isSelected && styles.monthTodayText,
                            ]}
                          >
                            {day}
                          </Text>
                        </View>
                      </Pressable>
                    ) : null}
                  </View>
                );
              })}
            </View>
          ))}
        </View>

        {actionDateKey ? (
          <View style={styles.placeholderCard}>
            <Text style={styles.placeholderText}>
              {formatAvailabilityDate(actionDateKey)}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                onMarkReady(actionDateKey, false);
                setEditingDateKey(actionDateKey);
                setActionDateKey(null);
              }}
              style={styles.editButton}
            >
              <Text style={styles.editButtonText}>Modyfikuj</Text>
            </Pressable>
          </View>
        ) : null}

        {editingDateKey ? (
          <View style={styles.availabilityDateCard}>
            <Text style={styles.availabilityDateTitle}>
              {formatAvailabilityDate(editingDateKey)}
            </Text>
            <View style={styles.availabilityTimeRow}>
              <View style={styles.availabilityTimeField}>
                <Text style={styles.editLabel}>OD</Text>
                <TimeWheel
                  accessibilityLabel={`Godzina od, ${formatAvailabilityDate(editingDateKey)}`}
                  onChange={(value) => {
                    onChangeTime(editingDateKey, 'from', value);
                    setErrorMessage('');
                  }}
                  value={availability[editingDateKey].from}
                />
              </View>
              <View style={styles.availabilityTimeField}>
                <Text style={styles.editLabel}>DO</Text>
                <TimeWheel
                  accessibilityLabel={`Godzina do, ${formatAvailabilityDate(editingDateKey)}`}
                  onChange={(value) => {
                    onChangeTime(editingDateKey, 'to', value);
                    setErrorMessage('');
                  }}
                  value={availability[editingDateKey].to}
                />
              </View>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={finishEditing}
              style={styles.editButton}
            >
              <Text style={styles.editButtonText}>Gotowe</Text>
            </Pressable>
          </View>
        ) : null}

        {selectedDateKeys.length === 0 && !isLoading && !loadError ? (
          <View style={styles.placeholderCard}>
            <Text style={styles.placeholderText}>Wybierz jeden lub więcej dni w kalendarzu.</Text>
          </View>
        ) : null}

        {errorMessage ? <Text style={styles.profileError}>{errorMessage}</Text> : null}
        {successMessage ? <Text style={styles.profileSuccess}>{successMessage}</Text> : null}
        <Pressable
          accessibilityRole="button"
          disabled={isSaving || pendingDateKeys.length === 0 || editingDateKey !== null || isLoading || Boolean(loadError)}
          onPress={saveAvailability}
          style={[
            styles.editButton,
            (isSaving || pendingDateKeys.length === 0 || editingDateKey !== null || isLoading || Boolean(loadError)) && styles.disabledButton,
          ]}
        >
          <Text style={styles.editButtonText}>
            {isSaving ? 'Zatwierdzanie...' : 'Zatwierdź dyspozycję'}
          </Text>
        </Pressable>

        <Text style={styles.availabilityNotice}>
          Ustaw godziny dla każdego dnia i wybierz „Gotowe”. Zatwierdzenie wyśle wszystkie zmiany naraz.
        </Text>
      </View>
    </ScrollView>
  );
}
