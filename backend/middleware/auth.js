require('dotenv').config(); 
const jwt = require('jsonwebtoken');

const SECRET = process.env.JWT_SECRET;

function generarToken(payload) {
  return jwt.sign(payload, SECRET, { expiresIn: "36h" });
}

function verificarToken(token) {
  return jwt.verify(token, SECRET);
}

function authMiddleware(req, res, next) {
  let token;

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.split(" ")[1];
  }

  if (!token && req.cookies?.token) {
    token = req.cookies.token;
  }

  if (!token) {
    return res.status(401).json({ message: "Token requerido" });
  }

  try {
    const decoded = verificarToken(token);
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ message: "Token inválido o expirado" });
  }
}

module.exports = {
  generarToken,
  verificarToken,
  authMiddleware
};