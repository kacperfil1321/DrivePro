import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { supabase } from '../lib/supabase';
import styles from '../styles/UserStyles';

type DrivingSchoolScreenProps = {
  onBack: () => void;
};

type DrivingSchool = Record<string, unknown>;

const fieldLabels: Record<string, string> = {
  name: 'Nazwa',
  address: 'Adres',
  city: 'Miasto',
  phone: 'Telefon',
  email: 'E-mail',
  nip: 'NIP',
  website: 'Strona WWW',
};

const ignoredFields = new Set([
  'id',
  'user_id',
  'created_at',
  'updated_at',
]);

function formatValue(value: unknown) {
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  if (typeof value === 'boolean') return value ? 'Tak' : 'Nie';
  return '';
}

export default function DrivingSchoolScreen({ onBack }: DrivingSchoolScreenProps) {
  const [drivingSchool, setDrivingSchool] = useState<DrivingSchool | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let isActive = true;

    async function loadDrivingSchool() {
      setIsLoading(true);
      setErrorMessage('');

      const { data, error } = await supabase
        .from('szkola')
        .select('*')
        .limit(1)
        .maybeSingle();

      if (!isActive) return;

      if (error) {
        setDrivingSchool(null);
        setErrorMessage(error.message);
      } else {
        setDrivingSchool((data as DrivingSchool | null) ?? null);
      }
      setIsLoading(false);
    }

    loadDrivingSchool();

    return () => {
      isActive = false;
    };
  }, []);

  const fields = drivingSchool
    ? Object.entries(drivingSchool).filter(
        ([field, value]) =>
          !ignoredFields.has(field)
          && formatValue(value).trim().length > 0,
      )
    : [];

  return (
    <View style={styles.sectionScreen}>
      <Pressable accessibilityRole="button" onPress={onBack} style={styles.backButton}>
        <Text style={styles.backButtonText}>‹  Wróć</Text>
      </Pressable>
      <Text style={styles.sectionTitle}>Moja szkoła jazdy</Text>
      {isLoading ? (
        <View style={styles.placeholderCard}>
          <Text style={styles.placeholderText}>Ładowanie danych szkoły...</Text>
        </View>
      ) : errorMessage ? (
        <View style={styles.placeholderCard}>
          <Text style={styles.placeholderText}>
            Nie udało się pobrać danych szkoły: {errorMessage}
          </Text>
        </View>
      ) : fields.length === 0 ? (
        <View style={styles.placeholderCard}>
          <Text style={styles.placeholderText}>
            Nie znaleziono danych szkoły jazdy.
          </Text>
        </View>
      ) : (
        <View style={styles.detailsCard}>
          {fields.map(([field, value], index) => (
            <View key={field}>
              {index > 0 ? <View style={styles.detailDivider} /> : null}
              <Text style={styles.detailLabel}>
                {fieldLabels[field] ?? field}
              </Text>
              <Text style={styles.detailValue}>{formatValue(value)}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
