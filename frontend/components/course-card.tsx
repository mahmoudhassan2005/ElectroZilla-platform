'use client'

import Link from 'next/link'
import Image from 'next/image'
import { Star, Clock, Users } from 'lucide-react'

interface CourseCardProps {
  course: {
    id: string
    title: string
    description: string
    coverImage?: string
    rating: number
    ratingCount: number
    duration?: number
    category: string
    level: string
    instructor?: {
      name: string
      avatar?: string
    }
    _count?: {
      enrollments: number
    }
  }
}

export function CourseCard({ course }: CourseCardProps) {
  return (
    <Link href={`/courses/${course.id}`}>
      <div className="bg-card border rounded-lg overflow-hidden hover:shadow-lg transition-shadow">
        {course.coverImage && (
          <div className="relative h-48 w-full">
            <Image
              src={course.coverImage}
              alt={course.title}
              fill
              className="object-cover"
            />
          </div>
        )}
        <div className="p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs px-2 py-1 bg-primary/10 text-primary rounded">
              {course.category}
            </span>
            <span className="text-xs px-2 py-1 bg-muted rounded">
              {course.level}
            </span>
          </div>
          <h3 className="font-semibold text-lg mb-2 line-clamp-2">{course.title}</h3>
          <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
            {course.description}
          </p>
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            {course.rating > 0 && (
              <div className="flex items-center gap-1">
                <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                <span>{course.rating.toFixed(1)}</span>
                <span>({course.ratingCount})</span>
              </div>
            )}
            {course.duration && (
              <div className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                <span>{course.duration}h</span>
              </div>
            )}
            {course._count?.enrollments !== undefined && (
              <div className="flex items-center gap-1">
                <Users className="h-4 w-4" />
                <span>{course._count.enrollments}</span>
              </div>
            )}
          </div>
          {course.instructor && (
            <div className="mt-4 pt-4 border-t">
              <p className="text-sm text-muted-foreground">Instructor: {course.instructor.name}</p>
            </div>
          )}
        </div>
      </div>
    </Link>
  )
}
