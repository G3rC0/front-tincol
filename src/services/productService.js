
/**
 * productService — catálogo público de Tincol.
 *
 * Modo mock:
 * Consulta los productos administrados localmente.
 *
 * Modo API:
 * Consulta el futuro backend NestJS.
 */

import { api } from '../utils/api'
import { products as mockProducts } from '../data/products'
import { getAdminProducts } from './adminProductService'
import { getCategories } from './categoryService'

const USE_MOCK =
  import.meta.env.VITE_USE_MOCK !== 'false'

// Información visual de los productos originales.
// No se utiliza como fuente de precios ni de stock.
const originalProducts = new Map(
  mockProducts.map((product) => [
    product.id,
    product,
  ])
)

/**
 * Adapta un producto administrativo al formato
 * que esperan los componentes de la tienda pública.
 */
function toPublicProduct(product) {
  const original = originalProducts.get(product.id)

  const variantes = product.variantes ?? []

  const images = product.images ??
    (product.image ? [product.image] : [])

  // Solo las tallas con existencias pueden comprarse.
  const sizes = variantes
    .filter((variant) => variant.stock > 0)
    .map((variant) => variant.talla)

  return {
    ...product,

    price: Number(product.price),

    images,
    variantes,
    sizes,

    totalStock: variantes.reduce(
      (total, variant) =>
        total + variant.stock,
      0
    ),

    // Conservar la información visual original.
    featured:
      product.featured ??
      original?.featured ??
      false,

    badge:
      product.badge ??
      original?.badge ??
      null,

    badgeColor:
      product.badgeColor ??
      original?.badgeColor ??
      null,

    highlight:
      product.highlight ??
      original?.highlight ??
      '',
  }
}

/**
 * Obtiene únicamente los productos disponibles
 * para su visualización en el catálogo público.
 */
async function getPublicProducts() {
  const products = await getAdminProducts()
  const categories = await getCategories()

  const activeCategories = new Set(
    categories
      .filter((category) => category.activo)
      .map((category) => category.nombre)
  )

  return products
    .filter(
      (product) =>
        product.activo &&
        activeCategories.has(product.category)
    )
    .map(toPublicProduct)
}

/**
 * Adapta las respuestas de la futura API.
 *
 * Se conserva provisionalmente el contrato original.
 * Lo ajustaremos cuando diseñemos el backend.
 */
function normalizeProduct(product) {
  return {
    ...product,
    price: Number(product.price),
    sizes: product.sizes ?? [],
    images: product.images ?? [],
  }
}

/** GET /productos */
export async function getProducts() {
  if (USE_MOCK) {
    return getPublicProducts()
  }

  const data = await api.get('/productos')

  return data.map(normalizeProduct)
}

/** GET /productos/:id */
export async function getProductById(id) {
  if (USE_MOCK) {
    const products = await getPublicProducts()

    return products.find(
      (product) => product.id === Number(id)
    ) ?? null
  }

  const data = await api.get(`/productos/${id}`)

  return data ? normalizeProduct(data) : null
}

/** GET /productos?featured=true */
export async function getFeaturedProducts() {
  if (USE_MOCK) {
    const products = await getPublicProducts()

    return products.filter(
      (product) => product.featured
    )
  }

  const data = await api.get(
    '/productos?featured=true'
  )

  return data.map(normalizeProduct)
}
