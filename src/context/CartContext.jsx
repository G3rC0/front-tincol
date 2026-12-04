
/**
 * CartContext — Tincol
 *
 * Carrito persistente en localStorage.
 * Validación de cantidades según el stock disponible.
 * Cada artículo es único por producto + talla.
 */

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
} from 'react'

import { getStockBySize } from '../utils/stock'
import {
  getProductById,
  getProducts,
} from '../services/productService'

const CartContext = createContext(null)

export function CartProvider({ children }) {

  // ── Estado inicial ─────────────────────

  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem('colmena_cart')

      const parsed = saved ? JSON.parse(saved) : []

      return Array.isArray(parsed) ? parsed : []

    } catch {
      return []
    }
  })

  const itemsRef = useRef(items)

  // ── Persistencia ────────────────────────

  useEffect(() => {
    localStorage.setItem(
      'colmena_cart',
      JSON.stringify(items)
    )
  }, [items])

  /**
   * Actualiza el carrito y mantiene una referencia
   * inmediata de su contenido.
   */
  const commitItems = useCallback((nextItems) => {
    itemsRef.current = nextItems
    setItems(nextItems)
  }, [])

  /**
   * Busca un artículo por producto y talla.
   */
  const findItem = (productId, size) =>
    itemsRef.current.find(
      (item) =>
        item.id === productId &&
        item.size === size
    )

  /**
   * Consulta la disponibilidad actual.
   */
  const checkAvailability = async (productId, size) => {
    const product = await getProductById(productId)

    if (!product || product.activo === false) {
      return {
        ok: false,
        message: 'Este producto ya no está disponible',
      }
    }

    const stock = getStockBySize(product, size)

    if (stock <= 0) {
      return {
        ok: false,
        message: `La talla ${size} está agotada`,
      }
    }

    return {
      ok: true,
      product,
      stock,
    }
  }

  // ── Añadir artículo ────────────────────

  const addItem = async (product, size, quantity = 1) => {
    if (!Number.isInteger(quantity) || quantity <= 0) {
      return {
        ok: false,
        message: 'La cantidad debe ser un entero positivo',
      }
    }

    try {
      const availability = await checkAvailability(
        product.id,
        size
      )

      if (!availability.ok) {
        return availability
      }

      const { stock } = availability

      const existing = findItem(product.id, size)

      const currentQuantity = existing?.quantity ?? 0
      const nextQuantity = currentQuantity + quantity

      if (nextQuantity > stock) {
        return {
          ok: false,
          message: `Solo hay ${stock} unidades disponibles de la talla ${size}. Tienes ${currentQuantity} en el carrito.`,
        }
      }

      if (existing) {
        commitItems(
          itemsRef.current.map((item) =>
            item.id === product.id &&
            item.size === size
              ? {
                  ...item,
                  quantity: nextQuantity,
                  stock,
                }
              : item
          )
        )

      } else {
        const currentProduct = availability.product

        commitItems([
          ...itemsRef.current,
          {
            id: currentProduct.id,
            name: currentProduct.name,
            price: currentProduct.price,
            image: currentProduct.images?.[0],
            size,
            quantity,
            stock,
          },
        ])
      }

      return {
        ok: true,
        message: 'Producto añadido al carrito',
      }

    } catch (error) {
      console.error(error)

      return {
        ok: false,
        message: 'No se pudo comprobar el stock disponible',
      }
    }
  }

  // ── Eliminar artículo ──────────────────

  const removeItem = (productId, size) => {
    commitItems(
      itemsRef.current.filter(
        (item) =>
          !(
            item.id === productId &&
            item.size === size
          )
      )
    )
  }

  // ── Actualizar cantidad ─────────────────

  const updateQuantity = async (
    productId,
    size,
    quantity
  ) => {

    if (!Number.isInteger(quantity) || quantity < 0) {
      return {
        ok: false,
        message: 'La cantidad ingresada no es válida',
      }
    }

    const existing = findItem(productId, size)

    if (!existing) {
      return {
        ok: false,
        message: 'El artículo no existe en el carrito',
      }
    }

    // Cantidad cero: eliminar el artículo.
    if (quantity === 0) {
      removeItem(productId, size)

      return {
        ok: true,
      }
    }

    // Siempre permitimos reducir la cantidad.
    if (quantity <= existing.quantity) {
      commitItems(
        itemsRef.current.map((item) =>
          item.id === productId &&
          item.size === size
            ? { ...item, quantity }
            : item
        )
      )

      return {
        ok: true,
      }
    }

    // Para aumentar, consultar el stock actual.
    try {
      const availability = await checkAvailability(
        productId,
        size
      )

      if (!availability.ok) {
        return availability
      }

      const { stock } = availability

      if (quantity > stock) {
        return {
          ok: false,
          message: `Solo hay ${stock} unidades disponibles de la talla ${size}`,
        }
      }

      // Comprobar que el artículo no haya cambiado
      // mientras se consultaba el inventario.
      if (findItem(productId, size) !== existing) {
        return {
          ok: false,
          message: 'El carrito ha cambiado. Inténtalo nuevamente.',
        }
      }

      commitItems(
        itemsRef.current.map((item) =>
          item.id === productId &&
          item.size === size
            ? { ...item, quantity, stock }
            : item
        )
      )

      return {
        ok: true,
      }

    } catch (error) {
      console.error(error)

      return {
        ok: false,
        message: 'No se pudo comprobar el inventario',
      }
    }
  }


  /**
   * Sincroniza el carrito con el catálogo actual.
   *
   * Actualiza:
   * - Precios.
   * - Nombres.
   * - Imágenes.
   * - Existencias.
   * - Cantidades disponibles.
   *
   * Retira productos y tallas no disponibles.
   */
  const syncCart = useCallback(async () => {
    try {
      // Evitar consultas innecesarias
      if (itemsRef.current.length === 0) {
        return {
          ok: true,
          changes: [],
        }
      }

      // 1. Obtener el catálogo actualizado
      const products = await getProducts()

      // 2. Crear un índice de búsqueda por ID
      const productsById = new Map(
        products.map((product) => [
          String(product.id),
          product,
        ])
      )

      const updatedItems = []
      const changes = []

      // Consultar el estado más reciente del carrito
      const currentItems = itemsRef.current

      // 3. Revisar cada artículo
      for (const item of currentItems) {
        const product = productsById.get(
          String(item.id)
        )

        const label = `${item.name} — Talla ${item.size}`

        // Producto eliminado o desactivado
        if (!product || product.activo === false) {
          changes.push({
            type: 'removed',
            message: `${label}: ya no está disponible y fue retirado del carrito.`,
          })

          continue
        }

        // 4. Consultar existencias de la talla
        const stock = getStockBySize(
          product,
          item.size
        )

        // Talla completamente agotada
        if (stock <= 0) {
          changes.push({
            type: 'removed',
            message: `${label}: se agotó y fue retirado del carrito.`,
          })

          continue
        }

        // 5. Comprobar la cantidad disponible
        const quantity = Math.min(
          item.quantity,
          stock
        )

        if (quantity !== item.quantity) {
          changes.push({
            type: 'quantity',
            message: `${label}: la cantidad se ajustó de ${item.quantity} a ${quantity} unidades por disponibilidad.`,
          })
        }

        // 6. Comprobar cambios de precio
        const price = Number(product.price)

        if (!Number.isFinite(price) || price < 0) {
          throw new Error(
            `Precio inválido del producto ${product.id}`
          )
        }

        if (price !== Number(item.price)) {
          changes.push({
            type: 'price',
            message: `${label}: el precio cambió de Bs. ${Number(item.price).toFixed(2)} a Bs. ${price.toFixed(2)}.`,
          })
        }

        // 7. Actualizar datos del artículo
        updatedItems.push({
          ...item,
          name: product.name,
          price,
          image: product.images?.[0] ?? '',
          quantity,
          stock,
        })
      }

      // 8. Guardar el carrito actualizado
      commitItems(updatedItems)

      return {
        ok: true,
        changes,
      }

    } catch (error) {
      console.error(
        'Error al sincronizar el carrito:',
        error
      )

      return {
        ok: false,
        changes: [],
        message:
          'No se pudo actualizar el carrito. Inténtalo nuevamente.',
      }
    }
  }, [commitItems])


  // ── Vaciar carrito ─────────────────────

  const clearCart = () => commitItems([])

  // ── Valores derivados ──────────────────

  const itemCount = items.reduce(
    (sum, item) => sum + item.quantity,
    0
  )

  const subtotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  )

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        syncCart,
        itemCount,
        subtotal,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export const useCart = () => useContext(CartContext)
