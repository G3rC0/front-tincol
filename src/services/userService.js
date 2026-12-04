/**
 * userService — usuarios del panel admin (datos simulados).
 * Lee la misma lista que usa AuthContext (colmena_users).
 * TODO API:
 *   getUsers()                       → api.get('/admin/usuarios')
 *   changeUserRole(id, rol)          → api.patch(`/admin/usuarios/${id}/rol`, { rol })
 *   setUserActive(id, activo)        → api.patch(`/admin/usuarios/${id}/activo`, { activo })
 * En el backend, "quién hace el cambio" sale del JWT, no se envía desde el front.
 * Las validaciones lanzan Error con el mensaje a mostrar.
 */

const KEY = 'colmena_users'
export const ROLES = ['admin', 'vendedor', 'cliente']

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

const read = () => {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] }
}
const write = (list) => localStorage.setItem(KEY, JSON.stringify(list))

// Normaliza (usuarios viejos sin rol/activo) y quita la contraseña
const toPublic = ({ password: _pw, ...u }) => ({
  ...u,
  role: u.role || 'cliente',
  activo: u.activo !== false,
})

// ¿Queda otro admin activo además de este usuario?
const hasOtherActiveAdmin = (list, id) =>
  list.some((u) => u.id !== id && (u.role || 'cliente') === 'admin' && u.activo !== false)

/** Lista todos los usuarios (sin contraseña) */
export async function getUsers() {
  await wait(200)
  return read().map(toPublic)
}

/** Cambia el rol de un usuario. "actorId" es quien hace el cambio. */
export async function changeUserRole(id, role, actorId) {
  await wait(150)
  if (!ROLES.includes(role)) throw new Error('Rol no válido')

  const list = read()
  const target = list.find((u) => u.id === id)
  if (!target) throw new Error('El usuario no existe')

  if (id === actorId) throw new Error('No puedes cambiar tu propio rol')

  const wasAdmin = (target.role || 'cliente') === 'admin'
  if (wasAdmin && role !== 'admin' && !hasOtherActiveAdmin(list, id)) {
    throw new Error('Debe quedar al menos un administrador activo')
  }

  const updated = { ...target, role }
  write(list.map((u) => (u.id === id ? updated : u)))
  return toPublic(updated)
}

/** Bloquea (activo = false) o desbloquea a un usuario */
export async function setUserActive(id, activo, actorId) {
  await wait(150)
  const list = read()
  const target = list.find((u) => u.id === id)
  if (!target) throw new Error('El usuario no existe')

  if (id === actorId) throw new Error('No puedes bloquearte a ti mismo')

  const isAdmin = (target.role || 'cliente') === 'admin'
  if (!activo && isAdmin && !hasOtherActiveAdmin(list, id)) {
    throw new Error('Debe quedar al menos un administrador activo')
  }

  const updated = { ...target, activo }
  write(list.map((u) => (u.id === id ? updated : u)))
  return toPublic(updated)
}