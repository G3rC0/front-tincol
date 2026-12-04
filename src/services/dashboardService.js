/**
 * dashboardService — datos simulados del panel admin.
 * TODO API: reemplazar el cuerpo por  return api.get('/admin/dashboard')
 * La estructura del objeto debe mantenerse igual.
 */

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

export async function getDashboardData() {
  await wait(300) // simula la demora de la red

  return {
    // KPIs del mes
    ventasMes: 4820.5,
    pedidosMes: 63,
    pedidosPendientes: 9,

    // Ventas de los últimos 7 días (Bs.)
    ventasPorDia: [
      { dia: 'Lun', total: 520 },
      { dia: 'Mar', total: 340 },
      { dia: 'Mié', total: 780 },
      { dia: 'Jue', total: 610 },
      { dia: 'Vie', total: 1120 },
      { dia: 'Sáb', total: 940 },
      { dia: 'Dom', total: 510 },
    ],

    // Cantidad de pedidos por estado
    pedidosPorEstado: [
      { estado: 'Pendiente', cantidad: 9 },
      { estado: 'Pagado',    cantidad: 14 },
      { estado: 'Enviado',   cantidad: 11 },
      { estado: 'Entregado', cantidad: 26 },
      { estado: 'Cancelado', cantidad: 3 },
    ],

    // Productos más vendidos
    topProductos: [
      { nombre: 'Hoodie Drop Negro',        vendidos: 24 },
      { nombre: 'Camiseta Graphic White',   vendidos: 19 },
      { nombre: 'Jogger Urban Grey',        vendidos: 15 },
      { nombre: 'Cap Colmena Honey',        vendidos: 12 },
      { nombre: 'Cargo Pants Olive',        vendidos: 8 },
    ],

    // Variantes con stock por debajo del mínimo
    stockBajo: [
      { id: 1, producto: 'Hoodie Drop Negro',      talla: 'M',  stock: 2 },
      { id: 2, producto: 'Camiseta Graphic White', talla: 'S',  stock: 1 },
      { id: 3, producto: 'Jogger Urban Grey',      talla: 'XL', stock: 3 },
      { id: 4, producto: 'Cargo Pants Olive',      talla: 'L',  stock: 2 },
    ],
  }
}