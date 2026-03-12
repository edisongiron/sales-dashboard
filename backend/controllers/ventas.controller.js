'use strict';

const prisma = require('../db');


const getAll = async (req, res) => {
  try {
    const ventas = await prisma.ventas.findMany({
      include: {
        estado_venta: { 
          select: { estado: true } 
        },
        usuarios: {
          select: { 
            id: true,
            username: true 
          }
        },
        detalleventa: {
          select: {
            id: true,
            venta_id: true,
            variante_producto_id: true,
            cantidad: true,
            precio_unitario: true,
            subtotal: true
          },
          orderBy: {
            id: 'asc'
          }
        },
        _count: {
          select: { detalleventa: true }
        }
      },
      orderBy: { 
        fecha: 'desc'
      }
    });
    
    res.json(ventas);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error al obtener las ventas.' });
  }
};

const getSalesByUserId = async (req, res) => {
  try {
    const { userId } = req.params;
    
    const ventas = await prisma.ventas.findMany({
      where: { vendedor_id: parseInt(userId) },
      include: {
        estado_venta: { 
          select: { estado: true } 
        },
        usuarios: {
          select: { 
            id: true,
            username: true 
          }
        },
        _count: {
          select: { detalleventa: true }
        }
      },
      orderBy: { 
        fecha: 'desc'
      }
    });

    return res.json(ventas);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error al obtener las ventas del usuario.' });
  }
}

const getByFilters = async (req, res) => {
  try {
    const {
      fecha_inicio,
      fecha_fin,
      estado,
      monto_total_min,
      monto_total_max,
      monto_adelantado_min,
      monto_adelantado_max,
      ganancia_min,
      ganancia_max,
      nombre_agencia,
      dni_cliente
    } = req.query;

    const filtros = {};

    // Fecha
    if (fecha_inicio && fecha_fin) {
      filtros.fecha = { gte: new Date(fecha_inicio), lte: new Date(fecha_fin) };
    } else if (fecha_inicio) {
      filtros.fecha = { gte: new Date(fecha_inicio) };
    } else if (fecha_fin) {
      filtros.fecha = { lte: new Date(fecha_fin) };
    }

    // Estado
    if (estado) {
      const estadoObj = await prisma.estado_venta.findFirst({
        where: { estado: estado }
      });
      if (estadoObj) filtros.estado = estadoObj.id;
      else return res.status(400).json({ message: 'Estado no válido.' });
    }

    // Monto total
    if (monto_total_min || monto_total_max) {
      filtros.monto_total = {};
      if (monto_total_min) filtros.monto_total.gte = parseFloat(monto_total_min);
      if (monto_total_max) filtros.monto_total.lte = parseFloat(monto_total_max);
    }

    // Monto adelantado
    if (monto_adelantado_min || monto_adelantado_max) {
      filtros.monto_adelantado = {};
      if (monto_adelantado_min) filtros.monto_adelantado.gte = parseFloat(monto_adelantado_min);
      if (monto_adelantado_max) filtros.monto_adelantado.lte = parseFloat(monto_adelantado_max);
    }

    // Ganancia
    if (ganancia_min || ganancia_max) {
      filtros.ganancia = {};
      if (ganancia_min) filtros.ganancia.gte = parseFloat(ganancia_min);
      if (ganancia_max) filtros.ganancia.lte = parseFloat(ganancia_max);
    }

    // Agencia
    if (nombre_agencia) filtros.nombre_agencia = { contains: nombre_agencia, mode: 'insensitive' };

    // Cliente
    if (dni_cliente) filtros.dni_cliente = { contains: dni_cliente };

    const ventas = await prisma.ventas.findMany({
      where: filtros,
      include: {
        estado_venta: { select: { estado: true } },
        usuarios: {
          select: { 
            id: true,
            username: true
          }
        },
        variantesproducto: {
          select: {
            id: true,
            precio: true,
            producto: { select: { titulo: true } }
          }
        }
      }
    });

    // Agregar saldo_pendiente calculado
    const ventasConSaldo = ventas.map(v => ({
      ...v,
      saldo_pendiente: v.monto_total - v.monto_adelantado
    }));

    res.json(ventasConSaldo);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error al filtrar las ventas.' });
  }
}


const deleteVenta = async (req, res) => {
  try {
    const { id } = req.params;

    const venta = await prisma.ventas.findUnique({ where: { id: parseInt(id) } });
    if (!venta) return res.status(404).json({ message: 'Venta no encontrada.' });

    await prisma.ventas.delete({ where: { id: parseInt(id) } });

    res.json({ message: 'Venta eliminada correctamente.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error al eliminar la venta.' });
  }
};

const getSaleStatuses = async (req, res) => {
  try {
    const estados = await prisma.estado_venta.findMany();
    res.json(estados);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error al obtener los estados de venta.' });
  }
}


