'use client'

import { useState, useEffect } from 'react'
import { Brain, CheckCircle, XCircle, AlertCircle } from 'lucide-react'
import { api } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { useRouter } from 'next/navigation'

interface QuizSectionProps {
  quiz: {
    id: string
    title: string
    description?: string
    maxScore: number
    timeLimit?: number
    questions?: Array<{
      id: string
      question: string
      type: string
      options?: any
      correctAnswer?: string
      points: number
    }>
  } | null
  lessonId: string
}

export function QuizSection({ quiz, lessonId }: QuizSectionProps) {
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [submitted, setSubmitted] = useState(false)
  const [results, setResults] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [attempted, setAttempted] = useState(false)
  const { isAuthenticated } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (quiz && isAuthenticated) {
      checkAttempt()
      fetchQuiz()
    }
  }, [quiz, isAuthenticated])

  const fetchQuiz = async () => {
    try {
      const response = await api.get(`/quizzes/${quiz?.id}`)
      if (response.data.quiz.questions) {
        const quizWithAnswers = response.data.quiz
        // If already attempted, show answers
        if (attempted && quizWithAnswers.questions) {
          quizWithAnswers.questions.forEach((q: any) => {
            if (q.correctAnswer !== undefined) {
              setAnswers((prev) => ({ ...prev, [q.id]: prev[q.id] || '' }))
            }
          })
        }
      }
    } catch (error) {
      console.error('Failed to fetch quiz:', error)
    }
  }

  const checkAttempt = async () => {
    try {
      const response = await api.get('/users/dashboard')
      const attempt = response.data.quizAttempts?.find(
        (a: any) => a.quizId === quiz?.id
      )
      if (attempt) {
        setAttempted(true)
        setResults({
          score: attempt.score,
          maxScore: quiz?.maxScore || 100,
          answers: attempt.answers,
        })
      }
    } catch (error) {
      // Not attempted yet
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!isAuthenticated) {
      router.push('/auth/login')
      return
    }

    if (Object.keys(answers).length !== quiz?.questions?.length) {
      alert('Please answer all questions')
      return
    }

    try {
      setLoading(true)
      const answerArray = Object.entries(answers).map(([questionId, answer]) => ({
        questionId,
        answer,
      }))

      const response = await api.post(`/quizzes/${quiz?.id}/attempt`, {
        answers: answerArray,
      })

      setResults(response.data)
      setSubmitted(true)
      setAttempted(true)
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to submit quiz')
    } finally {
      setLoading(false)
    }
  }

  if (!quiz) {
    return null
  }

  return (
    <div className="bg-card border rounded-lg p-6">
      <div className="flex items-center gap-2 mb-4">
        <Brain className="h-6 w-6" />
        <h2 className="text-2xl font-bold">Quiz</h2>
      </div>

      <div className="mb-4">
        <h3 className="text-xl font-semibold mb-2">{quiz.title}</h3>
        {quiz.description && (
          <p className="text-muted-foreground mb-4">{quiz.description}</p>
        )}
        <div className="flex gap-4 text-sm text-muted-foreground">
          <span>Max Score: {quiz.maxScore} points</span>
          {quiz.timeLimit && <span>Time Limit: {quiz.timeLimit} minutes</span>}
          {quiz.questions && <span>{quiz.questions.length} questions</span>}
        </div>
      </div>

      {attempted && results ? (
        <div className="border rounded-lg p-6 bg-muted/50">
          <div className="mb-4">
            <h4 className="text-lg font-semibold mb-2">Quiz Results</h4>
            <p className="text-2xl font-bold">
              Score: {results.score} / {results.maxScore} (
              {Math.round((results.score / results.maxScore) * 100)}%)
            </p>
          </div>

          {results.answers && quiz.questions && (
            <div className="space-y-4 mt-4">
              {quiz.questions.map((question) => {
                const result = results.answers.find(
                  (r: any) => r.questionId === question.id
                )
                const isCorrect = result?.isCorrect

                return (
                  <div
                    key={question.id}
                    className={`border rounded-lg p-4 ${
                      isCorrect ? 'bg-green-50 dark:bg-green-900/20' : 'bg-red-50 dark:bg-red-900/20'
                    }`}
                  >
                    <div className="flex items-start gap-2 mb-2">
                      {isCorrect ? (
                        <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
                      )}
                      <p className="font-medium flex-1">{question.question}</p>
                    </div>
                    <div className="ml-7 space-y-1 text-sm">
                      <p>
                        Your answer: <span className="font-medium">{result?.submittedAnswer}</span>
                      </p>
                      {!isCorrect && (
                        <p>
                          Correct answer: <span className="font-medium text-green-600 dark:text-green-400">{result?.correctAnswer}</span>
                        </p>
                      )}
                      <p className="text-muted-foreground">
                        Points: {result?.points || 0} / {question.points}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {quiz.questions && quiz.questions.length > 0 ? (
            quiz.questions.map((question, index) => (
              <div key={question.id} className="border rounded-lg p-4">
                <div className="mb-3">
                  <span className="font-semibold">Question {index + 1}:</span>
                  <p className="mt-1">{question.question}</p>
                  <span className="text-sm text-muted-foreground">({question.points} points)</span>
                </div>

                {question.type === 'multiple_choice' && question.options ? (
                  <div className="space-y-2">
                    {question.options.options?.map((option: string, optIndex: number) => (
                      <label
                        key={optIndex}
                        className="flex items-center gap-2 p-2 hover:bg-accent rounded cursor-pointer"
                      >
                        <input
                          type="radio"
                          name={question.id}
                          value={option}
                          onChange={(e) =>
                            setAnswers((prev) => ({ ...prev, [question.id]: e.target.value }))
                          }
                          checked={answers[question.id] === option}
                        />
                        <span>{option}</span>
                      </label>
                    ))}
                  </div>
                ) : question.type === 'true_false' ? (
                  <div className="space-y-2">
                    <label className="flex items-center gap-2 p-2 hover:bg-accent rounded cursor-pointer">
                      <input
                        type="radio"
                        name={question.id}
                        value="True"
                        onChange={(e) =>
                          setAnswers((prev) => ({ ...prev, [question.id]: e.target.value }))
                        }
                        checked={answers[question.id] === 'True'}
                      />
                      <span>True</span>
                    </label>
                    <label className="flex items-center gap-2 p-2 hover:bg-accent rounded cursor-pointer">
                      <input
                        type="radio"
                        name={question.id}
                        value="False"
                        onChange={(e) =>
                          setAnswers((prev) => ({ ...prev, [question.id]: e.target.value }))
                        }
                        checked={answers[question.id] === 'False'}
                      />
                      <span>False</span>
                    </label>
                  </div>
                ) : (
                  <input
                    type="text"
                    value={answers[question.id] || ''}
                    onChange={(e) =>
                      setAnswers((prev) => ({ ...prev, [question.id]: e.target.value }))
                    }
                    className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="Your answer..."
                  />
                )}
              </div>
            ))
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <AlertCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No questions available for this quiz.</p>
            </div>
          )}

          {quiz.questions && quiz.questions.length > 0 && (
            <button
              type="submit"
              disabled={loading || Object.keys(answers).length !== quiz.questions.length}
              className="w-full py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Submitting...' : 'Submit Quiz'}
            </button>
          )}
        </form>
      )}
    </div>
  )
}
