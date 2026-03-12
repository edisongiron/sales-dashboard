import { Container, Row, Col, Card, Modal, Button, Form } from 'react-bootstrap';
import { useState, useEffect } from 'react';
import React from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  getFilteredRowModel,
  flexRender
} from '@tanstack/react-table';
import axios from 'axios';
import './dashboard.css';
import Swal from 'sweetalert2';
import { useAuth } from '../../Context/AuthContext';

export default function Ventas() {
  const { user } = useAuth();

  const [ventasData, setVentasData] = useState([]);
  const [productosData, setProductosData] = useState([]);
  const [variantesData, setVariantesData] = useState([]);
  const [tallasData, setTallasData] = useState([]);
  const [coloresData, setColoresData] = useState([]);
  const [estadosVenta, setEstadosVenta] = useState([]);

  const [sorting, setSorting] = useState([]);
  const [globalFilter, setGlobalFilter] = useState('');

  // Estados para filtros
  const [filtroFecha, setFiltroFecha] = useState('todos'); // todos, semana, mes
  const [filtroCliente, setFiltroCliente] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos');

  // Modales
  const [showVentaModal, setShowVentaModal] = useState(false);
  const [showDetalleModal, setShowDetalleModal] = useState(false);
  const [selectedVenta, setSelectedVenta] = useState(null);
  const [editandoVenta, setEditandoVenta] = useState(false);

  // Form States
  const [formVenta, setFormVenta] = useState({
    dni_cliente: '',
    estado: 1,
    fecha: new Date().toISOString().split('T')[0],
    ganancia: 0,
    monto_adelantado: 0,
    monto_total: 0,
    nombre_agencia: '',
    nombre_cliente: '',
    numero_cliente: '',
    saldo_pendiente: 0,
    Identificador: ''
  });

  const [productosVenta, setProductosVenta] = useState([]);
  const [montoTotalManual, setMontoTotalManual] = useState(false);

  const getRoleName = (rol) => {
    if (!rol) return null;
    if (typeof rol === 'string') return rol;
    const roleMap = { 1: 'Admin', 2: 'Tienda', 4: 'Proveedor' };
    return roleMap[rol];
  };

  const cargarVentas = () => {
    const roleName = getRoleName(user?.role_id);
    let endpoint = '';

    if (roleName === 'Tienda') {
      endpoint = `${import.meta.env.VITE_API_BASE_URL}sales/user/${user?.id}`;
    }

    if (roleName === 'Admin') {
      endpoint = `${import.meta.env.VITE_API_BASE_URL}sales`;
    }

    axios.get(endpoint, { withCredentials: true })
      .then(response => setVentasData(response.data))
      .catch(err => console.error(err));
  };

  const cargarEstadosVenta = () => {
    axios.get(`${import.meta.env.VITE_API_BASE_URL}sales/status`, { withCredentials: true })
      .then(response => setEstadosVenta(response.data))
      .catch(err => console.error(err));
  };

  const cargarProductos = () => {
    axios.get(`${import.meta.env.VITE_API_BASE_URL}products`, { withCredentials: true })
      .then(response => setProductosData(response.data))
      .catch(err => console.error(err));
  };

  const cargarVariantes = () => {
    axios.get(`${import.meta.env.VITE_API_BASE_URL}products/variants`, { withCredentials: true })
      .then(response => setVariantesData(response.data))
      .catch(err => console.error(err));
  };

  const cargarTallas = () => {
    axios.get(`${import.meta.env.VITE_API_BASE_URL}products/tallas`, { withCredentials: true })
      .then(response => setTallasData(response.data))
      .catch(err => console.error(err));
  };

  const cargarColores = () => {
    axios.get(`${import.meta.env.VITE_API_BASE_URL}products/colores`, { withCredentials: true })
      .then(response => setColoresData(response.data))
      .catch(err => console.error(err));
  };


  useEffect(() => {
    cargarVentas();
    cargarProductos();
    cargarVariantes();
    cargarTallas();
    cargarColores();
    cargarEstadosVenta();
  }, [user]);

  // Función para filtrar ventas
  const getVentasFiltradas = () => {
    let ventasFiltradas = [...ventasData];

    // Filtro por fecha
    if (filtroFecha !== 'todos') {
      const hoy = new Date();
      ventasFiltradas = ventasFiltradas.filter(venta => {
        const fechaVenta = new Date(venta.fecha);
        if (filtroFecha === 'semana') {
          const unaSemanaAtras = new Date(hoy.getTime() - 7 * 24 * 60 * 60 * 1000);
          return fechaVenta >= unaSemanaAtras;
        } else if (filtroFecha === 'mes') {
          return fechaVenta.getMonth() === hoy.getMonth() &&
            fechaVenta.getFullYear() === hoy.getFullYear();
        }
        return true;
      });
    }

    // Filtro por cliente
    if (filtroCliente) {
      ventasFiltradas = ventasFiltradas.filter(venta =>
        venta.nombre_cliente?.toLowerCase().includes(filtroCliente.toLowerCase()) ||
        venta.dni_cliente?.includes(filtroCliente)
      );
    }

    // Filtro por estado
    if (filtroEstado !== 'todos') {
      const estadoFiltro = Number(filtroEstado);
      ventasFiltradas = ventasFiltradas.filter(venta =>
        venta.estado === estadoFiltro
      );
    }

    return ventasFiltradas;
  };

  // Memoizar ventas filtradas para evitar recálculos innecesarios
  const ventasFiltradas = React.useMemo(() => getVentasFiltradas(), [ventasData, filtroFecha, filtroCliente, filtroEstado]);

  // Calcular estadísticas basadas en ventas filtradas
  const calcularEstadisticas = React.useCallback(() => {
    const ventas = ventasFiltradas;
    return {
      totalVentas: ventas.length,
      ingresosTotales: ventas.reduce((sum, v) => sum + (Number(v.monto_total) || 0), 0),
      ventasPendientes: ventas.filter(v => v.estado === 2 || v.estado === 6 || v.estado === 7|| v.estado === 8).length,
      ventasCobradas: ventas.filter(v => v.estado === 1).length,
      ventasAnuladas: ventas.filter(v => v.estado === 5).length,
      gananciaTotales: ventas.reduce((sum, v) => sum + (Number(v.ganancia) || 0), 0)
    };
  }, [ventasFiltradas]);

  const stats = React.useMemo(() => calcularEstadisticas(), [calcularEstadisticas]);

  const statsCards = [
    {
      title: 'Total Ventas',
      value: stats.totalVentas,
      icon: 'bi-cart-check-fill',
      color: '#6366f1',
    },
    {
      title: 'Ventas Cobradas',
      value: stats.ventasCobradas,
      icon: 'bi-cash-coin',
      color: '#10b981',
    },

    // {
    //   title: 'Ingresos Totales',
    //   value: `$${stats.ingresosTotales.toFixed(2)}`,
    //   icon: 'bi-cash-coin',
    //   color: '#10b981',
    // },
    {
      title: 'Ventas Pendientes',
      value: stats.ventasPendientes,
      icon: 'bi-clock-history',
      color: '#f59e0b',
    },
    {
      title: 'Ventas Anuladas',
      value: `${stats.ventasAnuladas}`,
      icon: 'bi-x-circle-fill',
      color: '#ff0000ff',
    },
  ];


  const getEstadoColor = (estadoId) => {
    switch (estadoId) {
      case 1: return '#10b981'; // COBRADO (verde)
      case 2: return '#f8a921'; // PENDIENTE (amarillo)
      case 5: return '#ff0000'; // ANULADO (ROJO)
      case 6: return '#8014fc'; // EN DESTINO (morado)
      case 7: return '#ec40e4'; // CON GUIA (rosado)
      case 8: return '#2ddbf1'; // CON ADELANTO (CELESTE)
      default: return '#6b7280';
    }
  };

  const getEstadoNombre = (estadoId) => {
    const estado = estadosVenta.find(e => e.id === estadoId);
    return estado?.estado || 'Desconocido';
  };


  const columns = [
    {
      accessorKey: 'Identificador',
      header: 'ID',
      cell: ({ getValue }) => (
        <span className="text-muted-light fw-semibold">{getValue()}</span>
      ),
    },
    {
      accessorKey: 'fecha',
      header: 'Fecha',
      cell: ({ getValue }) => {
        const fecha = new Date(getValue());
        return (
          <div className="d-flex align-items-center gap-2">
            <i className="bi bi-calendar3 text-muted-light"></i>
            <span>{fecha.toLocaleDateString('es-ES')}</span>
          </div>
        );
      },
    },
    {
      accessorKey: 'nombre_cliente',
      header: 'Cliente',
      cell: ({ row }) => {
        const venta = row.original;
        return (
          <div>
            <div className="user-name">{venta.nombre_cliente}</div>
            <div className="user-id">DNI: {venta.dni_cliente}</div>
          </div>
        );
      },
    },
    {
      accessorKey: 'monto_total',
      header: 'Monto Total',
      cell: ({ getValue }) => (
        <span className="text-primary fw-semibold">
         ${Number(getValue()).toFixed(2)}
        </span>
      ),
    },
    {
      accessorKey: 'monto_adelantado',
      header: 'Adelantado',
      cell: ({ getValue }) => (
        <span className="text-success fw-semibold">
         ${Number(getValue()).toFixed(2)}
        </span>
      ),
    },
    {
      accessorKey: 'saldo_pendiente',
      header: 'Pendiente',
      cell: ({ getValue }) => {
        const saldo = Number(getValue());
        return (
          <span className={saldo > 0 ? 'text-warning fw-semibold' : 'text-muted-light'}>
           ${saldo.toFixed(2)}
          </span>
        );
      },
    },
    {
      accessorKey: 'ganancia',
      header: 'Ganancia',
      cell: ({ getValue }) => {
        const saldo = Number(getValue());
        return (
          <span className={saldo > 0 ? 'text-success fw-semibold' : 'text-muted-light'}>
           ${saldo.toFixed(2)}
          </span>
        );
      },
    },
    {
      accessorKey: 'estado',
      header: 'Estado',
      cell: ({ getValue }) => {
        const estadoId = getValue();
        return (
          <span
            className="role-badge"
            style={{
              background: `${getEstadoColor(estadoId)}20`,
              color: getEstadoColor(estadoId),
              border: `1px solid ${getEstadoColor(estadoId)}40`
            }}
          >
            <i className="bi bi-circle-fill me-1" style={{ fontSize: '0.5rem' }}></i>
            {getEstadoNombre(estadoId)}
          </span>
        );
      },
    },
    {
      id: 'acciones',
      header: 'Acciones',
      cell: ({ row }) => (
        <div className="d-flex gap-2 justify-content-center">
          <button
            className="btn-action btn-view"
            title="Ver Detalle"
            onClick={() => verDetalleVenta(row.original.id)}
          >
            <i className="bi bi-eye"></i>
          </button>
          <button
            className="btn-action btn-edit"
            title="Editar"
            onClick={() => handleEditarVenta(row.original)}
          >
            <i className="bi bi-pencil"></i>
          </button>
          <button
            className="btn-action btn-delete"
            title="Eliminar"
            onClick={() => handleEliminarVenta(row.original.id)}
          >
            <i className="bi bi-trash"></i>
          </button>
        </div>
      ),
      enableSorting: false,
    },
  ];

  const table = useReactTable({
    data: ventasFiltradas,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    initialState: { pagination: { pageSize: 20 } },
  });


  // Funciones para manejar productos en la venta
  const agregarProductoVenta = React.useCallback(() => {
    setProductosVenta(prevProductos => [...prevProductos, {
      variante_producto: '',
      cantidad: 1,
      precio_unitario: 0,
      subtotal: 0
    }]);
  }, []);

  const eliminarProductoVenta = React.useCallback((index) => {
    setProductosVenta(prevProductos => {
      const productosFiltrados = prevProductos.filter((_, i) => i !== index);

      // Calcular totales inmediatamente
      const costTotal = productosFiltrados.reduce((sum, p) => sum + (Number(p.subtotal) || 0), 0);
      const adelantado = Number(formVenta.monto_adelantado) || 0;
      const newTotal = montoTotalManual ? Number(formVenta.monto_total) || 0 : costTotal;
      const saldo = Math.max(0, newTotal - adelantado);
      const ganancia = Math.max(0, newTotal - costTotal);

      setFormVenta(prev => ({
        ...prev,
        monto_total: newTotal,
        saldo_pendiente: saldo,
        ganancia: ganancia
      }));

      return productosFiltrados;
    });
  }, [formVenta.monto_adelantado, formVenta.monto_total, montoTotalManual]);

  const actualizarProductoVenta = React.useCallback((index, field, value) => {
    setProductosVenta(prevProductos => {
      const nuevosProductos = [...prevProductos];
      nuevosProductos[index][field] = value;

      if (field === 'variante_producto') {
        const variante = variantesData.find(v => v.id === parseInt(value));
        if (variante) {
          const cantidad = Number(nuevosProductos[index].cantidad) || 1;
          nuevosProductos[index].precio_unitario = Number(variante.precio) || 0;
          nuevosProductos[index].subtotal = Number(nuevosProductos[index].precio_unitario) * cantidad;
        }
      }

      if (field === 'cantidad') {
        const cantidad = Math.max(1, Number(value) || 1);
        nuevosProductos[index].cantidad = cantidad;
        nuevosProductos[index].subtotal = Number(nuevosProductos[index].precio_unitario) * cantidad;
      }

      if (field === 'precio_unitario') {
        const precio = Math.max(0, Number(value) || 0);
        nuevosProductos[index].precio_unitario = precio;
        const cantidad = Number(nuevosProductos[index].cantidad) || 1;
        nuevosProductos[index].subtotal = precio * cantidad;
      }

      // Calcular totales inmediatamente
      const costTotal = nuevosProductos.reduce((sum, p) => sum + (Number(p.subtotal) || 0), 0);
      const adelantado = Number(formVenta.monto_adelantado) || 0;
      const newTotal = montoTotalManual ? Number(formVenta.monto_total) || 0 : costTotal;
      const saldo = Math.max(0, newTotal - adelantado);
      const ganancia = Math.max(0, newTotal - costTotal);

      setFormVenta(prev => ({
        ...prev,
        monto_total: newTotal,
        saldo_pendiente: saldo,
        ganancia: ganancia
      }));

      return nuevosProductos;
    });
  }, [variantesData, formVenta.monto_adelantado, formVenta.monto_total, montoTotalManual]);

  const handleGuardarVenta = async () => {
    try {
      if (editandoVenta) {
        // Actualizar venta existente
        const ventaUpdateData = {
          monto_adelantado: Number(formVenta.monto_adelantado) || 0,
          monto_total: Number(formVenta.monto_total),
          nombre_cliente: formVenta.nombre_cliente,
          dni_cliente: formVenta.dni_cliente,
          numero_cliente: formVenta.numero_cliente,
          nombre_agencia: formVenta.nombre_agencia,
          estado: getEstadoNombre(formVenta.estado),
          fecha: formVenta.fecha,
          Identificador: formVenta.Identificador,
          ganancia: Number(formVenta.ganancia) || 0
        };

        // Si hay productos modificados, incluirlos
        if (productosVenta.length > 0) {
          ventaUpdateData.productos = productosVenta.map(p => {
            const obj = {
              variante_producto_id: parseInt(p.variante_producto_id || p.variante_producto),
              cantidad: parseInt(p.cantidad),
              precio_unitario: Number(p.precio_unitario)
            };
            // Si tiene detalle_id o id, es un producto existente
            if (p.detalle_id) obj.id = p.detalle_id;
            if (p.id && !p.detalle_id) obj.id = p.id;
            return obj;
          });
        }

        await axios.put(
          `${import.meta.env.VITE_API_BASE_URL}sales/${selectedVenta.id}`,
          ventaUpdateData,
          { withCredentials: true }
        );

        Swal.fire({
          icon: 'success',
          title: 'Venta actualizada!',
          background: '#1B2241',
          color: '#fff'
        });
      } else {
        // Validaciones mínimas
        if (productosVenta.length === 0) {
          await Swal.fire({
            icon: 'warning',
            title: 'Agrega al menos un producto',
            background: '#1B2241',
            color: '#fff'
          });
          return;
        }
        if ((Number(formVenta.monto_total) || 0) <= 0) {
          await Swal.fire({
            icon: 'warning',
            title: 'Monto total inválido',
            text: 'El monto total debe ser mayor a 0.',
            background: '#1B2241',
            color: '#fff'
          });
          return;
        }

        // Preparar datos para crear nueva venta (POST /sales)
        const productos = productosVenta.map(p => ({
          variante_producto_id: parseInt(p.variante_producto),
          cantidad: parseInt(p.cantidad),
          precio_unitario: Number(p.precio_unitario)
        }));

        const ventaData = {
          productos,
          monto_total: Number(formVenta.monto_total),
          monto_adelantado: Number(formVenta.monto_adelantado) || 0,
          fecha: formVenta.fecha,
          dni_cliente: formVenta.dni_cliente,
          nombre_cliente: formVenta.nombre_cliente,
          numero_cliente: formVenta.numero_cliente,
          nombre_agencia: formVenta.nombre_agencia,
          estado: getEstadoNombre(formVenta.estado),
          vendedor_id: +user.id,
          Identificador: formVenta.Identificador,
          ganancia: Number(formVenta.ganancia) || 0
        };

        await axios.post(
          `${import.meta.env.VITE_API_BASE_URL}sales`,
          ventaData,
          { withCredentials: true }
        );

        Swal.fire({
          icon: 'success',
          title: 'Venta registrada!',
          background: '#1B2241',
          color: '#fff'
        });
      }

      cargarVentas();
      setShowVentaModal(false);
      resetForm();

    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: err.response?.data?.message || 'Error al guardar la venta.',
        background: '#1B2241',
        color: '#fff'
      });
    }
  };

  const handleEditarVenta = async (venta) => {
    try {
      // Si es Tienda y no es su venta, no dejarla editar
      const roleName = getRoleName(user?.rol);
      if (roleName === 'Tienda' && venta.vendedor_id && venta.vendedor_id !== user?.id) {
        Swal.fire({
          icon: 'error',
          title: 'No permitido',
          text: 'Solo puedes editar tus propias ventas.',
          background: '#1B2241',
          color: '#fff'
        });
        return;
      }

      const { data: ventaDetalle } = await axios.get(`${import.meta.env.VITE_API_BASE_URL}sales/${venta.id}`, { withCredentials: true });

      setSelectedVenta(ventaDetalle);
      setFormVenta({
        fecha: ventaDetalle.fecha,
        dni_cliente: ventaDetalle.dni_cliente,
        nombre_cliente: ventaDetalle.nombre_cliente,
        numero_cliente: ventaDetalle.numero_cliente,
        nombre_agencia: ventaDetalle.nombre_agencia,
        estado: ventaDetalle.estado,
        monto_total: ventaDetalle.monto_total,
        monto_adelantado: ventaDetalle.monto_adelantado,
        saldo_pendiente: ventaDetalle.saldo_pendiente,
        ganancia: ventaDetalle.ganancia,
        Identificador: ventaDetalle.Identificador 
      });

      // Cargar los productos en el formato esperado
      if (ventaDetalle.detalleventa && ventaDetalle.detalleventa.length > 0) {
        const productosFormato = ventaDetalle.detalleventa.map(detalle => ({
          variante_producto_id: detalle.variantesproducto?.id,
          variante_producto: detalle.variantesproducto?.id,
          cantidad: detalle.cantidad,
          precio_unitario: detalle.precio_unitario,
          subtotal: detalle.subtotal,
          detalle_id: detalle.id // Para poder eliminar después
        }));
        setProductosVenta(productosFormato);
      } else {
        setProductosVenta([]);
      }

      setEditandoVenta(true);
      setShowVentaModal(true);
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: err.response?.data?.message || 'Error al cargar la venta para editar.',
        background: '#1B2241',
        color: '#fff'
      });
    }
  };

  const handleEliminarVenta = async (ventaId) => {
    const result = await Swal.fire({
      title: '¿Estás seguro?',
      text: "Esta acción no se puede deshacer",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      background: '#1B2241',
      color: '#fff'
    });

    if (result.isConfirmed) {
      try {
        await axios.delete(`${import.meta.env.VITE_API_BASE_URL}sales/${ventaId}`, { withCredentials: true });
        cargarVentas();
        Swal.fire({
          icon: 'success',
          title: 'Eliminada!',
          text: 'La venta ha sido eliminada.',
          background: '#1B2241',
          color: '#fff'
        });
      } catch (err) {
        Swal.fire({
          icon: 'error',
          title: err,
          text: 'No se pudo eliminar la venta.',
          background: '#1B2241',
          color: '#fff'
        });
      }
    }
  };

  const resetForm = () => {
    setFormVenta({
      fecha: new Date().toISOString().split('T')[0],
      dni_cliente: '',
      nombre_cliente: '',
      numero_cliente: '',
      nombre_agencia: '',
      estado: 1,
      monto_total: 0,
      monto_adelantado: 0,
      saldo_pendiente: 0,
      ganancia: 0
    });
    setProductosVenta([]);
    setMontoTotalManual(false);
    setEditandoVenta(false);
    setSelectedVenta(null);
  };

  const getVarianteInfo = (varianteId) => {
    const variante = variantesData.find(v => v.id === varianteId);
    if (!variante) return { producto: 'N/A', talla: 'N/A', color: 'N/A' };

    const producto = productosData.find(p => p.id === variante.producto_id);
    const talla = tallasData.find(t => t.id === variante.talla_id);
    const color = coloresData.find(c => c.id === variante.color_id);

    return {
      producto: producto?.titulo || 'N/A',
      talla: talla?.nombre || 'N/A',
      color: color?.nombre || 'N/A',
      colorHex: color?.hex || '#ccc'
    };
  };


  const verDetalleVenta = async (ventaId) => {
    try {
      const { data } = await axios.get(`${import.meta.env.VITE_API_BASE_URL}sales/${ventaId}`, { withCredentials: true });
      setSelectedVenta(data);
      setShowDetalleModal(true);
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: err.response?.data?.message || 'Error al cargar el detalle de la venta.',
        background: '#1B2241',
        color: '#fff'
      });
    }
  };

  const copiarDetalleVenta = () => {
    if (!selectedVenta) return;

    let texto = `DETALLE DE VENTA #${selectedVenta.id}\n`;
    texto += `${'='.repeat(50)}\n\n`;

    texto += `INFORMACIÓN DEL CLIENTE\n`;
    texto += `Cliente: ${selectedVenta.nombre_cliente}\n`;
    texto += `DNI: ${selectedVenta.dni_cliente}\n`;
    texto += `Fecha: ${new Date(selectedVenta.fecha).toLocaleDateString('es-ES')}\n`;
    texto += `Estado: ${getEstadoNombre(selectedVenta.estado)}\n\n`;

    if (selectedVenta.nombre_agencia) {
      texto += `Agencia: ${selectedVenta.nombre_agencia}\n\n`;
    }

    texto += `RESUMEN FINANCIERO\n`;
    texto += `Monto Total:$${Number(selectedVenta.monto_total).toFixed(2)}\n`;
    texto += `Adelantado:$${Number(selectedVenta.monto_adelantado).toFixed(2)}\n`;
    texto += `Saldo Pendiente:$${Number(selectedVenta.saldo_pendiente).toFixed(2)}\n`;
    texto += `Ganancia:$${Number(selectedVenta.ganancia).toFixed(2)}\n\n`;

    if (selectedVenta.detalleventa && selectedVenta.detalleventa.length > 0) {
      texto += `PRODUCTOS\n`;
      texto += `${'-'.repeat(50)}\n`;
      selectedVenta.detalleventa.forEach((d, index) => {
        texto += `${index + 1}. ${d.variantesproducto?.productos?.titulo}\n`;
        texto += `   Talla: ${d.variantesproducto?.tallas?.nombre}\n`;
        texto += `   Color: ${d.variantesproducto?.colores?.nombre}\n`;
        texto += `   Cantidad: ${d.cantidad}\n`;
        texto += `   Precio Unit.:$${Number(d.precio_unitario).toFixed(2)}\n`;
        texto += `   Subtotal:$${Number(d.subtotal).toFixed(2)}\n\n`;
      });
    }

    navigator.clipboard.writeText(texto).then(() => {
      // Opcional: Mostrar un toast o alert
      alert('Información copiada al portapapeles');
      // O puedes usar un estado para mostrar un mensaje temporal
    }).catch(err => {
      console.error('Error al copiar:', err);
      alert('Error al copiar la información');
    });
  };

  return (
    <div className="productos-dark">
      {/* Header */}
      <div className="productos-header">
        <Container fluid>
          <Row className="align-items-center">
            <Col>
              <h5 className="mb-1 fw-semibold">Gestión de Ventas</h5>
              <p className="text-muted-light mb-0 small">Administra las ventas del sistema</p>
            </Col>
            <Col xs="auto">
              <button
                className="btn btn-primary-gradient btn-sm"
                onClick={() => {
                  resetForm();
                  setShowVentaModal(true);
                }}
              >
                <i className="bi bi-plus-lg me-2"></i>Nueva Venta
              </button>
            </Col>
          </Row>
        </Container>
      </div>

      <Container fluid className="py-4">
        {/* Stats Cards */}
        <Row className="g-3 mb-4">
          {statsCards.map((stat, idx) => (
            <Col key={idx} xs={12} sm={6} lg={3}>
              <Card className="stat-card-productos">
                <Card.Body>
                  <div className="d-flex justify-content-between align-items-start">
                    <div className="flex-grow-1">
                      <div className="stat-title">{stat.title}</div>
                      <div className="stat-value-large">{stat.value}</div>
                    </div>
                    <div className="stat-icon-large" style={{ background: `${stat.color}20`, color: stat.color }}>
                      <i className={stat.icon}></i>
                    </div>
                  </div>
                </Card.Body>
              </Card>
            </Col>
          ))}
        </Row>

        {/* Filtros */}
        <Row className="mb-4">
          <Col>
            <Card className="table-card-dark">
              <Card.Body>
                <Row className="g-3">
                  <Col md={3}>
                    <Form.Group>
                      <Form.Label className="form-label-dark-sm">Filtrar por Fecha</Form.Label>
                      <Form.Select
                        className="form-control-dark"
                        value={filtroFecha}
                        onChange={(e) => setFiltroFecha(e.target.value)}
                      >
                        <option value="todos">Todas las fechas</option>
                        <option value="semana">Última semana</option>
                        <option value="mes">Este mes</option>
                      </Form.Select>
                    </Form.Group>
                  </Col>
                  <Col md={3}>
                    <Form.Group>
                      <Form.Label className="form-label-dark-sm">Filtrar por Cliente</Form.Label>
                      <Form.Control
                        type="text"
                        className="form-control-dark"
                        placeholder="Nombre o DNI..."
                        value={filtroCliente}
                        onChange={(e) => setFiltroCliente(e.target.value)}
                      />
                    </Form.Group>
                  </Col>
                  <Col md={3}>
                    <Form.Group>
                      <Form.Label className="form-label-dark-sm">Filtrar por Estado</Form.Label>
                      <Form.Select
                        className="form-control-dark"
                        value={filtroEstado}
                        onChange={(e) => setFiltroEstado(String(e.target.value))}
                      >
                        <option value="todos">Todos los estados</option>
                        {estadosVenta.map(estado => (
                          <option key={estado.id} value={String(estado.id)}>{estado.estado}</option>
                        ))}
                      </Form.Select>
                    </Form.Group>
                  </Col>
                  <Col md={3} className="d-flex align-items-end">
                    <Button
                      variant="outline-secondary"
                      className="w-100"
                      onClick={() => {
                        setFiltroFecha('todos');
                        setFiltroCliente('');
                        setFiltroEstado('todos');
                      }}
                    >
                      <i className="bi bi-arrow-clockwise me-2"></i>
                      Limpiar Filtros
                    </Button>
                  </Col>
                </Row>
              </Card.Body>
            </Card>
          </Col>
        </Row>

        {/* Table */}
        <Row>
          <Col>
            <Card className="table-card-dark">
              <Card.Body>
                <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center mb-4 gap-3">
                  <div>
                    <h6 className="table-title mb-1">Lista de Ventas</h6>
                    <p className="table-subtitle mb-0">Información detallada de todas las ventas</p>
                  </div>
                  <div className="search-box-dark">
                    <i className="bi bi-search"></i>
                    <input
                      type="text"
                      placeholder="Buscar..."
                      value={globalFilter ?? ''}
                      onChange={(e) => setGlobalFilter(e.target.value)}
                      className="search-input-dark"
                    />
                    {globalFilter && (
                      <button
                        onClick={() => setGlobalFilter('')}
                        className="search-clear"
                      >
                        <i className="bi bi-x-circle-fill"></i>
                      </button>
                    )}
                  </div>
                </div>

                <div className="table-responsive">
                  <table className="table-dark-custom">
                    <thead>
                      <tr>
                        {table.getHeaderGroups()[0].headers.map(header => (
                          <th
                            key={header.id}
                            onClick={header.column.getCanSort() ? header.column.getToggleSortingHandler() : undefined}
                            style={{
                              cursor: header.column.getCanSort() ? 'pointer' : 'default',
                              width: header.id === 'select' ? '50px' : header.id === 'acciones' ? '150px' : 'auto',
                              textAlign: header.id === 'acciones' ? 'center' : 'left'
                            }}
                          >
                            <div className="d-flex align-items-center gap-2">
                              {flexRender(header.column.columnDef.header, header.getContext())}
                              {header.column.getCanSort() && (
                                <span>
                                  {{
                                    asc: <i className="bi bi-arrow-up"></i>,
                                    desc: <i className="bi bi-arrow-down"></i>,
                                  }[header.column.getIsSorted()] ?? <i className="bi bi-arrow-down-up" style={{ opacity: 0.3 }}></i>}
                                </span>
                              )}
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {table.getRowModel().rows.length > 0 ? (
                        table.getRowModel().rows.map((row) => (
                          <tr key={row.id}>
                            {row.getVisibleCells().map(cell => (
                              <td key={cell.id}>
                                {flexRender(cell.column.columnDef.cell, cell.getContext())}
                              </td>
                            ))}
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={columns.length} className="text-center py-5">
                            <i className="bi bi-inbox display-4 d-block mb-3 text-muted-light"></i>
                            <p className="text-muted-light">No hay ventas disponibles</p>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {table.getRowModel().rows.length > 0 && (
                  <div className="d-flex flex-column flex-md-row justify-content-between align-items-center mt-4 gap-3">
                    <small className="pagination-info">
                      Mostrando{' '}
                      <span className="text-highlight">
                        {table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1}
                      </span>
                      {' '}-{' '}
                      <span className="text-highlight">
                        {Math.min(
                          (table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize,
                          table.getFilteredRowModel().rows.length
                        )}
                      </span>
                      {' '}de{' '}
                      <span className="text-highlight">{table.getFilteredRowModel().rows.length}</span>
                    </small>
                    <nav>
                      <ul className="pagination-dark">
                        <li className={`page-item ${!table.getCanPreviousPage() ? 'disabled' : ''}`}>
                          <button
                            className="page-link"
                            onClick={() => table.previousPage()}
                            disabled={!table.getCanPreviousPage()}
                          >
                            <i className="bi bi-chevron-left"></i>
                          </button>
                        </li>
                        {[...Array(Math.min(table.getPageCount(), 5))].map((_, idx) => {
                          const pageIndex = idx + Math.max(0, table.getState().pagination.pageIndex - 2);
                          if (pageIndex >= table.getPageCount()) return null;
                          return (
                            <li key={pageIndex} className={`page-item ${table.getState().pagination.pageIndex === pageIndex ? 'active' : ''}`}>
                              <button
                                className="page-link"
                                onClick={() => table.setPageIndex(pageIndex)}
                              >
                                {pageIndex + 1}
                              </button>
                            </li>
                          );
                        })}
                        <li className={`page-item ${!table.getCanNextPage() ? 'disabled' : ''}`}>
                          <button
                            className="page-link"
                            onClick={() => table.nextPage()}
                            disabled={!table.getCanNextPage()}
                          >
                            <i className="bi bi-chevron-right"></i>
                          </button>
                        </li>
                      </ul>
                    </nav>
                  </div>
                )}
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>

      {/* Modal Nueva/Editar Venta */}
      <Modal show={showVentaModal} onHide={() => setShowVentaModal(false)} size="xl" centered className="modal-dark">
        <Modal.Header closeButton>
          <Modal.Title>
            <i className={`bi ${editandoVenta ? 'bi-pencil' : 'bi-plus-circle'} me-2`}></i>
            {editandoVenta ? 'Editar Venta' : 'Nueva Venta'}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Row className="g-4">
            <Col md={12}>
              <div className="section-title mb-3">
                <i className="bi bi-person-circle me-2"></i>
                Información del Cliente
              </div>
            </Col>

            <Col md={4}>
              <Form.Group>
                <Form.Label className="form-label-dark">Identificador *</Form.Label>
                <Form.Control
                  type="text"
                  className="form-control-dark"
                  placeholder="Identificador de venta"
                  value={formVenta.Identificador}
                  onChange={(e) => setFormVenta({ ...formVenta, Identificador: e.target.value })}
                />
              </Form.Group>
            </Col>

            <Col md={4}>
              <Form.Group>
                <Form.Label className="form-label-dark">DNI Cliente *</Form.Label>
                <Form.Control
                  type="text"
                  className="form-control-dark"
                  placeholder="Documento de identidad"
                  value={formVenta.dni_cliente}
                  onChange={(e) => setFormVenta({ ...formVenta, dni_cliente: e.target.value })}
                />
              </Form.Group>
            </Col>

            <Col md={4}>
              <Form.Group>
                <Form.Label className="form-label-dark">Nombre Cliente *</Form.Label>
                <Form.Control
                  type="text"
                  className="form-control-dark"
                  placeholder="Nombre completo"
                  value={formVenta.nombre_cliente}
                  onChange={(e) => setFormVenta({ ...formVenta, nombre_cliente: e.target.value })}
                />
              </Form.Group>
            </Col>

            <Col md={4}>
              <Form.Group>
                <Form.Label className="form-label-dark">Número Cliente</Form.Label>
                <Form.Control
                  type="text"
                  className="form-control-dark"
                  placeholder="Teléfono"
                  value={formVenta.numero_cliente}
                  onChange={(e) => setFormVenta({ ...formVenta, numero_cliente: e.target.value })}
                />
              </Form.Group>
            </Col>

            <Col md={12}>
              <div className="section-title mb-3">
                <i className="bi bi-cart-check me-2"></i>
                Información de la Venta
              </div>
            </Col>

            <Col md={3}>
              <Form.Group>
                <Form.Label className="form-label-dark">Fecha *</Form.Label>
                <Form.Control
                  type="date"
                  className="form-control-dark"
                  value={formVenta.fecha}
                  onChange={(e) => setFormVenta({ ...formVenta, fecha: e.target.value })}
                />
              </Form.Group>
            </Col>

            <Col md={3}>
              <Form.Group>
                <Form.Label className="form-label-dark">Agencia o Ciudad</Form.Label>
                <Form.Control
                  type="text"
                  className="form-control-dark"
                  placeholder="Nombre de agencia"
                  value={formVenta.nombre_agencia}
                  onChange={(e) => setFormVenta({ ...formVenta, nombre_agencia: e.target.value })}
                />
              </Form.Group>
            </Col>

            <Col md={3}>
              <Form.Group>
                <Form.Label className="form-label-dark">Estado *</Form.Label>
                <Form.Select
                  className="form-control-dark"
                  value={formVenta.estado}
                  onChange={(e) => setFormVenta({ ...formVenta, estado: parseInt(e.target.value) })}
                >
                  {estadosVenta.map(estado => (
                    <option key={estado.id} value={estado.id}>{estado.estado}</option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>

            <Col md={3}>
              <Form.Group>
                <Form.Label className="form-label-dark">Ganancia</Form.Label>
                <Form.Control
                  type="number"
                  step="0.01"
                  className="form-control-dark"
                  placeholder="0.00"
                  value={formVenta.ganancia}
                  onChange={(e) => setFormVenta({ ...formVenta, ganancia: parseInt(e.target.value) })}
                  readOnly
                />
              </Form.Group>
            </Col>

            <Col md={12}>
              <div className="d-flex justify-content-between align-items-center mb-3">
                <div className="section-title">
                  <i className="bi bi-box-seam me-2"></i>
                  Productos de la Venta
                </div>
                <Button
                  variant="outline-primary"
                  size="sm"
                  onClick={agregarProductoVenta}
                  className="btn-add-variant"
                >
                  <i className="bi bi-plus-lg me-2"></i>
                  Agregar Producto
                </Button>
              </div>

              {productosVenta.length === 0 ? (
                <div className="empty-variants">
                  <i className="bi bi-inbox display-4 mb-3"></i>
                  <p>No hay productos agregados</p>
                  <small>{editandoVenta ? 'Cargando productos...' : 'Agrega productos a esta venta'}</small>
                </div>
              ) : (
                <div className="variantes-form-list">
                  {productosVenta.map((producto, index) => (
                    <div key={index} className="variante-form-item">
                      <div className="variante-form-header">
                        <span className="variante-number">Producto #{index + 1}</span>
                        <button
                          className="btn-remove-variant"
                          onClick={() => eliminarProductoVenta(index)}
                        >
                          <i className="bi bi-trash"></i>
                        </button>
                      </div>

                      <Row className="g-3">
                        <Col md={6}>
                          <Form.Group>
                            <Form.Label className="form-label-dark-sm">Variante Producto *</Form.Label>
                            <Form.Select
                              size='8'
                              className="form-control-dark"
                              value={producto.variante_producto_id || producto.variante_producto || ''}
                              onChange={(e) => actualizarProductoVenta(index, 'variante_producto', e.target.value)}
                            >
                              <option value="">Seleccionar variante</option>
                              {variantesData.map(variante => {
                                const info = getVarianteInfo(variante.id);
                                return (
                                  <option key={variante.id} value={variante.id}>
                                    {info.producto} - {info.talla} - {info.color} (Stock: {variante.stock})
                                  </option>
                                );
                              })}
                            </Form.Select>
                          </Form.Group>
                        </Col>

                        <Col md={2}>
                          <Form.Group>
                            <Form.Label className="form-label-dark-sm">Cantidad *</Form.Label>
                            <Form.Control
                              type="number"
                              className="form-control-dark"
                              min="1"
                              value={producto.cantidad}
                              onChange={(e) => actualizarProductoVenta(index, 'cantidad', +e.target.value)}
                            />
                          </Form.Group>
                        </Col>

                        <Col md={2}>
                          <Form.Group>
                            <Form.Label className="form-label-dark-sm">Precio Unit.</Form.Label>
                            <Form.Control
                              type="number"
                              step="0.01"
                              className="form-control-dark"
                              value={producto.precio_unitario}
                              onChange={(e) => actualizarProductoVenta(index, 'precio_unitario', +e.target.value)}
                            />
                          </Form.Group>
                        </Col>

                        <Col md={2}>
                          <Form.Group>
                            <Form.Label className="form-label-dark-sm">Subtotal</Form.Label>
                            <Form.Control
                              type="number"
                              step="0.01"
                              className="form-control-dark"
                              value={producto.subtotal}
                              readOnly
                            />
                          </Form.Group>
                        </Col>
                      </Row>
                    </div>
                  ))}
                </div>
              )}
            </Col>

            <Col md={12}>
              <div className="section-title mb-3">
                <i className="bi bi-cash-coin me-2"></i>
                Información de Pago
              </div>
            </Col>

            <Col md={4}>
              <Form.Group>
                <Form.Label className="form-label-dark">Monto Total</Form.Label>
                <Form.Control
                  type="number"
                  step="0.01"
                  className="form-control-dark"
                  value={formVenta.monto_total}
                  onChange={(e) => {
                    const total = Number(e.target.value) || 0;
                    const costTotal = productosVenta.reduce((sum, p) => sum + (Number(p.subtotal) || 0), 0);
                    const adelantado = Number(formVenta.monto_adelantado) || 0;
                    const saldo = Math.max(0, total - adelantado);
                    const ganancia = Math.max(0, total - costTotal);
                    setMontoTotalManual(true);
                    setFormVenta({
                      ...formVenta,
                      monto_total: total,
                      saldo_pendiente: saldo,
                      ganancia: ganancia
                    });
                  }}
                />
              </Form.Group>
            </Col>

            <Col md={4}>
              <Form.Group>
                <Form.Label className="form-label-dark">Monto Adelantado</Form.Label>
                <Form.Control
                  type="number"
                  step="0.01"
                  className="form-control-dark"
                  placeholder="0.00"
                  value={formVenta.monto_adelantado}
                  onChange={(e) => {
                    const adelantado = Number(e.target.value) || 0;
                    const costTotal = productosVenta.reduce((sum, p) => sum + (Number(p.subtotal) || 0), 0);
                    const currentTotal = formVenta.monto_total;
                    const saldo = Math.max(0, currentTotal - adelantado);
                    const ganancia = Math.max(0, currentTotal - costTotal);
                    setFormVenta(prev => ({
                      ...prev,
                      monto_adelantado: adelantado,
                      saldo_pendiente: saldo,
                      ganancia: ganancia
                    }));
                  }}
                />
              </Form.Group>
            </Col>

            <Col md={4}>
              <Form.Group>
                <Form.Label className="form-label-dark">Saldo Pendiente</Form.Label>
                <Form.Control
                  type="number"
                  step="0.01"
                  className="form-control-dark"
                  value={formVenta.saldo_pendiente}
                  readOnly
                />
              </Form.Group>
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="modal-footer-dark">
          <Button variant="secondary" onClick={() => setShowVentaModal(false)} className="btn-cancel-dark">
            Cancelar
          </Button>
          <Button variant="primary" onClick={handleGuardarVenta} className="btn-save-dark">
            <i className="bi bi-check-lg me-2"></i>
            {editandoVenta ? 'Actualizar Venta' : 'Guardar Venta'}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Modal Ver Detalle */}
      <Modal show={showDetalleModal} onHide={() => setShowDetalleModal(false)} size="lg" centered className="modal-dark">
        <Modal.Header closeButton>
          <Modal.Title>
            <i className="bi bi-receipt me-2"></i>
            Detalle de Venta #{selectedVenta?.id}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {selectedVenta && (
            <Row className="g-4">
              <Col md={6}>
                <div className="detail-group">
                  <label className="detail-label">Cliente</label>
                  <div className="detail-value">{selectedVenta.nombre_cliente}</div>
                </div>
              </Col>
              <Col md={6}>
                <div className="detail-group">
                  <label className="detail-label">DNI</label>
                  <div className="detail-value">{selectedVenta.dni_cliente}</div>
                </div>
              </Col>
              <Col md={6}>
                <div className="detail-group">
                  <label className="detail-label">Fecha</label>
                  <div className="detail-value">
                    {new Date(selectedVenta.fecha).toLocaleDateString('es-ES')}
                  </div>
                </div>
              </Col>
              <Col md={6}>
                <div className="detail-group">
                  <label className="detail-label mr-2">Estado: </label>
                  <span
                    className="role-badge"
                    style={{
                      background: `${getEstadoColor(selectedVenta.estado)}20`,
                      color: getEstadoColor(selectedVenta.estado),
                      border: `1px solid ${getEstadoColor(selectedVenta.estado)}40`
                    }}
                  >
                    {getEstadoNombre(selectedVenta.estado)}
                  </span>
                </div>
              </Col>
              <Col md={12}>
                <hr className="my-1" style={{ borderColor: '#2d3561' }} />
              </Col>
              <Col md={6}>
                <div className="detail-group">
                  <label className="detail-label">Monto Total</label>
                  <div className="detail-value text-success fw-bold">
                    ${Number(selectedVenta.monto_total).toFixed(2)}
                  </div>
                </div>
              </Col>
              <Col md={6}>
                <div className="detail-group">
                  <label className="detail-label">Adelantado</label>
                  <div className="detail-value text-info">
                    ${Number(selectedVenta.monto_adelantado).toFixed(2)}
                  </div>
                </div>
              </Col>
              <Col md={6}>
                <div className="detail-group">
                  <label className="detail-label">Saldo Pendiente</label>
                  <div className="detail-value text-warning fw-bold">
                    ${Number(selectedVenta.saldo_pendiente).toFixed(2)}
                  </div>
                </div>
              </Col>
              <Col md={6}>
                <div className="detail-group">
                  <label className="detail-label">Ganancia</label>
                  <div className="detail-value text-primary">
                    ${Number(selectedVenta.ganancia).toFixed(2)}
                  </div>
                </div>
              </Col>
              {selectedVenta.nombre_agencia && (
                <Col md={6}>
                  <div className="detail-group">
                    <label className="detail-label">Agencia</label>
                    <div className="detail-value">{selectedVenta.nombre_agencia}</div>
                  </div>
                </Col>
              )}
              
              <Col md={6}>
                <div className="detail-group">
                  <label className="detail-label">Copiar datos</label>
                  <button
                    className="btn-action btn-view ms-3"
                    onClick={copiarDetalleVenta}
                    title="Copiar al portapapeles"
                    style={{ padding: '1.2rem' }}
                  >
                    <i className="bi bi-clipboard"></i>
                  </button>
                </div>
              </Col>

              {selectedVenta.detalleventa && selectedVenta.detalleventa.length > 0 && (
                <>
                  <Col md={12}>
                    <hr className="my-3" style={{ borderColor: '#2d3561' }} />
                    <div className="section-title mb-3">
                      <i className="bi bi-box-seam me-2"></i>
                      Productos
                    </div>
                    <div className="table-responsive">
                      <table className="table-dark-custom">
                        <thead>
                          <tr>
                            <th>Producto</th>
                            <th>Talla</th>
                            <th>Color</th>
                            <th>Cantidad</th>
                            <th>Precio Unit.</th>
                            <th>Subtotal</th>
                          </tr>
                        </thead>
                        <tbody>
                          {selectedVenta.detalleventa.map((d) => (
                            <tr key={d.id}>
                              <td>{d.variantesproducto?.productos?.titulo}</td>
                              <td>{d.variantesproducto?.tallas?.nombre}</td>
                              <td>
                                <span className="d-inline-flex align-items-center gap-2">
                                  <span className="badge rounded-pill" style={{ background: `${d.variantesproducto?.colores?.hex}33`, color: d.variantesproducto?.colores?.hex, border: `1px solid ${d.variantesproducto?.colores?.hex}66` }}>
                                    {d.variantesproducto?.colores?.nombre}
                                  </span>
                                </span>
                              </td>
                              <td>{d.cantidad}</td>
                              <td>${Number(d.precio_unitario).toFixed(2)}</td>
                              <td>${Number(d.subtotal).toFixed(2)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </Col>
                </>
              )}
            </Row>
          )}
        </Modal.Body>
      </Modal>
    </div>
  );
}