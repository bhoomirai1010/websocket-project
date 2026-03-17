/**
 * Login Page
 * Main login interface for the application
 */

import { useState, useEffect } from 'react';
import LoginForm from '../components/LoginForm';
import ApiService from '../services/api';
import { STORAGE_KEYS } from '../utils/constants';

const LoginPage = ({ onLogin }) => {
  const [isLoading, setIsLoading] = useState(false);

  // Set page title
  useEffect(() => {
    document.title = 'Sign In - Chat App';
  }, []);

  const handleLogin = async (username) => {
    setIsLoading(true);
    
    try {
      // Call backend login API
      const loginResponse = await ApiService.login(username);
      console.log('📧 Login response:', loginResponse);
      
      // Store authentication data in localStorage
      localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, loginResponse.token);
      localStorage.setItem(STORAGE_KEYS.USERNAME, loginResponse.username);
      localStorage.setItem(STORAGE_KEYS.DISPLAY_NAME, loginResponse.display_name);
      console.log('💾 Stored in localStorage:', {
        token: loginResponse.token,
        username: loginResponse.username,
        display_name: loginResponse.display_name
      });
      
      // Notify parent component about successful login
      onLogin({
        username: loginResponse.username,
        display_name: loginResponse.display_name,
        token: loginResponse.token
      });
      
    } catch (error) {
      console.error('Login failed:', error);
      // Show user-friendly error message
      alert(`Login failed: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <LoginForm 
        onLogin={handleLogin}
        isLoading={isLoading}
      />
    </div>
  );
};

const styles = {
  page: {
    width: '100%',
    height: '100vh'
  }
};

export default LoginPage;