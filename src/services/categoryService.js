/**
 * categoryService — categorías del panel admin (datos simulados).
 * TODO API:
 *   getCategories()              → api.get('/admin/categorias')
 *   createCategory(nombre)       → api.post('/admin/categorias', { nombre })
 *   updateCategory(id, nombre)   → api.put(`/admin/categorias/${id}`, { nombre })
 *   setCategoryActive(id, on)    → api.patch(`/admin/categorias/${id}/activo`, { activo: on })
 * Las validaciones lanzan Error con el mensaje a mostrar.
 */
import { getAdminProducts, renameProductCategory } from './adminProductService'

const KEY = 'colmena_admin_categories'
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

const save = (list) => localStorage.setItem(KEY, JSON.stringify(list))

// La primera vez se crean a partir de las categorías que ya usan los productos
async function load() {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved) return JSON.parse(saved)
  } catch { /* JSON dañado: se regenera abajo */ }

  const products = await getAdminProducts()
  const nombres = [...new Set(products.map((p) => p.category))]
  const initial = nombres.map((nombre, i) => ({ id: i + 1, nombre, activo: true }))
  save(initial)
  return initial
}

// Valida el nombre; "ignoreId" permite conservar el mismo nombre al editar
function validateName(nombre, list, ignoreId = null) {
  const clean = nombre.trim()
  if (clean.length < 3) throw new Error('El nombre debe tener al menos 3 caracteres')
  const repetido = list.some(
    (c) => c.id !== ignoreId && c.nombre.toLowerCase() === clean.toLowerCase()
  )
  if (repetido) throw new Error('Ya existe una categoría con ese nombre')
  return clean
}

export async function getCategories() {
  await wait(150)
  return load()
}

export async function createCategory(nombre) {
  await wait(150)
  const list = await load()
  const clean = validateName(nombre, list)
  const nueva = { id: Date.now(), nombre: clean, activo: true }
  save([...list, nueva])
  return nueva
}

export async function updateCategory(id, nombre) {
  await wait(150)
  const list = await load()
  const current = list.find((c) => c.id === id)
  const clean = validateName(nombre, list, id)

  // En este mock los productos guardan el nombre, así que hay que propagarlo.
  // En PostgreSQL será una FK por id y esta línea no existirá.
  if (current.nombre !== clean) await renameProductCategory(current.nombre, clean)

  save(list.map((c) => (c.id === id ? { ...c, nombre: clean } : c)))
}

export async function setCategoryActive(id, activo) {
  await wait(150)
  const list = await load()
  const current = list.find((c) => c.id === id)

  if (!activo) {
    const products = await getAdminProducts()
    const activos = products.filter((p) => p.category === current.nombre && p.activo).length
    if (activos > 0) {
      throw new Error(
        `No puedes desactivar "${current.nombre}": tiene ${activos} producto${activos !== 1 ? 's' : ''} activo${activos !== 1 ? 's' : ''}`
      )
    }
  }
  save(list.map((c) => (c.id === id ? { ...c, activo } : c)))
}