'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'react-toastify'
import { createClient } from '@/lib/supabase/client'

const supabase = createClient()

export default function CreatePost() {
  const router = useRouter()
  const [image, setImage] = useState(null)
  const [preview, setPreview] = useState('')
  const [caption, setCaption] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    return () => { if (preview) URL.revokeObjectURL(preview) }
  }, [preview])

  function handleImage(e) {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) return toast.error('Choose an image file')
    setImage(file)
    setPreview(URL.createObjectURL(file))
  }

  async function handleUpload(e) {
    e.preventDefault()
    if (!image || loading) return

    setLoading(true)
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser()
      if (userError) throw userError
      if (!user) throw new Error('Please log in first')

      const path = `${user.id}/${crypto.randomUUID()}-${image.name}`
      const { error: uploadError } = await supabase.storage.from('posts').upload(path, image)
      if (uploadError) throw uploadError

      const { data } = supabase.storage.from('posts').getPublicUrl(path)
      const { error } = await supabase.from('posts').insert({
        user_id: user.id, image_url: data.publicUrl, caption: caption.trim()
      })
      if (error) throw error

      toast.success('Post uploaded!')
      router.push('/')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-black text-white">
      <header className="flex justify-between p-5 border-b border-[#262626]">
        <button onClick={() => router.push('/')} className="text-2xl font-bold">Instagram</button>
        <button onClick={() => router.push('/')} className="text-gray-400">Cancel</button>
      </header>

      <section className="max-w-4xl mx-auto p-4 mt-8">
        <div className="bg-[#121212] border border-[#262626] rounded-xl overflow-hidden">
          <h1 className="text-center font-semibold p-4 border-b border-[#262626]">Create new post</h1>
          <form onSubmit={handleUpload} className="grid md:grid-cols-2">
            <div className="min-h-[400px] bg-[#080808] flex items-center justify-center p-6">
              {preview ? <div className="relative w-full">
                <img src={preview} alt="Preview" className="max-h-[500px] mx-auto object-contain" />
                <button type="button" onClick={() => { setImage(null); setPreview('') }}
                  className="absolute top-2 right-2 bg-black rounded-full px-3 py-1">✕</button>
              </div> : <label className="cursor-pointer text-center">
                <p className="text-5xl mb-4">📷</p>
                <p className="mb-4">Select a photo</p>
                <span className="bg-[#0095f6] px-5 py-2 rounded-lg">Choose image</span>
                <input type="file" accept="image/*" onChange={handleImage} className="hidden" />
              </label>}
            </div>

            <div className="p-5 flex flex-col">
              <p className="font-semibold mb-5">Create a post</p>
              <textarea value={caption} onChange={e => setCaption(e.target.value)}
                maxLength={2200} placeholder="Write a caption..."
                className="min-h-[200px] bg-transparent outline-none resize-none text-sm" />
              <p className="text-right text-xs text-gray-500">{caption.length}/2,200</p>
              {image && <p className="text-xs text-gray-500 mt-3 truncate">{image.name}</p>}
              <label className="cursor-pointer text-center border border-[#363636] p-3 rounded-lg mt-auto mb-3">
                Choose another image
                <input type="file" accept="image/*" onChange={handleImage} className="hidden" />
              </label>
              <button disabled={!image || loading} className="bg-[#0095f6] rounded-lg p-3 font-semibold disabled:opacity-40">
                {loading ? 'Sharing...' : 'Share'}
              </button>
            </div>
          </form>
        </div>
      </section>
    </main>
  )
}
