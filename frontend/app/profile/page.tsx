'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Header } from '@/components/header'
import { useAuth } from '@/lib/auth-context'
import { api } from '@/lib/api'
import { User, Mail, BookOpen, GraduationCap, Award, FileText, Brain, Edit, X, Camera } from 'lucide-react'
import Link from 'next/link'

export default function ProfilePage() {
  const { user, isAuthenticated, authLoading, refreshUser } = useAuth()
  const router = useRouter()
  const [stats, setStats] = useState({
    enrollments: 0,
    completedLessons: 0,
    assignments: 0,
    quizzes: 0,
  })
  const [loading, setLoading] = useState(true)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editForm, setEditForm] = useState({
    name: user?.name || '',
    avatarFile: null as File | null,
    avatarPreview: user?.avatar || null as string | null,
  })
  const [updating, setUpdating] = useState(false)
  const [updateError, setUpdateError] = useState('')
  const [uploadProgress, setUploadProgress] = useState(0)

  useEffect(() => {
    if (!authLoading) {
      if (!isAuthenticated) {
        router.push('/auth/login')
      } else {
        fetchUserStats()
        // Initialize edit form with user data
        if (user) {
          setEditForm({
            name: user.name,
            avatarFile: null,
            avatarPreview: user.avatar || null,
          })
        }
      }
    }
  }, [isAuthenticated, authLoading, router, user])

  const fetchUserStats = async () => {
    try {
      setLoading(true)
      const dashboardResponse = await api.get('/users/dashboard')
      const dashboard = dashboardResponse.data
      
      setStats({
        enrollments: dashboard.enrollments?.length || 0,
        completedLessons: 0, // Can be calculated from lessons with completed videos
        assignments: dashboard.submissions?.length || 0,
        quizzes: dashboard.quizAttempts?.length || 0,
      })
    } catch (error: any) {
      console.error('Error fetching user stats:', error)
      // Set defaults on error
      setStats({
        enrollments: 0,
        completedLessons: 0,
        assignments: 0,
        quizzes: 0,
      })
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setUpdating(true)
    setUpdateError('')
    setUploadProgress(0)

    try {
      const formData = new FormData()
      
      if (editForm.name.trim() && editForm.name.trim() !== user?.name) {
        formData.append('name', editForm.name.trim())
      }

      if (editForm.avatarFile) {
        // Validate file type
        const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
        if (!validTypes.includes(editForm.avatarFile.type)) {
          setUpdateError('Please upload an image file (JPG, PNG, or WEBP only)')
          setUpdating(false)
          return
        }

        // Validate file size (max 5MB)
        const maxSize = 5 * 1024 * 1024
        if (editForm.avatarFile.size > maxSize) {
          setUpdateError('Image file size must be less than 5MB')
          setUpdating(false)
          return
        }

        formData.append('avatar', editForm.avatarFile)
      }

      const response = await api.put('/users/profile', formData, {
        timeout: 30000,
        onUploadProgress: (progressEvent: any) => {
          if (progressEvent.total) {
            const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total)
            setUploadProgress(percentCompleted)
          }
        },
      })

      // Update user in auth context
      if (response.data.user) {
        await refreshUser()
      }

      setShowEditModal(false)
      alert('Profile updated successfully!')
    } catch (error: any) {
      console.error('Error updating profile:', error)
      setUpdateError(error.response?.data?.message || 'Failed to update profile. Please try again.')
    } finally {
      setUpdating(false)
      setUploadProgress(0)
    }
  }

  if (authLoading || loading) {
    return (
      <>
        <Header />
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Loading profile...</p>
            </div>
          </div>
        </div>
      </>
    )
  }

  if (!isAuthenticated || !user) {
    return null
  }

  return (
    <>
      <Header />
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Profile Header */}
          <div className="bg-card border rounded-lg p-6 mb-6">
            <div className="flex items-start gap-6">
              <div className="relative w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center">
                {user.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name}
                    className="w-24 h-24 rounded-full object-cover"
                  />
                ) : (
                  <User className="h-12 w-12 text-primary" />
                )}
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <h1 className="text-3xl font-bold">{user.name}</h1>
                  <button
                    onClick={() => setShowEditModal(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
                  >
                    <Edit className="h-4 w-4" />
                    Edit Profile
                  </button>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground mb-4">
                  <Mail className="h-4 w-4" />
                  <span>{user.email}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                    user.role === 'ADMIN'
                      ? 'bg-red-500/10 text-red-500'
                      : user.role === 'INSTRUCTOR'
                      ? 'bg-blue-500/10 text-blue-500'
                      : 'bg-green-500/10 text-green-500'
                  }`}>
                    {user.role === 'ADMIN' ? 'Administrator' : user.role === 'INSTRUCTOR' ? 'Instructor' : 'Student'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Edit Profile Modal */}
          {showEditModal && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
              <div className="bg-card border rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                <div className="sticky top-0 bg-card border-b p-4 flex items-center justify-between">
                  <h2 className="text-2xl font-bold">Edit Profile</h2>
                  <button
                    onClick={() => {
                      setShowEditModal(false)
                      setUpdateError('')
                      setEditForm({
                        name: user?.name || '',
                        avatarFile: null,
                        avatarPreview: user?.avatar || null,
                      })
                    }}
                    className="p-2 hover:bg-accent rounded transition-colors"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <form onSubmit={handleUpdateProfile} className="p-6 space-y-6">
                  {updateError && (
                    <div className="p-3 bg-destructive/10 text-destructive rounded-lg text-sm">
                      {updateError}
                    </div>
                  )}

                  {/* Name Field */}
                  <div>
                    <label className="block text-sm font-medium mb-2">Full Name *</label>
                    <input
                      type="text"
                      value={editForm.name}
                      onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                      required
                      className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                      placeholder="Enter your name"
                    />
                  </div>

                  {/* Avatar Upload */}
                  <div>
                    <label className="block text-sm font-medium mb-2">Profile Picture</label>
                    <div className="flex items-start gap-6">
                      <div className="relative">
                        <div className="w-32 h-32 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden">
                          {editForm.avatarPreview ? (
                            <img
                              src={editForm.avatarPreview}
                              alt="Preview"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <User className="h-16 w-16 text-primary" />
                          )}
                        </div>
                        {uploadProgress > 0 && uploadProgress < 100 && (
                          <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-full">
                            <span className="text-white text-sm font-medium">{uploadProgress}%</span>
                          </div>
                        )}
                      </div>
                      <div className="flex-1">
                        <input
                          type="file"
                          accept="image/jpeg,image/jpg,image/png,image/webp"
                          onChange={(e) => {
                            const file = e.target.files?.[0]
                            if (file) {
                              const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
                              if (!validTypes.includes(file.type)) {
                                setUpdateError('Please upload an image file (JPG, PNG, or WEBP only)')
                                return
                              }
                              const maxSize = 5 * 1024 * 1024 // 5MB
                              if (file.size > maxSize) {
                                setUpdateError('Image file size must be less than 5MB')
                                return
                              }
                              setUpdateError('')
                              setEditForm({
                                ...editForm,
                                avatarFile: file,
                                avatarPreview: URL.createObjectURL(file),
                              })
                            }
                          }}
                          className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                        <p className="mt-2 text-xs text-muted-foreground">
                          Accepted formats: JPG, PNG, WEBP (max 5MB)
                        </p>
                        {editForm.avatarFile && (
                          <p className="mt-2 text-sm text-muted-foreground">
                            Selected: {editForm.avatarFile.name} ({(editForm.avatarFile.size / 1024 / 1024).toFixed(2)} MB)
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Submit Buttons */}
                  <div className="flex gap-4 pt-4 border-t">
                    <button
                      type="submit"
                      disabled={updating}
                      className="flex-1 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      {updating ? (
                        <>
                          <span className="animate-spin">⏳</span>
                          <span>{uploadProgress > 0 ? `Uploading ${uploadProgress}%` : 'Saving...'}</span>
                        </>
                      ) : (
                        'Save Changes'
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowEditModal(false)
                        setUpdateError('')
                        setEditForm({
                          name: user?.name || '',
                          avatarFile: null,
                          avatarPreview: user?.avatar || null,
                        })
                      }}
                      disabled={updating}
                      className="px-6 py-3 border rounded-lg hover:bg-accent transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="bg-card border rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Enrolled Courses</p>
                  <p className="text-2xl font-bold">{stats.enrollments}</p>
                </div>
                <BookOpen className="h-8 w-8 text-primary opacity-50" />
              </div>
            </div>
            <div className="bg-card border rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Completed Lessons</p>
                  <p className="text-2xl font-bold">{stats.completedLessons}</p>
                </div>
                <GraduationCap className="h-8 w-8 text-primary opacity-50" />
              </div>
            </div>
            <div className="bg-card border rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Assignments</p>
                  <p className="text-2xl font-bold">{stats.assignments}</p>
                </div>
                <FileText className="h-8 w-8 text-primary opacity-50" />
              </div>
            </div>
            <div className="bg-card border rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Quizzes</p>
                  <p className="text-2xl font-bold">{stats.quizzes}</p>
                </div>
                <Brain className="h-8 w-8 text-primary opacity-50" />
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-card border rounded-lg p-6">
            <h2 className="text-xl font-bold mb-4">Quick Actions</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {user.role === 'ADMIN' || user.role === 'INSTRUCTOR' ? (
                <>
                  <Link
                    href="/admin"
                    className="p-4 border rounded-lg hover:bg-accent transition-colors flex items-center gap-3"
                  >
                    <BookOpen className="h-5 w-5 text-primary" />
                    <div>
                      <p className="font-medium">Manage Courses</p>
                      <p className="text-sm text-muted-foreground">Create and edit courses</p>
                    </div>
                  </Link>
                  <Link
                    href="/dashboard"
                    className="p-4 border rounded-lg hover:bg-accent transition-colors flex items-center gap-3"
                  >
                    <GraduationCap className="h-5 w-5 text-primary" />
                    <div>
                      <p className="font-medium">My Dashboard</p>
                      <p className="text-sm text-muted-foreground">View your teaching dashboard</p>
                    </div>
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href="/courses"
                    className="p-4 border rounded-lg hover:bg-accent transition-colors flex items-center gap-3"
                  >
                    <BookOpen className="h-5 w-5 text-primary" />
                    <div>
                      <p className="font-medium">Browse Courses</p>
                      <p className="text-sm text-muted-foreground">Explore available courses</p>
                    </div>
                  </Link>
                  <Link
                    href="/dashboard"
                    className="p-4 border rounded-lg hover:bg-accent transition-colors flex items-center gap-3"
                  >
                    <GraduationCap className="h-5 w-5 text-primary" />
                    <div>
                      <p className="font-medium">My Dashboard</p>
                      <p className="text-sm text-muted-foreground">View your learning progress</p>
                    </div>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
