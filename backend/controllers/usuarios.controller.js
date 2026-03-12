'use strict';

const bcrypt = require('bcrypt');
const prisma = require('../db');
const { generarToken } = require('../middleware/auth');

const me = async (req, res) => {
  console.log(req.user);
  res.json({
    id: req.user.id,
    username: req.user.username,
    role_id: req.user.role_id
  });
}

const getAll = async (req, res) => {
  const usuarios = await prisma.usuarios.findMany({
    select: { id: true, username: true, role_id: true }
  });

  res.json(usuarios);
}

const getRoles = async (req, res) => {
  const roles = await prisma.roles.findMany();
  return res.json(roles);
}

const register = async (req, res) => {
  if (!req.body.username || !req.body.password) {
    return res.status(400).json({ message: 'Faltan datos obligatorios.' })
  }

  const newUser = await prisma.usuarios.create({
    data: {
      username: req.body.username,
      password: await bcrypt.hash(req.body.password, 10),
      role_id: req.body.role_id 
    }
  });

  if (!newUser) return res.status(500).json({ message: 'Error al crear el usuario.' });

  const token = generarToken({ id: newUser.id, username: newUser.username, role_id: newUser.rol });

  res.status(201).json({
    message: 'Usuario creado!',
    user: { id: newUser.id, username: newUser.username, rol: newUser.role_id, token: token }
  });
}

const login = async (req, res) => {
  if (!req.body.username || !req.body.password) {
    return res.status(400).json({ message: 'Faltan datos obligatorios.' })
  }

  const user = await prisma.usuarios.findUnique({
    where: { username: req.body.username }
  })

  if (!user) return res.status(401).json({ message: 'Usuario o contraseña incorrectos.' });

  const match = await bcrypt.compare(req.body.password, user.password)

  if (!match) return res.status(401).json({ message: 'Usuario o contraseña incorrectos.' })

  const token = generarToken({ id: user.id, username: user.username, role_id: user.role_id });

  // res.json(token);

  res.cookie('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 36 * 60 * 60 * 1000
  })

  res.json({
    message: `¡Bienvenido de vuelta, ${user.username}!`
  })
}

const logout = (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: "strict"
  });

  res.json({ message: "Sesión cerrada correctamente." });
}

const editUser = async (req, res) => {
  const { id } = req.params;
  const { username, role_id } = req.body;


  if (!username || !role_id) {
    return res.status(400).json({ message: 'Debe proporcionar nombre de usuario y rol.' });
  }

  const existing = await prisma.usuarios.findUnique({ where: { id: parseInt(id) } });
  if (!existing) {
    return res.status(404).json({ message: 'Usuario no encontrado.' });
  }

  const usernameExists = await prisma.usuarios.findFirst({
    where: { username, NOT: { id: parseInt(id) } }
  });
  if (usernameExists) {
    return res.status(409).json({ message: 'El nombre de usuario ya está en uso.' });
  }

  const updated = await prisma.usuarios.update({
    where: { id: parseInt(id) },
    data: { username, role_id: +role_id }
  });

  res.json({
    message: 'Usuario actualizado correctamente.',
    user: { id: updated.id, username: updated.username, role_id: updated.role_id }
  });
}



const changePassword = async (req, res) => {
  const { id } = req.params;
  const { oldPassword, newPassword } = req.body;

  if (!oldPassword || !newPassword) {
    return res.status(400).json({ message: 'Debe proporcionar la contraseña actual y la nueva.' });
  }

  const user = await prisma.usuarios.findUnique({ where: { id: parseInt(id) } });
  if (!user) return res.status(404).json({ message: 'Usuario no encontrado.' });

  const match = await bcrypt.compare(oldPassword, user.password);
  if (!match) return res.status(401).json({ message: 'La contraseña actual es incorrecta.' });

  const hashed = await bcrypt.hash(newPassword, 10);
  await prisma.usuarios.update({
    where: { id: parseInt(id) },
    data: { password: hashed }
  });

  res.json({ message: 'Contraseña actualizada correctamente.' });
}



const deleteUser = async (req, res) => {
  const { id } = req.params;

  const user = await prisma.usuarios.findUnique({ where: { id: parseInt(id) } });
  if (!user) return res.status(404).json({ message: 'Usuario no encontrado.' });

  await prisma.usuarios.delete({ where: { id: parseInt(id) } });

  res.json({ message: 'Usuario eliminado correctamente.' });
};


module.exports = {
  getAll,
  login,
  register,
  editUser,
  getRoles,
  changePassword,
  deleteUser,
  logout,
  me
};
