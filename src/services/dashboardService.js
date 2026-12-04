
/**
 * dashboardService — indicadores dinámicos del panel admin.
 *
 * Actualmente utiliza los datos almacenados localmente.
 *
 * TODO API:
 * getDashboardData() → api.get('/admin/dashboard')
 *
 * La estructura del objeto debe mantenerse al conectar NestJS.
 */

import { getOrders, ESTADOS } from './orderService'
import { getAdminProducts, STOCK_MIN } from './adminProductService'
import { getPeriodRange, dayKey } from './reportService'

// Estados que se consideran ventas realizadas
const VENTA_ESTADOS = ['Pagado', 'Enviado', 'Entregado']

const TOP_LIMIT = 5

const round2 = (n) => Math.round(n * 100) / 100

const addDays = (d, n) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)

/**
 * Filtra los pedidos que pertenecen a un periodo.
 */
function filterByPeriod(orders, periodId) {
  const { desde, hasta } = getPeriodRange(periodId)
  const finExclusivo = addDays(hasta, 1)

  return orders.filter((order) => {
    const fecha = new Date(order.creado)

    return fecha >= desde && fecha < finExclusivo
  })
}

/**
 * Calcula las ventas totales.
 */
function calculateTotalSales(orders) {
  return round2(
    orders.reduce((total, order) => total + order.total, 0)
  )
}

/**
 * Calcula las ventas de los últimos 7 días.
 * Incluye los días en los que no hubo ventas.
 */
function calculateDailySales(orders) {
  const { desde, hasta } = getPeriodRange('7d')
  const ventasPorDia = []

  for (let fecha = desde; fecha <= hasta; fecha = addDays(fecha, 1)) {
    const clave = dayKey(fecha)

    const pedidosDelDia = orders.filter(
      (order) => dayKey(new Date(order.creado)) === clave
    )

    ventasPorDia.push({
      dia: fecha.toLocaleDateString('es-BO', {
        weekday: 'short',
        day: 'numeric',
      }),
      total: calculateTotalSales(pedidosDelDia),
    })
  }

  return ventasPorDia
}

/**
 * Agrupa los pedidos según su estado actual.
 */
function calculateOrdersByStatus(orders) {
  return ESTADOS.map((estado) => ({
    estado,
    cantidad: orders.filter(
      (order) => order.estado === estado
    ).length,
  }))
}

/**
 * Obtiene los 5 productos más vendidos.
 * Agrupa las cantidades de todas sus tallas.
 */
function calculateTopProducts(orders) {
  const cantidades = new Map()

  for (const order of orders) {
    for (const item of order.items) {
      const cantidadActual = cantidades.get(item.nombre) ?? 0

      cantidades.set(
        item.nombre,
        cantidadActual + item.cantidad
      )
    }
  }

  return Array.from(cantidades, ([nombre, vendidos]) => ({
    nombre,
    vendidos,
  }))
    .sort(
      (a, b) =>
        b.vendidos - a.vendidos ||
        a.nombre.localeCompare(b.nombre)
    )
    .slice(0, TOP_LIMIT)
}

/**
 * Obtiene las variantes de productos activos
 * que tienen stock igual o inferior al mínimo.
 */
function calculateLowStock(products) {
  return products
    .filter((product) => product.activo)
    .flatMap((product) =>
      product.variantes
        .filter((variant) => variant.stock <= STOCK_MIN)
        .map((variant) => ({
          id: `${product.id}-${variant.talla}`,
          producto: product.name,
          talla: variant.talla,
          stock: variant.stock,
        }))
    )
    .sort(
      (a, b) =>
        a.stock - b.stock ||
        a.producto.localeCompare(b.producto)
    )
}

/**
 * Obtiene todos los indicadores del Dashboard.
 */
export async function getDashboardData() {
  // Cargamos los pedidos y productos simultáneamente
  const [orders, products] = await Promise.all([
    getOrders(),
    getAdminProducts(),
  ])

  // Pedidos correspondientes al mes actual
  const pedidosDelMes = filterByPeriod(orders, 'mes')

  // Pedidos que cuentan como ventas realizadas
  const ventas = orders.filter((order) =>
    VENTA_ESTADOS.includes(order.estado)
  )

  // Ventas correspondientes al mes actual
  const ventasDelMes = filterByPeriod(ventas, 'mes')

  return {
    // Indicadores principales
    ventasMes: calculateTotalSales(ventasDelMes),

    pedidosMes: pedidosDelMes.length,

    pedidosPendientes: orders.filter(
      (order) => order.estado === 'Pendiente'
    ).length,

    // Gráficos
    ventasPorDia: calculateDailySales(ventas),

    pedidosPorEstado: calculateOrdersByStatus(orders),

    topProductos: calculateTopProducts(ventas),

    // Alertas de inventario
    stockBajo: calculateLowStock(products),
  }
}
