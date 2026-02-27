import jwt from 'jsonwebtoken';

export function authenticate(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return null;
  }
  try {
    const token = header.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    return { userId: decoded.userId, email: decoded.email };
  } catch {
    return null;
  }
}

export function requireAuth(req) {
  const user = authenticate(req);
  if (!user) {
    throw { status: 401, message: 'Authentication required' };
  }
  return user;
}
