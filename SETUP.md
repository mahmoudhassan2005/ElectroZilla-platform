# EduVerse Setup Guide

This guide will help you set up the EduVerse E-Learning Platform from scratch.

## Prerequisites

- Node.js (v18 or higher)
- PostgreSQL database
- npm or yarn
- Cloudinary account (for file/video uploads)
- OpenAI API key (for AI chat assistant)

## Installation Steps

### 1. Clone and Install Dependencies

```bash
# Install root dependencies
npm install

# Install frontend dependencies
cd frontend
npm install
cd ..

# Install backend dependencies
cd backend
npm install
cd ..
```

### 2. Set Up PostgreSQL Database

1. Create a PostgreSQL database:
```sql
CREATE DATABASE eduverse;
```

2. Update the `DATABASE_URL` in `backend/.env` (see below).

### 3. Configure Environment Variables

#### Backend (`backend/.env`)
Create a `.env` file in the `backend` directory:

```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/eduverse?schema=public"

# JWT
JWT_SECRET=your-secret-key-change-this-in-production
JWT_EXPIRES_IN=7d

# Cloudinary
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

# OpenAI
OPENAI_API_KEY=your-openai-api-key

# Server
PORT=5000
NODE_ENV=development
```

#### Frontend (`frontend/.env.local`)
Create a `.env.local` file in the `frontend` directory:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

### 4. Set Up Database Schema

```bash
cd backend
npx prisma generate
npx prisma migrate dev --name init
```

This will:
- Generate Prisma Client
- Create database migrations
- Apply migrations to your database

### 5. Run the Application

#### Option A: Run Both Servers Separately

Terminal 1 - Backend:
```bash
cd backend
npm run dev
```

Terminal 2 - Frontend:
```bash
cd frontend
npm run dev
```

#### Option B: Run Both with Root Script (if you have concurrently installed)

```bash
npm run dev
```

### 6. Access the Application

- Frontend: http://localhost:3000
- Backend API: http://localhost:5000
- Prisma Studio (optional): `cd backend && npx prisma studio`

## Creating Your First Admin User

You can create an admin user through the registration page, or directly in the database:

```sql
-- First, hash a password (use bcrypt, or use a tool like https://bcrypt-generator.com/)
-- Example: password "admin123" hashed = $2a$10$...

INSERT INTO users (id, email, password, name, role, "createdAt", "updatedAt")
VALUES (
  'clxxxxx', 
  'admin@eduverse.com',
  '$2a$10$hashed_password_here',
  'Admin User',
  'ADMIN',
  NOW(),
  NOW()
);
```

## Features Overview

### For Students
- Browse and enroll in courses
- Watch course videos (uploaded or embedded from YouTube/Vimeo)
- Complete assignments and quizzes
- Get instant help from AI assistant
- Track progress and view grades

### For Instructors/Admins
- Create and manage courses
- Add lessons with videos
- Create assignments and quizzes
- Grade student submissions
- Manage course content

### AI Chat Assistant
- Available on all pages (fixed right-side widget)
- Context-aware help based on current course/lesson
- Powered by OpenAI GPT-3.5-turbo

## Troubleshooting

### Database Connection Issues
- Ensure PostgreSQL is running
- Check DATABASE_URL format
- Verify database credentials

### Cloudinary Upload Issues
- Verify Cloudinary credentials in `.env`
- Check file size limits
- Ensure proper Cloudinary configuration

### OpenAI API Issues
- Verify API key is correct
- Check API quota/limits
- Ensure proper billing setup

### Port Already in Use
- Change PORT in backend/.env
- Update NEXT_PUBLIC_API_URL in frontend/.env.local

## Next Steps

1. Create your first course
2. Add lessons with videos
3. Create assignments and quizzes
4. Customize the UI/UX
5. Deploy to production

For production deployment:
- Use environment-specific configurations
- Set up proper security (HTTPS, CORS)
- Use a production database
- Configure CDN for file storage
- Set up monitoring and logging

## Support

For issues or questions, please refer to the documentation or open an issue in the repository.
