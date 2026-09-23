import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';
import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import App from './App.jsx';
import './index.css';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;
const isGoogleConfigured = Boolean(
  GOOGLE_CLIENT_ID &&
  GOOGLE_CLIENT_ID.trim() !== '' &&
  !GOOGLE_CLIENT_ID.includes('your_google_client_id')
);

const AppContent = (
  <BrowserRouter>
    <App />
  </BrowserRouter>
);

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {isGoogleConfigured ? (
      <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
        {AppContent}
      </GoogleOAuthProvider>
    ) : (
      AppContent
    )}
  </React.StrictMode>
);
