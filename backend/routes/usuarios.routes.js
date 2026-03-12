const express = require('express');
const router = express.Router();

const usuariosController = require('../controllers/usuarios.controller');
const { authMiddleware } = require('../middleware/auth');


router.get('/', authMiddleware, usuariosController.getAll);
router.get('/me', authMiddleware, usuariosController.me);
router.get('/roles', authMiddleware, usuariosController.getRoles);

router.post('/login', usuariosController.login);
router.post('/logout', usuariosController.logout);
router.post('/register', usuariosController.register);

router.put('/changepassword/:id', authMiddleware, usuariosController.changePassword);
router.put('/:id', authMiddleware, usuariosController.editUser);

router.delete('/:id', authMiddleware, usuariosController.deleteUser);


module.exports = router;
