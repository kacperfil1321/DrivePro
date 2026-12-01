import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import type { ProfileUpdate } from '../types/profile';
import styles from '../styles/UserStyles';

type MyDataScreenProps = {
  email?: string;
  name?: string;
  surname?: string;
  phone?: string;
  onBack: () => void;
  onUpdateProfile: (profile: ProfileUpdate) => Promise<void>;
};

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Nie udało się zapisać danych.';
}

export default function MyDataScreen({
  email,
  name,
  surname,
  phone,
  onBack,
  onUpdateProfile,
}: MyDataScreenProps) {
  const [form, setForm] = useState<ProfileUpdate>({
    imie: name ?? '',
    nazwisko: surname ?? '',
    telefon: phone ?? '',
  });
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  function updateField(field: keyof ProfileUpdate, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function startEditing() {
    setForm({
      imie: name ?? '',
      nazwisko: surname ?? '',
      telefon: phone ?? '',
    });
    setErrorMessage('');
    setSuccessMessage('');
    setIsEditing(true);
  }

  function cancelEditing() {
    setIsEditing(false);
    setErrorMessage('');
    setForm({
      imie: name ?? '',
      nazwisko: surname ?? '',
      telefon: phone ?? '',
    });
  }

  async function saveProfile() {
    const updatedProfile = {
      imie: form.imie.trim(),
      nazwisko: form.nazwisko.trim(),
      telefon: form.telefon.trim(),
    };

    if (Object.values(updatedProfile).some((value) => !value)) {
      setErrorMessage('Uzupełnij imię, nazwisko i numer telefonu.');
      return;
    }

    setErrorMessage('');
    setSuccessMessage('');
    setIsSaving(true);
    try {
      await onUpdateProfile(updatedProfile);
      setForm(updatedProfile);
      setIsEditing(false);
      setSuccessMessage('Dane zostały zapisane.');
    } catch (error: unknown) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <View style={styles.sectionScreen}>
      <Pressable accessibilityRole="button" onPress={onBack} style={styles.backButton}>
        <Text style={styles.backButtonText}>‹  Wróć</Text>
      </Pressable>
      <Text style={styles.sectionTitle}>Moje dane</Text>

      <View style={styles.detailsCard}>
        {isEditing ? (
          <>
            <Text style={styles.editLabel}>IMIĘ</Text>
            <TextInput
              autoCapitalize="words"
              onChangeText={(value) => updateField('imie', value)}
              placeholder="Wpisz imię"
              style={styles.editInput}
              value={form.imie}
            />
            <Text style={styles.editLabel}>NAZWISKO</Text>
            <TextInput
              autoCapitalize="words"
              onChangeText={(value) => updateField('nazwisko', value)}
              placeholder="Wpisz nazwisko"
              style={styles.editInput}
              value={form.nazwisko}
            />
            <Text style={styles.editLabel}>TELEFON</Text>
            <TextInput
              keyboardType="phone-pad"
              onChangeText={(value) => updateField('telefon', value)}
              placeholder="Wpisz numer telefonu"
              style={styles.editInput}
              value={form.telefon}
            />
          </>
        ) : (
          <>
            <Text style={styles.detailLabel}>IMIĘ</Text>
            <Text style={styles.detailValue}>{form.imie || 'Nie podano'}</Text>
            <View style={styles.detailDivider} />
            <Text style={styles.detailLabel}>NAZWISKO</Text>
            <Text style={styles.detailValue}>{form.nazwisko || 'Nie podano'}</Text>
            <View style={styles.detailDivider} />
            <Text style={styles.detailLabel}>TELEFON</Text>
            <Text style={styles.detailValue}>{form.telefon || 'Nie podano'}</Text>
          </>
        )}

        <View style={styles.detailDivider} />
        <Text style={styles.detailLabel}>ADRES E-MAIL</Text>
        <Text style={styles.detailValue}>{email || 'Nie podano'}</Text>

        {errorMessage ? <Text style={styles.profileError}>{errorMessage}</Text> : null}
        {successMessage ? <Text style={styles.profileSuccess}>{successMessage}</Text> : null}

        {isEditing ? (
          <View style={styles.editActions}>
            <Pressable
              accessibilityRole="button"
              disabled={isSaving}
              onPress={cancelEditing}
              style={[styles.cancelButton, isSaving && styles.disabledButton]}
            >
              <Text style={styles.cancelButtonText}>Anuluj</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={isSaving}
              onPress={saveProfile}
              style={[styles.editButton, isSaving && styles.disabledButton]}
            >
              <Text style={styles.editButtonText}>
                {isSaving ? 'Zapisywanie...' : 'Zapisz dane'}
              </Text>
            </Pressable>
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            onPress={startEditing}
            style={styles.editButton}
          >
            <Text style={styles.editButtonText}>Zmień dane</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}
