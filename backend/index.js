const express = require('express');
const cors = require('cors');

const usuariosRoutes = require('./routes/usuarios.routes');
const productosRoutes = require('./routes/productos.routes');
const ventasRoutes = require('./routes/ventas.routes');

const cookieParser = require('cookie-parser');
const morgan = require('morgan');

const app = express();
const PORT = process.env.PORT || 3000;


// Middlewares
app.use(cors({
  origin: "http://localhost:5173",
  credentials: true,

}));

app.use(express.json());
app.use(cookieParser());
app.use(morgan('dev'));

// Rutas
app.use('/api/users', usuariosRoutes);
app.use('/api/products', productosRoutes);
app.use('/api/sales', ventasRoutes);


// Iniciar servidor
app.listen(PORT, () => {
  console.log(`server running on http://localhost:${PORT}`);
});
