import React, { useState } from 'react';
import { supabase } from '../lib/supabase';

interface Props {
  onAuthenticated: () => void;
  onCancel: () => void;
}

const AdminLoginScreen: React.FC<Props> = ({ onAuthenticated, onCancel }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    if (!supabase) {
      setErrorMessage('Brak konfiguracji połączenia z Supabase.');
      return;
    }

    setIsSubmitting(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (error || !data.user) {
        setErrorMessage('Nieprawidłowy adres e-mail lub hasło.');
        return;
      }

      if (data.user.app_metadata?.role !== 'admin') {
        const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' });
        if (signOutError) {
          console.error('Nie udało się zamknąć sesji konta bez uprawnień administratora:', signOutError);
        }
        setErrorMessage('To konto nie ma uprawnień administratora.');
        return;
      }

      setPassword('');
      onAuthenticated();
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Wystąpił błąd podczas logowania.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="login-page">
      <section className="login-layout" aria-label="Logowanie administratora">
        <div className="login-intro">
          <div className="login-brand">
            <span className="login-brand-name">DrivePro</span>
          </div>
          <div className="login-intro-copy">
            <span className="login-eyebrow">Dostęp chroniony</span>
            <h1>Panel administratora</h1>
            <p>Zaloguj się kontem z uprawnieniami administratora.</p>
          </div>
        </div>

        <div className="login-form-side">
          <div className="login-card">
            <div className="login-card-heading">
              <span className="login-card-label">PANEL ADMINISTRATORA</span>
              <h2>Weryfikacja dostępu</h2>
              <p>Wymagane jest konto administratora DrivePro.</p>
            </div>

            {errorMessage && (
              <div className="login-alert-error" role="alert">
                <span>{errorMessage}</span>
              </div>
            )}

            <form className="login-form" onSubmit={handleSubmit}>
              <label className="login-label" htmlFor="admin-login-email">Adres e-mail</label>
              <input
                className="registration-input registration-input-spaced"
                id="admin-login-email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />

              <label className="login-label" htmlFor="admin-login-password">Hasło</label>
              <input
                className="registration-input registration-input-spaced"
                id="admin-login-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />

              <button className="login-submit" type="submit" disabled={isSubmitting}>
                <span>{isSubmitting ? 'Weryfikacja danych...' : 'Zaloguj do panelu admina'}</span>
              </button>
            </form>

            <button className="registration-back" type="button" onClick={onCancel}>
              Wróć do logowania
            </button>
          </div>
        </div>
      </section>
    </main>
  );
};

export default AdminLoginScreen;
