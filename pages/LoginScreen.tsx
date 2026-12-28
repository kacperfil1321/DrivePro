import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import styles from '../styles/LoginStyles';

type LoginCredentials = {
  email: string;
  password: string;
};

type LoginScreenProps = {
  onLogin: (credentials: LoginCredentials) => Promise<void>;
  onRegister: () => void;
};

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export default function LoginScreen({ onLogin, onRegister }: LoginScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  async function handleSubmit() {
    if (!email.trim() || !password) {
      setErrorMessage('Wpisz adres e-mail i hasło.');
      return;
    }

    setErrorMessage('');
    setIsSubmitting(true);
    try {
      await onLogin({ email: email.trim(), password });
    } catch (error: unknown) {
      setErrorMessage(getErrorMessage(error, 'Nie udało się zalogować.'));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.keyboardAvoidingView}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.logoSection}>
          <Text style={styles.logoText}>ProDrive</Text>
          <Text style={styles.logoCaption}>SZKOŁA NAUKI JAZDY</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.eyebrow}>WITAJ PONOWNIE</Text>
          <Text style={styles.title}>Zaloguj się</Text>
          <Text style={styles.subtitle}>Wpisz swoje dane, aby kontynuować.</Text>

          <Text style={styles.label}>Adres e-mail</Text>
          <TextInput
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            onChangeText={setEmail}
            placeholder="np. ola@example.com"
            placeholderTextColor="#8A94A6"
            style={styles.input}
            value={email}
          />

          <Text style={styles.label}>Hasło</Text>
          <View style={styles.passwordFieldContainer}>
            <TextInput
              autoComplete="current-password"
              onChangeText={setPassword}
              placeholder="Wpisz hasło"
              placeholderTextColor="#8A94A6"
              secureTextEntry={!isPasswordVisible}
              style={[styles.input, styles.passwordInput]}
              value={password}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isPasswordVisible ? 'Ukryj hasło' : 'Pokaż hasło'}
              onPress={() => setIsPasswordVisible((visible) => !visible)}
              style={styles.passwordVisibilityButton}
            >
              <Text style={styles.passwordVisibilityText}>
                {isPasswordVisible ? 'Ukryj' : 'Pokaż'}
              </Text>
            </Pressable>
          </View>

          <Pressable accessibilityRole="button" style={styles.forgotPasswordButton}>
            <Text style={styles.forgotPasswordText}>Nie pamiętam hasła</Text>
          </Pressable>

          {errorMessage ? <Text style={styles.errorMessage}>{errorMessage}</Text> : null}

          <Pressable
            accessibilityRole="button"
            disabled={isSubmitting}
            onPress={handleSubmit}
            style={[styles.primaryButton, isSubmitting && styles.disabledButton]}
          >
            <Text style={styles.primaryButtonText}>
              {isSubmitting ? 'Logowanie...' : 'Zaloguj się'}
            </Text>
          </Pressable>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Nie masz jeszcze konta?</Text>
            <Pressable accessibilityRole="button" onPress={onRegister}>
              <Text style={styles.link}> Zarejestruj się</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
