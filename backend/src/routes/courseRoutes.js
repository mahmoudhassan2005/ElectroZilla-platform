import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, authorize } from '../middleware/auth.js';
import multer from 'multer';
import cloudinary, { uploadToCloudinary } from '../config/cloudinary.js';

const router = express.Router();
const prisma = new PrismaClient();

const upload = multer({ storage: multer.memoryStorage() });

// Get instructor's courses (for admin dashboard)
router.get('/my-courses', authenticate, authorize('ADMIN', 'INSTRUCTOR'), async (req, res) => {
  try {
    const courses = await prisma.course.findMany({
      where: {
        instructorId: req.user.id
      },
      include: {
        instructor: {
          select: { id: true, name: true, avatar: true }
        },
        _count: {
          select: { enrollments: true, lessons: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({ courses });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all courses
router.get('/', async (req, res) => {
  try {
    const { category, level, search, page = 1, limit = 10 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where = {
      isPublished: true,
      ...(category && { category }),
      ...(level && { level }),
      ...(search && {
        OR: [
          { title: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } }
        ]
      })
    };

    const [courses, total] = await Promise.all([
      prisma.course.findMany({
        where,
        include: {
          instructor: {
            select: { id: true, name: true, avatar: true }
          },
          _count: {
            select: { enrollments: true, lessons: true }
          }
        },
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' }
      }),
      prisma.course.count({ where })
    ]);

    res.json({
      courses,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get featured courses
router.get('/featured', async (req, res) => {
  try {
    const courses = await prisma.course.findMany({
      where: { isPublished: true },
      include: {
        instructor: {
          select: { id: true, name: true, avatar: true }
        },
        _count: {
          select: { enrollments: true }
        }
      },
      orderBy: { rating: 'desc' },
      take: 6
    });

    res.json({ courses });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get single course
router.get('/:id', async (req, res) => {
  try {
    const course = await prisma.course.findUnique({
      where: { id: req.params.id },
      include: {
        instructor: {
          select: { id: true, name: true, avatar: true, email: true }
        },
        lessons: {
          include: {
            video: true,
            assignment: true,
            quiz: {
              include: {
                questions: {
                  orderBy: { order: 'asc' }
                }
              }
            }
          },
          orderBy: { order: 'asc' }
        },
        reviews: {
          include: {
            user: {
              select: { id: true, name: true, avatar: true }
            }
          },
          orderBy: { createdAt: 'desc' },
          take: 10
        },
        _count: {
          select: { enrollments: true }
        }
      }
    });

    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    res.json({ course });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create course (Admin/Instructor only)
router.post('/', authenticate, authorize('ADMIN', 'INSTRUCTOR'), upload.single('coverImage'), async (req, res) => {
  try {
    const { title, description, category, level, language, duration, price } = req.body;
    
    let coverImageUrl = null;
    if (req.file) {
      const result = await uploadToCloudinary(req.file, 'eduverse/courses');
      coverImageUrl = result.secure_url;
    }

    const course = await prisma.course.create({
      data: {
        title,
        description,
        category,
        level,
        language: language || 'English',
        duration: duration ? parseInt(duration) : null,
        price: price ? parseFloat(price) : 0,
        instructorId: req.user.id,
        coverImage: coverImageUrl,
        isPublished: false
      },
      include: {
        instructor: {
          select: { id: true, name: true, avatar: true }
        }
      }
    });

    res.status(201).json({ course });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update course
router.put('/:id', authenticate, authorize('ADMIN', 'INSTRUCTOR'), upload.single('coverImage'), async (req, res) => {
  try {
    const course = await prisma.course.findUnique({
      where: { id: req.params.id }
    });

    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    if (course.instructorId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    let coverImageUrl = course.coverImage;
    if (req.file) {
      const result = await uploadToCloudinary(req.file, 'eduverse/courses');
      coverImageUrl = result.secure_url;
    }

    const { title, description, category, level, language, duration, price, isPublished } = req.body;

    const updatedCourse = await prisma.course.update({
      where: { id: req.params.id },
      data: {
        ...(title && { title }),
        ...(description && { description }),
        ...(category && { category }),
        ...(level && { level }),
        ...(language && { language }),
        ...(duration && { duration: parseInt(duration) }),
        ...(price !== undefined && { price: parseFloat(price) }),
        ...(isPublished !== undefined && { isPublished: isPublished === 'true' }),
        coverImage: coverImageUrl
      },
      include: {
        instructor: {
          select: { id: true, name: true, avatar: true }
        }
      }
    });

    res.json({ course: updatedCourse });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete course
router.delete('/:id', authenticate, authorize('ADMIN', 'INSTRUCTOR'), async (req, res) => {
  try {
    const course = await prisma.course.findUnique({
      where: { id: req.params.id },
      include: {
        _count: {
          select: { lessons: true, enrollments: true }
        }
      }
    });

    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    // Check authorization
    if (course.instructorId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Not authorized to delete this course' });
    }

    // Warn if course has enrollments (optional - you can remove this check if you want to allow deletion anyway)
    if (course._count.enrollments > 0) {
      console.warn(`Deleting course with ${course._count.enrollments} enrollments`);
    }

    // Delete course (cascade will handle related records)
    await prisma.course.delete({
      where: { id: req.params.id }
    });

    console.log(`Course "${course.title}" deleted successfully`);
    res.json({ 
      message: 'Course deleted successfully',
      deletedCourse: {
        id: course.id,
        title: course.title
      }
    });
  } catch (error) {
    console.error('Error deleting course:', error);
    res.status(500).json({ 
      message: error.message || 'Server error while deleting course',
      ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
    });
  }
});

// Enroll in course
router.post('/:id/enroll', authenticate, async (req, res) => {
  try {
    const course = await prisma.course.findUnique({
      where: { id: req.params.id }
    });

    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    const existingEnrollment = await prisma.enrollment.findUnique({
      where: {
        courseId_userId: {
          courseId: req.params.id,
          userId: req.user.id
        }
      }
    });

    if (existingEnrollment) {
      return res.status(400).json({ message: 'Already enrolled' });
    }

    const enrollment = await prisma.enrollment.create({
      data: {
        courseId: req.params.id,
        userId: req.user.id
      },
      include: {
        course: true
      }
    });

    res.status(201).json({ enrollment });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Add review
router.post('/:id/reviews', authenticate, async (req, res) => {
  try {
    const { rating, comment } = req.body;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5' });
    }

    const course = await prisma.course.findUnique({
      where: { id: req.params.id }
    });

    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    const review = await prisma.review.upsert({
      where: {
        courseId_userId: {
          courseId: req.params.id,
          userId: req.user.id
        }
      },
      update: {
        rating: parseInt(rating),
        comment
      },
      create: {
        rating: parseInt(rating),
        comment,
        courseId: req.params.id,
        userId: req.user.id
      },
      include: {
        user: {
          select: { id: true, name: true, avatar: true }
        }
      }
    });

    // Update course rating
    const allReviews = await prisma.review.findMany({
      where: { courseId: req.params.id }
    });

    const avgRating = allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length;

    await prisma.course.update({
      where: { id: req.params.id },
      data: {
        rating: avgRating,
        ratingCount: allReviews.length
      }
    });

    res.json({ review });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