const getVentaDetalle = async (req, res) => {
  try {
    const { id } = req.params;

    const venta = await prisma.ventas.findUnique({
      where: { id: parseInt(id) },
      include: {
        estado_venta: { select: { estado: true } },
        usuarios: {
          select: { 
            id: true,
            username: true 
          }
        },
        detalleventa: {
          include: {
            variantesproducto: {
              include: {
                productos: { select: { titulo: true } },
                tallas: { select: { nombre: true } },
                colores: { select: { nombre: true, hex: true } }
              }
            }
          }
        }
      }
    });

    if (!venta) {
      return res.status(404).json({ message: 'Venta no encontrada.' });
    }

    res.json(venta);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error al obtener el detalle de la venta.' });
  }
};


const createVenta = async (req, res) => {
  try {
    const {
      productos, // [{ variante_producto_id, cantidad, precio_unitario }]
      monto_total, // ingreso manual
      monto_adelantado = 0, // ingreso manual
      fecha,
      dni_cliente,
      nombre_cliente,
      numero_cliente,
      nombre_agencia,
      estado,
      vendedor_id,
      Identificador
    } = req.body;

    if (!productos || !Array.isArray(productos) || productos.length === 0) {
      return res.status(400).json({ message: 'Debe incluir al menos un producto.' });
    }

    if (!monto_total || parseFloat(monto_total) <= 0) {
      return res.status(400).json({ message: 'Monto total inválido.' });
    }

    const detallesProductos = [];
    let costoTotal = 0;

    for (const prod of productos) {
      const { variante_producto_id, cantidad, precio_unitario } = prod;

      if (!variante_producto_id || !cantidad || !precio_unitario) {
        return res.status(400).json({ 
          message: 'Cada producto debe tener variante_producto_id, cantidad y precio_unitario.' 
        });
      }

      const qty = parseInt(cantidad);
      const precio = parseFloat(precio_unitario);

      if (qty <= 0 || precio <= 0) {
        return res.status(400).json({ message: 'Cantidad y precio deben ser mayores a 0.' });
      }

      const variante = await prisma.variantesproducto.findUnique({
        where: { id: parseInt(variante_producto_id) },
        include: { productos: true }
      });

      if (!variante) {
        return res.status(404).json({ 
          message: `Variante con id ${variante_producto_id} no encontrada.` 
        });
      }

      const subtotal = Number((precio * qty).toFixed(2));
      const precioBase = parseFloat(variante.productos.precio_base || 0);
      const costo = Number((precioBase * qty).toFixed(2));

      detallesProductos.push({
        variante_producto_id: parseInt(variante_producto_id),
        cantidad: qty,
        precio_unitario: precio,
        subtotal: subtotal
      });

      costoTotal += costo;
    }

    const montoTotalFinal = parseFloat(monto_total);
    const adelantado = parseFloat(monto_adelantado) || 0;
    const saldoPendiente = Number((montoTotalFinal - adelantado).toFixed(2));
    const ganancia = Number((montoTotalFinal - costoTotal).toFixed(2));

    let estadoId = null;
    if (estado) {
      const estadoObj = await prisma.estado_venta.findFirst({ 
        where: { estado: estado } 
      });
      if (!estadoObj) {
        return res.status(400).json({ message: 'Estado no válido.' });
      }
      estadoId = estadoObj.id;
    } 

    const resultado = await prisma.$transaction(async (tx) => {
      const ventaCreada = await tx.ventas.create({
        data: {
          fecha: fecha ? new Date(fecha) : new Date(),
          dni_cliente: dni_cliente || null,
          nombre_cliente: nombre_cliente || null,
          numero_cliente: numero_cliente || null,
          nombre_agencia: nombre_agencia || null,
          estado: estadoId,
          monto_total: montoTotalFinal,
          monto_adelantado: adelantado,
          saldo_pendiente: saldoPendiente,
          ganancia: ganancia,
          vendedor_id: +vendedor_id || 0,
          Identificador: Identificador || null
        }
      });

      for (const detalle of detallesProductos) {
        await tx.detalleventa.create({
          data: {
            venta_id: ventaCreada.id,
            variante_producto_id: detalle.variante_producto_id,
            cantidad: detalle.cantidad,
            precio_unitario: detalle.precio_unitario,
            subtotal: detalle.subtotal
          }
        });
      }

      return ventaCreada;
    });

    res.status(201).json({
      message: 'Venta creada correctamente.',
      venta: resultado
    });

  } catch (err) {
    console.error('createVentaConDetalle error:', err);
    res.status(500).json({ message: 'Error al crear la venta.' });
  }
};

