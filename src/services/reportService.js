/**
 * reportService — datos de los reportes del panel admin.
 * Calcula todo a partir de pedidos y productos (datos simulados).
 * TODO API:
 *   getSalesReport(periodo)  → api.get(`/admin/reportes/ventas?periodo=${periodo}`)
 *   getInventoryReport()     → api.get('/admin/reportes/inventario')
 * En PostgreSQL esto serán consultas con SUM / COUNT / GROUP BY por día,
 * no cálculos en el navegador. La estructura de lo que se devuelve debe mantenerse.
 */
import { getOrders } from './orderService'
import { getAdminProducts, STOCK_MIN } from './adminProductService'

export const PERIODOS = [
  { id: 'hoy', label: 'Hoy' },
  { id: '7d',  label: 'Últimos 7 días' },
  { id: '30d', label: 'Últimos 30 días' },
  { id: 'mes', label: 'Este mes' },
]

// Estados que cuentan como venta realizada (pendiente y cancelado no)
const VENTA_ESTADOS = ['Pagado', 'Enviado', 'Entregado']

const round2 = (n) => Math.round(n * 100) / 100
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)

// Clave local AAAA-MM-DD. No se usa toISOString(): convierte a UTC y puede cambiar el día.
export const dayKey = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Rango [desde, hasta] (días completos, ambos incluidos) de un atajo de periodo */
export function getPeriodRange(periodId) {
  const today = startOfDay(new Date())
  switch (periodId) {
    case 'hoy': return { desde: today, hasta: today }
    case '7d':  return { desde: addDays(today, -6),  hasta: today }
    case '30d': return { desde: addDays(today, -29), hasta: today }
    case 'mes': return { desde: new Date(today.getFullYear(), today.getMonth(), 1), hasta: today }
    default:    throw new Error('Periodo no válido')
  }
}

/** Ventas del periodo: resumen, serie por día y detalle de pedidos */
export async function getSalesReport(periodId) {
  const { desde, hasta } = getPeriodRange(periodId)
  const finExclusivo = addDays(hasta, 1)
  const orders = await getOrders()

  const ventas = orders.filter((o) => {
    const fecha = new Date(o.creado)
    return VENTA_ESTADOS.includes(o.estado) && fecha >= desde && fecha < finExclusivo
  })

  // Un registro por día del periodo, aunque ese día no haya ventas
  const porDia = []
  for (let d = desde; d <= hasta; d = addDays(d, 1)) {
    porDia.push({
      clave: dayKey(d),
      dia: d.toLocaleDateString('es-BO', { day: 'numeric', month: 'short' }),
      pedidos: 0,
      total: 0,
    })
  }
  const indexByKey = Object.fromEntries(porDia.map((d, i) => [d.clave, i]))

  for (const o of ventas) {
    const dia = porDia[indexByKey[dayKey(new Date(o.creado))]]
    dia.pedidos += 1
    dia.total = round2(dia.total + o.total)
  }

  const filas = ventas.map((o) => ({
    id: o.id,
    fecha: o.creado,
    cliente: o.cliente.nombre,
    estado: o.estado,
    unidades: o.items.reduce((s, i) => s + i.cantidad, 0),
    total: o.total,
  }))

  const ingresos = round2(filas.reduce((s, f) => s + f.total, 0))
  const unidades = filas.reduce((s, f) => s + f.unidades, 0)

  return {
    periodo: { id: periodId, label: PERIODOS.find((p) => p.id === periodId).label, desde, hasta },
    resumen: {
      ingresos,
      pedidos: filas.length,
      unidades,
      ticketPromedio: filas.length ? round2(ingresos / filas.length) : 0,
    },
    porDia,
    filas,
  }
}

export const stockStatus = (stock) =>
  stock === 0 ? 'Sin stock' : stock <= STOCK_MIN ? 'Bajo' : 'Normal'

/** Inventario actual: una fila por talla de cada producto activo, con menos stock primero */
export async function getInventoryReport() {
  const products = (await getAdminProducts()).filter((p) => p.activo)

  const filas = products.flatMap((p) =>
    p.variantes.map((v) => ({
      producto: p.name,
      categoria: p.category,
      talla: v.talla,
      stock: v.stock,
      estado: stockStatus(v.stock),
    }))
  )
  filas.sort((a, b) => a.stock - b.stock || a.producto.localeCompare(b.producto))

  return {
    resumen: {
      productos: products.length,
      unidades: filas.reduce((s, f) => s + f.stock, 0),
      bajos: filas.filter((f) => f.estado === 'Bajo').length,
      sinStock: filas.filter((f) => f.estado === 'Sin stock').length,
    },
    filas,
  }
}