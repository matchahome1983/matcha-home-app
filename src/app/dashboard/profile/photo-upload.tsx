'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/components/toast'

export default function PhotoUpload({ currentUrl, userId }: { currentUrl?: string; userId: string }) {
  const { toast } = useToast()
  const [uploading, setUploading] = useState(false)
  const [url, setUrl] = useState(currentUrl)
  const supabase = createClient()

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024 || !/^image\/(jpeg|png|webp)$/.test(file.type)) { toast('Please choose a JPG, PNG or WebP photo under 5 MB.', 'error'); e.target.value = ''; return }
    setUploading(true)

    const fileExt = file.type.split('/')[1] === 'jpeg' ? 'jpg' : file.type.split('/')[1]
    // The storage rule only lets you write inside a folder named after your own user id.
    const fileName = `${userId}/${Date.now()}.${fileExt}`
    const { error: uploadError } = await supabase.storage.from('avatars').upload(fileName, file, { upsert: false, contentType: file.type })

    if (!uploadError) {
      const { data } = supabase.storage.from('avatars').getPublicUrl(fileName)
      await supabase.from('profiles').update({ avatar_url: data.publicUrl }).eq('id', userId)
      setUrl(data.publicUrl)
    } else {
      toast('Your photo did not upload: ' + uploadError.message, 'error')
    }
    setUploading(false)
  }

  return (
    <div className="flex items-center gap-4">
      <div className="w-20 h-20 rounded-full bg-sage-soft overflow-hidden flex items-center justify-center">
        {url ? <img src={url} alt="" className="w-full h-full object-cover" /> : <span className="text-2xl text-matcha">+</span>}
      </div>
      <label className="bg-surface border border-line px-4 py-2 rounded-xl text-sm cursor-pointer hover:bg-surface-subtle">
        {uploading ? 'Uploading...' : 'Upload photo'}
        <input type="file" accept="image/*" onChange={upload} className="hidden" />
      </label>
    </div>
  )
}