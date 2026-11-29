'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function Login() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
      router.push('/')
      router.refresh()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-black text-white flex items-center justify-center p-6">
      <div className="w-full max-w-[350px]">
        <div className="bg-[#121212] border border-[#262626] rounded-xl p-8">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold">social</h1>
            <p className="text-sm text-gray-500 mt-2">Share your moments.</p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-3">
            <input type="email" value={email} onChange={e => setEmail(e.target.value)}
              placeholder="Email" required className="w-full rounded-lg bg-[#1e1e1e] border border-[#363636] p-3 text-sm outline-none" />
            <input type="password" value={password} onChange={e => setPassword(e.target.value)}
              placeholder="Password" required minLength={6} className="w-full rounded-lg bg-[#1e1e1e] border border-[#363636] p-3 text-sm outline-none" />
            {error && <p className="text-center text-xs text-red-500">{error}</p>}
            <button disabled={loading} className="w-full bg-[#0095f6] rounded-lg p-3 font-semibold disabled:opacity-50">
              {loading ? 'Please wait...' : 'Log in'}
            </button>
          </form>
        </div>
        <div className="mt-3 bg-[#121212] border border-[#262626] rounded-xl p-5 text-center text-sm text-gray-400">
          Don't have an account?{' '}
          <button onClick={() => router.push('/signup')} className="text-[#0095f6] font-semibold">Sign up</button>
        </div>
      </div>
    </main>
  )
}
