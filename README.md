# EduVerse - Modern E-Learning Platform

A comprehensive, intelligent, and user-friendly educational platform built with Next.js and Node.js.

## 🚀 Features

- **Course & Video Management**: Upload or embed videos, manage course content
- **Assignments & Quizzes**: Complete assignments and take quizzes with grading
- **AI Chat Assistant**: Get instant help with course-related questions
- **User Management**: Student and Instructor/Admin roles with dashboards
- **Progress Tracking**: Monitor your learning progress and grades

## 🛠️ Tech Stack

- **Frontend**: Next.js 14, TailwindCSS, ShadcnUI, Zustand
- **Backend**: Node.js, Express, Prisma ORM
- **Database**: PostgreSQL
- **File Storage**: Cloudinary
- **AI**: ChatGPT API

## 📦 Installation

1. Install dependencies:
```bash
npm run install:all
```

2. Set up environment variables:
- Copy `.env.example` to `.env` in both `frontend` and `backend` directories
- Fill in your database, Cloudinary, and OpenAI API keys

3. Set up database:
```bash
cd backend
npx prisma migrate dev
```

4. Run the development server:
```bash
npm run dev
```

## 📁 Project Structure

```
├── frontend/          # Next.js application
├── backend/           # Express API server
└── prisma/            # Database schema
```

## 🎯 Getting Started

Visit `http://localhost:3000` for the frontend and `http://localhost:5000` for the API.
