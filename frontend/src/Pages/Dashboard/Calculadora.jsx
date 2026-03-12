// PARTE 1: Antes del return() - Lógica y Estados (SIN imports externos)

import { useState, useEffect } from 'react';
import React from 'react';
import { Container, Row, Col, Card, Form } from 'react-bootstrap';
import './dashboard.css';

export default function CalculadoraGanancias() {
  const [productosData, setProductosData] = useState([]);
  const [variantesData, setVariantesData] = useState([]);
  const [tallasData, setTallasData] = useState([]);
  const [coloresData, setColoresData] = useState([]);

  // Form States
  const [formCalculo, setFormCalculo] = useState({
    monto_cobrado: 0,
    total_productos: 0,
    ganancia: 0
  });

  const [productosCalculo, setProductosCalculo] = useState([]);

  const cargarProductos = () => {
    fetch(`${import.meta.env.VITE_API_BASE_URL}products`, { credentials: 'include' })
      .then(response => response.json())
      .then(data => setProductosData(data))
      .catch(err => console.error(err));
  };

  const cargarVariantes = () => {
    fetch(`${import.meta.env.VITE_API_BASE_URL}products/variants`, { credentials: 'include' })
      .then(response => response.json())
      .then(data => setVariantesData(data))
      .catch(err => console.error(err));
  };

  const cargarTallas = () => {
    fetch(`${import.meta.env.VITE_API_BASE_URL}products/tallas`, { credentials: 'include' })
      .then(response => response.json())
      .then(data => setTallasData(data))
      .catch(err => console.error(err));
  };

  const cargarColores = () => {
    fetch(`${import.meta.env.VITE_API_BASE_URL}products/colores`, { credentials: 'include' })
      .then(response => response.json())
      .then(data => setColoresData(data))
      .catch(err => console.error(err));
  };

  useEffect(() => {
    cargarProductos();
    cargarVariantes();
    cargarTallas();
    cargarColores();
  }, []);

  const agregarProductoCalculo = React.useCallback(() => {
    setProductosCalculo(prevProductos => [...prevProductos, {
      variante_producto: '',
      cantidad: 1,
      precio_unitario: 0,
      subtotal: 0
    }]);
  }, []);

  const eliminarProductoCalculo = React.useCallback((index) => {
    setProductosCalculo(prevProductos => {
      const productosFiltrados = prevProductos.filter((_, i) => i !== index);
      
      // Recalcular totales
      const totalProductos = productosFiltrados.reduce((sum, p) => sum + (Number(p.subtotal) || 0), 0);
      const montoCobrado = Number(formCalculo.monto_cobrado) || 0;
      const ganancia = montoCobrado - totalProductos;

      setFormCalculo(prev => ({
        ...prev,
        total_productos: totalProductos,
        ganancia: ganancia
      }));

      return productosFiltrados;
    });
  }, [formCalculo.monto_cobrado]);

  const actualizarProductoCalculo = React.useCallback((index, field, value) => {
    setProductosCalculo(prevProductos => {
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
      const totalProductos = nuevosProductos.reduce((sum, p) => sum + (Number(p.subtotal) || 0), 0);
      const montoCobrado = Number(formCalculo.monto_cobrado) || 0;
      const ganancia = montoCobrado - totalProductos;

      setFormCalculo(prev => ({
        ...prev,
        total_productos: totalProductos,
        ganancia: ganancia
      }));

      return nuevosProductos;
    });
  }, [variantesData, formCalculo.monto_cobrado]);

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

  const resetForm = () => {
    setFormCalculo({
      monto_cobrado: 0,
      total_productos: 0,
      ganancia: 0
    });
    setProductosCalculo([]);
  };

  const handleMontoCobradoChange = (value) => {
    const montoCobrado = Math.max(0, Number(value) || 0);
    const totalProductos = formCalculo.total_productos;
    const ganancia = montoCobrado - totalProductos;
    
    setFormCalculo(prev => ({
      ...prev,
      monto_cobrado: montoCobrado,
      ganancia: ganancia
    }));
  };

  const formatearPrecio = (precio) => {
    const num = Number(precio);
    return num % 1 === 0 ? num.toFixed(0) : num.toFixed(2);
  };

  return (
    <div className="productos-dark">
      {/* Header */}
      <div className="productos-header">
        <Container fluid>
          <Row className="align-items-center">
            <Col>
              <h5 className="mb-1 fw-semibold">Calculadora de Ganancias</h5>
              <p className="text-muted-light mb-0 small">Calcula automáticamente tus ganancias por pedido</p>
            </Col>
            <Col xs="auto">
              <button
                className="btn btn-outline-light btn-sm"
                onClick={resetForm}
              >
                <i className="bi bi-arrow-clockwise me-2"></i>Limpiar
              </button>
            </Col>
          </Row>
        </Container>
      </div>

      <Container fluid className="py-4">
        <Row className="g-4">
          {/* Formulario - Lado Izquierdo */}
          <Col lg={8}>
            <Card className="table-card-dark mb-4">
              <Card.Body>
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <div className="section-title">
                    <i className="bi bi-box-seam me-2"></i>
                    Productos Vendidos
                  </div>
                  <button
                    className="btn btn-primary-gradient btn-sm"
                    onClick={agregarProductoCalculo}
                  >
                    <i className="bi bi-plus-lg me-2"></i>
                    Agregar Producto
                  </button>
                </div>

                {productosCalculo.length === 0 ? (
                  <div className="empty-variants">
                    <i className="bi bi-inbox display-4 mb-3"></i>
                    <p>No hay productos agregados</p>
                    <small>Agrega productos para calcular las ganancias</small>
                  </div>
                ) : (
                  <div className="variantes-form-list mb-4">
                    {productosCalculo.map((producto, index) => (
                      <div key={index} className="variante-form-item">
                        <div className="variante-form-header">
                          <span className="variante-number">Producto #{index + 1}</span>
                          <button
                            className="btn-remove-variant"
                            onClick={() => eliminarProductoCalculo(index)}
                          >
                            <i className="bi bi-trash"></i>
                          </button>
                        </div>

                        <Row className="g-3">
                          <Col md={6}>
                            <Form.Group>
                              <Form.Label className="form-label-dark-sm">Variante Producto *</Form.Label>
                              <Form.Select
                                className="form-control-dark"
                                value={producto.variante_producto || ''}
                                onChange={(e) => actualizarProductoCalculo(index, 'variante_producto', e.target.value)}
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
                                onChange={(e) => actualizarProductoCalculo(index, 'cantidad', e.target.value)}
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
                                onChange={(e) => actualizarProductoCalculo(index, 'precio_unitario', e.target.value)}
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
                  <i className="bi bi-calculator me-2"></i>
                  Cálculo de Ganancia
                </div>

                <Row className="g-3">
                  <Col md={4}>
                    <Form.Group>
                      <Form.Label className="form-label-dark">Total Cobrado</Form.Label>
                      <Form.Control
                        type="number"
                        step="0.01"
                        className="form-control-dark"
                        placeholder="0.00"
                        value={formCalculo.monto_cobrado}
                        onChange={(e) => handleMontoCobradoChange(e.target.value)}
                      />
                      <Form.Text className="text-muted-light">
                        Ingresa el monto total cobrado
                      </Form.Text>
                    </Form.Group>
                  </Col>

                  <Col md={4}>
                    <Form.Group>
                      <Form.Label className="form-label-dark">Costo Total</Form.Label>
                      <Form.Control
                        type="number"
                        step="0.01"
                        className="form-control-dark"
                        value={formCalculo.total_productos}
                        readOnly
                      />
                      <Form.Text className="text-muted-light">
                        Costo total de prendas
                      </Form.Text>
                    </Form.Group>
                  </Col>

                  <Col md={4}>
                    <Form.Group>
                      <Form.Label className="form-label-dark">Ganancias</Form.Label>
                      <Form.Control
                        type="number"
                        step="0.01"
                        className="form-control-dark"
                        value={formCalculo.ganancia}
                        readOnly
                        style={{
                          fontWeight: '700',
                          fontSize: '1rem',
                          color: formCalculo.ganancia >= 0 ? '#059669' : '#dc2626'
                        }}
                      />
                      <Form.Text className="text-muted-light">
                        Ganancia estimada
                      </Form.Text>
                    </Form.Group>
                  </Col>
                </Row>
              </Card.Body>
            </Card>
          </Col>

          {/* Resumen - Lado Derecho */}
          <Col lg={4}>
            <Card className="table-card-dark" style={{ position: 'sticky', top: '20px' }}>
              <Card.Body>
                <div className="section-title mb-4">
                  <i className="bi bi-graph-up me-2"></i>
                  Resumen de Ganancia
                </div>

                <div className="mb-4">
                  <div className="detail-group mb-3">
                    <div className="detail-label" style={{ color: '#86868b', fontSize: '0.75rem', fontWeight: '600', textTransform: 'uppercase', marginBottom: '0.5rem' }}>
                    Total Cobrado
                    </div>
                    <div className="detail-value" style={{ color: '#1d1d1f', fontSize: '1.5rem', fontWeight: '700' }}>
                     $ {formatearPrecio(formCalculo.monto_cobrado)}
                    </div>
                  </div>

                  <div className="detail-group mb-3">
                    <div className="detail-label" style={{ color: '#86868b', fontSize: '0.75rem', fontWeight: '600', textTransform: 'uppercase', marginBottom: '0.5rem' }}>
                      Total Productos
                    </div>
                    <div className="detail-value" style={{ color: '#1d1d1f', fontSize: '1.5rem', fontWeight: '700' }}>
                     $ {formatearPrecio(formCalculo.total_productos)}
                    </div>
                  </div>

                  <hr style={{ borderColor: '#e5e5e7', margin: '1.5rem 0' }} />

                  <div className="detail-group">
                    <div className="detail-label" style={{ color: '#86868b', fontSize: '0.75rem', fontWeight: '600', textTransform: 'uppercase', marginBottom: '0.5rem' }}>
                      Ganancias Totales
                    </div>
                    <div 
                      className="detail-value" 
                      style={{ 
                        fontSize: '2rem', 
                        fontWeight: '700',
                        color: formCalculo.ganancia >= 0 ? '#059669' : '#dc2626'
                      }}
                    >
                     $ {formatearPrecio(formCalculo.ganancia)}
                    </div>
                    {formCalculo.ganancia < 0 && (
                      <small style={{ color: '#dc2626', fontSize: '0.75rem', marginTop: '0.5rem', display: 'block' }}>
                        ⚠️ Pérdida detectada
                      </small>
                    )}
                  </div>
                </div>

                {productosCalculo.length > 0 && (
                  <>
                    <div className="section-title mb-3" style={{ fontSize: '0.875rem' }}>
                      <i className="bi bi-list-ul me-2"></i>
                      Productos ({productosCalculo.length})
                    </div>
                    <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                      {productosCalculo.map((producto, index) => {
                        const info = getVarianteInfo(parseInt(producto.variante_producto));
                        return (
                          <div 
                            key={index} 
                            style={{
                              background: '#fafafa',
                              border: '1px solid #e5e5e7',
                              borderRadius: '8px',
                              padding: '0.75rem',
                              marginBottom: '0.5rem'
                            }}
                          >
                            <div style={{ fontSize: '0.8125rem', fontWeight: '600', color: '#1d1d1f', marginBottom: '0.25rem' }}>
                              {info.producto}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: '#86868b' }}>
                              {info.talla} • {info.color} • Cant: {producto.cantidad}
                            </div>
                            <div style={{ fontSize: '0.875rem', fontWeight: '600', color: '#059669', marginTop: '0.25rem' }}>
                             $ {formatearPrecio(producto.subtotal)}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>
    </div>
  );
}
