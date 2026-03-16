const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');

const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const cartRoutes = require('./routes/cartRoutes');
const tryonRoutes = require('./routes/tryon');
const orderRoutes = require('./routes/orders');
const faltryonRoutes = require('./routes/faltryon');

dotenv.config();

const app = express();
app.use(cors({
  origin: ['https://virtual-tryon-ai-self.vercel.app/', 'http://localhost:5173'],
  credentials: true,
}));
app.use(express.json());

app.get('/', (req, res) => {
  res.json({ message: 'Virtual Try-On AI Server is running! 🚀' });
});

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/tryon', tryonRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/faltryon', faltryonRoutes);

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`✅ Server running on port ${PORT}`);
  });
});
