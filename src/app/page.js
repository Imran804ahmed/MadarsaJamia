'use client';

import Link from 'next/link';

export default function HomePage() {
  return (
    <main style={{ textAlign: 'center', padding: '50px' }}>
      <h1>Welcome to Jamia Ali</h1>
      <p>This is the Home Page</p>
      
      <Link href="/login">
        <button style={{ marginTop: '20px', padding: '10px 20px', fontSize: '16px' }}>
          Go to Login Page
        </button>
      </Link>
    </main>
  );
}
