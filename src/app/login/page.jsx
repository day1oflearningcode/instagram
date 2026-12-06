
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

      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password
      })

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
    <main className="min-h-screen bg-black text-white flex flex-col items-center justify-center px-4">

      {/* Login box */}
      <div className="w-full max-w-[350px] border border-[#262626] px-10 py-10">

        <h1 className="text-center text-4xl font-semibold tracking-tight mb-10">
          Instagram
        </h1>

        <form onSubmit={handleSubmit} className="space-y-2">

          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="Email"
            autoComplete="email"
            required
            className="w-full h-10 px-3 text-xs rounded-sm bg-[#121212] border border-[#363636] outline-none focus:border-gray-500 placeholder:text-gray-500"
          />

          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="Password"
            autoComplete="current-password"
            required
            className="w-full h-10 px-3 text-xs rounded-sm bg-[#121212] border border-[#363636] outline-none focus:border-gray-500 placeholder:text-gray-500"
          />

          {error && (
            <p role="alert" className="text-center text-xs text-red-400 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#0095f6] hover:bg-[#1877f2] disabled:opacity-50 rounded-lg py-2 mt-3 text-sm font-semibold transition-colors"
          >
            {loading ? 'Logging in...' : 'Log in'}
          </button>
        </form>

        <div className="flex items-center gap-4 my-6">
          <div className="h-px bg-[#363636] flex-1" />
          <span className="text-xs font-semibold text-gray-500">OR</span>
          <div className="h-px bg-[#363636] flex-1" />
        </div>

        <p className="text-center text-xs text-gray-400">
          Log in with your email and password
        </p>
      </div>

      {/* Sign up box */}
      <div className="w-full max-w-[350px] border border-[#262626] mt-3 py-5 text-center text-sm">
        <span className="text-gray-300">Don't have an account? </span>
        <button
          type="button"
          onClick={() => router.push('/signup')}
          className="text-[#0095f6] font-semibold hover:text-white transition-colors"
        >
          Sign up
        </button>
      </div>

      <p className="text-xs text-gray-600 mt-8">
        © 2026 Instagram Clone
      </p>
    </main>
  )
}
