import { Container, Row, Col, Card, Button, Form } from 'react-bootstrap';
import { useState, useEffect } from 'react';
import React from 'react';
import axios from 'axios';
import './dashboard.css';
import Swal from 'sweetalert2';

export default function Pedidos() {
  const [productosData, setProductosData] = useState([]);
  const [variantesData, setVariantesData] = useState([]);
  const [tallasData, setTallasData] = useState([]);
  const [coloresData, setColoresData] = useState([]);

  // Form States
  const [formPedido, setFormPedido] = useState({
    nombre_cliente: '',
    dni_cliente: '',
    numero_cliente: '',
    codigo_identificador: '',
    agencia: '',
    monto_total: 0,
    monto_adelantado: 0,
    saldo_pendiente: 0
  });

  const [productosPedido, setProductosPedido] = useState([]);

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
    cargarProductos();
    cargarVariantes();
    cargarTallas();
    cargarColores();
  }, []);

  const agregarProductoPedido = React.useCallback(() => {
    setProductosPedido(prevProductos => [...prevProductos, {
      variante_producto: '',
      cantidad: 1,
      precio_unitario: 0,
      subtotal: 0
    }]);
  }, []);

  const eliminarProductoPedido = React.useCallback((index) => {
    setProductosPedido(prevProductos => {
      const productosFiltrados = prevProductos.filter((_, i) => i !== index);

      // Recalcular totales
      const total = productosFiltrados.reduce((sum, p) => sum + (Number(p.subtotal) || 0), 0);
      const adelantado = Number(formPedido.monto_adelantado) || 0;
      const saldo = Math.max(0, total - adelantado);

      setFormPedido(prev => ({
        ...prev,
        monto_total: total,
        saldo_pendiente: saldo
      }));

      return productosFiltrados;
    });
  }, [formPedido.monto_adelantado]);

  const actualizarProductoPedido = React.useCallback((index, field, value) => {
    setProductosPedido(prevProductos => {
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

      // Recalcular totales
      const total = nuevosProductos.reduce((sum, p) => sum + (Number(p.subtotal) || 0), 0);
      const adelantado = Number(formPedido.monto_adelantado) || 0;
      const saldo = Math.max(0, total - adelantado);

      setFormPedido(prev => ({
        ...prev,
        monto_total: total,
        saldo_pendiente: saldo
      }));

      return nuevosProductos;
    });
  }, [variantesData, formPedido.monto_adelantado]);

  const getVarianteInfo = (varianteId) => {
    const variante = variantesData.find(v => v.id === varianteId);
    if (!variante) return { producto: 'N/A', talla: 'N/A', color: 'N/A', esML: false };

    const producto = productosData.find(p => p.id === variante.producto_id);
    const talla = tallasData.find(t => t.id === variante.talla_id);
    const color = coloresData.find(c => c.id === variante.color_id);

    // Detectar si es manga larga
    const esML = producto?.titulo?.toLowerCase().includes('manga larga') || false;

    return {
      producto: producto?.titulo || 'N/A',
      talla: talla?.nombre || 'N/A',
      color: color?.nombre || 'N/A',
      colorHex: color?.hex || '#ccc',
      esML
    };
  };

  const generarMensajePedido = () => {
    if (productosPedido.length === 0) {
      return 'Agrega productos para ver la vista previa...';
    }

    // Formatear teléfono (separar de 3 en 3 si tiene 9 dígitos)
    const formatearTelefono = (tel) => {
      const numeros = tel.replace(/\D/g, '');
      if (numeros.length === 9) {
        return `${numeros.slice(0, 3)} ${numeros.slice(3, 6)} ${numeros.slice(6, 9)}`;
      }
      return tel;
    };

    // Agrupar productos por nombre de producto y talla
    const productosAgrupados = {};

    productosPedido.forEach(prod => {
      const info = getVarianteInfo(parseInt(prod.variante_producto));
      const nombreProducto = info.producto;
      const talla = info.talla;

      if (!productosAgrupados[nombreProducto]) {
        productosAgrupados[nombreProducto] = {};
      }

      if (!productosAgrupados[nombreProducto][talla]) {
        productosAgrupados[nombreProducto][talla] = [];
      }

      // Agregar color con cantidad y si es ML
      for (let i = 0; i < prod.cantidad; i++) {
        productosAgrupados[nombreProducto][talla].push({
          color: info.color,
          esML: info.esML
        });
      }
    });

    // Determinar si hay múltiples tallas
    let totalTallas = 0;
    Object.keys(productosAgrupados).forEach(nombreProducto => {
      totalTallas += Object.keys(productosAgrupados[nombreProducto]).length;
    });
    const multipleTallas = totalTallas > 1;

    // Construir mensaje
    let mensaje = '';

    // Productos agrupados
    Object.keys(productosAgrupados).forEach((nombreProducto, indexProducto) => {
      const codigo = formPedido.codigo_identificador ? ` ${formPedido.codigo_identificador}` : '';
      mensaje += `*${nombreProducto.toUpperCase().replaceAll('MANGA LARGA', '').trim()}${codigo}*\n`;


      const tallas = productosAgrupados[nombreProducto];
      const tallasKeys = Object.keys(tallas);

      tallasKeys.forEach((talla, indexTalla) => {
        tallas[talla].forEach(item => {
          const mlTag = item.esML ? ' *MLARGA*' : '';
          mensaje += `1 ${item.color.toUpperCase()}${mlTag}\n`;
        });

        // Si es la última talla del último producto y NO hay múltiples tallas, agregar agencia
        const esUltimaTalla = indexTalla === tallasKeys.length - 1;
        const esUltimoProducto = indexProducto === Object.keys(productosAgrupados).length - 1;

        if (!multipleTallas && esUltimaTalla && esUltimoProducto && formPedido.agencia) {
          mensaje += `TALLA ${talla} - ${formPedido.agencia.toUpperCase()}\n`;
        } else {
          mensaje += `TALLA ${talla}\n\n`;
        }
      });

      // Salto de línea entre productos
      if (indexProducto < Object.keys(productosAgrupados).length - 1) {
        mensaje += '';
      }
    });

    // Si hay múltiples tallas, agregar agencia aquí
    if (multipleTallas && formPedido.agencia) {
      mensaje += `${formPedido.agencia.toUpperCase()}\n`;
    }

    // Información del cliente
    if (formPedido.nombre_cliente) {
      mensaje += `\n${formPedido.nombre_cliente}\n`;
    }
    if (formPedido.dni_cliente) {
      mensaje += `DNI ${formPedido.dni_cliente}\n`;
    }
    if (formPedido.numero_cliente) {
      mensaje += `${formatearTelefono(formPedido.numero_cliente)}\n`;
    }
    if (formPedido.agencia) {
      mensaje += `SHALOM ${formPedido.agencia.toUpperCase()}\n`;
    }

    mensaje += '\n';

    // Totales (sin decimales si son .00)
    const formatearPrecio = (precio) => {
      const num = Number(precio);
      return num % 1 === 0 ? num.toFixed(0) : num.toFixed(2);
    };

    mensaje += `*TOTAL$${formatearPrecio(formPedido.monto_total)}*\n`;
    mensaje += `*ADELANTO$${formatearPrecio(formPedido.monto_adelantado)}*\n`;
    mensaje += `*SALDO$${formatearPrecio(formPedido.saldo_pendiente)}*`;

    return mensaje;
  };

  const copiarMensajePedido = () => {
    if (productosPedido.length === 0) {
      Swal.fire({
        icon: 'warning',
        title: 'Sin productos',
        text: 'Agrega al menos un producto para generar el mensaje.',
        background: '#1B2241',
        color: '#fff'
      });
      return;
    }

    const mensaje = generarMensajePedido();

    navigator.clipboard.writeText(mensaje).then(() => {
      Swal.fire({
        icon: 'success',
        title: '¡Copiado!',
        text: 'Mensaje copiado al portapapeles',
        background: '#1B2241',
        color: '#fff',
        timer: 2000,
        showConfirmButton: false
      });
    }).catch(err => {
      console.error('Error al copiar:', err);
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'No se pudo copiar el mensaje',
        background: '#1B2241',
        color: '#fff'
      });
    });
  };

  const resetForm = () => {
    setFormPedido({
      nombre_cliente: '',
      dni_cliente: '',
      numero_cliente: '',
      codigo_identificador: '',
      agencia: '',
      monto_total: 0,
      monto_adelantado: 0,
      saldo_pendiente: 0
    });
    setProductosPedido([]);
  };

  const handleAdelantadoChange = (value) => {
    const adelantado = Math.max(0, Number(value) || 0);
    const total = formPedido.monto_total;
    const saldo = Math.max(0, total - adelantado);

    setFormPedido(prev => ({
      ...prev,
      monto_adelantado: adelantado,
      saldo_pendiente: saldo
    }));
  };

  return (
    <div className="productos-dark">
      {/* Header */}
      <div className="productos-header">
        <Container fluid>
          <Row className="align-items-center">
            <Col>
              <h5 className="mb-1 fw-semibold">Generar Pedido</h5>
              <p className="text-muted-light mb-0 small">Genera mensajes de pedidos con productos reales</p>
            </Col>
            <Col xs="auto">
              <button
                className="btn btn-outline-light btn-sm me-2"
                onClick={resetForm}
              >
                <i className="bi bi-arrow-clockwise me-2"></i>Limpiar
              </button>
              <button
                className="btn btn-primary-gradient btn-sm"
                onClick={copiarMensajePedido}
                disabled={productosPedido.length === 0}
              >
                <i className="bi bi-clipboard me-2"></i>Copiar Mensaje
              </button>
            </Col>
          </Row>
        </Container>
      </div>

      <Container fluid className="py-4">
        <Row className="g-4">
          {/* Formulario - Lado Izquierdo */}
          <Col lg={7}>
            <Card className="table-card-dark mb-4">
              <Card.Body>
                <div className="section-title mb-3">
                  <i className="bi bi-person-circle me-2"></i>
                  Información del Cliente
                </div>

                <Row className="g-3 mb-4">
                  <Col md={4}>
                    <Form.Group>
                      <Form.Label className="form-label-dark">Nombre Cliente</Form.Label>
                      <Form.Control
                        type="text"
                        className="form-control-dark"
                        placeholder="Nombre completo"
                        value={formPedido.nombre_cliente}
                        onChange={(e) => setFormPedido({ ...formPedido, nombre_cliente: e.target.value })}
                      />
                    </Form.Group>
                  </Col>

                  <Col md={4}>
                    <Form.Group>
                      <Form.Label className="form-label-dark">DNI Cliente</Form.Label>
                      <Form.Control
                        type="text"
                        className="form-control-dark"
                        placeholder="Documento de identidad"
                        value={formPedido.dni_cliente}
                        onChange={(e) => setFormPedido({ ...formPedido, dni_cliente: e.target.value })}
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
                        value={formPedido.numero_cliente}
                        onChange={(e) => setFormPedido({ ...formPedido, numero_cliente: e.target.value })}
                      />
                    </Form.Group>
                  </Col>

                  <Col md={6}>
                    <Form.Group>
                      <Form.Label className="form-label-dark">Código Identificador</Form.Label>
                      <Form.Control
                        type="text"
                        className="form-control-dark"
                        placeholder="Ej: XU1"
                        value={formPedido.codigo_identificador}
                        onChange={(e) => setFormPedido({ ...formPedido, codigo_identificador: e.target.value.toUpperCase() })}
                      />
                    </Form.Group>
                  </Col>

                  <Col md={6}>
                    <Form.Group>
                      <Form.Label className="form-label-dark">Agencia</Form.Label>
                      <Form.Control
                        type="text"
                        className="form-control-dark"
                        placeholder="Ej: SPEEDY"
                        value={formPedido.agencia}
                        onChange={(e) => setFormPedido({ ...formPedido, agencia: e.target.value })}
                      />
                    </Form.Group>
                  </Col>
                </Row>

                <div className="d-flex justify-content-between align-items-center mb-3">
                  <div className="section-title">
                    <i className="bi bi-box-seam me-2"></i>
                    Productos del Pedido
                  </div>
                  <Button
                    variant="outline-primary"
                    size="sm"
                    onClick={agregarProductoPedido}
                    className="btn-add-variant"
                  >
                    <i className="bi bi-plus-lg me-2"></i>
                    Agregar Producto
                  </Button>
                </div>

                {productosPedido.length === 0 ? (
                  <div className="empty-variants">
                    <i className="bi bi-inbox display-4 mb-3"></i>
                    <p>No hay productos agregados</p>
                    <small>Agrega productos a este pedido</small>
                  </div>
                ) : (
                  <div className="variantes-form-list mb-4">
                    {productosPedido.map((producto, index) => (
                      <div key={index} className="variante-form-item">
                        <div className="variante-form-header">
                          <span className="variante-number">Producto #{index + 1}</span>
                          <button
                            className="btn-remove-variant"
                            onClick={() => eliminarProductoPedido(index)}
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
                                value={producto.variante_producto || ''}
                                onChange={(e) => actualizarProductoPedido(index, 'variante_producto', e.target.value)}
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
                                onChange={(e) => actualizarProductoPedido(index, 'cantidad', e.target.value)}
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
                                onChange={(e) => actualizarProductoPedido(index, 'precio_unitario', e.target.value)}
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

                <div className="section-title mb-3">
                  <i className="bi bi-cash-coin me-2"></i>
                  Resumen de Pago
                </div>

                <Row className="g-3">
                  <Col md={4}>
                    <Form.Group>
                      <Form.Label className="form-label-dark">Monto Total</Form.Label>
                      <Form.Control
                        type="number"
                        step="0.01"
                        className="form-control-dark"
                        value={formPedido.monto_total}
                        onChange={(e) => {
                          const total = Math.max(0, Number(e.target.value) || 0);
                          const adelantado = Number(formPedido.monto_adelantado) || 0;
                          const saldo = Math.max(0, total - adelantado);

                          setFormPedido(prev => ({
                            ...prev,
                            monto_total: total,
                            saldo_pendiente: saldo
                          }));
                        }}
                      />
                    </Form.Group>
                    <Form.Text className="text-muted-light">
                      Monto total cobrado al cliente
                    </Form.Text>
                  </Col>

                  <Col md={4}>
                    <Form.Group>
                      <Form.Label className="form-label-dark">Total Adelantado</Form.Label>
                      <Form.Control
                        type="number"
                        step="0.01"
                        className="form-control-dark"
                        placeholder="0.00"
                        value={formPedido.monto_adelantado}
                        onChange={(e) => handleAdelantadoChange(e.target.value)}
                      />
                    </Form.Group>
                    <Form.Text className="text-muted-light">
                      Monto adelantado del cliente
                    </Form.Text>
                  </Col>

                  <Col md={4}>
                    <Form.Group>
                      <Form.Label className="form-label-dark">Saldo Pendiente</Form.Label>
                      <Form.Control
                        type="number"
                        step="0.01"
                        className="form-control-dark"
                        value={formPedido.saldo_pendiente}
                        readOnly
                      />
                      <Form.Text className="text-muted-light">
                        Saldo pendiente por pagar
                      </Form.Text>
                    </Form.Group>
                  </Col>
                </Row>
              </Card.Body>
            </Card>
          </Col>

          {/* Vista Previa - Lado Derecho */}
          <Col lg={5}>
            <Card className="table-card-dark" style={{ position: 'sticky', top: '20px' }}>
              <Card.Body>
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <div className="section-title">
                    <i className="bi bi-file-text me-2"></i>
                    Vista Previa del Mensaje
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={copiarMensajePedido}
                    disabled={productosPedido.length === 0}
                  >
                    <i className="bi bi-clipboard me-2"></i>
                    Copiar
                  </Button>
                </div>
                <div
                  style={{
                    background: '#fafafa',
                    border: '1px solid #e5e5e7',
                    borderRadius: '12px',
                    padding: '1.5rem',
                    fontFamily: 'monospace',
                    whiteSpace: 'pre-wrap',
                    color: '#1d1d1f',
                    fontSize: '0.875rem',
                    lineHeight: '1.6',
                    minHeight: '400px',
                    maxHeight: '70vh',
                    overflowY: 'auto'
                  }}
                >
                  {generarMensajePedido()}
                </div>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>
    </div>
  );
}