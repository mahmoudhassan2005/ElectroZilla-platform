'use client'

import { useState, useEffect } from 'react'
import { FileText, Upload, Download, CheckCircle, Clock } from 'lucide-react'
import { api } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { useRouter } from 'next/navigation'

interface AssignmentSectionProps {
  assignment: {
    id: string
    title: string
    description: string
    fileUrl?: string
    dueDate?: string
    maxScore: number
  } | null
}

export function AssignmentSection({ assignment }: AssignmentSectionProps) {
  const [file, setFile] = useState<File | null>(null)
  const [submission, setSubmission] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const { isAuthenticated } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (assignment && isAuthenticated) {
      fetchSubmission()
    }
  }, [assignment, isAuthenticated])

  const fetchSubmission = async () => {
    try {
      const response = await api.get(`/assignments/${assignment?.id}`)
      const userSubmission = response.data.assignment.submissions?.find(
        (s: any) => s.userId === (window as any).user?.id
      )
      if (userSubmission) {
        setSubmission(userSubmission)
      }
    } catch (error) {
      console.error('Failed to fetch submission:', error)
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0])
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!isAuthenticated) {
      router.push('/auth/login')
      return
    }

    if (!file) {
      alert('Please select a file')
      return
    }

    try {
      setLoading(true)
      const formData = new FormData()
      formData.append('file', file)

      const response = await api.post(
        `/assignments/${assignment?.id}/submit`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      )

      setSubmission(response.data.submission)
      setFile(null)
      alert('Assignment submitted successfully!')
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to submit assignment')
    } finally {
      setLoading(false)
    }
  }

  if (!assignment) {
    return null
  }

  const isOverdue = assignment.dueDate && new Date(assignment.dueDate) < new Date()

  return (
    <div className="bg-card border rounded-lg p-6">
      <div className="flex items-center gap-2 mb-4">
        <FileText className="h-6 w-6" />
        <h2 className="text-2xl font-bold">Assignment</h2>
      </div>

      <div className="mb-4">
        <h3 className="text-xl font-semibold mb-2">{assignment.title}</h3>
        <p className="text-muted-foreground mb-4 whitespace-pre-wrap">{assignment.description}</p>
        
        {assignment.fileUrl && (
          <a
            href={assignment.fileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
          >
            <Download className="h-4 w-4" />
            Download Assignment File
          </a>
        )}

        {assignment.dueDate && (
          <div className={`mt-4 flex items-center gap-2 ${isOverdue ? 'text-destructive' : 'text-muted-foreground'}`}>
            <Clock className="h-4 w-4" />
            <span>
              Due: {new Date(assignment.dueDate).toLocaleDateString()}
              {isOverdue && ' (Overdue)'}
            </span>
          </div>
        )}
      </div>

      {submission ? (
        <div className="border rounded-lg p-4 bg-muted/50">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle className="h-5 w-5 text-green-500" />
            <span className="font-semibold">Submitted</span>
            <span className="text-sm text-muted-foreground">
              on {new Date(submission.submittedAt).toLocaleDateString()}
            </span>
          </div>
          
          {submission.fileUrl && (
            <a
              href={submission.fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-primary hover:underline mt-2"
            >
              <Download className="h-4 w-4" />
              View Your Submission
            </a>
          )}

          {submission.score !== null && submission.score !== undefined && (
            <div className="mt-3">
              <p className="font-semibold">
                Score: {submission.score} / {assignment.maxScore}
              </p>
              {submission.feedback && (
                <p className="text-sm text-muted-foreground mt-2">
                  Feedback: {submission.feedback}
                </p>
              )}
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Upload Your Work</label>
            <input
              type="file"
              onChange={handleFileChange}
              accept=".pdf,.doc,.docx,.txt"
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              required
            />
          </div>
          <button
            type="submit"
            disabled={loading || !file}
            className="w-full py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            <Upload className="h-4 w-4" />
            {loading ? 'Submitting...' : 'Submit Assignment'}
          </button>
        </form>
      )}
    </div>
  )
}
