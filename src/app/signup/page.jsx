
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function Signup() {
  const router = useRouter()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setMessage('')
    setLoading(true)

    try {
      const supabase = createClient()

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password
      })

      if (error) throw error

      if (data.session) {
        router.push('/')
        router.refresh()
      } else {
        setMessage('Account created. Check your email to confirm your account, then log in.')
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-black text-white flex flex-col items-center justify-center px-4">

      {/* Signup box */}
      <div className="w-full max-w-[350px] border border-[#262626] px-10 py-10">

        <h1 className="text-center text-4xl font-semibold tracking-tight mb-4">
          Instagram
        </h1>

        <p className="text-center text-sm text-gray-400 font-semibold mb-8">
          Sign up to see photos and connect with friends.
        </p>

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
            autoComplete="new-password"
            required
            minLength={6}
            className="w-full h-10 px-3 text-xs rounded-sm bg-[#121212] border border-[#363636] outline-none focus:border-gray-500 placeholder:text-gray-500"
          />

          <p className="text-[11px] text-gray-500 py-2">
            Use at least 6 characters for your password.
          </p>

          {error && (
            <p role="alert" className="text-center text-xs text-red-400 py-2">
              {error}
            </p>
          )}

          {message && (
            <p role="status" className="text-center text-xs text-green-400 py-2">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || !!message}
            className="w-full bg-[#0095f6] hover:bg-[#1877f2] disabled:opacity-50 rounded-lg py-2 mt-2 text-sm font-semibold transition-colors"
          >
            {loading ? 'Signing up...' : 'Sign up'}
          </button>
        </form>

        <div className="flex items-center gap-4 my-6">
          <div className="h-px bg-[#363636] flex-1" />
          <span className="text-xs font-semibold text-gray-500">OR</span>
          <div className="h-px bg-[#363636] flex-1" />
        </div>

        <p className="text-center text-xs text-gray-400">
          By signing up, you agree to use the platform responsibly.
        </p>
      </div>

      {/* Login box */}
      <div className="w-full max-w-[350px] border border-[#262626] mt-3 py-5 text-center text-sm">
        <span className="text-gray-300">Already have an account? </span>
        <button
          type="button"
          onClick={() => router.push('/login')}
          className="text-[#0095f6] font-semibold hover:text-white transition-colors"
        >
          Log in
        </button>
      </div>

      <p className="text-xs text-gray-600 mt-8">
        © 2026 Instagram Clone
      </p>
    </main>
  )
}
