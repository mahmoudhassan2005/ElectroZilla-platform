import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, authorize } from '../middleware/auth.js';
import multer from 'multer';
import { uploadToCloudinary } from '../config/cloudinary.js';

const router = express.Router();
const prisma = new PrismaClient();
const upload = multer({ storage: multer.memoryStorage() });

// Get all projects (public)
router.get('/', async (req, res) => {
  try {
    const { featured, limit } = req.query;
    
    const where = {};
    if (featured === 'true') {
      where.isFeatured = true;
    }

    const projects = await prisma.project.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            avatar: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: limit ? parseInt(limit) : undefined
    });

    res.json({ projects });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get featured projects
router.get('/featured', async (req, res) => {
  try {
    const projects = await prisma.project.findMany({
      where: { isFeatured: true },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            avatar: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 6
    });

    res.json({ projects });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get single project
router.get('/:id', async (req, res) => {
  try {
    const project = await prisma.project.findUnique({
      where: { id: req.params.id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            avatar: true,
            email: true
          }
        }
      }
    });

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    res.json({ project });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create project (authenticated users)
router.post('/', authenticate, upload.single('image'), async (req, res) => {
  try {
    const { title, description, link, githubUrl, demoUrl, technologies, isFeatured } = req.body;
    const userId = req.user.id;

    if (!title || !description) {
      return res.status(400).json({ message: 'Title and description are required' });
    }

    let imageUrl = null;
    if (req.file) {
      try {
        const result = await uploadToCloudinary(req.file, 'eduverse/projects');
        imageUrl = result.secure_url;
      } catch (uploadError) {
        console.error('Image upload error:', uploadError);
        return res.status(500).json({ message: 'Failed to upload image' });
      }
    }

    // Parse technologies if it's a string
    let techArray = [];
    if (technologies) {
      if (typeof technologies === 'string') {
        techArray = JSON.parse(technologies);
      } else {
        techArray = technologies;
      }
    }

    const project = await prisma.project.create({
      data: {
        title,
        description,
        image: imageUrl,
        link: link || null,
        githubUrl: githubUrl || null,
        demoUrl: demoUrl || null,
        technologies: techArray,
        isFeatured: isFeatured === 'true' || isFeatured === true,
        userId
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            avatar: true
          }
        }
      }
    });

    res.status(201).json({ project });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update project (owner or admin/instructor)
router.put('/:id', authenticate, upload.single('image'), async (req, res) => {
  try {
    const { title, description, link, githubUrl, demoUrl, technologies, isFeatured } = req.body;
    const userId = req.user.id;

    const project = await prisma.project.findUnique({
      where: { id: req.params.id }
    });

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Check if user is owner or admin/instructor
    if (project.userId !== userId && req.user.role !== 'ADMIN' && req.user.role !== 'INSTRUCTOR') {
      return res.status(403).json({ message: 'Not authorized to update this project' });
    }

    const updateData = {};

    if (title) updateData.title = title;
    if (description) updateData.description = description;
    if (link !== undefined) updateData.link = link || null;
    if (githubUrl !== undefined) updateData.githubUrl = githubUrl || null;
    if (demoUrl !== undefined) updateData.demoUrl = demoUrl || null;
    if (technologies) {
      if (typeof technologies === 'string') {
        updateData.technologies = JSON.parse(technologies);
      } else {
        updateData.technologies = technologies;
      }
    }
    if (isFeatured !== undefined) {
      // Only admin/instructor can set featured status
      if (req.user.role === 'ADMIN' || req.user.role === 'INSTRUCTOR') {
        updateData.isFeatured = isFeatured === 'true' || isFeatured === true;
      }
    }

    // Handle image upload if provided
    if (req.file) {
      try {
        const result = await uploadToCloudinary(req.file, 'eduverse/projects');
        updateData.image = result.secure_url;
      } catch (uploadError) {
        console.error('Image upload error:', uploadError);
        return res.status(500).json({ message: 'Failed to upload image' });
      }
    }

    const updatedProject = await prisma.project.update({
      where: { id: req.params.id },
      data: updateData,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            avatar: true
          }
        }
      }
    });

    res.json({ project: updatedProject });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete project (owner or admin/instructor)
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const project = await prisma.project.findUnique({
      where: { id: req.params.id }
    });

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Check if user is owner or admin/instructor
    if (project.userId !== req.user.id && req.user.role !== 'ADMIN' && req.user.role !== 'INSTRUCTOR') {
      return res.status(403).json({ message: 'Not authorized to delete this project' });
    }

    await prisma.project.delete({
      where: { id: req.params.id }
    });

    res.json({ message: 'Project deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get user's projects
router.get('/user/my-projects', authenticate, async (req, res) => {
  try {
    const projects = await prisma.project.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' }
    });

    res.json({ projects });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;

