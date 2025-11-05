'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Header } from '@/components/header'
import { useAuth } from '@/lib/auth-context'
import { api } from '@/lib/api'

export default function NewCoursePage() {
  const router = useRouter()
  const { isAuthenticated } = useAuth()
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    level: 'BEGINNER',
    language: 'English',
    duration: '',
    price: '0',
  })
  const [coverImage, setCoverImage] = useState<File | null>(null)
  const [coverImagePreview, setCoverImagePreview] = useState<string | null>(null)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  if (!isAuthenticated) {
    router.push('/auth/login')
    return null
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const formDataToSend = new FormData()
      Object.entries(formData).forEach(([key, value]) => {
        formDataToSend.append(key, value)
      })
      if (coverImage) {
        formDataToSend.append('coverImage', coverImage)
      }

      const response = await api.post('/courses', formDataToSend, {
        // Don't set Content-Type header - axios will set it automatically with boundary for FormData
        onUploadProgress: (progressEvent: any) => {
          if (progressEvent.total) {
            const percentCompleted = Math.round(
              (progressEvent.loaded * 100) / progressEvent.total
            )
            setUploadProgress(percentCompleted)
          }
        },
      })

      // Redirect to admin dashboard
      router.push('/admin')
      // Refresh the page after redirect to show new course
      setTimeout(() => {
        router.refresh()
      }, 1000)
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create course')
      console.error('Course creation error:', err)
      setUploadProgress(0)
    } finally {
      setLoading(false)
      setUploadProgress(0)
    }
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main className="container mx-auto px-4 py-8 max-w-3xl">
        <h1 className="text-4xl font-bold mb-8">Create New Course</h1>

        {error && (
          <div className="mb-6 p-4 bg-destructive/10 text-destructive rounded-lg">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium mb-2">Course Title *</label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              placeholder="Introduction to Web Development"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Description *</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              required
              rows={6}
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              placeholder="A comprehensive course on web development..."
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Category *</label>
              <input
                type="text"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                required
                className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="Enter category (e.g., Web Development, Programming, Design...)"
                list="category-suggestions"
              />
              <datalist id="category-suggestions">
                <option value="Web Development" />
                <option value="Data Science" />
                <option value="Design" />
                <option value="Business" />
                <option value="Marketing" />
                <option value="Programming" />
                <option value="Mobile Development" />
                <option value="DevOps" />
                <option value="Cloud Computing" />
                <option value="Cybersecurity" />
                <option value="Machine Learning" />
                <option value="Artificial Intelligence" />
                <option value="Blockchain" />
                <option value="Game Development" />
                <option value="UI/UX Design" />
                <option value="Graphic Design" />
                <option value="Photography" />
                <option value="Video Editing" />
                <option value="Music" />
                <option value="Languages" />
                <option value="Mathematics" />
                <option value="Science" />
                <option value="History" />
                <option value="Literature" />
                <option value="Finance" />
                <option value="Personal Development" />
                <option value="Health & Fitness" />
                <option value="Cooking" />
              </datalist>
              <p className="mt-1 text-xs text-muted-foreground">
                You can enter any category name. Suggestions appear as you type.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Level *</label>
              <select
                value={formData.level}
                onChange={(e) => setFormData({ ...formData, level: e.target.value })}
                required
                className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="BEGINNER">Beginner</option>
                <option value="INTERMEDIATE">Intermediate</option>
                <option value="ADVANCED">Advanced</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Duration (hours)</label>
              <input
                type="number"
                value={formData.duration}
                onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                min="0"
                className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="10"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Price</label>
              <input
                type="number"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                min="0"
                step="0.01"
                className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="0.00"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Cover Image</label>
            <input
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/webp"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (!file) {
                  setCoverImage(null)
                  setCoverImagePreview(null)
                  return
                }

                // Validate file type
                const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
                if (!validTypes.includes(file.type)) {
                  setError('Please upload an image file (JPG, PNG, or WEBP only). Video files are not allowed.')
                  e.target.value = ''
                  return
                }

                // Validate file size (max 5MB)
                const maxSize = 5 * 1024 * 1024 // 5MB in bytes
                if (file.size > maxSize) {
                  setError('Image file size must be less than 5MB. Please compress your image or choose a smaller file.')
                  e.target.value = ''
                  return
                }

                setError('')
                setCoverImage(file)

                // Create preview
                const reader = new FileReader()
                reader.onload = (e) => {
                  setCoverImagePreview(e.target?.result as string)
                }
                reader.readAsDataURL(file)
              }}
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <p className="mt-1 text-xs text-muted-foreground">
              Accepted formats: JPG, PNG, WEBP (max 5MB). Video files are not allowed.
            </p>
            
            {coverImagePreview && (
              <div className="mt-4">
                <p className="text-sm font-medium mb-2">Preview:</p>
                <div className="relative w-full h-48 border rounded-lg overflow-hidden">
                  <img
                    src={coverImagePreview}
                    alt="Cover preview"
                    className="w-full h-full object-cover"
                  />
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  File: {coverImage.name} ({(coverImage.size / 1024 / 1024).toFixed(2)} MB)
                </p>
              </div>
            )}

            {loading && uploadProgress > 0 && (
              <div className="mt-4">
                <div className="flex items-center justify-between text-sm mb-1">
                  <span>Uploading...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div
                    className="bg-primary h-2 rounded-full transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex gap-4">
            <button
              type="submit"
              disabled={loading || !!error}
              className="flex-1 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <span className="animate-spin">⏳</span>
                  <span>Creating...</span>
                </>
              ) : (
                'Create Course'
              )}
            </button>
            <button
              type="button"
              onClick={() => router.back()}
              className="px-6 py-3 border rounded-lg hover:bg-accent transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      </main>
    </div>
  )
}
