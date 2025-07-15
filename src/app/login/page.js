'use client';
import { useRouter } from 'next/navigation';
import styles from './LoginPage.module.css';

export default function LoginPage() {
  const router = useRouter();

  const handleSubmit = (e) => {
    e.preventDefault();

    // TODO: Add validation or API call here if needed

    router.push('/dashboard'); // Navigate to dashboard
  };

  return (
    <main className={styles.pageWrapper}>
      <div className={styles.card}>
        <h1 className={styles.heading}>Login Your Account</h1>
        <form className={styles.form} onSubmit={handleSubmit}>
          <input type="email" placeholder="Email address" required className={styles.input} />
          <input type="password" placeholder="Password" required className={styles.input} />
          <button type="submit" className={styles.button}>Login Account</button>
        </form>
      </div>
    </main>
  );
}
