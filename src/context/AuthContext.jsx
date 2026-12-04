/**
 * AuthContext — Tienda Colmena
 *
 * Simula autenticación usando localStorage.
 * Cuando conectes tu API Node/Express, reemplaza las funciones
 * login() y register() con llamadas fetch a tu backend:
 *   POST /api/auth/login    → { token, user }
 *   POST /api/auth/register → { token, user }
 * y guarda el token JWT en localStorage en vez del objeto user.
 */

import { createContext, useContext, useState } from 'react'

// ⚠️ SOLO PARA DESARROLLO: las contraseñas se guardan en texto plano en localStorage.
// Antes de producción esto debe moverse al backend (hash con bcrypt/argon2 + JWT).
// Ver sección "Seguridad" del README.

const SEED_USERS = [
  { id: 1, name: 'Admin Colmena',    email: 'admin@colmena.com',    password: 'admin123',    role: 'admin' },
  { id: 2, name: 'Vendedor Colmena', email: 'vendedor@colmena.com', password: 'vendedor123', role: 'vendedor' },
]
const getUsers = () => {
  const users = JSON.parse(localStorage.getItem('colmena_users') || '[]')
  const missing = SEED_USERS.filter((s) => !users.some((u) => u.email === s.email))
  if (missing.length === 0) return users
  const merged = [...missing, ...users]
  localStorage.setItem('colmena_users', JSON.stringify(merged))
  return merged
}

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  // Persistimos la sesión en localStorage para que sobreviva al refresh
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('colmena_user')
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })

  /**
   * login(email, password)
   * @returns {{ success: boolean, error?: string }}
   *
   * TODO API: reemplazar por:
   *   const res = await fetch('/api/auth/login', { method:'POST', body: JSON.stringify({email,password}), headers:{'Content-Type':'application/json'} })
   *   const data = await res.json()
   *   if (!res.ok) return { success: false, error: data.message }
   *   localStorage.setItem('colmena_token', data.token)
   *   setUser(data.user)
   *   return { success: true }
   */
  const login = (email, password) => {
    try {
      const users = getUsers()
      const found = users.find((u) => u.email === email && u.password === password)
      if (!found) return { success: false, error: 'Email o contraseña incorrectos' }
      if (found.activo === false) {
        return { success: false, error: 'Tu cuenta está bloqueada. Contacta al administrador.' }
      }

      // No guardamos la contraseña en el estado activo
      const { password: _pw, ...safeUser } = found
      setUser(safeUser)
      localStorage.setItem('colmena_user', JSON.stringify(safeUser))
      return { success: true }
    } catch {
      return { success: false, error: 'Error al iniciar sesión. Intenta de nuevo.' }
    }
  }

  /**
   * register(name, email, password)
   * @returns {{ success: boolean, error?: string }}
   */
  const register = (name, email, password) => {
    try {
      const users = getUsers()
      if (users.find((u) => u.email === email)) {
        return { success: false, error: 'Ya existe una cuenta con ese email' }
      }

      const newUser = { id: Date.now(), name, email, password, role: 'cliente' }
      localStorage.setItem('colmena_users', JSON.stringify([...users, newUser]))

      const { password: _pw, ...safeUser } = newUser
      setUser(safeUser)
      localStorage.setItem('colmena_user', JSON.stringify(safeUser))
      return { success: true }
    } catch {
      return { success: false, error: 'Error al registrarse. Intenta de nuevo.' }
    }
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem('colmena_user')
    // TODO API: también borrar el token JWT: localStorage.removeItem('colmena_token')
  }

// Usuarios viejos guardados sin rol se tratan como clientes
const role = user?.role || 'cliente'

  return (
    <AuthContext.Provider
      value={{
        user, login, register, logout,
        isAuthenticated: !!user,
        role,
        isAdmin: role === 'admin',
        isStaff: role === 'admin' || role === 'vendedor',
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// Hook personalizado — usar siempre esto en lugar de useContext(AuthContext) directamente
export const useAuth = () => useContext(AuthContext)
