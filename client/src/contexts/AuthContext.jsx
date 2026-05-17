import { createContext, useContext, useState, useCallback, useEffect } from 'react'
import axios from 'axios'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const s = localStorage.getItem('zy_user')
      return s ? JSON.parse(s) : null
    } catch { return null }
  })
  
  const [token, setToken] = useState(() => localStorage.getItem('zy_token'))

  const login = useCallback((userData, jwtToken) => {
    setUser(userData)
    setToken(jwtToken)
    localStorage.setItem('zy_user', JSON.stringify(userData))
    localStorage.setItem('zy_token', jwtToken)
  }, [])

  const logout = useCallback(() => {
    setUser(null)
    setToken(null)
    localStorage.removeItem('zy_user')
    localStorage.removeItem('zy_token')
  }, [])

  // Setup Axios Interceptors
  useEffect(() => {
    const reqInterceptor = axios.interceptors.request.use(config => {
      const storedToken = localStorage.getItem('zy_token')
      if (storedToken) {
        config.headers.Authorization = `Bearer ${storedToken}`
      }
      return config
    })

    const resInterceptor = axios.interceptors.response.use(
      response => response,
      error => {
        if (error.response && error.response.status === 401) {
           logout() // Auto logout on invalid token
        }
        return Promise.reject(error)
      }
    )
    
    return () => {
      axios.interceptors.request.eject(reqInterceptor)
      axios.interceptors.response.eject(resInterceptor)
    }
  }, [logout])


  return (
    <AuthContext.Provider value={{ user, token, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
