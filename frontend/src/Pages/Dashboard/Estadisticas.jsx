import { Container, Row, Col, Card, Form } from 'react-bootstrap';
import { useState, useEffect, useMemo } from 'react';
import {
  BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import axios from 'axios';
import './dashboard.css';
import { useAuth } from '../../Context/AuthContext';

export default function Estadisticas() {
  const { user } = useAuth();
  const [ventasData, setVentasData] = useState([]);
  const [productosData, setProductosData] = useState([]);
  const [variantesData, setVariantesData] = useState([]);
  const [estadosVenta, setEstadosVenta] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filtros
  const [fechaInicio, setFechaInicio] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() - 30);
    return date.toISOString().split('T')[0];
  });
  const [fechaFin, setFechaFin] = useState(new Date().toISOString().split('T')[0]);
  const [tipoVista, setTipoVista] = useState('dia'); // dia, mes, año
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [filtroCliente, setFiltroCliente] = useState('');

  const getRoleName = (rol) => {
    if (!rol) return null;
    if (typeof rol === 'string') return rol;
    const roleMap = { 1: 'Admin', 2: 'Tienda', 4: 'Proveedor' };
    return roleMap[rol];
  };

  const cargarDatos = async () => {
    try {
      setLoading(true);
      const roleName = getRoleName(user?.role_id);
      let endpoint = '';

      if (roleName === 'Tienda') {
        endpoint = `${import.meta.env.VITE_API_BASE_URL}sales/user/${user?.id}`;
      }
      if (roleName === 'Admin') {
        endpoint = `${import.meta.env.VITE_API_BASE_URL}sales`;
      }

      const [ventas, productos, variantes, estados] = await Promise.all([
        axios.get(endpoint, { withCredentials: true }),
        axios.get(`${import.meta.env.VITE_API_BASE_URL}products`, { withCredentials: true }),
        axios.get(`${import.meta.env.VITE_API_BASE_URL}products/variants`, { withCredentials: true }),
        axios.get(`${import.meta.env.VITE_API_BASE_URL}sales/status`, { withCredentials: true })
      ]);

      setVentasData(ventas.data);
      setProductosData(productos.data);
      setVariantesData(variantes.data);
      setEstadosVenta(estados.data);
    } catch (err) {
      console.error('Error cargando datos:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, [user]);

  // Filtrar ventas por rango de fechas, estado y cliente
  const ventasFiltradas = useMemo(() => {
    return ventasData.filter(venta => {
      // Filtro por fecha
      const fechaVenta = new Date(venta.fecha);
      const inicio = new Date(fechaInicio);
      const fin = new Date(fechaFin);
      fin.setHours(23, 59, 59);
      const cumpleFecha = fechaVenta >= inicio && fechaVenta <= fin;
      
      // Filtro por estado
      const cumpleEstado = filtroEstado === 'todos' || venta.estado === parseInt(filtroEstado);
      
      // Filtro por cliente
      const cumpleCliente = !filtroCliente || 
        venta.nombre_cliente?.toLowerCase().includes(filtroCliente.toLowerCase()) ||
        venta.dni_cliente?.includes(filtroCliente);
      
      return cumpleFecha && cumpleEstado && cumpleCliente;
    });
  }, [ventasData, fechaInicio, fechaFin, filtroEstado, filtroCliente]);

  // ESTADÍSTICAS GENERALES
  const statsGenerales = useMemo(() => {
    const totalVentas = ventasFiltradas.length;
    const totalIngresos = ventasFiltradas.reduce((sum, v) => sum + Number(v.monto_total), 0);
    const totalGanancias = ventasFiltradas.reduce((sum, v) => sum + Number(v.ganancia), 0);
    const promedioVenta = totalVentas > 0 ? totalIngresos / totalVentas : 0;
    const dineroPendiente = ventasFiltradas
      .filter(v => v.estado === 2 || v.estado === 6 || v.estado === 7 || v.estado === 8)
      .reduce((sum, v) => sum + Number(v.monto_total), 0);
    const ventasAnuladas = ventasFiltradas
      .filter(v => v.estado === 5)
      .reduce((sum, v) => sum + Number(v.monto_total), 0);

    

    return {
      totalVentas,
      totalIngresos,
      totalGanancias,
      promedioVenta,
      dineroPendiente,
      ventasAnuladas
    };
  }, [ventasFiltradas]);

  // VENTAS POR PERÍODO (día/mes/año)
  const ventasPorPeriodo = useMemo(() => {
    const grupos = {};

    ventasFiltradas.forEach(venta => {
      const fecha = new Date(venta.fecha);
      let key;

      if (tipoVista === 'dia') {
        key = fecha.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' });
      } else if (tipoVista === 'mes') {
        key = fecha.toLocaleDateString('es-ES', { month: 'short', year: 'numeric' });
      } else {
        key = fecha.getFullYear().toString();
      }

      if (!grupos[key]) {
        grupos[key] = { periodo: key, ventas: 0, ingresos: 0, ganancias: 0 };
      }

      grupos[key].ventas += 1;
      grupos[key].ingresos += Number(venta.monto_total);
      grupos[key].ganancias += Number(venta.ganancia);
    });

    return Object.values(grupos).sort((a, b) => {
      // Ordenar cronológicamente
      return a.periodo.localeCompare(b.periodo);
    });
  }, [ventasFiltradas, tipoVista]);

  // TOP PRODUCTOS MÁS VENDIDOS
  const topProductos = useMemo(() => {
    const productosCount = {};

    // Primero necesitamos cargar los detalles de cada venta
    ventasFiltradas.forEach(venta => {
      if (venta.detalleventa && venta.detalleventa.length > 0) {
        venta.detalleventa.forEach(detalle => {
            console.log(detalle);
          const varianteId = detalle.variante_producto_id;
          const variante = variantesData.find(v => v.id === varianteId);
          
          if (variante) {
            const producto = productosData.find(p => p.id === variante.producto_id);
            const productoNombre = producto?.titulo || 'Desconocido';

            if (!productosCount[productoNombre]) {
              productosCount[productoNombre] = {
                nombre: productoNombre,
                cantidad: 0,
                ingresos: 0
              };
            }

            productosCount[productoNombre].cantidad += Number(detalle.cantidad);
            productosCount[productoNombre].ingresos += Number(detalle.subtotal);
          }
        });
      }
    });

    return Object.values(productosCount)
      .sort((a, b) => b.cantidad - a.cantidad)
      .slice(0, 10);
  }, [ventasFiltradas, variantesData, productosData]);

  // VENTAS POR ESTADO
  const ventasPorEstado = useMemo(() => {
    const estados = {};

    ventasFiltradas.forEach(venta => {
      const estadoNombre = estadosVenta.find(e => e.id === venta.estado)?.estado || 'Desconocido';
      
      if (!estados[estadoNombre]) {
        estados[estadoNombre] = { nombre: estadoNombre, cantidad: 0, monto: 0 };
      }

      estados[estadoNombre].cantidad += 1;
      estados[estadoNombre].monto += Number(venta.monto_total);
    });

    return Object.values(estados);
  }, [ventasFiltradas, estadosVenta]);

  const ventasPorVendedor = useMemo(() => {
    if (getRoleName(user?.role_id) !== 'Admin') return [];

    const vendedores = {};

    ventasFiltradas.forEach(venta => {
      const vendedorId = venta.vendedor_id || 'sin-asignar';
      const vendedorNombre = venta.usuarios?.username || 'Sin asignar';
      
      if (!vendedores[vendedorId]) {
        vendedores[vendedorId] = {
          vendedor: vendedorNombre,
          ventas: 0,
          ingresos: 0,
          ganancias: 0
        };
      }

      vendedores[vendedorId].ventas += 1;
      vendedores[vendedorId].ingresos += Number(venta.monto_total);
      vendedores[vendedorId].ganancias += Number(venta.ganancia);
    });

    return Object.values(vendedores).sort((a, b) => b.ingresos - a.ingresos);
  }, [ventasFiltradas, user]);

  const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316'];

  const statsCards = [
    {
      title: 'Total Ventas',
      value: statsGenerales.totalVentas,
      icon: 'bi-cart-check-fill',
      color: '#6366f1',
    },
    {
      title: 'Ingresos Totales',
      value: `$${statsGenerales.totalIngresos.toFixed(2)}`,
      icon: 'bi-cash-coin',
      color: '#10b981',
    },
    {
      title: 'Ganancias Totales',
      value: `$${statsGenerales.totalGanancias.toFixed(2)}`,
      icon: 'bi-graph-up-arrow',
      color: '#ec4899',
    },
    {
      title: 'Dinero pendiente',
      value: `$${statsGenerales.dineroPendiente.toFixed(2)}`,
      icon: 'bi-calculator',
      color: '#f59e0b',
    },
    {
      title: 'Dinero de Ventas Anuladas',
      value: `$${statsGenerales.ventasAnuladas.toFixed(2)}`,
      icon: 'bi-graph-down-arrow',
      color: '#610000ff',
    },
  ];

  if (loading) {
    return (
      <div className="productos-dark">
        <Container fluid className="py-5 text-center">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Cargando...</span>
          </div>
          <p className="text-muted-light mt-3">Cargando estadísticas...</p>
        </Container>
      </div>
    );
  }

  return (
    <div className="productos-dark">
      {/* Header */}
      <div className="productos-header">
        <Container fluid>
          <Row className="align-items-center">
            <Col>
              <h5 className="mb-1 fw-semibold">Estadísticas de Ventas</h5>
              <p className="text-muted-light mb-0 small">
                Análisis detallado de tus ventas
              </p>
            </Col>
            <Col xs="auto">
              <button
                className="btn btn-outline-light btn-sm"
                onClick={cargarDatos}
              >
                <i className="bi bi-arrow-clockwise me-2"></i>Actualizar
              </button>
            </Col>
          </Row>
        </Container>
      </div>

      <Container fluid className="py-4">
        {/* Filtros */}
        <Row className="mb-4">
          <Col>
            <Card className="table-card-dark">
              <Card.Body>
                <Row className="g-3 align-items-end">
                  <Col md={2}>
                    <Form.Group>
                      <Form.Label className="form-label-dark-sm">Fecha Inicio</Form.Label>
                      <Form.Control
                        type="date"
                        className="form-control-dark"
                        value={fechaInicio}
                        onChange={(e) => setFechaInicio(e.target.value)}
                      />
                    </Form.Group>
                  </Col>
                  <Col md={2}>
                    <Form.Group>
                      <Form.Label className="form-label-dark-sm">Fecha Fin</Form.Label>
                      <Form.Control
                        type="date"
                        className="form-control-dark"
                        value={fechaFin}
                        onChange={(e) => setFechaFin(e.target.value)}
                      />
                    </Form.Group>
                  </Col>
                  <Col md={2}>
                    <Form.Group>
                      <Form.Label className="form-label-dark-sm">Vista por</Form.Label>
                      <Form.Select
                        className="form-control-dark"
                        value={tipoVista}
                        onChange={(e) => setTipoVista(e.target.value)}
                      >
                        <option value="dia">Día</option>
                        <option value="mes">Mes</option>
                        <option value="año">Año</option>
                      </Form.Select>
                    </Form.Group>
                  </Col>
                  <Col md={2}>
                    <Form.Group>
                      <Form.Label className="form-label-dark-sm">Estado</Form.Label>
                      <Form.Select
                        className="form-control-dark"
                        value={filtroEstado}
                        onChange={(e) => setFiltroEstado(e.target.value)}
                      >
                        <option value="todos">Todos</option>
                        {estadosVenta.map(estado => (
                          <option key={estado.id} value={estado.id}>{estado.estado}</option>
                        ))}
                      </Form.Select>
                    </Form.Group>
                  </Col>
                  <Col md={2}>
                    <Form.Group>
                      <Form.Label className="form-label-dark-sm">Cliente</Form.Label>
                      <Form.Control
                        type="text"
                        className="form-control-dark"
                        placeholder="Nombre o DNI"
                        value={filtroCliente}
                        onChange={(e) => setFiltroCliente(e.target.value)}
                      />
                    </Form.Group>
                  </Col>
                  <Col md={2}>
                    <button
                      className="btn btn-outline-secondary w-100"
                      onClick={() => {
                        const date = new Date();
                        date.setDate(date.getDate() - 30);
                        setFechaInicio(date.toISOString().split('T')[0]);
                        setFechaFin(new Date().toISOString().split('T')[0]);
                        setTipoVista('dia');
                        setFiltroEstado('todos');
                        setFiltroCliente('');
                      }}
                    >
                      <i className="bi bi-arrow-clockwise me-2"></i>
                      Limpiar
                    </button>
                  </Col>
                </Row>
              </Card.Body>
            </Card>
          </Col>
        </Row>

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

        {/* Gráficos principales */}
        <Row className="g-4 mb-4">
          {/* Ventas e Ingresos por Período */}
          <Col lg={8}>
            <Card className="table-card-dark">
              <Card.Body>
                <h6 className="table-title mb-4">
                  <i className="bi bi-bar-chart me-2"></i>
                  Ventas e Ingresos por {tipoVista === 'dia' ? 'Día' : tipoVista === 'mes' ? 'Mes' : 'Año'}
                </h6>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={ventasPorPeriodo}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2d3561" />
                    <XAxis dataKey="periodo" stroke="#9ca3af" />
                    <YAxis stroke="#9ca3af" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1B2241',
                        border: '1px solid #2d3561',
                        borderRadius: '8px',
                        color: '#fff'
                      }}
                    />
                    <Legend />
                    <Bar
                      dataKey="ingresos"
                      fill="#10b981"
                      name="Ingresos ($)"
                      radius={[8, 8, 0, 0]}
                    />
                    <Bar
                      dataKey="ganancias"
                      fill="#ec4899"
                      name="Ganancias ($)"
                      radius={[8, 8, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </Card.Body>
            </Card>
          </Col>

          {/* Ventas por Estado */}
          <Col lg={4}>
            <Card className="table-card-dark">
              <Card.Body>
                <h6 className="table-title mb-4">
                  <i className="bi bi-pie-chart me-2"></i>
                  Ventas por Estado
                </h6>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={ventasPorEstado}
                      dataKey="cantidad"
                      nameKey="nombre"
                      cx="50%"
                      cy="50%"
                      outerRadius={100}
                      label={(entry) => entry.nombre}
                    >
                      {ventasPorEstado.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffffff',
                        border: '1px solid #1c35c2ff',
                        borderRadius: '8px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </Card.Body>
            </Card>
          </Col>
        </Row>

        {/* Top Productos y Vendedores */}
        <Row className="g-4">
          {/* Top 10 Productos */}
          <Col lg={getRoleName(user?.role_id) === 'Admin' ? 6 : 12}>
            <Card className="table-card-dark">
              <Card.Body>
                <h6 className="table-title mb-4">
                  <i className="bi bi-trophy me-2"></i>
                  Top 10 Productos Más Vendidos
                </h6>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={topProductos} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#2d3561" />
                    <XAxis type="number" stroke="#9ca3af" />
                    <YAxis dataKey="nombre" type="category" width={150} stroke="#9ca3af" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1B2241',
                        border: '1px solid #2d3561',
                        borderRadius: '8px',
                        color: '#fff'
                      }}
                    />
                    <Bar dataKey="cantidad" fill="#6366f1" name="Cantidad Vendida" />
                  </BarChart>
                </ResponsiveContainer>
              </Card.Body>
            </Card>
          </Col>

          {/* Ventas por Vendedor (Solo Admin) */}
          {getRoleName(user?.role_id) === 'Admin' && ventasPorVendedor.length > 0 && (
            <Col lg={6}>
              <Card className="table-card-dark">
                <Card.Body>
                  <h6 className="table-title mb-4">
                    <i className="bi bi-people me-2"></i>
                    Ventas por Vendedor
                  </h6>
                  <div className="table-responsive">
                    <table className="table-dark-custom">
                      <thead>
                        <tr>
                          <th>Vendedor</th>
                          <th className="text-center">Ventas</th>
                          <th className="text-end">Ingresos</th>
                          <th className="text-end">Ganancias</th>
                        </tr>
                      </thead>
                      <tbody>
                        {ventasPorVendedor.map((vendedor, idx) => (
                          <tr key={idx}>
                            <td>
                              <div className="d-flex align-items-center gap-2">
                                <div
                                  className="stat-icon-large"
                                  style={{
                                    background: `${COLORS[idx % COLORS.length]}20`,
                                    color: COLORS[idx % COLORS.length],
                                    width: '32px',
                                    height: '32px',
                                    fontSize: '14px'
                                  }}
                                >
                                  <i className="bi bi-person"></i>
                                </div>
                                {vendedor.vendedor}
                              </div>
                            </td>
                            <td className="text-center">
                              <span className="badge bg-primary">{vendedor.ventas}</span>
                            </td>
                            <td className="text-end text-success fw-semibold">
                             ${vendedor.ingresos.toFixed(2)}
                            </td>
                            <td className="text-end text-info fw-semibold">
                             ${vendedor.ganancias.toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card.Body>
              </Card>
            </Col>
          )}
        </Row>
      </Container>
    </div>
  );
}