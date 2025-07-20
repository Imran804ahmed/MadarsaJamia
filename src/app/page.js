'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

export default function HomePage() {
  const [posts, setPosts] = useState([])
  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await fetch('api/users')
        const response = await data.json()
        setPosts(response.data)
        console.log("response--->", response)

      } catch (error) {
        console.log(error)
      }
    }

    fetchData()

  }, [])
  return (
    <main style={{ textAlign: 'center', padding: '50px' }}>
      <h1>Welcome to Jamia Ali</h1>
      <p>This is the Home Page</p>

      <Link href="/login">
        <button style={{ marginTop: '20px', padding: '10px 20px', fontSize: '16px' }}>
          Go to Login Page
        </button>
      </Link>

      {/* {posts.map(post => (
        <>
          <div key={post.id}>{post.std_name}</div>
          <div key={post.id}>{post.std_phone}</div>
        </>
      ))} */}
    </main>
  );
}
