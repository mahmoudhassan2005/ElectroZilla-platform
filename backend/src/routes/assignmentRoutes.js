import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, authorize } from '../middleware/auth.js';
import multer from 'multer';
import { uploadToCloudinary } from '../config/cloudinary.js';

const router = express.Router();
const prisma = new PrismaClient();
const upload = multer({ storage: multer.memoryStorage() });

// Create or update assignment
router.post('/', authenticate, authorize('ADMIN', 'INSTRUCTOR'), upload.single('file'), async (req, res) => {
  try {
    const { title, description, dueDate, maxScore, lessonId } = req.body;

    const lesson = await prisma.lesson.findUnique({
      where: { id: lessonId },
      include: { course: true, assignment: true }
    });

    if (!lesson) {
      return res.status(404).json({ message: 'Lesson not found' });
    }

    if (lesson.course.instructorId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    let fileUrl = lesson.assignment?.fileUrl || null;
    if (req.file) {
      const result = await uploadToCloudinary(req.file, 'eduverse/assignments');
      fileUrl = result.secure_url;
    }

    // Use upsert to create or update
    const assignment = await prisma.assignment.upsert({
      where: { lessonId: lessonId },
      update: {
        title,
        description,
        fileUrl,
        dueDate: dueDate ? new Date(dueDate) : null,
        maxScore: maxScore ? parseInt(maxScore) : 100,
      },
      create: {
        title,
        description,
        fileUrl,
        dueDate: dueDate ? new Date(dueDate) : null,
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

    res.status(201).json({ assignment });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Submit assignment
router.post('/:id/submit', authenticate, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'File is required' });
    }

    const assignment = await prisma.assignment.findUnique({
      where: { id: req.params.id }
    });

    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found' });
    }

    const result = await uploadToCloudinary(req.file, 'eduverse/submissions');
    const fileUrl = result.secure_url;

    const submission = await prisma.submission.upsert({
      where: {
        assignmentId_userId: {
          assignmentId: req.params.id,
          userId: req.user.id
        }
      },
      update: {
        fileUrl,
        submittedAt: new Date()
      },
      create: {
        fileUrl,
        assignmentId: req.params.id,
        userId: req.user.id
      },
      include: {
        assignment: true
      }
    });

    res.json({ submission });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Grade submission (Instructor/Admin only)
router.put('/submissions/:id/grade', authenticate, authorize('ADMIN', 'INSTRUCTOR'), async (req, res) => {
  try {
    const { score, feedback } = req.body;

    const submission = await prisma.submission.findUnique({
      where: { id: req.params.id },
      include: {
        assignment: {
          include: {
            lesson: {
              include: {
                course: true
              }
            }
          }
        }
      }
    });

    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }

    if (submission.assignment.lesson.course.instructorId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const updatedSubmission = await prisma.submission.update({
      where: { id: req.params.id },
      data: {
        score: score ? parseInt(score) : null,
        feedback,
        gradedAt: new Date()
      },
      include: {
        assignment: true,
        user: {
          select: { id: true, name: true, email: true }
        }
      }
    });

    res.json({ submission: updatedSubmission });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get assignment
router.get('/:id', async (req, res) => {
  try {
    const assignment = await prisma.assignment.findUnique({
      where: { id: req.params.id },
      include: {
        lesson: {
          include: {
            course: true
          }
        },
        submissions: {
          include: {
            user: {
              select: { id: true, name: true, avatar: true }
            }
          }
        }
      }
    });

    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found' });
    }

    res.json({ assignment });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
