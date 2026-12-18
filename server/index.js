require('dotenv').config();
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const fs = require('fs');
const path = require('path');
const connectDB = require('./config/db');

const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const cartRoutes = require('./routes/cartRoutes');
const tryonRoutes = require('./routes/tryon');
const orderRoutes = require('./routes/orders');
const faltryonRoutes = require('./routes/faltryon');

dotenv.config();

const app = express();

app.disable('x-powered-by');
const origins = (process.env.CORS_ORIGINS || 'https://virtual-tryon-ai-self.vercel.app,http://localhost:5173').split(',').map(s => s.trim());
app.use(helmet({contentSecurityPolicy: {directives: {"script-src": ["'self'", "https://cdn.jsdelivr.net", "'wasm-unsafe-eval'"], "connect-src": ["'self'", ...origins, "https://cdn.jsdelivr.net"], "img-src": ["'self'", 'https:', 'data:', 'blob:'], "worker-src": ["'self'", 'blob:']}}}));
app.use(cors({origin(origin, cb) { cb(null, !origin || origins.includes(origin)); }}));
app.use('/api', rateLimit({windowMs: 60000, limit: 100}));
app.use('/api/auth', rateLimit({windowMs: 900000, limit: 20}));
app.use(['/api/tryon', '/api/faltryon'], rateLimit({windowMs: 900000, limit: 15}));
app.use(express.json({limit: '32kb'}));
app.use((req,res,next) => {
 const unsafe = value => value && typeof value === 'object' && Object.entries(value).some(([k,v]) => k.startsWith('$') || k.includes('.') || ['__proto__','constructor','prototype'].includes(k) || unsafe(v));
 if (unsafe(req.body) || unsafe(req.query)) return res.status(400).json({message:'Invalid input'});
 if (req.path.split('/').some(p => p.startsWith('.'))) return res.sendStatus(404);
 next();
});

app.get('/', (req, res) => {
  res.json({ message: 'Virtual Try-On AI Server is running! 🚀' });
});

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/tryon', tryonRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/faltryon', faltryonRoutes);

const clientDistPath = path.join(__dirname, '..', 'client', 'dist');
const clientIndexPath = path.join(clientDistPath, 'index.html');

if (fs.existsSync(clientIndexPath)) {
  app.use(express.static(clientDistPath));

  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api/')) {
      return next();
    }

    res.sendFile(clientIndexPath);
  });
}

app.use((err, req, res, next) => res.status(err.status === 413 ? 413 : 400).json({message:'Invalid request'}));
const PORT = process.env.PORT || 5000;

if (require.main === module) {
if (!process.env.JWT_SECRET || Buffer.byteLength(process.env.JWT_SECRET)<32) throw new Error('Set a strong JWT_SECRET of at least 32 bytes');
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`✅ Server running on port ${PORT}`);
  });
});
}
module.exports = app;
