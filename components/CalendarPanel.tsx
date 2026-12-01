import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import styles from '../styles/UserStyles';
import type { DrivingLesson } from '../types/drivingLesson';

type CalendarPanelProps = {
  drivingLessons?: DrivingLesson[];
  isLoading?: boolean;
  error?: string;
};

const weekDays = ['PN', 'WT', 'ŚR', 'CZ', 'PT', 'SO', 'ND'];
const noDrivingLessons: DrivingLesson[] = [];

const getDateKey = (date: Date) => (
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
);

const getTimestampDateKey = (timestamp: string) => {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? null : getDateKey(date);
};

const formatLessonTime = (timestamp: string) => (
  new Date(timestamp).toLocaleTimeString('pl-PL', {
    hour: '2-digit',
    minute: '2-digit',
  })
);

export default function CalendarPanel({
  drivingLessons = noDrivingLessons,
  isLoading = false,
  error = '',
}: CalendarPanelProps) {
  const [isCalendarVisible, setIsCalendarVisible] = useState(false);
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const date = new Date();
    return new Date(date.getFullYear(), date.getMonth(), 1);
  });
  const today = new Date();
  const todayIndex = (today.getDay() + 6) % 7;
  const monday = new Date(today);
  monday.setDate(today.getDate() - todayIndex);
  const days = weekDays.map((label, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    const dateKey = getDateKey(date);

    return {
      label,
      date,
      dateKey,
      isToday: index === todayIndex,
      hasLessons: drivingLessons.some(
        (lesson) => getTimestampDateKey(lesson.startsAt) === dateKey,
      ),
    };
  });
  const selectedLessons = selectedDateKey
    ? drivingLessons.filter(
      (lesson) => getTimestampDateKey(lesson.startsAt) === selectedDateKey,
    )
    : [];
  const selectedDate = selectedDateKey ? new Date(`${selectedDateKey}T12:00:00`) : null;
  const currentDay = today
    .toLocaleDateString('pl-PL', { weekday: 'long' })
    .toLocaleUpperCase('pl-PL');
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
  const monthWeeks: (number | null)[][] = [];

  for (let index = 0; index < monthCells.length; index += 7) {
    monthWeeks.push(monthCells.slice(index, index + 7));
  }

  const changeVisibleMonth = (offset: number) => {
    setVisibleMonth((month) => new Date(
      month.getFullYear(),
      month.getMonth() + offset,
      1,
    ));
    setSelectedDateKey(null);
  };

  return (
    <View style={styles.calendarCard}>
      <View style={styles.calendarHeader}>
        <Text style={styles.calendarTitle}>Ten tydzień</Text>
        <Text style={styles.currentDay}>DZIŚ · {currentDay}</Text>
      </View>
      <View style={styles.weekRow}>
        {days.map(({ label, date, dateKey, isToday, hasLessons }) => (
          <View key={label} style={styles.dayColumn}>
            <Text style={styles.dayLabel}>{label}</Text>
            <Pressable
              accessibilityLabel={`${label} ${date.getDate()}${hasLessons ? ', zaplanowana jazda' : ''}`}
              accessibilityRole="button"
              accessibilityState={{ selected: selectedDateKey === dateKey }}
              onPress={() => setSelectedDateKey(dateKey)}
            >
              <View
                style={[
                  styles.dateSquare,
                  hasLessons && styles.bookedDateSquare,
                  isToday && (hasLessons ? styles.todayBookedSquare : styles.todaySquare),
                  selectedDateKey === dateKey && styles.selectedDateSquare,
                ]}
              >
                <Text
                  style={[
                    styles.dateText,
                    hasLessons && styles.bookedDateText,
                    isToday && !hasLessons && styles.todayText,
                  ]}
                >
                  {date.getDate()}
                </Text>
              </View>
            </Pressable>
          </View>
        ))}
      </View>
      {isLoading ? (
        <Text style={styles.drivingStatus}>Ładowanie terminów jazd...</Text>
      ) : error ? (
        <Text style={styles.drivingError}>{error}</Text>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: isCalendarVisible }}
        onPress={() => setIsCalendarVisible((visible) => !visible)}
        style={styles.showCalendarButton}
      >
        <Text style={styles.showCalendarButtonText}>
          {isCalendarVisible ? 'Ukryj kalendarz' : 'Pokaż kalendarz'}
        </Text>
      </Pressable>

      {isCalendarVisible ? (
        <View style={styles.monthCalendar}>
          <View style={styles.monthHeader}>
            <Pressable
              accessibilityLabel="Poprzedni miesiąc"
              accessibilityRole="button"
              onPress={() => changeVisibleMonth(-1)}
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
              onPress={() => changeVisibleMonth(1)}
              style={styles.monthNavButton}
            >
              <Text style={styles.monthNavText}>›</Text>
            </Pressable>
          </View>
          <View style={styles.monthWeekRow}>
            {days.map(({ label }) => (
              <Text key={label} style={styles.monthDayLabel}>{label}</Text>
            ))}
          </View>
          {monthWeeks.map((week, weekIndex) => (
            <View key={weekIndex} style={styles.monthWeekRow}>
              {week.map((date, dayIndex) => {
                const isToday = date === today.getDate()
                  && visibleMonth.getMonth() === today.getMonth()
                  && visibleMonth.getFullYear() === today.getFullYear();
                const cellDate = date
                  ? new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), date)
                  : null;
                const dateKey = cellDate ? getDateKey(cellDate) : null;
                const hasLessons = dateKey
                  ? drivingLessons.some(
                    (lesson) => getTimestampDateKey(lesson.startsAt) === dateKey,
                  )
                  : false;
                const isSelected = dateKey !== null && selectedDateKey === dateKey;

                return (
                  <View key={`${weekIndex}-${dayIndex}`} style={styles.monthDayCell}>
                    {date ? (
                      <Pressable
                        accessibilityLabel={`${date}${hasLessons ? ', zaplanowana jazda' : ''}`}
                        accessibilityRole="button"
                        accessibilityState={{ selected: isSelected }}
                        onPress={() => {
                          if (dateKey) setSelectedDateKey(dateKey);
                        }}
                      >
                        <View
                          style={[
                            styles.monthDateSquare,
                            hasLessons && styles.monthBookedDateSquare,
                            isToday && (hasLessons
                              ? styles.monthTodayBookedSquare
                              : styles.monthTodaySquare),
                            isSelected && styles.monthSelectedDateSquare,
                          ]}
                        >
                          <Text
                            style={[
                              styles.monthDateText,
                              hasLessons && styles.monthBookedDateText,
                              isToday && !hasLessons && styles.monthTodayText,
                            ]}
                          >
                            {date}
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
      ) : null}
      {selectedLessons.length > 0 && selectedDate ? (
        <View style={styles.drivingDetailsCard}>
          <Text style={styles.drivingDetailsTitle}>
            Jazdy · {selectedDate.toLocaleDateString('pl-PL', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </Text>
          {selectedLessons.map((lesson) => (
            <View key={lesson.id} style={styles.drivingLessonRow}>
              <Text style={styles.drivingLessonTime}>
                {formatLessonTime(lesson.startsAt)}–{formatLessonTime(lesson.endsAt)}
              </Text>
              <Text style={styles.drivingLessonLabel}>Jazda</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}
