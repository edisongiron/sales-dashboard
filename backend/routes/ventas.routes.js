const express = require('express');
const router = express.Router();

const ventasController = require('../controllers/ventas.controller');
const { authMiddleware } = require('../middleware/auth');

// GET
router.get('/', authMiddleware, ventasController.getAll);
router.get('/filter', authMiddleware, ventasController.getByFilters);
router.get('/status', authMiddleware, ventasController.getSaleStatuses);
router.get('/:id', authMiddleware, ventasController.getVentaDetalle);
router.get('/user/:userId', authMiddleware, ventasController.getSalesByUserId);

// POST
router.post('/', authMiddleware, ventasController.createVenta);

// PUT
router.put('/:id', authMiddleware, ventasController.updateVenta);

// DELETE
router.delete('/:id', authMiddleware, ventasController.deleteVenta);


module.exports = router;
