import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import LoginScreen from './pages/LoginScreen';
import RegisterScreen from './pages/RegisterScreen';
import InstructorScreen from './pages/InstructorScreen';
import UserScreen from './pages/UserScreen';
import { getInstructorForAuthUser } from './lib/instructors';
import { supabase } from './lib/supabase';
import type { Session } from '@supabase/supabase-js';
import type { Instructor } from './types/instructor';
import type { ProfileUpdate } from './types/profile';

type LoginCredentials = {
  email: string;
  password: string;
};

type RegisterCredentials = {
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

type InstructorLookupResult =
  | { userId: string; instructor: Instructor | null }
  | { userId: string; error: string };

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export default function App(): React.JSX.Element {
  const [session, setSession] = useState<Session | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [initializationError, setInitializationError] = useState('');
  const [instructorLookup, setInstructorLookup] = useState<InstructorLookupResult | null>(null);
  const [instructorLookupAttempt, setInstructorLookupAttempt] = useState(0);
  const authenticatedUserId = session?.user.id;
  const currentInstructorLookup = instructorLookup?.userId === authenticatedUserId
    ? instructorLookup
    : null;

  useEffect(() => {
    let isMounted = true;

    supabase.auth.getSession()
      .then(({ data, error }) => {
        if (!isMounted) return;
        if (error) setInitializationError(error.message);
        else setSession(data.session);
        setIsInitializing(false);
      })
      .catch((error: unknown) => {
        if (!isMounted) return;
        setInitializationError(getErrorMessage(error, 'Nie udało się uruchomić aplikacji.'));
        setIsInitializing(false);
      });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (isMounted) setSession(nextSession);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!authenticatedUserId) return undefined;

    let isActive = true;

    getInstructorForAuthUser(authenticatedUserId)
      .then((instructor) => {
        if (isActive) {
          setInstructorLookup({ userId: authenticatedUserId, instructor });
        }
      })
      .catch((error: unknown) => {
        if (!isActive) return;
        setInstructorLookup({
          userId: authenticatedUserId,
          error: getErrorMessage(error, 'Nie udało się sprawdzić typu konta.'),
        });
      });

    return () => {
      isActive = false;
    };
  }, [authenticatedUserId, instructorLookupAttempt]);

  async function handleLogin({ email, password }: LoginCredentials): Promise<void> {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    setInitializationError('');
    setSession(data.session);
  }

  async function handleRegister({
    imie,
    nazwisko,
    data_urodzenia,
    telefon,
    email,
    password,
  }: RegisterCredentials): Promise<RegisterResult> {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { imie, nazwisko, data_urodzenia, telefon },
      },
    });
    if (error) throw error;
    setInitializationError('');
    if (data.session) setSession(data.session);
    return { requiresEmailConfirmation: !data.session };
  }

  async function handleLogout() {
    setInitializationError('');
    const { error } = await supabase.auth.signOut();
    if (error) setInitializationError(error.message);
    else setSession(null);
  }

  async function handleProfileUpdate(profile: ProfileUpdate): Promise<void> {
    const userEmail = session?.user.email;
    if (!userEmail) {
      throw new Error('Sesja wygasła. Zaloguj się ponownie.');
    }

    const { data: updatedProfile, error: profileError } = await supabase
      .from('kursanci')
      .update({
        imie: profile.imie,
        nazwisko: profile.nazwisko,
        telefon: profile.telefon,
      })
      .eq('email', userEmail)
      .select('id')
      .maybeSingle();

    if (profileError) {
      throw new Error(`Nie udało się zapisać danych w tabeli kursanci: ${profileError.message}`);
    }
    if (!updatedProfile) {
      throw new Error('Nie znaleziono profilu kursanta do aktualizacji. Sprawdź rekord i uprawnienia RLS.');
    }

    const { data, error } = await supabase.auth.updateUser({
      data: {
        ...(session.user.user_metadata ?? {}),
        ...profile,
      },
    });
    if (error) {
      throw new Error(`Dane w tabeli kursanci zapisano, ale nie udało się zsynchronizować konta: ${error.message}`);
    }
    if (!data.user) {
      throw new Error('Dane w tabeli kursanci zapisano, ale Supabase nie zwrócił profilu konta.');
    }

    setSession((currentSession) => (
      currentSession ? { ...currentSession, user: data.user } : currentSession
    ));
  }

  if (isInitializing || (session && !currentInstructorLookup)) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#12365C" />
      </View>
    );
  }

  if (session && currentInstructorLookup && 'error' in currentInstructorLookup) {
    return (
      <>
        <StatusBar style="dark" />
        <View style={styles.centered}>
          <Text style={styles.errorText}>{currentInstructorLookup.error}</Text>
          <Pressable onPress={() => setInstructorLookupAttempt((attempt) => attempt + 1)}>
            <Text style={styles.retryText}>Spróbuj ponownie</Text>
          </Pressable>
          <Pressable onPress={handleLogout}>
            <Text style={styles.retryText}>Wyloguj</Text>
          </Pressable>
        </View>
      </>
    );
  }

  const instructor = currentInstructorLookup && 'instructor' in currentInstructorLookup
    ? currentInstructorLookup.instructor
    : null;

  return (
    <>
      <StatusBar style="dark" />
      {initializationError ? (
        <View style={styles.centered}>
          <Text style={styles.errorText}>{initializationError}</Text>
          <Pressable onPress={() => setInitializationError('')}>
            <Text style={styles.retryText}>Wróć do aplikacji</Text>
          </Pressable>
        </View>
      ) : session && instructor ? (
        <InstructorScreen
          email={session.user.email}
          instructor={instructor}
          onLogout={handleLogout}
        />
      ) : session ? (
        <UserScreen
          email={session.user.email}
          name={typeof session.user.user_metadata?.imie === 'string'
            ? session.user.user_metadata.imie
            : undefined}
          onUpdateProfile={handleProfileUpdate}
          onLogout={handleLogout}
          phone={typeof session.user.user_metadata?.telefon === 'string'
            ? session.user.user_metadata.telefon
            : undefined}
          surname={typeof session.user.user_metadata?.nazwisko === 'string'
            ? session.user.user_metadata.nazwisko
            : undefined}
        />
      ) : (
        <AuthScreens onLogin={handleLogin} onRegister={handleRegister} />
      )}
    </>
  );
}

type AuthScreensProps = {
  onLogin: (credentials: LoginCredentials) => Promise<void>;
  onRegister: (credentials: RegisterCredentials) => Promise<RegisterResult>;
};

function AuthScreens({ onLogin, onRegister }: AuthScreensProps) {
  const [screen, setScreen] = useState<'login' | 'register'>('login');

  return screen === 'register' ? (
    <RegisterScreen onBack={() => setScreen('login')} onRegister={onRegister} />
  ) : (
    <LoginScreen onLogin={onLogin} onRegister={() => setScreen('register')} />
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#EDF5FB',
  },
  errorText: {
    color: '#A22F38',
    fontSize: 15,
    textAlign: 'center',
  },
  retryText: {
    marginTop: 16,
    color: '#12365C',
    fontSize: 15,
    fontWeight: '700',
  },
});
