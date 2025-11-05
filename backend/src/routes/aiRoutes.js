import express from 'express';
import OpenAI from 'openai';
import { authenticate } from '../middleware/auth.js';
import { PrismaClient } from '@prisma/client';

const router = express.Router();
const prisma = new PrismaClient();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// AI Chat endpoint
router.post('/chat', authenticate, async (req, res) => {
  try {
    // Check if OpenAI API key is configured
    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({
        message: 'AI service is not configured',
        response: 'I apologize, but the AI assistant is not yet configured. Please contact the administrator to set up the OpenAI API key in the backend environment variables.'
      });
    }

    const { message, context } = req.body;
    // context can include courseId, lessonId, etc.

    if (!message) {
      return res.status(400).json({ message: 'Message is required' });
    }

    // Build context-aware prompt
    let systemPrompt = 'You are an AI teaching assistant for EduVerse, an e-learning platform. Help students understand course content, answer questions, and provide explanations. Be clear, concise, and educational.';

    if (context?.courseId) {
      const course = await prisma.course.findUnique({
        where: { id: context.courseId },
        select: { title: true, description: true }
      });

      if (course) {
        systemPrompt += `\n\nCurrent course: ${course.title}\nCourse description: ${course.description}`;
      }
    }

    if (context?.lessonId) {
      const lesson = await prisma.lesson.findUnique({
        where: { id: context.lessonId },
        include: {
          video: true,
          course: {
            select: { title: true }
          }
        }
      });

      if (lesson) {
        systemPrompt += `\n\nCurrent lesson: ${lesson.title}\nCourse: ${lesson.course.title}`;
        if (lesson.description) {
          systemPrompt += `\nLesson description: ${lesson.description}`;
        }
      }
    }

    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: message }
      ],
      max_tokens: 500,
      temperature: 0.7
    });

    const response = completion.choices[0].message.content;

    res.json({
      response,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('OpenAI API Error:', error);
    
    // Fallback response if API fails
    if (error.code === 'insufficient_quota' || error.code === 'invalid_api_key') {
      return res.status(500).json({
        message: 'AI service is temporarily unavailable. Please try again later.',
        response: 'I apologize, but I\'m currently unable to process your request. Please make sure the OpenAI API key is properly configured.'
      });
    }

    res.status(500).json({
      message: 'Error processing AI request',
      response: 'I apologize, but I encountered an error. Please try rephrasing your question.'
    });
  }
});

// Get lesson summary
router.post('/summary', authenticate, async (req, res) => {
  try {
    // Check if OpenAI API key is configured
    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({ 
        message: 'AI service is not configured',
        summary: 'AI summary feature is not available. Please configure the OpenAI API key in the backend environment variables.'
      });
    }

    const { lessonId } = req.body;

    if (!lessonId) {
      return res.status(400).json({ message: 'Lesson ID is required' });
    }

    const lesson = await prisma.lesson.findUnique({
      where: { id: lessonId },
      include: {
        video: true,
        course: {
          select: { title: true }
        }
      }
    });

    if (!lesson) {
      return res.status(404).json({ message: 'Lesson not found' });
    }

    const prompt = `Provide a concise summary of this lesson:\n\nTitle: ${lesson.title}\nDescription: ${lesson.description || 'No description provided'}\n\nCreate a brief summary that highlights the key points students should remember.`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: 'You are an educational AI assistant. Provide clear, concise summaries of lessons.' },
        { role: 'user', content: prompt }
      ],
      max_tokens: 300,
      temperature: 0.5
    });

    const summary = completion.choices[0].message.content;

    res.json({
      summary,
      lessonId
    });
  } catch (error) {
    console.error('OpenAI API Error:', error);
    res.status(500).json({ message: 'Error generating summary' });
  }
});

export default router;
