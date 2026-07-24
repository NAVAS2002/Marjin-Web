// ============================================
// MARJIN - JWT Auth Middleware
// ============================================

const jwt = require('jsonwebtoken');

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ error: 'Token requerido', code: 'NO_TOKEN' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload; // { id, email, role, name }
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expirado', code: 'TOKEN_EXPIRED' });
    }
    return res.status(403).json({ error: 'Token inválido', code: 'INVALID_TOKEN' });
  }
}

// Only admins can proceed
function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Solo administradoras pueden realizar esta acción', code: 'FORBIDDEN' });
  }
  next();
}

// Admin or the worker themselves
function requireSelf(req, res, next) {
  const targetId = req.params.id || req.params.userId;
  if (req.user?.role === 'admin' || req.user?.id === targetId) {
    return next();
  }
  return res.status(403).json({ error: 'Acceso denegado', code: 'FORBIDDEN' });
}

module.exports = { authenticateToken, requireAdmin, requireSelf };