const updateVenta = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      fecha,
      dni_cliente,
      nombre_cliente,
      numero_cliente,
      nombre_agencia,
      estado,
      monto_total,
      monto_adelantado,
      ganancia,
      Identificador,
      productos // [{ id?, variante_producto_id, cantidad, precio_unitario }]
    } = req.body;

    if (!fecha || !dni_cliente || !nombre_cliente || !numero_cliente || !nombre_agencia || !monto_total || !monto_adelantado || !ganancia || !Array.isArray(productos) || !estado, !Identificador) {
      return res.status(400).json({ message: 'Faltan campos obligatorios.' });
    }

    // Verificar que la venta existe
    const venta = await prisma.ventas.findUnique({ 
      where: { id: parseInt(id) },
      include: { detalleventa: true }
    });
    
    if (!venta) {
      return res.status(404).json({ message: 'Venta no encontrada.' });
    }

    // Preparar datos para actualizar
    const updateData = {};
    
    updateData.fecha = new Date(fecha);
    updateData.dni_cliente = dni_cliente;
    updateData.nombre_cliente = nombre_cliente;
    updateData.numero_cliente = numero_cliente;
    updateData.nombre_agencia = nombre_agencia;
    updateData.Identificador = Identificador;
    
    // Manejar estado (texto o ID)
    if (estado !== undefined) {
      if (typeof estado === 'string') {
        const estadoObj = await prisma.estado_venta.findFirst({ 
          where: { estado: estado } 
        });
        if (!estadoObj) {
          return res.status(400).json({ message: 'Estado no válido.' });
        }
        updateData.estado = estadoObj.id;
      } else {
        updateData.estado = parseInt(estado);
      }
    }

    updateData.monto_total = monto_total;
    updateData.monto_adelantado = monto_adelantado;
    updateData.ganancia = ganancia;

    // Transacción para actualizar venta y productos
    const resultado = await prisma.$transaction(async (tx) => {
      // 1. Actualizar datos de la venta
      await tx.ventas.update({
        where: { id: parseInt(id) },
        data: updateData
      });

      // 2. Manejar productos si se enviaron
      if (productos && Array.isArray(productos)) {
        // Obtener IDs de productos existentes
        const detallesExistentes = venta.detalleventa.map(d => d.id);
        const productosConId = productos.filter(p => p.id);
        const idsEnviados = productosConId.map(p => parseInt(p.id));

        // Eliminar productos que ya no están en la lista
        const idsAEliminar = detallesExistentes.filter(id => !idsEnviados.includes(id));
        if (idsAEliminar.length > 0) {
          await tx.detalleventa.deleteMany({
            where: {
              id: { in: idsAEliminar },
              venta_id: parseInt(id)
            }
          });
        }

        // Actualizar o crear productos
        for (const prod of productos) {
          const { id: detalleId, variante_producto_id, cantidad, precio_unitario } = prod;

          if (!variante_producto_id || !cantidad || !precio_unitario) {
            throw new Error('Cada producto debe tener variante_producto_id, cantidad y precio_unitario.');
          }

          const qty = parseInt(cantidad);
          const precio = parseFloat(precio_unitario);

          if (qty <= 0 || precio <= 0) {
            throw new Error('Cantidad y precio deben ser mayores a 0.');
          }

          const variante = await tx.variantesproducto.findUnique({
            where: { id: parseInt(variante_producto_id) }
          });

          if (!variante) {
            throw new Error(`Variante con id ${variante_producto_id} no encontrada.`);
          }

          const subtotal = Number((precio * qty).toFixed(2));

          if (detalleId) {
            // Actualizar producto existente
            await tx.detalleventa.update({
              where: { id: parseInt(detalleId) },
              data: {
                variante_producto_id: parseInt(variante_producto_id),
                cantidad: qty,
                precio_unitario: precio,
                subtotal: subtotal
              }
            });
          } else {
            // Crear nuevo producto
            await tx.detalleventa.create({
              data: {
                venta_id: parseInt(id),
                variante_producto_id: parseInt(variante_producto_id),
                cantidad: qty,
                precio_unitario: precio,
                subtotal: subtotal
              }
            });
          }
        }
      }

      // 3. Retornar venta actualizada con sus productos
      return await tx.ventas.findUnique({
        where: { id: parseInt(id) },
        include: {
          estado_venta: { select: { estado: true } },
          usuarios: {
            select: { 
              id: true,
              username: true
            }
          },
          detalleventa: {
            include: {
              variantesproducto: {
                include: {
                  productos: { select: { titulo: true } },
                  tallas: { select: { nombre: true } },
                  colores: { select: { nombre: true, hex: true } }
                }
              }
            }
          }
        }
      });
    });

    res.json({ 
      message: 'Venta actualizada correctamente.', 
      venta: resultado 
    });

  } catch (err) {
    console.error('updateVenta error:', err);
    res.status(500).json({ 
      message: err.message || 'Error al actualizar la venta.' 
    });
  }
};

module.exports = {
  getAll,
  getByFilters,
  createVenta,
  getSalesByUserId,
  getVentaDetalle,
  updateVenta,
  deleteVenta,
  getSaleStatuses
}