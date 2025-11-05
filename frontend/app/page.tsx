'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Header } from '@/components/header'
import { CourseCard } from '@/components/course-card'
import { ProjectCard } from '@/components/project-card'
import { api } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'

export default function Home() {
  const { isAuthenticated, authLoading } = useAuth()
  const [courses, setCourses] = useState<any[]>([])
  const [projects, setProjects] = useState<any[]>([])

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'
        const res = await fetch(`${apiUrl}/api/courses/featured`)
        if (res.ok) {
          const data = await res.json()
          setCourses(data.courses || [])
        }
      } catch {
        setCourses([])
      }
    }

    const fetchProjects = async () => {
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'
        const res = await fetch(`${apiUrl}/api/projects/featured`)
        if (res.ok) {
          const data = await res.json()
          setProjects(data.projects || [])
        }
      } catch {
        setProjects([])
      }
    }

    fetchCourses()
    fetchProjects()
  }, [])

  return (
    <div className="min-h-screen">
      <Header />
      <main>
        {/* Hero Section */}
        <section className="bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 py-20">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto text-center">
              <h1 className="text-5xl font-bold mb-6 bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                Welcome to ElectroZilla
              </h1>
              <p className="text-xl text-gray-600 dark:text-gray-300 mb-8">
                Learn anything, anywhere. Your journey to knowledge starts here.
              </p>
              <div className="flex gap-4 justify-center">
                <Link
                  href="/courses"
                  className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Explore Courses
                </Link>
                {!authLoading && (
                  <>
                    {isAuthenticated ? (
                      <Link
                        href="/dashboard"
                        className="px-6 py-3 bg-white dark:bg-gray-800 text-blue-600 dark:text-white border border-blue-600 rounded-lg hover:bg-blue-50 dark:hover:bg-gray-700 transition-colors"
                      >
                        Go to Dashboard
                      </Link>
                    ) : (
                      <Link
                        href="/auth/login"
                        className="px-6 py-3 bg-white dark:bg-gray-800 text-blue-600 dark:text-white border border-blue-600 rounded-lg hover:bg-blue-50 dark:hover:bg-gray-700 transition-colors"
                      >
                        Get Started
                      </Link>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Featured Courses */}
        <section className="py-16 container mx-auto px-4">
          <h2 className="text-3xl font-bold mb-8">Featured Courses</h2>
          {courses.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {courses.map((course: any) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-gray-500 dark:text-gray-400">No featured courses available yet.</p>
            </div>
          )}
        </section>

        {/* Projects Section */}
        <section className="py-16 container mx-auto px-4 bg-muted/50">
          <h2 className="text-3xl font-bold mb-8">Featured Projects</h2>
          {projects.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {projects.map((project: any) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-gray-500 dark:text-gray-400">No featured projects available yet.</p>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
