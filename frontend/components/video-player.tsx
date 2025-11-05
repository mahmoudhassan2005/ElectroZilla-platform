'use client'

import { useState, useEffect } from 'react'
import ReactPlayer from 'react-player'
import { Play, Download } from 'lucide-react'
import { api } from '@/lib/api'

interface VideoPlayerProps {
  lesson: {
    id: string
    title: string
    description?: string
    video?: {
      id: string
      title: string
      videoUrl: string
      thumbnail?: string
      duration?: number
      sourceType: string
    }
  }
}

export function VideoPlayer({ lesson }: VideoPlayerProps) {
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)

  if (!lesson.video) {
    return (
      <div className="bg-card border rounded-lg p-8 text-center">
        <p className="text-muted-foreground">No video available for this lesson.</p>
      </div>
    )
  }

  const isYoutube = lesson.video.videoUrl.includes('youtube.com') || lesson.video.videoUrl.includes('youtu.be')
  const isVimeo = lesson.video.videoUrl.includes('vimeo.com')
  const isEmbed = isYoutube || isVimeo || lesson.video.sourceType !== 'upload'

  return (
    <div className="bg-card border rounded-lg overflow-hidden">
      <div className="aspect-video bg-black relative">
        {isEmbed ? (
          <ReactPlayer
            url={lesson.video.videoUrl}
            controls
            width="100%"
            height="100%"
            playing={playing}
            onProgress={({ played }) => setProgress(played * 100)}
            config={{
              youtube: {
                playerVars: { showinfo: 0 }
              },
              vimeo: {
                playerOptions: { responsive: true }
              }
            }}
          />
        ) : (
          <ReactPlayer
            url={lesson.video.videoUrl}
            controls
            width="100%"
            height="100%"
            playing={playing}
            onProgress={({ played }) => setProgress(played * 100)}
          />
        )}
      </div>
      <div className="p-6">
        <h2 className="text-2xl font-bold mb-2">{lesson.title}</h2>
        {lesson.description && (
          <p className="text-muted-foreground mb-4">{lesson.description}</p>
        )}
        {lesson.video.duration && (
          <p className="text-sm text-muted-foreground">
            Duration: {Math.floor(lesson.video.duration / 60)}:{(lesson.video.duration % 60).toString().padStart(2, '0')}
          </p>
        )}
      </div>
    </div>
  )
}
