/**
 * adminProductService — productos del panel admin (datos simulados).
 * TODO API:
 *   getAdminProducts()          → api.get('/admin/productos')
 *   getAdminProductById(id)     → api.get(`/admin/productos/${id}`)
 *   createProduct(data)         → api.post('/admin/productos', formData)
 *   updateProduct(id, data)     → api.put(`/admin/productos/${id}`, formData)
 *   setProductActive(id, on)    → api.patch(`/admin/productos/${id}/activo`, { activo: on })
 * Las validaciones lanzan Error con el mensaje a mostrar.
 */
import { products } from '../data/products'

const KEY = 'colmena_admin_products'
const DEFAULT_STOCK = 10
export const STOCK_MIN = 3   // por debajo o igual a esto, se marca como stock bajo

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

// Convierte el catálogo de la tienda al formato del admin
const seed = () =>
  products.map((p) => ({
    id: p.id,
    name: p.name,
    price: p.price,
    category: p.category,
    description: p.description,
    images: p.images,
    activo: true,
    variantes: p.sizes.map((talla) => ({ talla, stock: DEFAULT_STOCK })),
  }))

// Garantiza "images" (lista) e "image" (portada = primera imagen).
// También arregla los datos guardados con la versión anterior, que solo tenían "image".
const normalize = (p) => {
  const images = p.images ?? (p.image ? [p.image] : [])
  return { ...p, images, image: images[0] }
}

const save = (list) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch {
    throw new Error('No hay espacio en el navegador para más imágenes. Usa menos o más pequeñas.')
  }
}

const load = () => {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved) return JSON.parse(saved).map(normalize)
  } catch { /* JSON dañado: se regenera abajo */ }
  const initial = seed().map(normalize)
  save(initial)
  return initial
}

// Valida y devuelve los datos limpios; "ignoreId" permite conservar el nombre al editar
function validateProduct(data, list, ignoreId = null) {
  const name = data.name.trim()
  if (name.length < 3) throw new Error('El nombre debe tener al menos 3 caracteres')

  const repetido = list.some(
    (p) => p.id !== ignoreId && p.name.toLowerCase() === name.toLowerCase()
  )
  if (repetido) throw new Error('Ya existe un producto con ese nombre')

  if (!Number.isFinite(data.price) || data.price <= 0) {
    throw new Error('El precio debe ser un número mayor a 0')
  }
  if (!data.category) throw new Error('Selecciona una categoría')
  if (data.images.length === 0) throw new Error('Sube al menos una imagen')
  if (data.variantes.length === 0) throw new Error('Agrega al menos una talla con su stock')

  const tallas = new Set(data.variantes.map((v) => v.talla))
  if (tallas.size !== data.variantes.length) throw new Error('Hay tallas repetidas')

  for (const v of data.variantes) {
    if (!Number.isInteger(v.stock) || v.stock < 0) {
      throw new Error(`El stock de la talla ${v.talla} debe ser un número entero de 0 o más`)
    }
  }

  return {
    name,
    price: Math.round(data.price * 100) / 100,
    category: data.category,
    description: data.description.trim(),
    images: data.images,
    image: data.images[0],
    variantes: data.variantes,
  }
}

/** Lista todos los productos (activos e inactivos) */
export async function getAdminProducts() {
  await wait(200)
  return load()
}

/** Devuelve un producto por id, o null si no existe */
export async function getAdminProductById(id) {
  await wait(150)
  return load().find((p) => p.id === Number(id)) || null
}

/** Crea un producto (nace activo) */
export async function createProduct(data) {
  await wait(200)
  const list = load()
  const clean = validateProduct(data, list)
  const nuevo = { id: Date.now(), activo: true, ...clean }
  save([nuevo, ...list])        // al inicio, para verlo de inmediato
  return nuevo
}

/** Edita un producto (no cambia su estado activo) */
export async function updateProduct(id, data) {
  await wait(200)
  const list = load()
  const clean = validateProduct(data, list, id)
  save(list.map((p) => (p.id === id ? { ...p, ...clean } : p)))
}

/** Activa o desactiva un producto (borrado lógico) y devuelve el producto actualizado */
export async function setProductActive(id, activo) {
  await wait(150)
  const list = load().map((p) => (p.id === id ? { ...p, activo } : p))
  save(list)
  return list.find((p) => p.id === id)
}

/** Cambia el nombre de categoría en todos los productos que la usan */
export async function renameProductCategory(oldName, newName) {
  const list = load().map((p) =>
    p.category === oldName ? { ...p, category: newName } : p
  )
  save(list)
}