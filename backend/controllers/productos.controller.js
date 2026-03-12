'use strict';

const prisma = require('../db');


const getAll = async (req, res) => {
  let productos = await prisma.productos.findMany();
  res.json(productos);
}

const getAllVariants = async (req, res) => {
  let productos = await prisma.variantesproducto.findMany({
    where: { activo: true }
  });
  res.json(productos);
}

const getById = async (req, res) => {
  if (!req.params.id) {
    return res.status(400).json({ message: 'ID de producto no proporcionado' })
  }

  let product = await prisma.productos.findUnique({
    where: { id: parseInt(req.params.id) }
  })


  if (!product) {
    return res.status(404).json({ message: 'Producto no encontrado' })
  }

  res.json(product)
}

const getVariantById = async (req, res) => {
  if (!req.params.id) {
    return res.status(400).json({ message: 'ID de variante no proporcionado' })
  }

  let product = await prisma.variantesproducto.findUnique({
    where: { id: +req.params.id }
  })


  if (!product) {
    return res.status(404).json({ message: 'Producto no encontrado' })
  }

  res.json(product)
}

const getVariantsByProductId = async (req, res) => {
  if (!req.params.id) {
    return res.status(400).json({ message: 'ID de producto no proporcionado' })
  }

  let variants = await prisma.variantesproducto.findMany({
    where: { producto_id: +req.params.id }
  })

  if (!variants) {
    return res.status(404).json({ message: 'Variantes no encontradas' })
  }

  res.json(variants)
}


const create = async (req, res) => {
  if (!req.body.titulo || !req.body.descripcion || !req.body.precio_base) {
    return res.status(400).json({
      status: false,
      message: 'Faltan datos obligatorios.'
    })
  }

  let newProduct = await prisma.productos.create({
    data: req.body
  })

  if (!newProduct) {
    return res.status(500).json({ message: 'Error al crear el producto.' })
  }

  res.status(201).json({
    message: 'Producto creado correctamente.',
    data: newProduct
  });
}

const createVariant = async (req, res) => {
  if (!req.body.producto_id || !req.body.talla_id || !req.body.color_id || !req.body.stock || !req.body.precio) {
    return res.status(400).json({ message: 'Faltan datos obligatorios.' })
  }

  let newProduct = await prisma.variantesproducto.create({
    data: req.body
  })

  if (!newProduct) {
    return res.status(500).json({ message: 'Error al crear la variante.' })
  }

  res.status(201).json({
    message: 'Producto creado correctamente.',
    data: newProduct
  });
}

const update = async (req, res) => {
  if (!req.params.id || !req.body.titulo || !req.body.descripcion || !req.body.precio_base) {
    return res.status(400).json({ message: 'ID de producto no proporcionado'})
  }

  const productUpdate = await prisma.productos.update({
    where: { id: +req.params.id},
    data: req.body
  })

  if (!productUpdate) {
    return res.status(404).json({ message: 'Producto no encontrado.'})
  }
  
  res.json({ message: 'Producto actualizado correctamente.', data: productUpdate });
}

const updateVariant = async (req, res) => {
  if (!req.params.id || !req.body.producto_id || !req.body.talla_id || !req.body.color_id || !req.body.stock || !req.body.precio) {
    return res.status(400).json({ message: 'Faltan datos obligatorios.'})
  }

  const productUpdate = await prisma.variantesproducto.update({
    where: { id: +req.params.id},
    data: req.body
  })

  if (!productUpdate) {
    return res.status(404).json({ message: 'Producto no encontrado.'})
  }
  
  res.json({ message: 'Producto actualizado correctamente.', data: productUpdate });
}


const deleteProduct = async (req, res) => {
  if (!req.params.id) {
    return res.status(400).json({ message: 'ID de producto no proporcionado' })
  }

  let product = await prisma.productos.delete({
    where: { id: +req.params.id }
  })


  if (!product) {
    return res.status(404).json({ message: 'Producto no encontrado' })
  }

  res.json({ message: 'Producto eliminado' });
}

const deleteVariant = async (req, res) => {
  try {
    if (!req.params.id) {
      return res.status(400).json({ message: 'ID de variante no proporcionado' })
    }

    const product = await prisma.variantesproducto.update({
      where: { id: +req.params.id },
      data: { 
        activo: false,
        deleted_at: new Date()
      }
    });

    res.json({ 
      message: 'Variante desactivada correctamente',
      data: product 
    });

  } catch (error) {
    console.error('Error al eliminar variante:', error);
    res.status(500).json({ 
      message: 'Error al desactivar la variante',
      error: error.message 
    });
  }
}


