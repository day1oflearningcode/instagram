'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Search as SearchIcon, X, ArrowLeft, LoaderCircle, Users } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

const supabase = createClient()

export default function Search() {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const value = query.trim()

    if (!value) {
      setUsers([])
      setLoading(false)
      setError('')
      return
    }

    setLoading(true)
    setError('')

    const timer = setTimeout(async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, username, full_name, avatar_url')
        .ilike('username', `%${value}%`)
        .limit(15)

      if (!active) return
      if (error) setError(error.message)
      setUsers(data || [])
      setLoading(false)
    }, 250)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [query])

  return (
    <main className="page-enter min-h-screen bg-black text-white">
      <header className="sticky top-0 z-20 border-b border-white/[0.08] bg-black/80 px-5 py-4 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[760px] items-center gap-4">
          <button type="button" onClick={() => router.push('/')} aria-label="Back home" className="rounded-xl p-2 text-white/65 hover:bg-white/10 hover:text-white">
            <ArrowLeft size={21} />
          </button>
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[.2em] text-white/35">Discover</p>
            <h1 className="text-xl font-semibold tracking-tight">Search people</h1>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-[760px] px-5 py-8 sm:py-12">
        <div className="mb-8">
          <label htmlFor="user-search" className="mb-3 block text-sm font-medium text-white/70">Find your people</label>
          <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#111] px-4 transition-all duration-200 focus-within:border-white/25 focus-within:bg-[#151515] focus-within:shadow-[0_0_0_4px_rgba(255,255,255,.035)]">
            <SearchIcon size={20} className="shrink-0 text-white/40" />
            <input
              id="user-search"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search by username..."
              autoComplete="off"
              className="h-14 min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/30"
            />
            {loading ? (
              <LoaderCircle size={18} className="animate-spin text-white/45" />
            ) : query ? (
              <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="rounded-full p-1.5 text-white/45 hover:bg-white/10 hover:text-white">
                <X size={17} />
              </button>
            ) : null}
          </div>
          <p className="mt-3 text-xs text-white/35">Search for people by their username.</p>
        </div>

        {error && <p role="alert" className="rounded-xl border border-red-500/20 bg-red-500/[0.08] p-3 text-sm text-red-300">{error}</p>}

        {!query.trim() ? (
          <div className="rounded-3xl border border-white/[0.08] bg-white/[0.025] px-6 py-16 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-white/10 bg-white/[0.04]">
              <Users size={27} className="text-white/65" />
            </div>
            <h2 className="text-lg font-semibold">Find new people</h2>
            <p className="mt-2 text-sm text-white/40">Type a username to discover profiles.</p>
          </div>
        ) : (
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-[.18em] text-white/40">Results</h2>
              {!loading && <span className="text-xs text-white/30">{users.length} found</span>}
            </div>

            <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#080808]">
              {users.map((user, index) => {
                const name = user.username || user.full_name || 'User'
                return (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => router.push(`/profile/${user.id}`)}
                    style={{ animationDelay: `${index * 35}ms` }}
                    className="post-enter flex w-full items-center gap-3 border-b border-white/[0.06] px-4 py-3.5 text-left last:border-b-0 hover:bg-white/[0.055] active:bg-white/[0.09]"
                  >
                    {user.avatar_url ? (
                      <img src={user.avatar_url} alt="" className="h-12 w-12 rounded-full object-cover ring-1 ring-white/10 transition group-hover:ring-white/30" />
                    ) : (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#333] to-[#171717] text-base font-semibold ring-1 ring-white/10">
                        {name[0]?.toUpperCase()}
                      </div>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{user.username || name}</span>
                      {user.full_name && user.username && <span className="mt-0.5 block truncate text-xs text-white/40">{user.full_name}</span>}
                    </span>
                    <span className="text-xs font-semibold text-[#4daeff]">View profile</span>
                  </button>
                )
              })}

              {!loading && !error && users.length === 0 && (
                <div className="px-5 py-14 text-center">
                  <SearchIcon size={25} className="mx-auto mb-3 text-white/25" />
                  <p className="text-sm font-medium text-white/70">No users found</p>
                  <p className="mt-1 text-xs text-white/35">Try a different username.</p>
                </div>
              )}
              {loading && users.length === 0 && (
                <div className="flex items-center justify-center gap-2 py-12 text-sm text-white/40">
                  <LoaderCircle size={17} className="animate-spin" /> Searching...
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </main>
  )
}
