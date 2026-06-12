'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import styles from './LoginPage.module.css';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [inactive, setInactive] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    ['token', 'session_id', 'user_email', 'userDetails'].forEach(k => localStorage.removeItem(k));
  }, []);

  const validateFields = () => {
    const errors = {};
    if (!email.trim()) {
      errors.email = 'User Id is required.';
    }
    if (!password.trim()) {
      errors.password = 'Password is required.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInactive(false);
    setFieldErrors({});

    if (!validateFields()) {
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/portal/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      if (res.status === 403) {
        setInactive(true);
        setLoading(false);
        return;
      }

      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setError(body?.error || body?.message || 'Login failed. Please check your credentials.');
        setLoading(false);
        return;
      }

      const data = await res.json();
      console.log('API Response---->:', data);

      if (data.token) {
        localStorage.setItem('token', data.token);
        const userDetails = {
          email_id: data.user?.email_id || email,
          session_id: data.session_id || '',
          expires_at: data.expires_at || '',
          session_status: data.user?.session_status || '',
          user_name: data.user?.user_name || '',
          user_roll: data.user?.user_roll || '',
        };
        localStorage.setItem('userDetails', JSON.stringify(userDetails));
        router.push('/dashboard');
      } else {
        setError('An unexpected error occurred.');
        setLoading(false);
      }
    } catch (err) {
      console.log('Unexpected Error:', err);
      setError('An unexpected error occurred.');
      setLoading(false);
    }
  };

  return (
    <main className={styles.pageWrapper}>
      <div className={styles.pageBackground} />
      <div className={styles.content}>
        <h1 className={styles.welcomeHeading}>Welcome to Jamia Ali Madarsa</h1>

        <section className={styles.card} aria-labelledby="login-heading">
          <div className={styles.cardHeader}>
            <div className={styles.logoWrapper}>
              <img
                src="/portal/favicon.png"
                alt="Jamia Ali Madarsa logo"
                className={styles.logo}
              />
            </div>
            <div className={styles.headingGroup}>
              <h2 id="login-heading" className={styles.heading}>
                Login to Your Account
              </h2>
              <p className={styles.subtitle}>Access your Jamia Ali Madarsa Portal</p>
            </div>
          </div>

          <form className={styles.form} onSubmit={handleSubmit} noValidate>
            <div className={styles.field}>
              <label htmlFor="email" className={styles.label}>
                User-Id
              </label>
              <div className={styles.inputGroup}>
                <span className={styles.icon} aria-hidden="true">
                  👤
                </span>
                <input
                  id="email"
                  type="email"
                  name="email"
                  placeholder="Enter your email address"
                  className={styles.input}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                  aria-describedby={fieldErrors.email ? 'email-error' : undefined}
                />
              </div>
              {fieldErrors.email && (
                <p id="email-error" className={styles.fieldError}>
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div className={styles.field}>
              <label htmlFor="password" className={styles.label}>
                Password
              </label>
              <div className={styles.inputGroup}>
                <span className={styles.icon} aria-hidden="true">
                  🔒
                </span>
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  placeholder="Enter your password"
                  className={styles.input}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                  aria-describedby={fieldErrors.password ? 'password-error' : undefined}
                />
                <button
                  type="button"
                  className={styles.toggleButton}
                  onClick={() => setShowPassword((prev) => !prev)}
                  tabIndex={0}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              {fieldErrors.password && (
                <p id="password-error" className={styles.fieldError}>
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <button type="submit" className={styles.button} disabled={loading}>
              {loading ? 'Logging in...' : 'Login Account'}
            </button>
          </form>

          {inactive && (
            <div className={styles.inactiveBanner} role="alert">
              <span className={styles.inactiveIcon}>🔒</span>
              <div>
                <p className={styles.inactiveTitle}>Account Deactivated</p>
                <p className={styles.inactiveMsg}>Your account has been deactivated. Please contact the administrator.</p>
              </div>
            </div>
          )}

          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
