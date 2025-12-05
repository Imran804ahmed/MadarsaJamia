'use client';
import { useState, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import styles from './LoginPage.module.css';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/portal/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) {
        setError('Login failed');
        setLoading(false);
        return;
      }

      const data = await res.json();
      console.log("API Response:", data);

      if (data.token) {
        localStorage.setItem("token", data.token);
        router.push("/dashboard");
      } else {
        setError('An unexpected error occurred.');
        setLoading(false);
      }
    } catch (err) {
      console.log("Unexpected Error:", err);
      setError('An unexpected error occurred.');
      setLoading(false);
    }
  };

  return (
    <Suspense>
      <main className={styles.pageWrapper}>
        {/* <h1 className={styles.welcomeHeading}>WELCOME</h1> "WELCOME" heading */}
        <div className={styles.loader}>
          <img
            src="/portal/1203.gif"
            // src="https://miro.medium.com/v2/resize:fit:1400/0*4Gzjgh9Y7Gu8KEtZ.gif"
            alt="Loading..."
            style={{ width: '40%', height: '100%',  }} // Adjust size as needed
          />
        </div>
        <div className={styles.card}>
          <h1 className={styles.heading}>Login Your Account</h1>
          <form className={styles.form} onSubmit={handleSubmit}>
            <input
              type="email"
              placeholder="Email address"
              required
              className={styles.input}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
            />
            <input
              type="password"
              placeholder="Password"
              required
              className={styles.input}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
            />
            <button type="submit" className={styles.button} disabled={loading}>
              {loading ? 'Logging in...' : 'Login Account'}
            </button>
          </form>
          {error && <p style={{ color: 'red', marginTop: '1rem' }}>{error}</p>}
        </div>
      </main>
    </Suspense>
  );
}