/* CRUD para Tallas */

const getAllTallas = async (req, res) => {
  const tallas = await prisma.tallas.findMany();
  res.json(tallas);
};

const getTallaById = async (req, res) => {
  const id = +req.params.id;
  if (!id) {
    return res.status(400).json({ message: 'ID de talla no proporcionado.' });
  }

  const talla = await prisma.tallas.findUnique({ where: { id } });
  if (!talla) {
    return res.status(404).json({ message: 'Talla no encontrada.' });
  }

  res.json(talla);
};

const createTalla = async (req, res) => {
  const { nombre } = req.body;
  if (!nombre) {
    return res.status(400).json({ message: 'Falta el nombre de la talla.' });
  }

  const newTalla = await prisma.tallas.create({ data: { nombre } });
  res.status(201).json({
    message: 'Talla creada correctamente.',
    data: newTalla
  });
};

const updateTalla = async (req, res) => {
  const id = +req.params.id;
  const { nombre } = req.body;
  if (!id || !nombre) {
    return res.status(400).json({ message: 'Faltan datos obligatorios.' });
  }

  try {
    const tallaUpdate = await prisma.tallas.update({
      where: { id },
      data: { nombre }
    });
    res.json({
      message: 'Talla actualizada correctamente.',
      data: tallaUpdate
    });
  } catch (err) {
    if (err.code === 'P2025') {
      res.status(404).json({ message: 'Talla no encontrada.' });
    } else {
      res.status(500).json({ message: 'Error al actualizar la talla.' });
    }
  }
};

const deleteTalla = async (req, res) => {
  const id = +req.params.id;
  if (!id) {
    return res.status(400).json({ message: 'ID de talla no proporcionado.' });
  }

  try {
    await prisma.tallas.delete({ where: { id } });
    res.json({ message: 'Talla eliminada correctamente.' });
  } catch (err) {
    if (err.code === 'P2025') {
      res.status(404).json({ message: 'Talla no encontrada.' });
    } else {
      res.status(500).json({ message: `Error al eliminar la talla: ${err}` });
    }
  }
};


/* CRUD para Colores */

const getAllColores = async (req, res) => {
  const colores = await prisma.colores.findMany();
  res.json(colores);
};

const getColorById = async (req, res) => {
  const id = +req.params.id;
  if (!id) {
    return res.status(400).json({ message: 'ID de color no proporcionado.' });
  }

  const color = await prisma.colores.findUnique({ where: { id } });
  if (!color) {
    return res.status(404).json({ message: 'Color no encontrado.' });
  }

  res.json(color);
};

const createColor = async (req, res) => {
  const { nombre, hex } = req.body;
  if (!nombre && !hex) {
    return res.status(400).json({ message: 'Falta el nombre o código del color.' });
  }

  const newColor = await prisma.colores.create({ data: { nombre, hex } });
  res.status(201).json({
    message: 'Color creado correctamente.',
    data: newColor
  });
};

const updateColor = async (req, res) => {
  const id = +req.params.id;
  const { nombre, hex } = req.body;
  if (!id || !nombre) {
    return res.status(400).json({ message: 'Faltan datos obligatorios.' });
  }

  try {
    const colorUpdate = await prisma.colores.update({
      where: { id },
      data: { nombre, hex }
    });
    res.json({
      message: 'Color actualizado correctamente.',
      data: colorUpdate
    });
  } catch (err) {
    if (err.code === 'P2025') {
      res.status(404).json({ message: 'Color no encontrado.' });
    } else {
      res.status(500).json({ message: 'Error al actualizar el color.' });
    }
  }
};

const deleteColor = async (req, res) => {
  const id = +req.params.id;
  if (!id) {
    return res.status(400).json({ message: 'ID de color no proporcionado.' });
  }

  try {
    await prisma.colores.delete({ where: { id } });
    res.json({ message: 'Color eliminado correctamente.' });
  } catch (err) {
    if (err.code === 'P2025') {
      res.status(404).json({ message: 'Color no encontrado.' });
    } else {
      res.status(500).json({ message: 'Error al eliminar el color.' });
    }
  }
};



module.exports = {
  getAll,
  getAllVariants,
  getById,
  getVariantById,
  getVariantsByProductId,
  create,
  createVariant,
  update,
  updateVariant,
  delete: deleteProduct,
  deleteVariant,

  // Tallas
  getAllTallas,
  getTallaById,
  createTalla,
  updateTalla,
  deleteTalla,

  // Colores
  getAllColores,
  getColorById,
  createColor,
  updateColor,
  deleteColor
}
