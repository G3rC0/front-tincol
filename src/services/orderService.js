/**
 * orderService — pedidos del panel admin (datos simulados).
 * TODO API:
 *   getOrders()                       → api.get('/admin/pedidos')
 *   getOrderById(id)                  → api.get(`/admin/pedidos/${id}`)
 *   changeOrderStatus(id, estado)     → api.patch(`/admin/pedidos/${id}/estado`, { estado })
 * En el backend, "quién lo hizo" sale del JWT, no se envía desde el front.
 * Las validaciones lanzan Error con el mensaje a mostrar.
 */

const KEY = 'colmena_admin_orders'
const FREE_SHIPPING_FROM = 150   // mismo criterio que el carrito
const SHIPPING_COST = 15

export const ESTADOS = ['Pendiente', 'Pagado', 'Enviado', 'Entregado', 'Cancelado']

// Desde cada estado, a cuáles se puede pasar
export const TRANSICIONES = {
  Pendiente: ['Pagado', 'Cancelado'],
  Pagado:    ['Enviado', 'Cancelado'],
  Enviado:   ['Entregado'],
  Entregado: [],
  Cancelado: [],
}
export const nextStates = (estado) => TRANSICIONES[estado] ?? []

/**
 * Devuelve las transiciones permitidas
 * según el estado del pedido y el rol del usuario.
 */
export function allowedNextStates(estado, role) {
  const siguientes = nextStates(estado)

  // El administrador puede realizar todas
  // las transiciones válidas.
  if (role === 'admin') {
    return siguientes
  }

  // El vendedor puede gestionar pedidos,
  // pero no cancelarlos.
  if (role === 'vendedor') {
    return siguientes.filter(
      (e) => e !== 'Cancelado'
    )
  }
  // Cualquier otro rol carece de permisos.
  return []
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

/* ── Datos de ejemplo ── */
const daysAgo = (n) => {
  const d = new Date()
  d.setDate(d.getDate() - n)
  d.setHours(11, 0, 0, 0)
  return d.toISOString()
}
const hoursAfter = (iso, h) => new Date(new Date(iso).getTime() + h * 3600 * 1000).toISOString()

// Camino que recorrió cada pedido hasta su estado actual
const PATH = {
  Pendiente: ['Pendiente'],
  Pagado:    ['Pendiente', 'Pagado'],
  Enviado:   ['Pendiente', 'Pagado', 'Enviado'],
  Entregado: ['Pendiente', 'Pagado', 'Enviado', 'Entregado'],
  Cancelado: ['Pendiente', 'Cancelado'],
}

const item = (nombre, talla, cantidad, precio) => ({ nombre, talla, cantidad, precio })

const mk = ({ id, cliente, metodoPago, estado, dias, items }) => {
  const creado = daysAgo(dias)
  const subtotal = items.reduce((s, i) => s + i.precio * i.cantidad, 0)
  const envio = subtotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING_COST
  return {
    id, cliente, metodoPago, estado, creado, items,
    subtotal, envio, total: subtotal + envio,
    historial: PATH[estado].map((e, i) => ({
      estado: e,
      fecha: hoursAfter(creado, i * 6),
      por: i === 0 ? cliente.nombre : 'Sistema (dato de ejemplo)',
    })),
  }
}

const seed = () => [
  mk({ id: 1008, estado: 'Pendiente', dias: 0, metodoPago: 'QR',
    cliente: { nombre: 'Pablo Torrez', email: 'pablo@example.com', telefono: '70000008', ciudad: 'Oruro', direccion: 'Calle Bolívar 120' },
    items: [item('Cap Colmena Honey', 'Único', 1, 35), item('Bucket Hat Black', 'Único', 1, 40)] }),
  mk({ id: 1007, estado: 'Pendiente', dias: 1, metodoPago: 'Transferencia',
    cliente: { nombre: 'Daniela Vargas', email: 'daniela@example.com', telefono: '70000007', ciudad: 'Sucre', direccion: 'Av. Hernando Siles 455' },
    items: [item('Hoodie Zip Coral', 'M', 1, 99)] }),
  mk({ id: 1006, estado: 'Pagado', dias: 2, metodoPago: 'QR',
    cliente: { nombre: 'Marco Choque', email: 'marco@example.com', telefono: '70000006', ciudad: 'El Alto', direccion: 'Zona 16 de Julio, calle 3' },
    items: [item('Cargo Pants Olive', 'L', 1, 120), item('Camiseta Graphic White', 'M', 2, 45)] }),
  mk({ id: 1005, estado: 'Pagado', dias: 3, metodoPago: 'Transferencia',
    cliente: { nombre: 'Lucía Condori', email: 'lucia@example.com', telefono: '70000005', ciudad: 'La Paz', direccion: 'Sopocachi, calle Belisario Salinas 88' },
    items: [item('Crewneck Purple', 'S', 1, 85)] }),
  mk({ id: 1004, estado: 'Enviado', dias: 4, metodoPago: 'QR',
    cliente: { nombre: 'Andrés Flores', email: 'andres@example.com', telefono: '70000004', ciudad: 'Santa Cruz', direccion: 'Equipetrol, calle 7 Este' },
    items: [item('Hoodie Drop Negro', 'L', 1, 89.9), item('Jogger Urban Grey', 'L', 1, 79.9)] }),
  mk({ id: 1003, estado: 'Entregado', dias: 6, metodoPago: 'Efectivo contra entrega',
    cliente: { nombre: 'Valeria Quispe', email: 'valeria@example.com', telefono: '70000003', ciudad: 'Cochabamba', direccion: 'Av. Heroínas 230' },
    items: [item('Camiseta Oversized Beige', 'M', 2, 55), item('Mini Tote Bag Miel', 'Único', 1, 55)] }),
  mk({ id: 1002, estado: 'Cancelado', dias: 7, metodoPago: 'QR',
    cliente: { nombre: 'Diego Mamani', email: 'diego@example.com', telefono: '70000002', ciudad: 'El Alto', direccion: 'Ciudad Satélite, calle 5' },
    items: [item('Shorts Street Camo', 'M', 1, 65)] }),
  mk({ id: 1001, estado: 'Entregado', dias: 8, metodoPago: 'Transferencia',
    cliente: { nombre: 'Camila Rojas', email: 'camila@example.com', telefono: '70000001', ciudad: 'La Paz', direccion: 'Calacoto, calle 12 #340' },
    items: [item('Hoodie Drop Negro', 'M', 1, 89.9), item('Camiseta Striped Navy', 'S', 1, 49.9)] }),
]

const save = (list) => localStorage.setItem(KEY, JSON.stringify(list))

const load = () => {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved) return JSON.parse(saved)
  } catch { /* JSON dañado: se regenera abajo */ }
  const initial = seed()
  save(initial)
  return initial
}

