const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const protect = require('../middleware/authMiddleware');
const admin = require('../middleware/adminMiddleware');

// Place new order
router.post('/', protect, async (req, res) => {
  try {
    const { shippingAddress, paymentMethod } = req.body;

    const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ message: 'Cart is empty' });
    }

    if (paymentMethod && paymentMethod !== 'COD') return res.status(400).json({message:'Only cash on delivery is supported until server-verified payments are configured'});
    if (cart.items.some(i => !i.product || !Number.isInteger(i.quantity) || i.quantity < 1 || i.quantity > 99)) return res.status(400).json({message:'Invalid cart'});
    const orderItems = cart.items.map(item => ({
      product: item.product._id,
      name: item.product.name,
      image: item.product.image,
      price: item.product.price,
      quantity: item.quantity,
      size: item.size,
      color: item.color || '',
    }));

    const totalAmount = orderItems.reduce(
      (sum, item) => sum + item.price * item.quantity, 0
    );

    const order = await Order.create({
      user: req.user._id,
      items: orderItems,
      shippingAddress,
      paymentMethod: paymentMethod || 'COD',
      paymentStatus: 'Pending',
      totalAmount,
    });

    // Clear cart
    await Cart.findOneAndDelete({ user: req.user._id });

    res.status(201).json({ message: 'Order placed successfully!', order });

  } catch (error) {
    res.status(500).json({ message: 'Request failed' });
  }
});

// Get my orders
router.get('/my-orders', protect, async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json(orders);
  } catch (error) {
    res.status(500).json({ message: 'Request failed' });
  }
});

// Get single order
router.get('/:id', protect, async (req, res) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, ...(req.user.role === 'admin' ? {} : {user: req.user._id}) });
    if (!order) return res.status(404).json({ message: 'Order not found' });
    res.status(200).json(order);
  } catch (error) {
    res.status(500).json({ message: 'Request failed' });
  }
});

// Admin - all orders
router.get('/', protect, admin, async (req, res) => {
  try {
    const orders = await Order.find({}).populate('user', 'name email').sort({ createdAt: -1 });
    res.status(200).json(orders);
  } catch (error) {
    res.status(500).json({ message: 'Request failed' });
  }
});

// Admin - update status
router.put('/:id/status', protect, admin, async (req, res) => {
  try {
    const { orderStatus } = req.body;
    const order = await Order.findByIdAndUpdate(req.params.id, { orderStatus }, { new: true, runValidators: true });
    res.status(200).json({ message: 'Status updated', order });
  } catch (error) {
    res.status(500).json({ message: 'Request failed' });
  }
});

module.exports = router;