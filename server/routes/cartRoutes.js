const express = require('express');
const router = express.Router();
const Cart = require('../models/Cart');
const protect = require('../middleware/authMiddleware');

// Get user's cart
router.get('/', protect, async (req, res) => {
  try {
    let cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
    if (!cart) {
      cart = await Cart.create({ user: req.user._id, items: [] });
    }
    res.json(cart);
  } catch (err) {
    res.status(500).json({ message: 'Request failed' });
  }
});

// Add item to cart
router.post('/add', protect, async (req, res) => {
  const { productId, quantity = 1, size, color } = req.body;
  if (typeof productId !== 'string' || !/^[a-f0-9]{24}$/i.test(productId) || !Number.isInteger(quantity) || quantity < 1 || quantity > 99 || typeof size !== 'string' || size.length > 30 || (color != null && (typeof color !== 'string' || color.length > 50))) return res.status(400).json({message:'Invalid cart item'});
  if (!await require('../models/Product').exists({_id: productId})) return res.status(404).json({message:'Product not found'});

  try {
    let cart = await Cart.findOne({ user: req.user._id });

    if (!cart) {
      cart = await Cart.create({ user: req.user._id, items: [] });
    }

    const existingItem = cart.items.find(
      (item) =>
        item.product.toString() === productId &&
        item.size === size &&
        item.color === color
    );

    if (existingItem) {
      if (existingItem.quantity + quantity > 99) return res.status(400).json({message:'Quantity limit exceeded'});
      existingItem.quantity += quantity;
    } else {
      cart.items.push({ product: productId, quantity: quantity || 1, size, color });
    }

    await cart.save();
    cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
    res.json(cart);
  } catch (err) {
    res.status(500).json({ message: 'Request failed' });
  }
});

// Update item quantity
router.put('/update', protect, async (req, res) => {
  const { itemId, quantity } = req.body;
  if (!Number.isInteger(quantity) || quantity < 0 || quantity > 99) return res.status(400).json({message:'Invalid quantity'});

  try {
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) return res.status(404).json({ message: 'Cart not found' });

    const item = cart.items.id(itemId);
    if (!item) return res.status(404).json({ message: 'Item not found' });

    if (quantity <= 0) {
      cart.items.pull(itemId);
    } else {
      item.quantity = quantity;
    }

    await cart.save();
    const updatedCart = await Cart.findOne({ user: req.user._id }).populate('items.product');
    res.json(updatedCart);
  } catch (err) {
    res.status(500).json({ message: 'Request failed' });
  }
});

// Remove item from cart
router.delete('/remove/:itemId', protect, async (req, res) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) return res.status(404).json({ message: 'Cart not found' });

    cart.items.pull(req.params.itemId);
    await cart.save();
    const updatedCart = await Cart.findOne({ user: req.user._id }).populate('items.product');
    res.json(updatedCart);
  } catch (err) {
    res.status(500).json({ message: 'Request failed' });
  }
});

// Clear entire cart
router.delete('/clear', protect, async (req, res) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) return res.status(404).json({ message: 'Cart not found' });

    cart.items = [];
    await cart.save();
    res.json({ message: 'Cart cleared', cart });
  } catch (err) {
    res.status(500).json({ message: 'Request failed' });
  }
});

module.exports = router;