/** Lista todos los pedidos, el más reciente primero */
export async function getOrders() {
  await wait(200)
  return [...load()].sort((a, b) => new Date(b.creado) - new Date(a.creado))
}

/** Devuelve un pedido por id, o null si no existe */
export async function getOrderById(id) {
  await wait(150)
  return load().find((o) => o.id === Number(id)) || null
}

/**
 * Cambia el estado respetando las transiciones permitidas.
 * "usuario" es solo para el historial; en el backend sale del token.
 */

/**
 * Cambia el estado de un pedido validando:
 *
 * 1. Rol del usuario.
 * 2. Existencia del pedido.
 * 3. Transiciones válidas.
 * 4. Permisos sobre la transición.
 *
 * TODO API: obtener el usuario y su rol
 * desde el JWT validado por NestJS.
 */
export async function changeOrderStatus(id, nuevoEstado, usuario) {
  await wait(150)
  // 1. Validar que sea personal autorizado
  const role = usuario?.role
  if (role !== 'admin' && role !== 'vendedor') {
    throw new Error(
      'No tienes permisos para gestionar pedidos'
    )
  }
  // 2. Buscar el pedido
  const list = load()
  const order = list.find(
    (o) => o.id === Number(id)
  )
  if (!order) {
    throw new Error('El pedido no existe')
  }
  // 3. Validar la transición de estado
  if (!nextStates(order.estado).includes(nuevoEstado)) {
    throw new Error(
      `No se puede pasar de "${order.estado}" a "${nuevoEstado}"`
    )
  }
  // 4. Validar los permisos del usuario
  const permitidos = allowedNextStates(
    order.estado,
    role
  )
  if (!permitidos.includes(nuevoEstado)) {
    throw new Error(
      nuevoEstado === 'Cancelado'
        ? 'Solo el administrador puede cancelar pedidos'
        : 'No tienes permisos para realizar esta acción'
    )
  }
  // 5. Actualizar el pedido y su historial
  const updated = {
    ...order,
    estado: nuevoEstado,
    historial: [
      ...order.historial,
      {
        estado: nuevoEstado,
        fecha: new Date().toISOString(),
        por: `${usuario.name} (${role})`,
      },
    ],
  }
  // 6. Guardar los cambios
  save(
    list.map((o) =>
      o.id === order.id ? updated : o
    )
  )
  return updated
}
