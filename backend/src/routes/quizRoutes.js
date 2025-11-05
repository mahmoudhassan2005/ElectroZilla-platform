import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();
const prisma = new PrismaClient();

// Create or update quiz
router.post('/', authenticate, authorize('ADMIN', 'INSTRUCTOR'), async (req, res) => {
  try {
    const { title, description, timeLimit, maxScore, lessonId } = req.body;

    const lesson = await prisma.lesson.findUnique({
      where: { id: lessonId },
      include: { course: true, quiz: true }
    });

    if (!lesson) {
      return res.status(404).json({ message: 'Lesson not found' });
    }

    if (lesson.course.instructorId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    // Use upsert to create or update
    const quiz = await prisma.quiz.upsert({
      where: { lessonId: lessonId },
      update: {
        title,
        description,
        timeLimit: timeLimit ? parseInt(timeLimit) : null,
        maxScore: maxScore ? parseInt(maxScore) : 100,
      },
      create: {
        title,
        description,
        timeLimit: timeLimit ? parseInt(timeLimit) : null,
        maxScore: maxScore ? parseInt(maxScore) : 100,
        lessonId
      },
      include: {
        lesson: {
          include: {
            course: {
              select: { id: true, title: true }
            }
          }
        }
      }
    });

    res.status(201).json({ quiz });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Add question to quiz
router.post('/:id/questions', authenticate, authorize('ADMIN', 'INSTRUCTOR'), async (req, res) => {
  try {
    const { question, type, options, correctAnswer, points, order } = req.body;

    const quiz = await prisma.quiz.findUnique({
      where: { id: req.params.id },
      include: {
        lesson: {
          include: {
            course: true
          }
        }
      }
    });

    if (!quiz) {
      return res.status(404).json({ message: 'Quiz not found' });
    }

    if (quiz.lesson.course.instructorId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const quizQuestion = await prisma.quizQuestion.create({
      data: {
        question,
        type: type || 'multiple_choice',
        options: options ? JSON.parse(options) : null,
        correctAnswer,
        points: points ? parseInt(points) : 10,
        order: order ? parseInt(order) : 0,
        quizId: req.params.id
      }
    });

    res.status(201).json({ question: quizQuestion });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get quiz with questions (for students - without correct answers initially)
router.get('/:id', authenticate, async (req, res) => {
  try {
    const quiz = await prisma.quiz.findUnique({
      where: { id: req.params.id },
      include: {
        lesson: {
          include: {
            course: true
          }
        },
        questions: {
          orderBy: { order: 'asc' }
        }
      }
    });

    if (!quiz) {
      return res.status(404).json({ message: 'Quiz not found' });
    }

    // If user is instructor/admin or has already attempted, show answers
    const isInstructor = req.user.role === 'INSTRUCTOR' || req.user.role === 'ADMIN';
    const hasAttempted = await prisma.quizAttempt.findFirst({
      where: {
        quizId: req.params.id,
        userId: req.user.id
      }
    });

    if (!isInstructor && !hasAttempted) {
      // Remove correct answers for students who haven't attempted
      quiz.questions = quiz.questions.map(q => ({
        ...q,
        correctAnswer: undefined
      }));
    }

    res.json({ quiz });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Submit quiz attempt
router.post('/:id/attempt', authenticate, async (req, res) => {
  try {
    const { answers } = req.body; // Array of { questionId, answer }

    const quiz = await prisma.quiz.findUnique({
      where: { id: req.params.id },
      include: {
        questions: true
      }
    });

    if (!quiz) {
      return res.status(404).json({ message: 'Quiz not found' });
    }

    // Check if already attempted
    const existingAttempt = await prisma.quizAttempt.findFirst({
      where: {
        quizId: req.params.id,
        userId: req.user.id
      }
    });

    if (existingAttempt) {
      return res.status(400).json({ message: 'Quiz already attempted' });
    }

    // Calculate score
    let totalScore = 0;
    const answerResults = [];

    for (const submittedAnswer of answers) {
      const question = quiz.questions.find(q => q.id === submittedAnswer.questionId);
      if (!question) continue;

      let isCorrect = false;
      
      if (question.type === 'multiple_choice') {
        isCorrect = submittedAnswer.answer === question.correctAnswer;
      } else if (question.type === 'true_false') {
        isCorrect = submittedAnswer.answer.toLowerCase() === question.correctAnswer.toLowerCase();
      } else {
        // Short answer - basic comparison
        isCorrect = submittedAnswer.answer.toLowerCase().trim() === question.correctAnswer.toLowerCase().trim();
      }

      if (isCorrect) {
        totalScore += question.points;
      }

      answerResults.push({
        questionId: question.id,
        submittedAnswer: submittedAnswer.answer,
        correctAnswer: question.correctAnswer,
        isCorrect,
        points: isCorrect ? question.points : 0
      });
    }

    const attempt = await prisma.quizAttempt.create({
      data: {
        score: totalScore,
        answers: answerResults,
        quizId: req.params.id,
        userId: req.user.id
      },
      include: {
        quiz: {
          include: {
            lesson: {
              include: {
                course: {
                  select: { id: true, title: true }
                }
              }
            }
          }
        }
      }
    });

    res.json({
      attempt,
      results: answerResults,
      score: totalScore,
      maxScore: quiz.maxScore,
      percentage: Math.round((totalScore / quiz.maxScore) * 100)
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get quiz attempts (for instructors)
router.get('/:id/attempts', authenticate, authorize('ADMIN', 'INSTRUCTOR'), async (req, res) => {
  try {
    const quiz = await prisma.quiz.findUnique({
      where: { id: req.params.id },
      include: {
        lesson: {
          include: {
            course: true
          }
        }
      }
    });

    if (!quiz) {
      return res.status(404).json({ message: 'Quiz not found' });
    }

    if (quiz.lesson.course.instructorId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const attempts = await prisma.quizAttempt.findMany({
      where: { quizId: req.params.id },
      include: {
        user: {
          select: { id: true, name: true, email: true, avatar: true }
        }
      },
      orderBy: { completedAt: 'desc' }
    });

    res.json({ attempts });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
