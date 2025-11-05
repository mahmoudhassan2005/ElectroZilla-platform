# EduVerse Project Structure

## Overview

EduVerse is a full-stack E-Learning Platform built with Next.js (frontend) and Express (backend).

## Directory Structure

```
eduverse/
├── frontend/                 # Next.js frontend application
│   ├── app/                  # Next.js 14 App Router
│   │   ├── auth/            # Authentication pages (login, register)
│   │   ├── courses/         # Course pages (list, detail)
│   │   ├── dashboard/       # User dashboard
│   │   ├── admin/           # Admin/Instructor dashboard
│   │   ├── layout.tsx       # Root layout
│   │   ├── page.tsx         # Home page
│   │   └── globals.css      # Global styles
│   ├── components/          # React components
│   │   ├── header.tsx       # Navigation header
│   │   ├── course-card.tsx  # Course card component
│   │   ├── video-player.tsx # Video player component
│   │   ├── assignment-section.tsx # Assignment component
│   │   ├── quiz-section.tsx # Quiz component
│   │   ├── ai-chat-widget.tsx # AI chat widget
│   │   └── theme-provider.tsx # Dark mode provider
│   ├── lib/                 # Utilities and contexts
│   │   ├── api.ts           # Axios API client
│   │   └── auth-context.tsx # Authentication context
│   ├── package.json
│   ├── next.config.js
│   ├── tailwind.config.ts
│   └── tsconfig.json
│
├── backend/                 # Express backend API
│   ├── src/
│   │   ├── routes/          # API routes
│   │   │   ├── authRoutes.js      # Authentication routes
│   │   │   ├── userRoutes.js      # User routes
│   │   │   ├── courseRoutes.js    # Course routes
│   │   │   ├── lessonRoutes.js    # Lesson routes
│   │   │   ├── assignmentRoutes.js # Assignment routes
│   │   │   ├── quizRoutes.js      # Quiz routes
│   │   │   └── aiRoutes.js        # AI chat routes
│   │   ├── middleware/      # Express middleware
│   │   │   └── auth.js      # JWT authentication middleware
│   │   ├── config/          # Configuration files
│   │   │   └── cloudinary.js # Cloudinary setup
│   │   └── server.js        # Express server entry point
│   ├── prisma/
│   │   └── schema.prisma    # Database schema
│   ├── package.json
│   └── nodemon.json
│
├── package.json             # Root package.json
├── README.md                # Main README
├── SETUP.md                 # Setup guide
└── .gitignore

```

## Key Features

### Frontend (Next.js 14)
- **App Router**: Using Next.js 14 App Router for routing
- **Dark Mode**: Full dark/light mode support with next-themes
- **Responsive Design**: Mobile-first responsive design with TailwindCSS
- **Components**: Reusable components for courses, videos, assignments, quizzes
- **State Management**: Context API for authentication, Zustand ready for state management
- **TypeScript**: Full TypeScript support

### Backend (Express + Prisma)
- **REST API**: RESTful API design
- **Authentication**: JWT-based authentication with role-based access control
- **Database**: PostgreSQL with Prisma ORM
- **File Upload**: Cloudinary integration for video/image uploads
- **AI Integration**: OpenAI GPT-3.5-turbo for chat assistant

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Courses
- `GET /api/courses` - Get all courses (with filters)
- `GET /api/courses/featured` - Get featured courses
- `GET /api/courses/:id` - Get course details
- `POST /api/courses` - Create course (Admin/Instructor only)
- `PUT /api/courses/:id` - Update course
- `POST /api/courses/:id/enroll` - Enroll in course
- `POST /api/courses/:id/reviews` - Add review

### Lessons & Videos
- `POST /api/lessons` - Create lesson
- `PUT /api/lessons/:id` - Update lesson
- `POST /api/lessons/:id/video` - Add video to lesson
- `GET /api/lessons/:id` - Get lesson with video

### Assignments
- `POST /api/assignments` - Create assignment
- `POST /api/assignments/:id/submit` - Submit assignment
- `PUT /api/assignments/submissions/:id/grade` - Grade submission
- `GET /api/assignments/:id` - Get assignment

### Quizzes
- `POST /api/quizzes` - Create quiz
- `POST /api/quizzes/:id/questions` - Add question to quiz
- `GET /api/quizzes/:id` - Get quiz
- `POST /api/quizzes/:id/attempt` - Submit quiz attempt
- `GET /api/quizzes/:id/attempts` - Get quiz attempts (Instructor)

### AI Chat
- `POST /api/ai/chat` - Chat with AI assistant
- `POST /api/ai/summary` - Get lesson summary

### User Dashboard
- `GET /api/users/dashboard` - Get user dashboard data
- `GET /api/users/profile` - Get user profile

## Database Schema

### Models
- **User**: Users with roles (STUDENT, INSTRUCTOR, ADMIN)
- **Course**: Courses with metadata
- **Lesson**: Lessons within courses
- **Video**: Video content for lessons
- **Assignment**: Assignments for lessons
- **Submission**: Student submissions for assignments
- **Quiz**: Quizzes for lessons
- **QuizQuestion**: Questions within quizzes
- **QuizAttempt**: Student quiz attempts
- **Enrollment**: Student course enrollments
- **Review**: Course reviews and ratings

## Environment Variables

### Backend
- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - JWT secret key
- `CLOUDINARY_CLOUD_NAME` - Cloudinary cloud name
- `CLOUDINARY_API_KEY` - Cloudinary API key
- `CLOUDINARY_API_SECRET` - Cloudinary API secret
- `OPENAI_API_KEY` - OpenAI API key
- `PORT` - Server port (default: 5000)

### Frontend
- `NEXT_PUBLIC_API_URL` - Backend API URL

## Development Workflow

1. **Backend**: Run migrations and start server
   ```bash
   cd backend
   npm run prisma:migrate
   npm run dev
   ```

2. **Frontend**: Start development server
   ```bash
   cd frontend
   npm run dev
   ```

3. **Database**: Use Prisma Studio to manage data
   ```bash
   cd backend
   npm run prisma:studio
   ```

## Production Considerations

- Set up proper environment variables
- Use production database
- Configure CDN for file storage
- Set up SSL/HTTPS
- Configure CORS properly
- Set up monitoring and logging
- Use process manager (PM2) for Node.js
- Optimize Next.js build for production
