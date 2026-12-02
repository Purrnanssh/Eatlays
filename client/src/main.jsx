import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { AuthProvider } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import { MinuteManCartProvider } from './context/MinuteManCartContext'

import axios from 'axios'

// Configure Axios defaults globally
axios.defaults.baseURL = import.meta.env.VITE_API_URL || 'http://localhost:5000'
axios.defaults.timeout = 3500 // Fast 3.5s timeout guard so UI never hangs

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <CartProvider>
        <MinuteManCartProvider>
          <App />
        </MinuteManCartProvider>
      </CartProvider>
    </AuthProvider>
  </StrictMode>,
)
