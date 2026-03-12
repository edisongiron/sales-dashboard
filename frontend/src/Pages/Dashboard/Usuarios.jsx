import { Container, Row, Col, Card, Modal, Form, Button } from 'react-bootstrap';
import { useState, useEffect } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  getFilteredRowModel,
  flexRender
} from '@tanstack/react-table';

import axios from 'axios';
import swal from 'sweetalert2'
import './dashboard.css';

export default function Usuarios() {
  const [usersData, setUsersData] = useState([]);
  const [rolesData, setRolesData] = useState([]);

  // react table states
  const [sorting, setSorting] = useState([]);
  const [globalFilter, setGlobalFilter] = useState('');

  // modals states
  const [showUsersModal, setShowUsersModal] = useState(false);
  const [showEditUsersModal, setShowEditUsersModal] = useState(false);

  // form states
  const [selectedUser, setSelectedUser] = useState(null);
  const [formUsers, setFormUsers] = useState({
    username: '',
    password: '',
    role_id: ''
  });

  const [formEditUsers, setFormEditUsers] = useState({
    username: selectedUser?.username || '',
    role_id: selectedUser?.role_id || '',
    oldPassword: '',
    newPassword: ''
  });

  const loadUsers = () => {
    axios.get(`${import.meta.env.VITE_API_BASE_URL}users`, { withCredentials: true })
      .then(response => setUsersData(response.data))
      .catch(err => console.error(err));
  };

  const loadRoles = () => {
    axios.get(`${import.meta.env.VITE_API_BASE_URL}users/roles`, { withCredentials: true })
      .then(response => setRolesData(response.data))
      .catch(err => console.error(err));
  };

  useEffect(() => {
    loadUsers();
    loadRoles();
    if (selectedUser) {
      setFormEditUsers({
        username: selectedUser?.username,
        role_id: selectedUser?.role_id || '',
        oldPassword: '',
        newPassword: ''
      });
    }
  }, [selectedUser]);

  const handleSaveUser = async () => {
    try {
      let response = await axios.post(`${import.meta.env.VITE_API_BASE_URL}users/register`, formUsers, { withCredentials: true });
      if (response.status === 201) {
        swal.fire({
          icon: 'success',
          color: '#fff',
          background: '#1B2241',
          title: 'Usuario creado correctamente!'
        });
      } else {
        swal.fire({
          icon: 'error',
          background: '#1B2241',
          color: '#fff',
          title: 'Usuario no creado!'
        });
      }
      loadUsers();
      setShowUsersModal(false);
      setFormUsers({ username: '', password: '', role_id: '' });

    } catch (err) {
      console.error(err);
    }
  };

  const handleEditUser = async () => {
    try {
      const userId = selectedUser.id;

      await axios.put(`${import.meta.env.VITE_API_BASE_URL}users/${userId}`, { username: formEditUsers.username, role_id: formEditUsers.role_id }, { withCredentials: true });

      if (formEditUsers.newPassword) {
        await axios.put(`${import.meta.env.VITE_API_BASE_URL}users/changepassword/${userId}`, {
          oldPassword: formEditUsers.oldPassword,
          newPassword: formEditUsers.newPassword
        }, { withCredentials: true });
      }


      loadUsers();
      setShowEditUsersModal(false);

      setFormUsers({ username: '', oldPassword: '', newPassword: '' });
      setSelectedUser(null);

      swal.fire({
        icon: 'success',
        background: '#1B2241',
        color: '#fff',
        title: 'Usuario editado correctamente!'
      });

    } catch (err) {
      setShowEditUsersModal(false);
      swal.fire({
        icon: 'error',
        background: '#1B2241',
        color: '#fff',
        title: 'El usuario no pudo ser editado.',
        text: err.response?.data?.message || 'Ha ocurrido un error inesperado.'
      });
    }
  };


  const handleDeleteUsers = async (user) => {
    try {
      const result = await swal.fire({
        title: '¿Estás seguro de eliminar el usuario?',
        text: "Esta acción no se puede deshacer.",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        background: '#1e1e2f',
        color: '#fff',
        cancelButtonColor: '#6c757d',
        confirmButtonText: 'Sí, eliminar',
      })

      if (result.isConfirmed) {
        const response = await axios.delete(`${import.meta.env.VITE_API_BASE_URL}users/${user.id}`, { withCredentials: true });

        if (response.status === 200) {
          loadUsers();
          swal.fire({
            title: 'Eliminado!',
            icon: 'success',
            background: '#1B2241',
            color: '#fff',
            text: '¡Eliminado correctamente!',
          })
        }
      }

    } catch (err) {
      swal.fire({
        title: 'Error',
        icon: 'error',
        background: '#1B2241',
        color: '#fff',
        text: err.response?.data?.message || 'Error al eliminar el usuario.',
      })
    }
  }


  const statsCards = [
    {
      title: 'Total Usuarios',
      value: usersData.length,
      icon: 'bi-people-fill',
      color: '#6366f1',
    },
    {
      title: 'Tiendas',
      value: usersData.filter(u => u.role_id === 2).length,
      icon: 'bi-person-badge-fill',
      color: '#3b82f6',
    },
    {
      title: 'Administradores',
      value: usersData.filter(u => u.role_id === 1).length,
      icon: 'bi-shield-check',
      color: '#b90000ff',
    },
    {
      title: 'Proveedores',
      value: usersData.filter(u => u.role_id === 4).length,
      icon: 'bi-box-seam',
      color: '#f59e0b',
    },
  ];

  const roleMap = {
    1: 'Admin',
    2: 'Tienda',
    4: 'Proveedor'
  };

  const getRoleColor = (rol) => {
    switch (rol) {
      case 'Admin': return '#ef4444';
      case 'Proveedor': return '#f59e0b';
      case 'Tienda': return '#3b82f6';
      default: return '#6b7280';
    }
  };

  const getAvatarColor = (index) => {
    const colors = [
      'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
      'linear-gradient(135deg, #ec4899 0%, #f43f5e 100%)',
      'linear-gradient(135deg, #10b981 0%, #059669 100%)',
      'linear-gradient(135deg, #f59e0b 0%, #ea580c 100%)',
      'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
    ];
    return colors[index % colors.length];
  };

  const getRoleName = (rol) => {
    if (!rol) return null;
    if (typeof rol === 'string') return rol;
    const roleMap = { 1: 'Admin', 2: 'Tienda', 4: 'Proveedor' };
    return roleMap[rol];
  };

  const columns = [
    {
      accessorKey: 'username',
      header: 'Usuario',
      cell: ({ row, table }) => {
        const user = row.original;
        const index = table.getSortedRowModel().rows.findIndex(r => r.id === row.id);
        return (
          <div className="d-flex align-items-center">
            <div
              className="user-avatar-table"
              style={{ background: getAvatarColor(index) }}
            >
              {user.avatar || user.username.trim().split(/\s+/).map(w => w[0].toUpperCase()).join('').slice(0, 2)}
            </div>
            <div>
              <div className="user-name">{user.username}</div>
              <div className="user-id">ID: {user.id}</div>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: 'role_id',
      header: 'Rol',
      cell: ({ getValue }) => {
        const rol = getValue()
        return (
          <span
            className="role-badge"
            style={{
              background: `${getRoleColor(roleMap[rol])}20`,
              color: getRoleColor(roleMap[rol]),
              border: `1px solid ${getRoleColor(roleMap[rol])}40`
            }}
          >
            <i className="bi bi-circle-fill me-1" style={{ fontSize: '0.5rem' }}></i>
            {roleMap[rol]}
          </span>
        );
      },
    },
    {
      accessorKey: 'estado',
      header: 'Estado',
      cell: ({ getValue }) => {
        const estado = getValue() || 'Activo';
        return (
          <span className={`status-badge ${estado === 'Activo' ? 'status-active' : 'status-inactive'}`}>
            <i className={`bi ${estado === 'Activo' ? 'bi-check-circle-fill' : 'bi-x-circle-fill'} me-1`}></i>
            {estado}
          </span>
        );
      },
    },
    {
      id: 'acciones',
      header: 'Acciones',
      cell: ({ row }) => (
        <div className="d-flex gap-2 justify-content-center">
          <button className="btn-action btn-edit" title="Editar" onClick={() => {
            setSelectedUser(row.original);
            setShowEditUsersModal(true);
          }
          }>
            <i className="bi bi-pencil"></i>
          </button>
          <button
            className="btn-action btn-delete"
            title="Eliminar"
            onClick={() => handleDeleteUsers(row.original)}>
            <i className="bi bi-trash"></i>
          </button>
        </div>
      ),
      enableSorting: false,
    },
  ];

  const table = useReactTable({
    data: usersData,
    columns,
    state: {
      sorting,
      globalFilter,
    },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    initialState: {
      pagination: {
        pageSize: 20,
      },
    },
  });

  return (
    <div className="usuarios-dark">

      {/* Header */}
      <div className="usuarios-header">
        <Container fluid>
          <Row className="align-items-center">
            <Col>
              <h5 className="text-white mb-1 fw-semibold">Gestión de Usuarios</h5>
              <p className="text-muted-light mb-0 small">Administra los usuarios del sistema</p>
            </Col>
            <Col xs="auto">
              <div className="d-flex gap-2">
                <button className="btn btn-primary-gradient btn-sm" onClick={() => setShowUsersModal(true)}>
                  <i className="bi bi-plus-lg me-2"></i>Nuevo Usuario
                </button>
              </div>
            </Col>
          </Row>
        </Container>
      </div>

      <Container fluid className="py-4">

        {/* Stats Cards */}
        <Row className="g-3 mb-4">
          {statsCards.map((stat, idx) => (
            <Col key={idx} xs={12} sm={6} lg={3}>
              <Card className="stat-card-usuarios">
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

        {/* Users Table */}
        <Row>
          <Col>
            <Card className="table-card-dark">
              <Card.Body>
                <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center mb-4 gap-3">
                  <div>
                    <h6 className="table-title mb-1">Lista de Usuarios</h6>
                    <p className="table-subtitle mb-0">Información detallada de todos los usuarios</p>
                  </div>
                  <div className="d-flex gap-2 flex-wrap">
                    <div className="search-box-dark">
                      <i className="bi bi-search"></i>
                      <input
                        type="text"
                        placeholder="Buscar usuarios..."
                        value={globalFilter ?? ''}
                        onChange={(e) => setGlobalFilter(e.target.value)}
                        className="search-input-dark"
                      />
                      {globalFilter && (
                        <button
                          onClick={() => setGlobalFilter('')}
                          className="search-clear"
                          title="Limpiar búsqueda"
                        >
                          <i className="bi bi-x-circle-fill"></i>
                        </button>
                      )}
                    </div>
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
                      {table.getRowModel().rows.map((row) => (
                        <tr key={row.id}>
                          {row.getVisibleCells().map(cell => (
                            <td key={cell.id}>
                              {flexRender(cell.column.columnDef.cell, cell.getContext())}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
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
                    {' '}usuarios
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
                      {[...Array(table.getPageCount())].map((_, idx) => (
                        <li key={idx} className={`page-item ${table.getState().pagination.pageIndex === idx ? 'active' : ''}`}>
                          <button
                            className="page-link"
                            onClick={() => table.setPageIndex(idx)}
                          >
                            {idx + 1}
                          </button>
                        </li>
                      ))}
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

                {/* Modal nuevo usuario */}
                <Modal show={showUsersModal} onHide={() => setShowUsersModal(false)} centered className="modal-dark">
                  <Modal.Header closeButton>
                    <Modal.Title>
                      <i className="bi bi-person-add me-2"></i>
                      Nuevo usuario
                    </Modal.Title>
                  </Modal.Header>
                  <Modal.Body>
                    <Form.Group>
                      <Form.Label className="form-label-dark">Nombre del Usuario *</Form.Label>
                      <Form.Control
                        type="text"
                        className="form-control-dark"
                        placeholder="Ej: pepito123"
                        value={formUsers.username}
                        onChange={(e) => setFormUsers({ ...formUsers, username: e.target.value })}
                      />

                      <Form.Label className="form-label-dark">Contraseña del Usuario *</Form.Label>
                      <Form.Control
                        type="password"
                        className="form-control-dark"
                        placeholder="Ej: pepito123"
                        value={formUsers.password}
                        onChange={(e) => setFormUsers({ ...formUsers, password: e.target.value })}
                      />

                      <Form.Label className="form-label-dark">Rol *</Form.Label>
                      <Form.Select
                        className="form-control-dark"
                        value={formUsers.rol}
                        onChange={(e) => setFormUsers({ ...formUsers, role_id: +e.target.value })}
                      >
                        <option value="">Seleccionar rol</option>
                        {rolesData.map(rol => (
                          <option key={rol.id} value={rol.id}>
                            {rol.nombre}
                          </option>
                        ))}
                      </Form.Select>
                    </Form.Group>
                  </Modal.Body>
                  <Modal.Footer className="modal-footer-dark">
                    <Button variant="secondary" onClick={() => setShowUsersModal(false)} className="btn-cancel-dark">
                      Cancelar
                    </Button>
                    <Button variant="primary" onClick={handleSaveUser} className="btn-save-dark">
                      <i className="bi bi-check-lg me-2"></i>
                      Guardar Usuario
                    </Button>
                  </Modal.Footer>
                </Modal>

                {/* Modal editar usuario */}
                <Modal show={showEditUsersModal} onHide={() => setShowEditUsersModal(false)} centered className="modal-dark">
                  <Modal.Header closeButton>
                    <Modal.Title>
                      <i className="bi bi-person-gear me-2"></i>
                      Editar usuario
                    </Modal.Title>
                  </Modal.Header>
                  <Modal.Body>
                    <Form.Group>
                      <Form.Label className="form-label-dark">Nombre del Usuario *</Form.Label>
                      <Form.Control
                        type="text"
                        className="form-control-dark"
                        placeholder="Ej: pepito123"
                        value={formEditUsers.username || ''}
                        onChange={(e) => setFormEditUsers({ ...formEditUsers, username: e.target.value })}
                      />

                      <Form.Label className="form-label-dark">Rol *</Form.Label>
                      <Form.Select
                        className="form-control-dark"
                        // value={formEditUsers.role_id}
                        onChange={(e) => setFormEditUsers({ ...formEditUsers, role_id: e.target.value })}
                      >
                        <option value={formEditUsers.role_id}>{getRoleName(formEditUsers.role_id)}</option>
                        {rolesData.map(rol => (
                          <option key={rol.id} value={rol.id}>
                            {rol.nombre}
                          </option>
                        ))}
                      </Form.Select>

                      <Form.Label className="form-label-dark">Antigua contraseña del Usuario *</Form.Label>
                      <Form.Control
                        type="text"
                        className="form-control-dark"
                        placeholder="Ej: pepito123"
                        onChange={(e) => {
                          setFormEditUsers({ ...formEditUsers, oldPassword: e.target.value })
                        }}
                      />

                      <Form.Label className="form-label-dark">Nueva contraseña del Usuario *</Form.Label>
                      <Form.Control
                        type="text"
                        className="form-control-dark"
                        placeholder="Ej: pepito123"
                        onChange={(e) => setFormEditUsers({ ...formEditUsers, newPassword: e.target.value })}
                      />

                    </Form.Group>
                  </Modal.Body>
                  <Modal.Footer className="modal-footer-dark">
                    <Button variant="secondary" onClick={() => setShowUsersModal(false)} className="btn-cancel-dark">
                      Cancelar
                    </Button>
                    <Button variant="primary" onClick={handleEditUser} className="btn-save-dark">
                      <i className="bi bi-check-lg me-2"></i>
                      Guardar Usuario
                    </Button>
                  </Modal.Footer>
                </Modal>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>
    </div>
  );
}