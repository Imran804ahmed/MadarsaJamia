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
    // console.log('portal/dashboard-->')
    // router.push("/dashboard");

    setError('');
    setLoading(true);

    try {
      const res = await fetch('/portal/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      // const data = await res.json(); // Parse the JSON once, early

      if (!res.ok) {
        setError(data.message || 'Login failed');
        setLoading(false);
        return;
      }

      const data = await res.json();
      console.log("API Response:", data); // <-- Console the response here
      if (data.token) {
        localStorage.setItem("token", data.token);
        router.push("/dashboard");
      } else {
        setError('An unexpected error occurred.');
        setLoading(false);
      }
      // Login success — you can store tokens or session here if needed
      // router.push('/dashboard');
    } catch (err) {
      console.log("Unexpected Error:", err); // <-- Log unexpected errors too
      setError('An unexpected error occurred.');
      setLoading(false);
    }
  };


  return (
    <Suspense>

      <main className={styles.pageWrapper}>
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
