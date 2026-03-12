const express = require('express');
const router = express.Router();

const productosController = require('../controllers/productos.controller');
const { authMiddleware } = require('../middleware/auth');

// GET
router.get('/', authMiddleware, productosController.getAll);
router.get('/variants', authMiddleware, productosController.getAllVariants);
router.get('/variant/:id', authMiddleware, productosController.getVariantById);
router.get('/variants/product/:id', authMiddleware, productosController.getVariantsByProductId);
router.get('/tallas', authMiddleware, productosController.getAllTallas);
router.get('/tallas/:id', authMiddleware, productosController.getTallaById);
router.get('/colores', authMiddleware, productosController.getAllColores);
router.get('/colores/:id', authMiddleware, productosController.getColorById);
router.get('/:id', authMiddleware, productosController.getById);

// POST
router.post('/', authMiddleware, productosController.create);
router.post('/variant', authMiddleware, productosController.createVariant);
router.post('/tallas', authMiddleware, productosController.createTalla);
router.post('/colores', authMiddleware, productosController.createColor);

// PUT
router.put('/variant/:id', authMiddleware, productosController.updateVariant);
router.put('/tallas/:id', authMiddleware, productosController.updateTalla);
router.put('/colores/:id', authMiddleware, productosController.updateColor);
router.put('/:id', authMiddleware, productosController.update);

// DELETE
router.delete('/variant/:id', authMiddleware, productosController.deleteVariant);
router.delete('/talla/:id', authMiddleware, productosController.deleteTalla);
router.delete('/color/:id', authMiddleware, productosController.deleteColor);
router.delete('/:id', authMiddleware, productosController.delete);


module.exports = router;