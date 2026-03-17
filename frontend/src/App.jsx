/**
 * Main App Component
 * Root component that manages authentication state and routing
 */

import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import ChatPage from './pages/ChatPage';
import { STORAGE_KEYS } from './utils/constants';

// Protected Route Component
function ProtectedRoute({ children, isAuthenticated }) {
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

// Public Route Component (redirect to chat if already logged in)
function PublicRoute({ children, isAuthenticated }) {
  return !isAuthenticated ? children : <Navigate to="/chat" replace />;
}

// Main App Logic Component (needs to be inside Router to use hooks)
function AppContent() {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  // Check for existing authentication on app load
  useEffect(() => {
    const checkExistingAuth = () => {
      try {
        const storedToken = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
        const storedUsername = localStorage.getItem(STORAGE_KEYS.USERNAME);
        const storedDisplayName = localStorage.getItem(STORAGE_KEYS.DISPLAY_NAME);

        if (storedToken && storedUsername) {
          // Restore user session
          setUser({
            username: storedUsername,
            display_name: storedDisplayName || storedUsername,
            token: storedToken
          });
          console.log('✅ Restored user session:', storedUsername);
        }
      } catch (error) {
        console.error('Error checking existing auth:', error);
        // Clear potentially corrupted data
        localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
        localStorage.removeItem(STORAGE_KEYS.USERNAME);
        localStorage.removeItem(STORAGE_KEYS.DISPLAY_NAME);
      } finally {
        setIsLoading(false);
      }
    };

    checkExistingAuth();
  }, []);

  const handleLogin = (userData) => {
    console.log('🔐 Login data received in App:', userData);
    setUser(userData);
    console.log('✅ User logged in:', userData.username, 'Display Name:', userData.display_name);
    navigate('/chat'); // Redirect to chat after login
  };

  const handleLogout = () => {
    setUser(null);
    console.log('👋 User logged out');
    navigate('/login'); // Redirect to login after logout
  };

  // Show loading screen while checking authentication
  if (isLoading) {
    return (
      <div style={styles.loadingScreen}>
        <div style={styles.loadingContent}>
          <div style={styles.spinner}></div>
          <p style={styles.loadingText}>Loading chat app...</p>
        </div>
      </div>
    );
  }

  // Render app with routing
  return (
    <div style={styles.app}>
      <Routes>
        {/* Default route - redirect based on auth status */}
        <Route 
          path="/" 
          element={user ? <Navigate to="/chat" replace /> : <Navigate to="/login" replace />} 
        />
        
        {/* Login page - only accessible when not logged in */}
        <Route 
          path="/login" 
          element={
            <PublicRoute isAuthenticated={!!user}>
              <LoginPage onLogin={handleLogin} />
            </PublicRoute>
          } 
        />
        
        {/* Chat page - only accessible when logged in */}
        <Route 
          path="/chat" 
          element={
            <ProtectedRoute isAuthenticated={!!user}>
              <ChatPage
                username={user?.username}
                displayName={user?.display_name}
                token={user?.token}
                onLogout={handleLogout}
              />
            </ProtectedRoute>
          } 
        />
        
        {/* Fallback route - redirect to appropriate page */}
        <Route 
          path="*" 
          element={user ? <Navigate to="/chat" replace /> : <Navigate to="/login" replace />} 
        />
      </Routes>
    </div>
  );
}

// Main App Component - just provides Router context
function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}

const styles = {
  app: {
    width: '100%',
    height: '100vh',
    margin: 0,
    padding: 0,
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif'
  },
  loadingScreen: {
    height: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f0f2f5'
  },
  loadingContent: {
    textAlign: 'center'
  },
  spinner: {
    width: '40px',
    height: '40px',
    border: '4px solid #e4e6ea',
    borderTop: '4px solid #1877f2',
    borderRadius: '50%',
    margin: '0 auto 1rem',
    animation: 'spin 1s linear infinite'
  },
  loadingText: {
    color: '#666',
    fontSize: '1rem'
  }
};

// Add spinner animation to a style tag
if (typeof document !== 'undefined') {
  const styleSheet = document.createElement('style');
  styleSheet.innerHTML = `
    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
  `;
  document.head.appendChild(styleSheet);
}

export default App;