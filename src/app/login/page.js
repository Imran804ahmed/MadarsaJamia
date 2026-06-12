'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import styles from './LoginPage.module.css';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [inactive, setInactive] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInactive(false);
    setLoading(true);

    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (response.status === 403) {
        setInactive(true);
        return;
      }

      if (!response.ok) {
        setError(data.error || 'Login failed');
        return;
      }

      // Store session info
      localStorage.setItem('token', data.token);
      localStorage.setItem('session_id', data.session_id);
      localStorage.setItem('user_email', data.user.email_id);

      router.push('/dashboard');
    } catch (err) {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className={styles.pageWrapper}>
      <div className={styles.card}>
        <h1 className={styles.heading}>Login Your Account</h1>
        {inactive && (
          <div className={styles.inactiveBanner}>
            <span className={styles.inactiveIcon}>🔒</span>
            <div>
              <p className={styles.inactiveTitle}>Account Deactivated</p>
              <p className={styles.inactiveMsg}>Your account has been deactivated. Please contact the administrator.</p>
            </div>
          </div>
        )}
        {error && <p className={styles.error}>{error}</p>}
        <form className={styles.form} onSubmit={handleSubmit}>
          <input
            type="email"
            placeholder="Email address"
            required
            className={styles.input}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            type="password"
            placeholder="Password"
            required
            className={styles.input}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button type="submit" disabled={loading} className={styles.button}>
            {loading ? 'Logging in...' : 'Login Account'}
          </button>
        </form>
      </div>
    </main>
  );
}
