'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Image from 'next/image'
import { Header } from '@/components/header'
import { VideoPlayer } from '@/components/video-player'
import { AssignmentSection } from '@/components/assignment-section'
import { QuizSection } from '@/components/quiz-section'
import { api } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { Star, Clock, Users, Play, BookOpen, CheckCircle } from 'lucide-react'

export default function CoursePage() {
  const params = useParams()
  const router = useRouter()
  const { isAuthenticated } = useAuth()
  const [course, setCourse] = useState<any>(null)
  const [selectedLesson, setSelectedLesson] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [enrolled, setEnrolled] = useState(false)

  useEffect(() => {
    if (params.id) {
      fetchCourse()
    }
  }, [params.id])

  const fetchCourse = async () => {
    try {
      const response = await api.get(`/courses/${params.id}`)
      setCourse(response.data.course)
      
      // Check enrollment
      if (isAuthenticated) {
        try {
          const enrollmentRes = await api.get('/users/dashboard')
          const enrollment = enrollmentRes.data.enrollments.find(
            (e: any) => e.courseId === params.id
          )
          setEnrolled(!!enrollment)
        } catch {
          // Not enrolled
        }
      }
    } catch (error) {
      console.error('Failed to fetch course:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleEnroll = async () => {
    if (!isAuthenticated) {
      router.push('/auth/login')
      return
    }

    try {
      await api.post(`/courses/${params.id}/enroll`)
      setEnrolled(true)
      fetchCourse()
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to enroll')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen">
        <Header />
        <div className="container mx-auto px-4 py-8 text-center">
          <p>Loading course...</p>
        </div>
      </div>
    )
  }

  if (!course) {
    return (
      <div className="min-h-screen">
        <Header />
        <div className="container mx-auto px-4 py-8 text-center">
          <p>Course not found</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main className="container mx-auto px-4 py-8">
        {/* Course Header */}
        <div className="mb-8">
          {course.coverImage && (
            <div className="relative h-64 w-full mb-6 rounded-lg overflow-hidden">
              <Image
                src={course.coverImage}
                alt={course.title}
                fill
                className="object-cover"
              />
            </div>
          )}
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
            <div className="flex-1">
              <h1 className="text-4xl font-bold mb-4">{course.title}</h1>
              <p className="text-lg text-muted-foreground mb-4">{course.description}</p>
              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground mb-4">
                {course.rating > 0 && (
                  <div className="flex items-center gap-1">
                    <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    <span>{course.rating.toFixed(1)}</span>
                    <span>({course.ratingCount} reviews)</span>
                  </div>
                )}
                {course.duration && (
                  <div className="flex items-center gap-1">
                    <Clock className="h-4 w-4" />
                    <span>{course.duration} hours</span>
                  </div>
                )}
                {course._count?.enrollments !== undefined && (
                  <div className="flex items-center gap-1">
                    <Users className="h-4 w-4" />
                    <span>{course._count.enrollments} students</span>
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                <span className="px-3 py-1 bg-primary/10 text-primary rounded">{course.category}</span>
                <span className="px-3 py-1 bg-muted rounded">{course.level}</span>
              </div>
            </div>
            <div className="md:w-80">
              <div className="bg-card border rounded-lg p-6">
                {course.instructor && (
                  <div className="mb-4">
                    <p className="text-sm text-muted-foreground mb-1">Instructor</p>
                    <p className="font-semibold">{course.instructor.name}</p>
                  </div>
                )}
                {!enrolled ? (
                  <button
                    onClick={handleEnroll}
                    className="w-full py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
                  >
                    Enroll Now
                  </button>
                ) : (
                  <div className="w-full py-3 bg-green-500 text-white rounded-lg text-center">
                    <CheckCircle className="h-5 w-5 inline mr-2" />
                    Enrolled
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {selectedLesson ? (
              <>
                <VideoPlayer lesson={selectedLesson} />
                <AssignmentSection assignment={selectedLesson.assignment} />
                <QuizSection quiz={selectedLesson.quiz} lessonId={selectedLesson.id} />
              </>
            ) : (
              <div className="bg-card border rounded-lg p-8 text-center">
                <BookOpen className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground">Select a lesson to start learning</p>
              </div>
            )}
          </div>

          {/* Lessons Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-card border rounded-lg p-6 sticky top-20">
              <h2 className="text-xl font-bold mb-4">Course Content</h2>
              <div className="space-y-2">
                {course.lessons?.map((lesson: any, index: number) => (
                  <button
                    key={lesson.id}
                    onClick={() => setSelectedLesson(lesson)}
                    className={`w-full text-left p-3 rounded-lg transition-colors ${
                      selectedLesson?.id === lesson.id
                        ? 'bg-primary text-primary-foreground'
                        : 'hover:bg-accent'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Play className="h-4 w-4" />
                      <span className="font-medium">Lesson {index + 1}: {lesson.title}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
