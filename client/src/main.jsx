import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { AuthProvider } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import { MinuteManCartProvider } from './context/MinuteManCartContext'

import axios from 'axios'

// Configure Axios defaults globally (same-origin relative /api in production, localhost:5000 in dev)
const configuredApiUrl = import.meta.env.VITE_API_URL?.trim()

axios.defaults.baseURL = configuredApiUrl
  ? configuredApiUrl.replace(/\/+$/, '')
  : import.meta.env.DEV
    ? 'http://localhost:5000'
    : ''

axios.defaults.timeout = 60000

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
