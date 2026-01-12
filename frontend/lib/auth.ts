import Cookies from 'js-cookie'
import api from './api'

export interface User {
  id: string
  email: string
  role: 'ADMIN' | 'CUSTOMER' | 'COURIER'
}

export interface AuthResponse {
  access_token: string
  user: User
}

export const authService = {
  async login(email: string, password: string): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>('/auth/login', {
      email,
      password,
    })
    Cookies.set('token', response.data.access_token, { expires: 7 })
    return response.data
  },

  async register(data: any): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>('/auth/register', data)
    Cookies.set('token', response.data.access_token, { expires: 7 })
    return response.data
  },

  logout() {
    Cookies.remove('token')
    window.location.href = '/auth/login'
  },

  getToken(): string | undefined {
    return Cookies.get('token')
  },

  isAuthenticated(): boolean {
    return !!Cookies.get('token')
  },
}
