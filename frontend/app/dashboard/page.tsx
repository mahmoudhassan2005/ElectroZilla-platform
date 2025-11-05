'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Header } from '@/components/header'
import { useAuth } from '@/lib/auth-context'
import { api } from '@/lib/api'
import { BookOpen, FileText, Brain, Trophy, TrendingUp } from 'lucide-react'
import { useRouter } from 'next/navigation'

export default function DashboardPage() {
  const { user, isAuthenticated, loading: authLoading } = useAuth()
  const router = useRouter()
  const [dashboard, setDashboard] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!authLoading) {
      if (!isAuthenticated) {
        router.push('/auth/login')
      } else {
        fetchDashboard()
      }
    }
  }, [isAuthenticated, authLoading])

  const fetchDashboard = async () => {
    try {
      const response = await api.get('/users/dashboard')
      setDashboard(response.data)
    } catch (error) {
      console.error('Failed to fetch dashboard:', error)
    } finally {
      setLoading(false)
    }
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen">
        <Header />
        <div className="container mx-auto px-4 py-8 text-center">
          <p>Loading dashboard...</p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return null
  }

  const stats = dashboard?.stats || {}

  return (
    <div className="min-h-screen">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <h1 className="text-4xl font-bold mb-8">My Dashboard</h1>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-card border rounded-lg p-6">
            <div className="flex items-center gap-3">
              <BookOpen className="h-8 w-8 text-primary" />
              <div>
                <p className="text-sm text-muted-foreground">Enrolled Courses</p>
                <p className="text-2xl font-bold">{stats.totalCourses || 0}</p>
              </div>
            </div>
          </div>

          <div className="bg-card border rounded-lg p-6">
            <div className="flex items-center gap-3">
              <Trophy className="h-8 w-8 text-yellow-500" />
              <div>
                <p className="text-sm text-muted-foreground">Completed</p>
                <p className="text-2xl font-bold">{stats.completedCourses || 0}</p>
              </div>
            </div>
          </div>

          <div className="bg-card border rounded-lg p-6">
            <div className="flex items-center gap-3">
              <FileText className="h-8 w-8 text-green-500" />
              <div>
                <p className="text-sm text-muted-foreground">Assignments</p>
                <p className="text-2xl font-bold">{stats.totalSubmissions || 0}</p>
              </div>
            </div>
          </div>

          <div className="bg-card border rounded-lg p-6">
            <div className="flex items-center gap-3">
              <Brain className="h-8 w-8 text-purple-500" />
              <div>
                <p className="text-sm text-muted-foreground">Quizzes Taken</p>
                <p className="text-2xl font-bold">{stats.totalQuizzes || 0}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Enrolled Courses */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold mb-4">My Courses</h2>
          {dashboard?.enrollments && dashboard.enrollments.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {dashboard.enrollments.map((enrollment: any) => (
                <Link
                  key={enrollment.id}
                  href={`/courses/${enrollment.course.id}`}
                  className="bg-card border rounded-lg p-6 hover:shadow-lg transition-shadow"
                >
                  <h3 className="text-xl font-semibold mb-2">{enrollment.course.title}</h3>
                  <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                    {enrollment.course.description}
                  </p>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-primary" />
                      <span className="text-sm">
                        {Math.round(enrollment.progress)}% Complete
                      </span>
                    </div>
                    {enrollment.completedAt && (
                      <span className="text-xs px-2 py-1 bg-green-500 text-white rounded">
                        Completed
                      </span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="bg-card border rounded-lg p-12 text-center">
              <BookOpen className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
              <p className="text-muted-foreground">No enrolled courses yet.</p>
              <Link
                href="/courses"
                className="inline-block mt-4 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
              >
                Browse Courses
              </Link>
            </div>
          )}
        </div>

        {/* Recent Submissions */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold mb-4">Recent Assignments</h2>
          {dashboard?.submissions && dashboard.submissions.length > 0 ? (
            <div className="bg-card border rounded-lg overflow-hidden">
              <table className="w-full">
                <thead className="bg-muted">
                  <tr>
                    <th className="px-4 py-3 text-left">Assignment</th>
                    <th className="px-4 py-3 text-left">Course</th>
                    <th className="px-4 py-3 text-left">Submitted</th>
                    <th className="px-4 py-3 text-left">Score</th>
                  </tr>
                </thead>
                <tbody>
                  {dashboard.submissions.map((submission: any) => (
                    <tr key={submission.id} className="border-t">
                      <td className="px-4 py-3 font-medium">{submission.assignment.title}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {submission.assignment.lesson.course.title}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {new Date(submission.submittedAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        {submission.score !== null && submission.score !== undefined ? (
                          <span className="font-semibold">
                            {submission.score} / {submission.assignment.maxScore}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">Pending</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="bg-card border rounded-lg p-12 text-center">
              <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
              <p className="text-muted-foreground">No assignments submitted yet.</p>
            </div>
          )}
        </div>

        {/* Recent Quiz Attempts */}
        <div>
          <h2 className="text-2xl font-bold mb-4">Recent Quizzes</h2>
          {dashboard?.quizAttempts && dashboard.quizAttempts.length > 0 ? (
            <div className="bg-card border rounded-lg overflow-hidden">
              <table className="w-full">
                <thead className="bg-muted">
                  <tr>
                    <th className="px-4 py-3 text-left">Quiz</th>
                    <th className="px-4 py-3 text-left">Course</th>
                    <th className="px-4 py-3 text-left">Completed</th>
                    <th className="px-4 py-3 text-left">Score</th>
                  </tr>
                </thead>
                <tbody>
                  {dashboard.quizAttempts.map((attempt: any) => (
                    <tr key={attempt.id} className="border-t">
                      <td className="px-4 py-3 font-medium">{attempt.quiz.title || 'Quiz'}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {attempt.quiz.lesson.course.title}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {new Date(attempt.completedAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-semibold">
                          {attempt.score} / {attempt.quiz.maxScore} (
                          {Math.round((attempt.score / attempt.quiz.maxScore) * 100)}%)
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="bg-card border rounded-lg p-12 text-center">
              <Brain className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
              <p className="text-muted-foreground">No quizzes taken yet.</p>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
