import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate } from '../middleware/auth.js';
import multer from 'multer';
import { uploadToCloudinary } from '../config/cloudinary.js';

const router = express.Router();
const prisma = new PrismaClient();
const upload = multer({ storage: multer.memoryStorage() });

// Get user dashboard
router.get('/dashboard', authenticate, async (req, res) => {
  try {
    const userId = req.user.id;

    const [enrollments, submissions, quizAttempts] = await Promise.all([
      prisma.enrollment.findMany({
        where: { userId },
        include: {
          course: {
            include: {
              instructor: {
                select: { id: true, name: true, avatar: true }
              },
              lessons: {
                include: { video: true }
              }
            }
          }
        },
        orderBy: { enrolledAt: 'desc' }
      }),
      prisma.submission.findMany({
        where: { userId },
        include: {
          assignment: {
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
        },
        orderBy: { submittedAt: 'desc' }
      }),
      prisma.quizAttempt.findMany({
        where: { userId },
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
        },
        orderBy: { completedAt: 'desc' }
      })
    ]);

    res.json({
      enrollments,
      submissions,
      quizAttempts,
      stats: {
        totalCourses: enrollments.length,
        completedCourses: enrollments.filter(e => e.completedAt).length,
        totalSubmissions: submissions.length,
        totalQuizzes: quizAttempts.length
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get user profile
router.get('/profile', authenticate, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        avatar: true,
        createdAt: true
      }
    });

    res.json({ user });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update user profile
router.put('/profile', authenticate, upload.single('avatar'), async (req, res) => {
  try {
    const { name } = req.body;
    const userId = req.user.id;

    // Validate input
    if (name && name.trim().length === 0) {
      return res.status(400).json({ message: 'Name cannot be empty' });
    }

    // Check if there's anything to update
    if (!name && !req.file) {
      return res.status(400).json({ message: 'No changes provided' });
    }

    const updateData = {};
    
    // Update name if provided
    if (name) {
      updateData.name = name.trim();
    }

    // Handle avatar upload if provided
    if (req.file) {
      try {
        const result = await uploadToCloudinary(req.file, 'eduverse/avatars');
        updateData.avatar = result.secure_url;
      } catch (uploadError) {
        console.error('Avatar upload error:', uploadError);
        return res.status(500).json({ message: 'Failed to upload avatar image' });
      }
    }

    // Update user
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        avatar: true,
        createdAt: true
      }
    });

    res.json({ 
      message: 'Profile updated successfully',
      user: updatedUser 
    });
  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({ message: 'Server error while updating profile' });
  }
});

export default router;
