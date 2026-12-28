import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import styles from '../styles/LoginStyles';

type RegisterForm = {
  imie: string;
  nazwisko: string;
  data_urodzenia: string;
  telefon: string;
  email: string;
  password: string;
};

type RegisterResult = {
  requiresEmailConfirmation: boolean;
};

type RegisterScreenProps = {
  onBack: () => void;
  onRegister: (credentials: RegisterForm) => Promise<RegisterResult>;
};

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export default function RegisterScreen({ onBack, onRegister }: RegisterScreenProps) {
  const { height: windowHeight } = useWindowDimensions();
  const isCompact = windowHeight < 820;
  const [form, setForm] = useState<RegisterForm>({
    imie: '',
    nazwisko: '',
    data_urodzenia: '',
    telefon: '',
    email: '',
    password: '',
  });
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDatePickerVisible, setIsDatePickerVisible] = useState(false);

  function updateField(field: keyof RegisterForm, value: string) {
    setForm((currentForm) => ({ ...currentForm, [field]: value }));
  }

  function handleDateChange(date: Date) {
    updateField('data_urodzenia', formatBirthDate(date));
    if (Platform.OS === 'android') {
      setIsDatePickerVisible(false);
    }
  }

  async function handleSubmit() {
    const trimmedForm = {
      ...form,
      imie: form.imie.trim(),
      nazwisko: form.nazwisko.trim(),
      data_urodzenia: form.data_urodzenia.trim(),
      telefon: form.telefon.trim(),
      email: form.email.trim().toLowerCase(),
    };

    if (Object.values(trimmedForm).some((value) => !value)) {
      setErrorMessage('Uzupełnij wszystkie pola.');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(trimmedForm.email)) {
      setErrorMessage('Wpisz poprawny adres e-mail.');
      return;
    }
    if (!isValidBirthDate(trimmedForm.data_urodzenia)) {
      setErrorMessage('Wpisz prawidłową datę urodzenia w formacie RRRR-MM-DD.');
      return;
    }

    setErrorMessage('');
    setSuccessMessage('');
    setIsSubmitting(true);
    try {
      const result = await onRegister(trimmedForm);
      if (result.requiresEmailConfirmation) {
        setSuccessMessage('Konto utworzone. Sprawdź pocztę, aby potwierdzić adres e-mail.');
      }
    } catch (error: unknown) {
      setErrorMessage(getErrorMessage(error, 'Nie udało się utworzyć konta.'));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.keyboardAvoidingView}
    >
      <ScrollView
        contentContainerStyle={[styles.scrollContent, isCompact && styles.compactScrollContent]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {isCompact ? null : (
          <View style={styles.logoSection}>
            <Text style={styles.logoText}>
              AUTO<Text style={styles.logoAccent}>-START</Text>
            </Text>
            <Text style={styles.logoCaption}>SZKOŁA NAUKI JAZDY</Text>
          </View>
        )}

        <View style={[styles.card, isCompact && styles.compactCard]}>
          <Text style={[styles.eyebrow, isCompact && styles.compactEyebrow]}>
            DOŁĄCZ DO NAS
          </Text>
          <Text style={[styles.title, isCompact && styles.compactTitle]}>Utwórz konto</Text>
          <Text style={[styles.subtitle, isCompact && styles.compactSubtitle]}>
            To zajmie tylko chwilę.
          </Text>

          <Text style={[styles.label, isCompact && styles.compactLabel]}>Imię</Text>
          <TextInput
            autoCapitalize="words"
            placeholder="Jak masz na imię?"
            placeholderTextColor="#8A94A6"
            onChangeText={(value) => updateField('imie', value)}
            style={[styles.input, isCompact && styles.compactInput]}
            value={form.imie}
          />

          <Text style={[styles.label, isCompact && styles.compactLabel]}>Nazwisko</Text>
          <TextInput
            autoCapitalize="words"
            placeholder="Wpisz nazwisko"
            placeholderTextColor="#8A94A6"
            onChangeText={(value) => updateField('nazwisko', value)}
            style={[styles.input, isCompact && styles.compactInput]}
            value={form.nazwisko}
          />

          <Text style={[styles.label, isCompact && styles.compactLabel]}>Data urodzenia</Text>
          {Platform.OS === 'web' ? (
            <TextInput
              placeholder="RRRR-MM-DD"
              placeholderTextColor="#8A94A6"
              onChangeText={(value) => updateField('data_urodzenia', value)}
              style={[styles.input, isCompact && styles.compactInput]}
              value={form.data_urodzenia}
            />
          ) : (
            <Pressable
              accessibilityLabel="Wybierz datę urodzenia"
              accessibilityRole="button"
              onPress={() => setIsDatePickerVisible(true)}
              style={[styles.input, styles.dateInput, isCompact && styles.compactInput]}
            >
              <Text style={form.data_urodzenia ? styles.dateValue : styles.datePlaceholder}>
                {form.data_urodzenia
                  ? parseBirthDate(form.data_urodzenia).toLocaleDateString('pl-PL')
                  : 'Wybierz datę'}
              </Text>
            </Pressable>
          )}

          {isDatePickerVisible && Platform.OS !== 'web' ? (
            <View style={styles.datePickerContainer}>
              <DateTimePicker
                display={Platform.OS === 'ios' ? 'inline' : 'calendar'}
                maximumDate={new Date()}
                mode="date"
                onDismiss={() => setIsDatePickerVisible(false)}
                onValueChange={(_event, date) => handleDateChange(date)}
                value={parseBirthDate(form.data_urodzenia)}
              />
              {Platform.OS === 'ios' ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setIsDatePickerVisible(false)}
                  style={styles.primaryButton}
                >
                  <Text style={styles.primaryButtonText}>Gotowe</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}

          <Text style={[styles.label, isCompact && styles.compactLabel]}>Telefon</Text>
          <TextInput
            keyboardType="phone-pad"
            placeholder="Wpisz numer telefonu"
            placeholderTextColor="#8A94A6"
            onChangeText={(value) => updateField('telefon', value)}
            style={[styles.input, isCompact && styles.compactInput]}
            value={form.telefon}
          />

          <Text style={[styles.label, isCompact && styles.compactLabel]}>Adres e-mail</Text>
          <TextInput
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            onChangeText={(value) => updateField('email', value)}
            placeholder="np. ola@example.com"
            placeholderTextColor="#8A94A6"
            style={[styles.input, isCompact && styles.compactInput]}
            value={form.email}
          />

          <Text style={[styles.label, isCompact && styles.compactLabel]}>Hasło</Text>
          <TextInput
            autoComplete="new-password"
            onChangeText={(value) => updateField('password', value)}
            placeholder="Utwórz hasło"
            placeholderTextColor="#8A94A6"
            secureTextEntry
            style={[styles.input, isCompact && styles.compactInput]}
            value={form.password}
          />

          {errorMessage ? <Text style={styles.errorMessage}>{errorMessage}</Text> : null}
          {successMessage ? <Text style={styles.successMessage}>{successMessage}</Text> : null}

          <Pressable
            accessibilityRole="button"
            disabled={isSubmitting}
            onPress={handleSubmit}
            style={[
              styles.primaryButton,
              isCompact && styles.compactPrimaryButton,
              isSubmitting && styles.disabledButton,
            ]}
          >
            <Text style={styles.primaryButtonText}>
              {isSubmitting ? 'Tworzenie konta...' : 'Utwórz konto'}
            </Text>
          </Pressable>

          <View style={[styles.footer, isCompact && styles.compactFooter]}>
            <Text style={styles.footerText}>Masz już konto?</Text>
            <Pressable accessibilityRole="button" onPress={onBack}>
              <Text style={styles.link}> Wróć do logowania</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function isValidBirthDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;

  const [, year, month, day] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  return date.getUTCFullYear() === Number(year)
    && date.getUTCMonth() === Number(month) - 1
    && date.getUTCDate() === Number(day);
}

function parseBirthDate(value: string): Date {
  if (!value) {
    return new Date(2000, 0, 1);
  }

  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function formatBirthDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
