'use client'

import Link from 'next/link'
import { ExternalLink, Github, User, Calendar } from 'lucide-react'

interface ProjectCardProps {
  project: {
    id: string
    title: string
    description: string
    image?: string | null
    link?: string | null
    githubUrl?: string | null
    demoUrl?: string | null
    technologies?: string[]
    createdAt: string
    user: {
      id: string
      name: string
      avatar?: string | null
    }
  }
}

export function ProjectCard({ project }: ProjectCardProps) {
  const truncateDescription = (text: string, maxLength: number = 120) => {
    if (text.length <= maxLength) return text
    return text.substring(0, maxLength) + '...'
  }

  return (
    <div className="bg-card border rounded-lg overflow-hidden hover:shadow-lg transition-shadow">
      {project.image && (
        <div className="relative h-48 w-full overflow-hidden">
          <img
            src={project.image}
            alt={project.title}
            className="w-full h-full object-cover"
          />
        </div>
      )}
      <div className="p-4">
        <h3 className="text-xl font-bold mb-2 line-clamp-2">{project.title}</h3>
        <p className="text-sm text-muted-foreground mb-4 line-clamp-3">
          {truncateDescription(project.description)}
        </p>

        {project.technologies && project.technologies.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {project.technologies.slice(0, 4).map((tech, index) => (
              <span
                key={index}
                className="px-2 py-1 bg-primary/10 text-primary text-xs rounded-full"
              >
                {tech}
              </span>
            ))}
            {project.technologies.length > 4 && (
              <span className="px-2 py-1 bg-muted text-muted-foreground text-xs rounded-full">
                +{project.technologies.length - 4}
              </span>
            )}
          </div>
        )}

        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
          <User className="h-4 w-4" />
          <span>{project.user.name}</span>
        </div>

        <div className="flex gap-2">
          {project.demoUrl && (
            <a
              href={project.demoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-3 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors text-sm flex-1 justify-center"
            >
              <ExternalLink className="h-4 w-4" />
              View Demo
            </a>
          )}
          {project.githubUrl && (
            <a
              href={project.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-3 py-2 border rounded-lg hover:bg-accent transition-colors text-sm"
            >
              <Github className="h-4 w-4" />
            </a>
          )}
        </div>
      </div>
    </div>
  )
}

