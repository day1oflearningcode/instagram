'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

const supabase = createClient()

export default function Search() {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(false)

  async function handleSearch(value) {
    setQuery(value)
    if (!value.trim()) {
      setUsers([])
      setLoading(false)
      return
    }

    setLoading(true)
    const { data, error } = await supabase.from('profiles')
      .select('id, username, full_name, avatar_url')
      .ilike('username', `%${value.trim()}%`).limit(10)

    if (error) console.error(error.message)
    setUsers(data || [])
    setLoading(false)
  }

  return (
    <main className="min-h-screen bg-black text-white p-5 py-10">
      <section className="max-w-[500px] mx-auto">
        <button onClick={() => router.push('/')} className="text-gray-400 mb-6">← Home</button>
        <h1 className="text-2xl font-bold mb-6">Search</h1>
        <input value={query} onChange={e => handleSearch(e.target.value)}
          placeholder="Search users..." className="w-full rounded-lg bg-[#262626] px-4 py-3 outline-none" />

        {loading && <p className="mt-5 text-gray-400 text-sm">Searching...</p>}
        <div className="mt-6 flex flex-col gap-3">
          {users.map(user => {
            const name = user.username || user.full_name || 'User'
            return <button key={user.id} onClick={() => router.push(`/profile/${user.id}`)}
              className="flex items-center gap-3 p-2 rounded-lg text-left hover:bg-[#1a1a1a]">
              {user.avatar_url
                ? <img src={user.avatar_url} alt="" className="w-12 h-12 rounded-full object-cover" />
                : <div className="w-12 h-12 rounded-full bg-[#262626] flex items-center justify-center">{name[0]?.toUpperCase()}</div>}
              <span className="font-semibold text-sm">{name}</span>
            </button>
          })}
          {!loading && query.trim() && users.length === 0 && <p className="text-center text-gray-500">No users found.</p>}
        </div>
      </section>
    </main>
  )
}
