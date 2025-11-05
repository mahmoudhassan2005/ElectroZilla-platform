'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Header } from '@/components/header'
import { useAuth } from '@/lib/auth-context'
import { api } from '@/lib/api'
import { Plus, Video, FileText, Brain, Edit, ArrowLeft, X, Trash2 } from 'lucide-react'
import Link from 'next/link'

export default function CourseEditPage() {
  const params = useParams()
  const router = useRouter()
  const { user, isAuthenticated, loading: authLoading } = useAuth()
  const [course, setCourse] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [showAddLesson, setShowAddLesson] = useState(false)
  const [editingLesson, setEditingLesson] = useState<any>(null)
  const [lessonForm, setLessonForm] = useState({
    title: '',
    description: '',
    order: 0,
  })
  const [videoForm, setVideoForm] = useState({
    videoUrl: '',
    sourceType: 'upload', // 'upload' or 'youtube' or 'vimeo'
    videoFile: null as File | null,
  })
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [uploadProgress, setUploadProgress] = useState(0)
  const [savingStatus, setSavingStatus] = useState('')
  const [activeTab, setActiveTab] = useState<'details' | 'video' | 'assignment' | 'quiz'>('details')
  const [assignmentForm, setAssignmentForm] = useState({
    title: '',
    description: '',
    dueDate: '',
    maxScore: '100',
    file: null as File | null,
  })
  const [quizForm, setQuizForm] = useState({
    title: '',
    description: '',
    timeLimit: '',
    maxScore: '100',
  })
  const [questions, setQuestions] = useState<Array<{
    question: string
    type: string
    options: string[]
    correctAnswer: string
    points: number
  }>>([])
  const [newQuestion, setNewQuestion] = useState({
    question: '',
    type: 'multiple_choice',
    options: ['', '', '', ''],
    correctAnswer: '',
    correctOptionIndex: 0,
    points: 10,
  })

  useEffect(() => {
    if (!authLoading) {
      if (!isAuthenticated || (user?.role !== 'ADMIN' && user?.role !== 'INSTRUCTOR')) {
        router.push('/dashboard')
      } else {
        fetchCourse()
      }
    }
  }, [params.id, isAuthenticated, user, authLoading])

  const fetchCourse = async () => {
    try {
      const response = await api.get(`/courses/${params.id}`)
      setCourse(response.data.course)
    } catch (error) {
      console.error('Failed to fetch course:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleAddLesson = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setSavingStatus('Creating lesson...')
      
      // First create the lesson
      const response = await api.post('/lessons', {
        ...lessonForm,
        courseId: params.id,
        order: course?.lessons?.length || 0,
      })

      const newLessonId = response.data.lesson.id
      
      // If video is provided, add it to the lesson
      if (videoForm.videoUrl || videoForm.videoFile) {
        setSavingStatus('Uploading video...')
        
        const formData = new FormData()
        
        if (videoForm.sourceType === 'upload' && videoForm.videoFile) {
          formData.append('video', videoForm.videoFile)
          formData.append('sourceType', 'upload')
          formData.append('title', lessonForm.title)
        } else if (videoForm.videoUrl && videoForm.sourceType !== 'upload') {
          formData.append('videoUrl', videoForm.videoUrl)
          formData.append('sourceType', videoForm.sourceType)
          formData.append('title', lessonForm.title)
        }

        await api.post(`/lessons/${newLessonId}/video`, formData, {
          timeout: 300000,
          onUploadProgress: (progressEvent: any) => {
            if (progressEvent.total) {
              const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total)
              setUploadProgress(percentCompleted)
              setSavingStatus(`Uploading video: ${percentCompleted}%`)
            }
          },
        })
        setSavingStatus('Video uploaded successfully!')
      }

      // Reset forms and close
      setShowAddLesson(false)
      setLessonForm({ title: '', description: '', order: 0 })
      setVideoForm({ videoUrl: '', sourceType: 'upload', videoFile: null })
      setUploadProgress(0)
      setSavingStatus('')
      
      // Refresh course data
      await fetchCourse()
    } catch (error: any) {
      console.error('Error creating lesson:', error)
      alert(error.response?.data?.message || 'Failed to create lesson')
      setSavingStatus('')
      setUploadProgress(0)
    }
  }

  const handleEditLesson = (lesson: any) => {
    setEditingLesson(lesson)
    setActiveTab('details')
    setLessonForm({
      title: lesson.title,
      description: lesson.description || '',
      order: lesson.order,
    })
    setVideoForm({
      videoUrl: lesson.video?.videoUrl || '',
      sourceType: lesson.video?.sourceType || 'upload',
      videoFile: null,
    })
    // Load assignment if exists
    if (lesson.assignment) {
      setAssignmentForm({
        title: lesson.assignment.title,
        description: lesson.assignment.description,
        dueDate: lesson.assignment.dueDate ? new Date(lesson.assignment.dueDate).toISOString().split('T')[0] : '',
        maxScore: lesson.assignment.maxScore.toString(),
        file: null,
      })
    } else {
      setAssignmentForm({
        title: '',
        description: '',
        dueDate: '',
        maxScore: '100',
        file: null,
      })
    }
    // Load quiz if exists
    if (lesson.quiz) {
      setQuizForm({
        title: lesson.quiz.title,
        description: lesson.quiz.description || '',
        timeLimit: lesson.quiz.timeLimit?.toString() || '',
        maxScore: lesson.quiz.maxScore.toString(),
      })
      // Load quiz questions if they exist
      if (lesson.quiz.questions && lesson.quiz.questions.length > 0) {
        setQuestions(lesson.quiz.questions.map((q: any) => ({
          question: q.question,
          type: q.type,
          options: q.options?.options || [],
          correctAnswer: q.correctAnswer,
          points: q.points,
        })))
      } else {
        setQuestions([])
      }
    } else {
      setQuizForm({
        title: '',
        description: '',
        timeLimit: '',
        maxScore: '100',
      })
      setQuestions([])
    }
    setNewQuestion({
      question: '',
      type: 'multiple_choice',
      options: ['', '', '', ''],
      correctAnswer: '',
      correctOptionIndex: 0,
      points: 10,
    })
  }

  const handleUpdateLesson = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingLesson || saving) return

    setSaving(true)
    setSaveError('')
    setUploadProgress(0)
    setSavingStatus('Updating lesson details...')

    try {
      console.log('Updating lesson:', editingLesson.id)
      
      // Update lesson details
      setSavingStatus('Updating lesson details...')
      await api.put(`/lessons/${editingLesson.id}`, {
        title: lessonForm.title,
        description: lessonForm.description,
      })
      console.log('Lesson updated successfully')
      setSavingStatus('Lesson details updated!')

      // Handle video upload/embed
      if (videoForm.videoUrl || videoForm.videoFile) {
        console.log('Preparing video upload...', { 
          hasFile: !!videoForm.videoFile, 
          hasUrl: !!videoForm.videoUrl,
          sourceType: videoForm.sourceType,
          fileName: videoForm.videoFile?.name
        })
        
        const formData = new FormData()
        
        if (videoForm.sourceType === 'upload' && videoForm.videoFile) {
          // Upload video file
          setSavingStatus('Uploading video file... (this may take a while)')
          formData.append('video', videoForm.videoFile)
          formData.append('sourceType', 'upload')
          formData.append('title', lessonForm.title)
          console.log('Appended video file to FormData:', videoForm.videoFile.name)
        } else if (videoForm.videoUrl && videoForm.sourceType !== 'upload') {
          // Embed YouTube/Vimeo URL
          setSavingStatus('Saving video URL...')
          formData.append('videoUrl', videoForm.videoUrl)
          formData.append('sourceType', videoForm.sourceType)
          formData.append('title', lessonForm.title)
          console.log('Appended video URL to FormData:', videoForm.videoUrl)
        }

        console.log('Sending video upload request to:', `/lessons/${editingLesson.id}/video`)
        const videoResponse = await api.post(`/lessons/${editingLesson.id}/video`, formData, {
          timeout: 300000, // 5 minutes timeout for large video uploads
          onUploadProgress: (progressEvent: any) => {
            if (progressEvent.total) {
              const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total)
              setUploadProgress(percentCompleted)
              setSavingStatus(`Uploading video: ${percentCompleted}%`)
              console.log(`Upload progress: ${percentCompleted}%`)
            }
          },
        })
        console.log('Video uploaded successfully:', videoResponse.data)
        setSavingStatus('Video saved!')
      }

      // Handle assignment creation/update (if Assignment tab was used)
      if (activeTab === 'assignment' && assignmentForm.title && assignmentForm.description) {
        setSavingStatus('Saving assignment...')
        const assignmentData = new FormData()
        assignmentData.append('title', assignmentForm.title)
        assignmentData.append('description', assignmentForm.description)
        assignmentData.append('maxScore', assignmentForm.maxScore)
        assignmentData.append('lessonId', editingLesson.id)
        if (assignmentForm.dueDate) {
          assignmentData.append('dueDate', assignmentForm.dueDate)
        }
        if (assignmentForm.file) {
          assignmentData.append('file', assignmentForm.file)
        }

        try {
          await api.post('/assignments', assignmentData)
          setSavingStatus('Assignment saved!')
        } catch (error: any) {
          // If assignment already exists, ignore the error
          if (error.response?.status === 400 && error.response?.data?.message?.includes('already')) {
            console.log('Assignment already exists for this lesson')
          } else {
            throw error
          }
        }
      }

      // Handle quiz creation with questions (if Quiz tab was used)
      if (activeTab === 'quiz' && quizForm.title && questions.length > 0) {
        setSavingStatus('Creating quiz...')
        
        try {
          // Create or update quiz
          const quizResponse = await api.post('/quizzes', {
            title: quizForm.title,
            description: quizForm.description,
            timeLimit: quizForm.timeLimit ? parseInt(quizForm.timeLimit) : null,
            maxScore: parseInt(quizForm.maxScore),
            lessonId: editingLesson.id,
          })

          const quizId = quizResponse.data.quiz.id

          // Add questions (only if they don't exist already - backend will handle duplicates)
          setSavingStatus(`Adding ${questions.length} questions...`)
          for (let i = 0; i < questions.length; i++) {
            const q = questions[i]
            try {
              await api.post(`/quizzes/${quizId}/questions`, {
                question: q.question,
                type: q.type,
                options: JSON.stringify({ options: q.options }),
                correctAnswer: q.correctAnswer,
                points: q.points,
                order: i,
              })
            } catch (error: any) {
              // If question already exists, continue
              console.log(`Question ${i + 1} may already exist, skipping...`)
            }
          }
          setSavingStatus('Quiz saved!')
        } catch (error: any) {
          // If quiz already exists, that's okay - we're updating
          if (error.response?.status === 400 && error.response?.data?.message?.includes('already')) {
            console.log('Quiz already exists for this lesson')
            setSavingStatus('Quiz updated!')
          } else {
            throw error
          }
        }
      }

      // Success - close modal and refresh
      setSavingStatus('Saving complete! Refreshing...')
      setTimeout(async () => {
        setEditingLesson(null)
        setVideoForm({ videoUrl: '', sourceType: 'upload', videoFile: null })
        setUploadProgress(0)
        setSavingStatus('')
        setActiveTab('details')
        await fetchCourse()
        alert('Lesson updated successfully!')
      }, 500)
    } catch (error: any) {
      console.error('Error updating lesson:', error)
      const errorMessage = error.response?.data?.message || error.message || 'Failed to update lesson'
      setSaveError(errorMessage)
      setSavingStatus('')
      setUploadProgress(0)
      
      if (error.code === 'ECONNABORTED') {
        alert('Upload timeout! The video file might be too large or the connection is slow. Try a smaller file or check your internet connection.')
      } else {
        alert(`Error: ${errorMessage}\n\nCheck the browser console (F12) for more details.`)
      }
    } finally {
      setSaving(false)
    }
  }

  const extractYouTubeVideoId = (url: string): string | null => {
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
    ]
    for (const pattern of patterns) {
      const match = url.match(pattern)
      if (match) return match[1]
    }
    return null
  }

  const extractVimeoVideoId = (url: string): string | null => {
    const match = url.match(/(?:vimeo\.com\/)(?:.*\/)?(\d+)/)
    return match ? match[1] : null
  }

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
        <div className="mb-6">
          <Link
            href="/admin"
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-4"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Admin Dashboard
          </Link>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold mb-2">{course.title}</h1>
              <p className="text-muted-foreground">{course.description}</p>
            </div>
            <Link
              href={`/courses/${course.id}`}
              className="px-4 py-2 border rounded-lg hover:bg-accent transition-colors"
            >
              View Course
            </Link>
          </div>
        </div>

        {/* Course Status */}
        <div className="bg-card border rounded-lg p-4 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-sm text-muted-foreground">Status:</span>
              <span className={`ml-2 px-3 py-1 rounded ${
                course.isPublished 
                  ? 'bg-green-500 text-white' 
                  : 'bg-yellow-500 text-white'
              }`}>
                {course.isPublished ? 'Published' : 'Draft'}
              </span>
            </div>
            <button
              onClick={async () => {
                try {
                  const formData = new FormData()
                  formData.append('isPublished', String(!course.isPublished))
                  
                  await api.put(`/courses/${course.id}`, formData)
                  fetchCourse()
                } catch (error: any) {
                  alert(error.response?.data?.message || 'Failed to update course')
                }
              }}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
            >
              {course.isPublished ? 'Unpublish' : 'Publish'}
            </button>
          </div>
        </div>

        {/* Lessons Section */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold">Lessons</h2>
            <button
              onClick={() => setShowAddLesson(!showAddLesson)}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
            >
              <Plus className="h-4 w-4" />
              Add Lesson
            </button>
          </div>

          {showAddLesson && (
            <form onSubmit={handleAddLesson} className="bg-card border rounded-lg p-4 mb-4">
              <div className="space-y-6">
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Lesson Title *</label>
                    <input
                      type="text"
                      value={lessonForm.title}
                      onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
                      required
                      className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                      placeholder="Introduction to..."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Description</label>
                    <textarea
                      value={lessonForm.description}
                      onChange={(e) => setLessonForm({ ...lessonForm, description: e.target.value })}
                      rows={3}
                      className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                      placeholder="Lesson description..."
                    />
                  </div>
                </div>

                {/* Video Section */}
                <div className="border-t pt-4">
                  <h3 className="text-sm font-semibold mb-4">Video Content (Optional)</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium mb-2">Video Source</label>
                      <select
                        value={videoForm.sourceType}
                        onChange={(e) => setVideoForm({ ...videoForm, sourceType: e.target.value, videoFile: null, videoUrl: '' })}
                        className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                      >
                        <option value="upload">Upload Video File</option>
                        <option value="youtube">YouTube URL</option>
                        <option value="vimeo">Vimeo URL</option>
                      </select>
                    </div>

                    {videoForm.sourceType === 'upload' ? (
                      <div>
                        <label className="block text-sm font-medium mb-2">Upload Video</label>
                        <input
                          type="file"
                          accept="video/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0]
                            if (file) {
                              if (file.size > 500 * 1024 * 1024) {
                                alert('Video file must be less than 500MB')
                                return
                              }
                              setVideoForm({ ...videoForm, videoFile: file, videoUrl: '' })
                            }
                          }}
                          className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                        <p className="mt-1 text-xs text-muted-foreground">
                          Max file size: 500MB. Supported formats: MP4, WebM, MOV
                        </p>
                        {videoForm.videoFile && (
                          <p className="mt-2 text-sm text-muted-foreground">
                            Selected: {videoForm.videoFile.name} ({(videoForm.videoFile.size / 1024 / 1024).toFixed(2)} MB)
                          </p>
                        )}
                      </div>
                    ) : (
                      <div>
                        <label className="block text-sm font-medium mb-2">
                          {videoForm.sourceType === 'youtube' ? 'YouTube URL' : 'Vimeo URL'}
                        </label>
                        <input
                          type="url"
                          value={videoForm.videoUrl}
                          onChange={(e) => {
                            let url = e.target.value
                            
                            if (videoForm.sourceType === 'youtube') {
                              const videoId = extractYouTubeVideoId(url)
                              if (videoId) {
                                url = `https://www.youtube.com/watch?v=${videoId}`
                              }
                            }
                            
                            if (videoForm.sourceType === 'vimeo') {
                              const videoId = extractVimeoVideoId(url)
                              if (videoId) {
                                url = `https://vimeo.com/${videoId}`
                              }
                            }
                            
                            setVideoForm({ ...videoForm, videoUrl: url })
                          }}
                          placeholder={
                            videoForm.sourceType === 'youtube'
                              ? 'https://www.youtube.com/watch?v=... or https://youtu.be/...'
                              : 'https://vimeo.com/...'
                          }
                          className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                        <p className="mt-1 text-xs text-muted-foreground">
                          {videoForm.sourceType === 'youtube'
                            ? 'Paste a YouTube video URL'
                            : 'Paste a Vimeo video URL'}
                        </p>
                        {videoForm.videoUrl && videoForm.sourceType === 'youtube' && extractYouTubeVideoId(videoForm.videoUrl) && (
                          <div className="mt-2 p-2 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded">
                            <p className="text-sm text-green-700 dark:text-green-300">✓ Valid YouTube URL detected</p>
                          </div>
                        )}
                        {videoForm.videoUrl && videoForm.sourceType === 'vimeo' && extractVimeoVideoId(videoForm.videoUrl) && (
                          <div className="mt-2 p-2 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded">
                            <p className="text-sm text-green-700 dark:text-green-300">✓ Valid Vimeo URL detected</p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {savingStatus && (
                  <div className="p-3 bg-primary/10 text-primary rounded-lg text-sm">
                    <p className="font-medium">{savingStatus}</p>
                    {uploadProgress > 0 && (
                      <div className="mt-2">
                        <div className="w-full bg-muted rounded-full h-2">
                          <div
                            className="bg-primary h-2 rounded-full transition-all duration-300"
                            style={{ width: `${uploadProgress}%` }}
                          />
                        </div>
                        <p className="text-xs mt-1">{uploadProgress}% uploaded</p>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex gap-2 pt-2">
                  <button
                    type="submit"
                    disabled={!!savingStatus}
                    className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    {savingStatus ? (
                      <>
                        <span className="animate-spin">⏳</span>
                        <span>{savingStatus}</span>
                      </>
                    ) : (
                      'Add Lesson'
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddLesson(false)
                      setLessonForm({ title: '', description: '', order: 0 })
                      setVideoForm({ videoUrl: '', sourceType: 'upload', videoFile: null })
                      setUploadProgress(0)
                      setSavingStatus('')
                    }}
                    disabled={!!savingStatus}
                    className="px-4 py-2 border rounded-lg hover:bg-accent transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </form>
          )}

          {course.lessons && course.lessons.length > 0 ? (
            <div className="space-y-2">
              {course.lessons.map((lesson: any, index: number) => (
                <div
                  key={lesson.id}
                  className="bg-card border rounded-lg p-4 flex items-center justify-between"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="px-2 py-1 bg-primary text-primary-foreground rounded text-sm font-medium">
                        Lesson {index + 1}
                      </span>
                      <h3 className="font-semibold">{lesson.title}</h3>
                    </div>
                    {lesson.description && (
                      <p className="text-sm text-muted-foreground mb-2">{lesson.description}</p>
                    )}
                    <div className="flex gap-4 text-sm text-muted-foreground">
                      {lesson.video && (
                        <span className="flex items-center gap-1">
                          <Video className="h-4 w-4" />
                          Video
                        </span>
                      )}
                      {lesson.assignment && (
                        <span className="flex items-center gap-1">
                          <FileText className="h-4 w-4" />
                          Assignment
                        </span>
                      )}
                      {lesson.quiz && (
                        <span className="flex items-center gap-1">
                          <Brain className="h-4 w-4" />
                          Quiz
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleEditLesson(lesson)}
                      className="px-3 py-1 border rounded hover:bg-accent transition-colors"
                      title="Edit lesson"
                    >
                      <Edit className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-card border rounded-lg p-12 text-center">
              <p className="text-muted-foreground">No lessons added yet. Click "Add Lesson" to get started.</p>
            </div>
          )}
        </div>

        {/* Lesson Edit Modal */}
        {editingLesson && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-card border rounded-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto">
              <div className="sticky top-0 bg-card border-b p-4 flex items-center justify-between">
                <h2 className="text-2xl font-bold">Edit Lesson</h2>
                <button
                  onClick={() => {
                    setEditingLesson(null)
                    setVideoForm({ videoUrl: '', sourceType: 'upload', videoFile: null })
                  }}
                  className="p-2 hover:bg-accent rounded transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Tabs */}
              <div className="border-b px-6">
                <div className="flex gap-4">
                  <button
                    type="button"
                    onClick={() => setActiveTab('details')}
                    className={`px-4 py-2 font-medium border-b-2 transition-colors ${
                      activeTab === 'details'
                        ? 'border-primary text-primary'
                        : 'border-transparent text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Details
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('video')}
                    className={`px-4 py-2 font-medium border-b-2 transition-colors ${
                      activeTab === 'video'
                        ? 'border-primary text-primary'
                        : 'border-transparent text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Video
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('assignment')}
                    className={`px-4 py-2 font-medium border-b-2 transition-colors ${
                      activeTab === 'assignment'
                        ? 'border-primary text-primary'
                        : 'border-transparent text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Assignment
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('quiz')}
                    className={`px-4 py-2 font-medium border-b-2 transition-colors ${
                      activeTab === 'quiz'
                        ? 'border-primary text-primary'
                        : 'border-transparent text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Quiz
                  </button>
                </div>
              </div>

              <form onSubmit={handleUpdateLesson} className="p-6 space-y-6">
                {saveError && (
                  <div className="p-3 bg-destructive/10 text-destructive rounded-lg text-sm">
                    {saveError}
                  </div>
                )}
                
                {saving && savingStatus && (
                  <div className="p-3 bg-primary/10 text-primary rounded-lg text-sm">
                    <p className="font-medium">{savingStatus}</p>
                    {uploadProgress > 0 && (
                      <div className="mt-2">
                        <div className="w-full bg-muted rounded-full h-2">
                          <div
                            className="bg-primary h-2 rounded-full transition-all duration-300"
                            style={{ width: `${uploadProgress}%` }}
                          />
                        </div>
                        <p className="text-xs mt-1">{uploadProgress}% uploaded</p>
                      </div>
                    )}
                  </div>
                )}
                
                {/* Lesson Details Tab */}
                {activeTab === 'details' && (
                  <div>
                    <h3 className="text-lg font-semibold mb-4">Lesson Details</h3>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium mb-2">Lesson Title *</label>
                        <input
                          type="text"
                          value={lessonForm.title}
                          onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
                          required
                          className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-2">Description</label>
                        <textarea
                          value={lessonForm.description}
                          onChange={(e) => setLessonForm({ ...lessonForm, description: e.target.value })}
                          rows={4}
                          className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Video Tab */}
                {activeTab === 'video' && (
                  <div>
                    <h3 className="text-lg font-semibold mb-4">Video Content</h3>
                    <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium mb-2">Video Source</label>
                      <select
                        value={videoForm.sourceType}
                        onChange={(e) => setVideoForm({ ...videoForm, sourceType: e.target.value, videoFile: null, videoUrl: '' })}
                        className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                      >
                        <option value="upload">Upload Video File</option>
                        <option value="youtube">YouTube URL</option>
                        <option value="vimeo">Vimeo URL</option>
                      </select>
                    </div>

                    {videoForm.sourceType === 'upload' ? (
                      <div>
                        <label className="block text-sm font-medium mb-2">Upload Video</label>
                        <input
                          type="file"
                          accept="video/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0]
                            if (file) {
                              if (file.size > 500 * 1024 * 1024) { // 500MB limit
                                alert('Video file must be less than 500MB')
                                return
                              }
                              setVideoForm({ ...videoForm, videoFile: file, videoUrl: '' })
                            }
                          }}
                          className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                        <p className="mt-1 text-xs text-muted-foreground">
                          Max file size: 500MB. Supported formats: MP4, WebM, MOV
                        </p>
                        {videoForm.videoFile && (
                          <p className="mt-2 text-sm text-muted-foreground">
                            Selected: {videoForm.videoFile.name} ({(videoForm.videoFile.size / 1024 / 1024).toFixed(2)} MB)
                          </p>
                        )}
                      </div>
                    ) : (
                      <div>
                        <label className="block text-sm font-medium mb-2">
                          {videoForm.sourceType === 'youtube' ? 'YouTube URL' : 'Vimeo URL'}
                        </label>
                        <input
                          type="url"
                          value={videoForm.videoUrl}
                          onChange={(e) => {
                            let url = e.target.value
                            
                            // Auto-format YouTube URL
                            if (videoForm.sourceType === 'youtube') {
                              const videoId = extractYouTubeVideoId(url)
                              if (videoId) {
                                url = `https://www.youtube.com/watch?v=${videoId}`
                              }
                            }
                            
                            // Auto-format Vimeo URL
                            if (videoForm.sourceType === 'vimeo') {
                              const videoId = extractVimeoVideoId(url)
                              if (videoId) {
                                url = `https://vimeo.com/${videoId}`
                              }
                            }
                            
                            setVideoForm({ ...videoForm, videoUrl: url })
                          }}
                          placeholder={
                            videoForm.sourceType === 'youtube'
                              ? 'https://www.youtube.com/watch?v=... or https://youtu.be/...'
                              : 'https://vimeo.com/...'
                          }
                          className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                        <p className="mt-1 text-xs text-muted-foreground">
                          {videoForm.sourceType === 'youtube'
                            ? 'Paste a YouTube video URL'
                            : 'Paste a Vimeo video URL'}
                        </p>
                        {videoForm.videoUrl && videoForm.sourceType === 'youtube' && extractYouTubeVideoId(videoForm.videoUrl) && (
                          <div className="mt-2 p-2 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded">
                            <p className="text-sm text-green-700 dark:text-green-300">✓ Valid YouTube URL detected</p>
                          </div>
                        )}
                        {videoForm.videoUrl && videoForm.sourceType === 'vimeo' && extractVimeoVideoId(videoForm.videoUrl) && (
                          <div className="mt-2 p-2 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded">
                            <p className="text-sm text-green-700 dark:text-green-300">✓ Valid Vimeo URL detected</p>
                          </div>
                        )}
                      </div>
                    )}

                    {editingLesson.video && (
                      <div className="p-3 bg-muted rounded-lg">
                        <p className="text-sm font-medium mb-1">Current Video:</p>
                        <p className="text-sm text-muted-foreground break-all">{editingLesson.video.videoUrl}</p>
                        <p className="text-xs text-muted-foreground mt-1">Source: {editingLesson.video.sourceType}</p>
                      </div>
                    )}
                    </div>
                  </div>
                )}

                {/* Assignment Tab */}
                {activeTab === 'assignment' && (
                  <div>
                    <h3 className="text-lg font-semibold mb-4">Assignment</h3>
                    {editingLesson.assignment && (
                      <div className="p-3 bg-muted rounded-lg mb-4">
                        <p className="text-sm font-medium mb-2">Current Assignment:</p>
                        <p className="text-sm font-semibold">{editingLesson.assignment.title}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Max Score: {editingLesson.assignment.maxScore}
                          {editingLesson.assignment.dueDate && ` | Due: ${new Date(editingLesson.assignment.dueDate).toLocaleDateString()}`}
                        </p>
                      </div>
                    )}
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium mb-2">Assignment Title *</label>
                        <input
                          type="text"
                          value={assignmentForm.title}
                          onChange={(e) => setAssignmentForm({ ...assignmentForm, title: e.target.value })}
                          className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                          placeholder="Enter assignment title"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-2">Description *</label>
                        <textarea
                          value={assignmentForm.description}
                          onChange={(e) => setAssignmentForm({ ...assignmentForm, description: e.target.value })}
                          rows={4}
                          className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                          placeholder="Assignment instructions..."
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium mb-2">Due Date</label>
                          <input
                            type="date"
                            value={assignmentForm.dueDate}
                            onChange={(e) => setAssignmentForm({ ...assignmentForm, dueDate: e.target.value })}
                            className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-2">Max Score</label>
                          <input
                            type="number"
                            value={assignmentForm.maxScore}
                            onChange={(e) => setAssignmentForm({ ...assignmentForm, maxScore: e.target.value })}
                            min="1"
                            className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-2">Reference File (Optional)</label>
                        <input
                          type="file"
                          accept=".pdf,.doc,.docx,.txt"
                          onChange={(e) => {
                            const file = e.target.files?.[0]
                            setAssignmentForm({ ...assignmentForm, file: file || null })
                          }}
                          className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                        <p className="mt-1 text-xs text-muted-foreground">
                          Students can download this file as reference (PDF, DOC, DOCX, TXT)
                        </p>
                        {assignmentForm.file && (
                          <p className="mt-2 text-sm text-muted-foreground">
                            Selected: {assignmentForm.file.name}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Quiz Tab */}
                {activeTab === 'quiz' && (
                  <div>
                    <h3 className="text-lg font-semibold mb-4">Quiz</h3>
                    {editingLesson.quiz && (
                      <div className="p-3 bg-muted rounded-lg mb-4">
                        <p className="text-sm font-medium mb-2">Current Quiz:</p>
                        <p className="text-sm font-semibold">{editingLesson.quiz.title}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Max Score: {editingLesson.quiz.maxScore}
                          {editingLesson.quiz.timeLimit && ` | Time Limit: ${editingLesson.quiz.timeLimit} minutes`}
                        </p>
                      </div>
                    )}
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium mb-2">Quiz Title *</label>
                        <input
                          type="text"
                          value={quizForm.title}
                          onChange={(e) => setQuizForm({ ...quizForm, title: e.target.value })}
                          className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                          placeholder="Enter quiz title"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-2">Description</label>
                        <textarea
                          value={quizForm.description}
                          onChange={(e) => setQuizForm({ ...quizForm, description: e.target.value })}
                          rows={3}
                          className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                          placeholder="Quiz description..."
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium mb-2">Time Limit (minutes)</label>
                          <input
                            type="number"
                            value={quizForm.timeLimit}
                            onChange={(e) => setQuizForm({ ...quizForm, timeLimit: e.target.value })}
                            min="0"
                            className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                            placeholder="Optional"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-2">Max Score</label>
                          <input
                            type="number"
                            value={quizForm.maxScore}
                            onChange={(e) => setQuizForm({ ...quizForm, maxScore: e.target.value })}
                            min="1"
                            className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                          />
                        </div>
                      </div>
                      <div className="pt-4 border-t">
                        <div className="flex items-center justify-between mb-4">
                          <h4 className="font-medium">Quiz Questions</h4>
                          <button
                            type="button"
                            onClick={() => {
                              if (newQuestion.question && newQuestion.correctAnswer) {
                                setQuestions([...questions, {
                                  question: newQuestion.question,
                                  type: newQuestion.type,
                                  options: newQuestion.options.filter(opt => opt.trim() !== ''),
                                  correctAnswer: newQuestion.correctAnswer,
                                  points: newQuestion.points,
                                }])
                                setNewQuestion({
                                  question: '',
                                  type: 'multiple_choice',
                                  options: ['', '', '', ''],
                                  correctAnswer: '',
                                  correctOptionIndex: 0,
                                  points: 10,
                                })
                              }
                            }}
                            className="px-3 py-1 text-sm bg-primary text-primary-foreground rounded hover:bg-primary/90 transition-colors"
                          >
                            Add Question
                          </button>
                        </div>
                        <div className="space-y-4 border rounded-lg p-4 mb-4">
                          <div>
                            <label className="block text-sm font-medium mb-2">Question *</label>
                            <textarea
                              value={newQuestion.question}
                              onChange={(e) => setNewQuestion({ ...newQuestion, question: e.target.value })}
                              rows={2}
                              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                              placeholder="Enter your question..."
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium mb-2">Question Type</label>
                            <select
                              value={newQuestion.type}
                              onChange={(e) => setNewQuestion({ ...newQuestion, type: e.target.value })}
                              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                            >
                              <option value="multiple_choice">Multiple Choice</option>
                              <option value="true_false">True/False</option>
                              <option value="short_answer">Short Answer</option>
                            </select>
                          </div>
                          {newQuestion.type === 'multiple_choice' && (
                            <div>
                              <label className="block text-sm font-medium mb-2">Options *</label>
                              {newQuestion.options.map((option, idx) => (
                                <div key={idx} className="flex items-center gap-2 mb-2">
                                  <input
                                    type="radio"
                                    name="correctOption"
                                    checked={newQuestion.correctOptionIndex === idx}
                                    onChange={() => {
                                      setNewQuestion({ ...newQuestion, correctOptionIndex: idx, correctAnswer: newQuestion.options[idx] })
                                    }}
                                  />
                                  <input
                                    type="text"
                                    value={option}
                                    onChange={(e) => {
                                      const newOptions = [...newQuestion.options]
                                      newOptions[idx] = e.target.value
                                      if (newQuestion.correctOptionIndex === idx) {
                                        setNewQuestion({ ...newQuestion, options: newOptions, correctAnswer: e.target.value })
                                      } else {
                                        setNewQuestion({ ...newQuestion, options: newOptions })
                                      }
                                    }}
                                    className="flex-1 px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                    placeholder={`Option ${idx + 1}`}
                                  />
                                </div>
                              ))}
                            </div>
                          )}
                          {newQuestion.type === 'true_false' && (
                            <div>
                              <label className="block text-sm font-medium mb-2">Correct Answer *</label>
                              <select
                                value={newQuestion.correctAnswer}
                                onChange={(e) => setNewQuestion({ ...newQuestion, correctAnswer: e.target.value })}
                                className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                              >
                                <option value="">Select answer</option>
                                <option value="True">True</option>
                                <option value="False">False</option>
                              </select>
                            </div>
                          )}
                          {newQuestion.type === 'short_answer' && (
                            <div>
                              <label className="block text-sm font-medium mb-2">Correct Answer *</label>
                              <input
                                type="text"
                                value={newQuestion.correctAnswer}
                                onChange={(e) => setNewQuestion({ ...newQuestion, correctAnswer: e.target.value })}
                                className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                placeholder="Expected answer"
                              />
                            </div>
                          )}
                          <div>
                            <label className="block text-sm font-medium mb-2">Points</label>
                            <input
                              type="number"
                              value={newQuestion.points}
                              onChange={(e) => setNewQuestion({ ...newQuestion, points: parseInt(e.target.value) || 10 })}
                              min="1"
                              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                            />
                          </div>
                        </div>
                        {questions.length > 0 && (
                          <div className="space-y-2">
                            <p className="text-sm font-medium">Added Questions ({questions.length}):</p>
                            {questions.map((q, idx) => (
                              <div key={idx} className="p-3 bg-muted rounded-lg flex items-center justify-between">
                                <div className="flex-1">
                                  <p className="text-sm font-medium">{q.question}</p>
                                  <p className="text-xs text-muted-foreground">
                                    {q.type} | {q.points} points
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setQuestions(questions.filter((_, i) => i !== idx))
                                  }}
                                  className="px-2 py-1 text-xs text-destructive hover:bg-destructive/10 rounded"
                                >
                                  Remove
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Submit Buttons */}
                <div className="flex gap-4 pt-4 border-t">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {saving ? (
                      <>
                        <span className="animate-spin">⏳</span>
                        <span>{savingStatus || 'Saving...'}</span>
                      </>
                    ) : (
                      'Save Changes'
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingLesson(null)
                      setVideoForm({ videoUrl: '', sourceType: 'upload', videoFile: null })
                      setAssignmentForm({ title: '', description: '', dueDate: '', maxScore: '100', file: null })
                      setQuizForm({ title: '', description: '', timeLimit: '', maxScore: '100' })
                      setQuestions([])
                      setNewQuestion({ question: '', type: 'multiple_choice', options: ['', '', '', ''], correctAnswer: '', correctOptionIndex: 0, points: 10 })
                      setActiveTab('details')
                      setUploadProgress(0)
                      setSavingStatus('')
                    }}
                    className="px-6 py-3 border rounded-lg hover:bg-accent transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

