import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, authorize } from '../middleware/auth.js';
import multer from 'multer';
import { uploadToCloudinary } from '../config/cloudinary.js';

const router = express.Router();
const prisma = new PrismaClient();
const upload = multer({ storage: multer.memoryStorage() });

// Create lesson
router.post('/', authenticate, authorize('ADMIN', 'INSTRUCTOR'), async (req, res) => {
  try {
    const { title, description, order, courseId } = req.body;

    const course = await prisma.course.findUnique({
      where: { id: courseId }
    });

    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    if (course.instructorId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const lesson = await prisma.lesson.create({
      data: {
        title,
        description,
        order: parseInt(order),
        courseId
      },
      include: {
        course: {
          select: { id: true, title: true }
        }
      }
    });

    res.status(201).json({ lesson });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update lesson
router.put('/:id', authenticate, authorize('ADMIN', 'INSTRUCTOR'), async (req, res) => {
  try {
    const lesson = await prisma.lesson.findUnique({
      where: { id: req.params.id },
      include: { course: true }
    });

    if (!lesson) {
      return res.status(404).json({ message: 'Lesson not found' });
    }

    if (lesson.course.instructorId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const { title, description, order } = req.body;

    const updatedLesson = await prisma.lesson.update({
      where: { id: req.params.id },
      data: {
        ...(title && { title }),
        ...(description && { description }),
        ...(order && { order: parseInt(order) })
      }
    });

    res.json({ lesson: updatedLesson });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Add video to lesson
router.post('/:id/video', authenticate, authorize('ADMIN', 'INSTRUCTOR'), upload.single('video'), async (req, res) => {
  try {
    const lesson = await prisma.lesson.findUnique({
      where: { id: req.params.id },
      include: { course: true }
    });

    if (!lesson) {
      return res.status(404).json({ message: 'Lesson not found' });
    }

    if (lesson.course.instructorId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const { videoUrl, thumbnail, duration, sourceType = 'upload', title } = req.body;

    let uploadedVideoUrl = videoUrl;
    let uploadedThumbnail = thumbnail;

    if (req.file) {
      // Upload video file to Cloudinary
      console.log('Uploading video file to Cloudinary...');
      const result = await uploadToCloudinary(req.file, 'eduverse/videos');
      uploadedVideoUrl = result.secure_url;
      uploadedThumbnail = result.thumbnail_url || uploadedThumbnail;
      console.log('Video uploaded to Cloudinary:', uploadedVideoUrl);
    } else if (!videoUrl) {
      return res.status(400).json({ message: 'Either a video file or video URL is required' });
    }

    // If only URL is provided (YouTube/Vimeo), use it directly
    if (videoUrl && !req.file) {
      uploadedVideoUrl = videoUrl;
      console.log('Using provided video URL:', uploadedVideoUrl);
    }

    const video = await prisma.video.upsert({
      where: { lessonId: req.params.id },
      update: {
        title: title || lesson.title,
        videoUrl: uploadedVideoUrl,
        thumbnail: uploadedThumbnail,
        duration: duration ? parseInt(duration) : null,
        sourceType
      },
      create: {
        title: title || lesson.title,
        videoUrl: uploadedVideoUrl,
        thumbnail: uploadedThumbnail,
        duration: duration ? parseInt(duration) : null,
        sourceType,
        lessonId: req.params.id
      }
    });

    console.log('Video saved successfully:', video);
    res.json({ video });
  } catch (error) {
    console.error('Error uploading video:', error);
    res.status(500).json({ 
      message: error.message || 'Server error while uploading video',
      ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
    });
  }
});

// Get lesson with video
router.get('/:id', async (req, res) => {
  try {
    const lesson = await prisma.lesson.findUnique({
      where: { id: req.params.id },
      include: {
        course: {
          include: {
            instructor: {
              select: { id: true, name: true, avatar: true }
            }
          }
        },
        video: true,
        assignment: true,
        quiz: {
          include: {
            _count: {
              select: { questions: true }
            }
          }
        }
      }
    });

    if (!lesson) {
      return res.status(404).json({ message: 'Lesson not found' });
    }

    res.json({ lesson });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
