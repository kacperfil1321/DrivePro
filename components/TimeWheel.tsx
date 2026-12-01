import { useEffect, useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import styles from '../styles/UserStyles';

type TimeWheelProps = {
  accessibilityLabel: string;
  disabled?: boolean;
  value: string;
  onChange: (value: string) => void;
};

const ITEM_HEIGHT = 48;
const INITIAL_TIME = '08:00';
const TIME_OPTIONS = Array.from({ length: 24 * 4 }, (_, index) => {
  const totalMinutes = index * 15;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
});
const INITIAL_INDEX = TIME_OPTIONS.indexOf(INITIAL_TIME);

function getIndexFromOffset(offset: number): number {
  return Math.max(
    0,
    Math.min(TIME_OPTIONS.length - 1, Math.round(offset / ITEM_HEIGHT)),
  );
}

export default function TimeWheel({
  accessibilityLabel,
  disabled = false,
  value,
  onChange,
}: TimeWheelProps) {
  const initialIndex = value ? TIME_OPTIONS.indexOf(value) : INITIAL_INDEX;
  const safeInitialIndex = initialIndex >= 0 ? initialIndex : INITIAL_INDEX;
  const [previewIndex, setPreviewIndex] = useState(safeInitialIndex);
  const previewIndexRef = useRef(safeInitialIndex);
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const displayIndex = value ? TIME_OPTIONS.indexOf(value) : INITIAL_INDEX;
  const safeDisplayIndex = displayIndex >= 0 ? displayIndex : INITIAL_INDEX;
  const selectedLabel = previewIndex === safeDisplayIndex
    ? value || 'Wybierz'
    : TIME_OPTIONS[previewIndex];

  useEffect(() => () => {
    if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
  }, []);

  function commitOffset(offset: number) {
    const index = getIndexFromOffset(offset);
    previewIndexRef.current = index;
    setPreviewIndex(index);
    onChange(TIME_OPTIONS[index]);
  }

  function scheduleCommit(offset: number) {
    if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
    settleTimerRef.current = setTimeout(() => {
      settleTimerRef.current = null;
      commitOffset(offset);
    }, 250);
  }

  function commitAfterMomentum(offset: number) {
    if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
    settleTimerRef.current = null;
    commitOffset(offset);
  }

  function beginMomentum() {
    if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
    settleTimerRef.current = null;
  }

  return (
    <View
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="adjustable"
      accessibilityState={{ disabled }}
      style={[styles.timeWheelViewport, disabled && styles.disabledTimeWheel]}
    >
      <ScrollView
        contentOffset={{ x: 0, y: safeInitialIndex * ITEM_HEIGHT }}
        contentContainerStyle={styles.timeWheelContent}
        decelerationRate="normal"
        nestedScrollEnabled
        scrollEnabled={!disabled}
        onMomentumScrollBegin={beginMomentum}
        onMomentumScrollEnd={(event) => commitAfterMomentum(event.nativeEvent.contentOffset.y)}
        onScroll={(event) => {
          const index = getIndexFromOffset(event.nativeEvent.contentOffset.y);
          if (previewIndexRef.current !== index) {
            previewIndexRef.current = index;
            setPreviewIndex(index);
          }
        }}
        onScrollEndDrag={(event) => scheduleCommit(event.nativeEvent.contentOffset.y)}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_HEIGHT}
        snapToAlignment="start"
      >
        {TIME_OPTIONS.map((time) => (
          <View key={time} style={styles.timeWheelItem}>
            <Text style={styles.timeWheelOption}>{time}</Text>
          </View>
        ))}
      </ScrollView>
      <View pointerEvents="none" style={styles.timeWheelSelection}>
        <Text style={styles.timeWheelSelectedText}>{selectedLabel}</Text>
      </View>
    </View>
  );
}
