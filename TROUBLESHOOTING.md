# Troubleshooting Guide

## Registration Issues

### "Registration failed. Please try again."

If you see this generic error, check the following:

#### 1. Backend Server Status
Ensure the backend server is running:
```bash
cd backend
npm run dev
```
You should see: `🚀 Server running on http://localhost:5000`

#### 2. Check Environment Variables
In `backend/.env`, ensure you have:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/eduverse?schema=public"
JWT_SECRET=your-secret-key-here
```

**Important**: JWT_SECRET is required! If it's missing, registration will fail.

#### 3. Check Database Connection
```bash
cd backend
npx prisma studio
```
If Prisma Studio opens, your database connection is working.

#### 4. Check Frontend API URL
In `frontend/.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

#### 5. Check Browser Console
Open browser DevTools (F12) and check:
- Console tab for any error messages
- Network tab to see the actual API request/response

#### 6. Common Errors

**"Cannot connect to server"**
- Backend is not running
- Port 5000 is blocked or in use
- Wrong API URL in frontend

**"Email already exists"**
- User with that email already registered
- Try a different email or sign in instead

**"Password must be at least 6 characters"**
- Password is too short
- Use a longer password

**"Invalid data provided"**
- Check all fields are filled correctly
- Ensure email format is valid

**"Server configuration error"**
- JWT_SECRET is missing in backend/.env
- Add: `JWT_SECRET=your-random-secret-key-here`

## Database Issues

### Prisma Errors

**"P1001: Can't reach database server"**
- PostgreSQL is not running
- Wrong DATABASE_URL
- Database doesn't exist

**"P2002: Unique constraint failed"**
- Trying to create duplicate record (usually email)
- Use different email or update existing record

### Migration Issues

If migrations fail:
```bash
cd backend
npx prisma migrate reset  # WARNING: Deletes all data
npx prisma migrate dev --name init
```

## API Connection Issues

### CORS Errors
Backend should have CORS enabled. Check `backend/src/server.js`:
```js
app.use(cors());
```

### Network Errors
1. Check backend is running on correct port
2. Check firewall isn't blocking localhost:5000
3. Verify frontend .env.local has correct URL

## Still Having Issues?

1. Check backend console logs for detailed errors
2. Check browser console (F12) for frontend errors
3. Verify all environment variables are set
4. Ensure database is running and accessible
5. Try restarting both frontend and backend servers
