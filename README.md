# Real-time Chat Application

A beginner-friendly full-stack real-time messaging application built with React + Vite (frontend) and FastAPI (backend) using WebSockets for instant communication.

## 🏗️ Architecture Overview

```
┌─────────────────┐    WebSocket     ┌─────────────────┐    MongoDB     ┌─────────────────┐
│   React App     │ ←─────────────→ │   FastAPI       │ ←────────────→ │    Database     │
│   (Frontend)    │                 │   (Backend)     │                │   (Storage)     │
└─────────────────┘                 └─────────────────┘                └─────────────────┘
```

## 🚀 Features

- **Real-time messaging** using WebSockets
- **Private 1-on-1 conversations** between users
- **Online user tracking** - see who's currently available
- **Message history** - conversations are saved in MongoDB
- **Typing indicators** - see when someone is typing
- **Simple authentication** - 3 predefined users (User1, User2, User3)

## 📁 Project Structure

```
Websocket/
├── backend/                    # FastAPI backend
│   ├── app/
│   │   ├── database/          # MongoDB connection & collections
│   │   ├── models/            # Data models (User, Message, Conversation)
│   │   ├── routes/            # API endpoints (auth, users, websocket)
│   │   ├── schemas/           # Data validation schemas
│   │   ├── services/          # Business logic (auth, messages, websocket)
│   │   └── main.py           # FastAPI app entry point
│   ├── requirements.txt       # Python dependencies
│   └── .env                  # Environment variables
└── frontend/                  # React + Vite frontend
    ├── src/
    │   ├── components/        # React components (LoginForm, ChatWindow, etc.)
    │   ├── pages/            # Page components (LoginPage, ChatPage)
    │   ├── hooks/            # Custom React hooks (useWebSocket)
    │   ├── services/         # API communication
    │   └── utils/            # Constants and utilities
    ├── package.json          # Node.js dependencies
    └── vite.config.js        # Vite configuration
```

## 🛠️ Prerequisites

- **Python 3.8+** (for backend)
- **Node.js 16+** (for frontend)
- **MongoDB** (local installation or MongoDB Atlas)

## 🏃‍♂️ Quick Start

### 1. Setup MongoDB

**Option A: Local MongoDB**
- Install MongoDB Community Edition
- Start MongoDB service: `mongod`

**Option B: MongoDB Atlas (Cloud)**
- Create account at [mongodb.com/atlas](https://www.mongodb.com/atlas)
- Create cluster and get connection string
- Update `MONGODB_URL` in `backend/.env`

### 2. Backend Setup

```bash
# Navigate to backend directory
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Update .env file with your MongoDB URL
# Edit backend/.env and set MONGODB_URL

# Start the backend server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Backend will be available at: `http://localhost:8000`
API docs available at: `http://localhost:8000/docs`

### 3. Frontend Setup

```bash
# Navigate to frontend directory (in a new terminal)
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

Frontend will be available at: `http://localhost:5173`

## 👥 How to Test

1. **Login as User1**: Open `http://localhost:5173` and select "User1"
2. **Open second tab**: Open another browser tab/window at the same URL
3. **Login as User2**: Select "User2" in the second tab
4. **Start chatting**: Select User2 from User1's online list and send messages
5. **See real-time updates**: Messages appear instantly in both windows

## 🔧 How It Works

### Authentication Flow
1. User selects username (User1, User2, or User3)
2. Frontend sends login request to `/api/auth/login`
3. Backend validates user and returns JWT token
4. Token is stored in localStorage and used for WebSocket connection

### Message Flow
1. User types message and clicks send
2. Frontend sends message via WebSocket
3. Backend receives message and saves to MongoDB
4. Backend forwards message to recipient's WebSocket connection
5. Recipient sees message appear immediately

### WebSocket Events
- `user_joined` - When someone logs in
- `user_left` - When someone logs out  
- `private_message` - Direct message between users
- `typing_indicator` - Someone is typing
- `online_users_update` - Updated list of online users

## 📚 API Endpoints

### Authentication
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user

### Users
- `GET /api/users/online` - Get online users
- `GET /api/users/{username}/conversations` - Get user's conversations
- `GET /api/users/{username}/messages/{other_user}` - Get conversation messages

### WebSocket
- `WS /api/ws/chat?token={jwt_token}` - Real-time messaging

## 🗄️ Database Schema

### Users Collection
```javascript
{
  "_id": ObjectId,
  "username": "User1",      // User1, User2, or User3
  "is_online": true,        // Currently connected?
  "last_seen": Date,        // When last active
  "created_at": Date
}
```

### Messages Collection
```javascript
{
  "_id": ObjectId,
  "conversation_id": ObjectId,  // Links to conversation
  "sender_username": "User1",   // Who sent it
  "recipient_username": "User2", // Who receives it
  "content": "Hello!",          // Message text
  "timestamp": Date,
  "message_type": "text"
}
```

### Conversations Collection
```javascript
{
  "_id": ObjectId,
  "participants": ["User1", "User2"], // Users in conversation
  "created_at": Date,
  "last_message_at": Date
}
```

## 🐛 Troubleshooting

### Backend Issues
- **MongoDB connection failed**: Check MongoDB is running and connection string is correct
- **Port 8000 in use**: Change port in uvicorn command: `--port 8001`
- **Import errors**: Ensure virtual environment is activated and dependencies installed

### Frontend Issues  
- **Port 5173 in use**: Vite will automatically suggest another port
- **WebSocket connection failed**: Ensure backend is running on port 8000
- **CORS errors**: Check backend CORS middleware allows frontend URL

### General Issues
- **Messages not appearing**: Check browser console for WebSocket errors
- **Login fails**: Verify backend is running and accessible
- **Database errors**: Check MongoDB connection and permissions

## 📖 Learning Resources

This project demonstrates:
- **WebSocket real-time communication**
- **JWT authentication**
- **MongoDB database operations** 
- **React hooks and state management**
- **FastAPI async programming**
- **Clean architecture patterns**

## 🎯 Next Steps

Ready to extend the application? Try adding:
- Message timestamps display
- File/image sharing
- Group chat rooms
- User avatars
- Message reactions
- Push notifications

## 📝 License

This project is created for educational purposes. Feel free to use and modify as needed!