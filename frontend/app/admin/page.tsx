'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Header } from '@/components/header'
import { useAuth } from '@/lib/auth-context'
import { api } from '@/lib/api'
import { useRouter } from 'next/navigation'
import { Plus, Edit, Trash2, BookOpen, Video, FileText, Brain } from 'lucide-react'

export default function AdminPage() {
  const { user, isAuthenticated, loading: authLoading } = useAuth()
  const router = useRouter()
  const [courses, setCourses] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!authLoading) {
      if (!isAuthenticated || (user?.role !== 'ADMIN' && user?.role !== 'INSTRUCTOR')) {
        router.push('/dashboard')
      } else {
        fetchMyCourses()
      }
    }
  }, [isAuthenticated, user, authLoading])

  // Refresh courses when navigating back to this page
  useEffect(() => {
    const handleFocus = () => {
      if (isAuthenticated && user) {
        fetchMyCourses()
      }
    }
    window.addEventListener('focus', handleFocus)
    return () => window.removeEventListener('focus', handleFocus)
  }, [isAuthenticated, user])

  const fetchMyCourses = async () => {
    try {
      setLoading(true)
      // Fetch instructor's courses (includes both published and draft)
      const response = await api.get('/courses/my-courses')
      setCourses(response.data.courses || [])
    } catch (error) {
      console.error('Failed to fetch courses:', error)
      setCourses([])
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteCourse = async (courseId: string, courseTitle: string) => {
    // Confirm deletion
    const confirmed = window.confirm(
      `Are you sure you want to delete the course "${courseTitle}"?\n\n` +
      `This action cannot be undone. All lessons, videos, assignments, and quizzes will be deleted.\n\n` +
      `If students have enrolled, their enrollment data will also be removed.`
    )

    if (!confirmed) {
      return
    }

    try {
      await api.delete(`/courses/${courseId}`)
      alert('Course deleted successfully!')
      // Refresh the courses list
      fetchMyCourses()
    } catch (error: any) {
      console.error('Error deleting course:', error)
      alert(error.response?.data?.message || 'Failed to delete course. Please try again.')
    }
  }

  // Refresh courses when component mounts or user changes
  useEffect(() => {
    if (isAuthenticated && user) {
      fetchMyCourses()
    }
  }, [isAuthenticated, user?.id])

  if (authLoading || loading) {
    return (
      <div className="min-h-screen">
        <Header />
        <div className="container mx-auto px-4 py-8 text-center">
          <p>Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-4xl font-bold">Admin Dashboard</h1>
          <Link
            href="/admin/courses/new"
            className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
          >
            <Plus className="h-5 w-5" />
            Create Course
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.length > 0 ? (
            courses.map((course) => (
              <div key={course.id} className="bg-card border rounded-lg p-6">
                <div className="flex items-start justify-between mb-4">
                  <h3 className="text-xl font-semibold flex-1">{course.title}</h3>
                  <div className="flex gap-2">
                    <Link
                      href={`/admin/courses/${course.id}`}
                      className="p-2 hover:bg-accent rounded transition-colors"
                      title="Edit"
                    >
                      <Edit className="h-4 w-4" />
                    </Link>
                    <button
                      onClick={() => handleDeleteCourse(course.id, course.title)}
                      className="p-2 hover:bg-destructive/10 text-destructive rounded transition-colors"
                      title="Delete course"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                  {course.description}
                </p>
                <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
                  <span className="px-2 py-1 bg-primary/10 text-primary rounded text-xs">
                    {course.category}
                  </span>
                  <span className="px-2 py-1 bg-muted rounded text-xs">
                    {course.level}
                  </span>
                  {course.isPublished ? (
                    <span className="px-2 py-1 bg-green-500 text-white rounded text-xs">
                      Published
                    </span>
                  ) : (
                    <span className="px-2 py-1 bg-yellow-500 text-white rounded text-xs">
                      Draft
                    </span>
                  )}
                </div>
                <div className="flex gap-2">
                  <Link
                    href={`/courses/${course.id}`}
                    className="flex-1 text-center px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors text-sm"
                  >
                    View Course
                  </Link>
                </div>
              </div>
            ))
          ) : (
            <div className="col-span-full bg-card border rounded-lg p-12 text-center">
              <BookOpen className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
              <p className="text-muted-foreground mb-4">No courses created yet.</p>
              <Link
                href="/admin/courses/new"
                className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
              >
                <Plus className="h-5 w-5" />
                Create Your First Course
              </Link>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
