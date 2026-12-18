const Product = require('../models/Product');

// GET all products
const getProducts = async (req, res) => {
  try {
    const { category, search, sort } = req.query;
    let query = {};
    if ((category && typeof category !== 'string') || (search && (typeof search !== 'string' || search.length > 100))) return res.status(400).json({message:'Invalid search'});

    if (category) {
      query.category = category;
    }

    if (search) {
      query.name = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    }

    let sortOption = { createdAt: -1 };
    if (sort === 'price_low') sortOption = { price: 1 };
    if (sort === 'price_high') sortOption = { price: -1 };
    if (sort === 'rating') sortOption = { rating: -1 };

    const products = await Product.find(query).sort(sortOption).limit(200);
    res.status(200).json(products);

  } catch (error) {
    res.status(500).json({ message: 'Request failed' });
  }
};

// GET single product
const getProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.status(200).json(product);

  } catch (error) {
    res.status(500).json({ message: 'Request failed' });
  }
};

// CREATE product (admin only)
const createProduct = async (req, res) => {
  try {
    const { name, description, price, category, sizes, colors, stock } = req.body;

    if (!req.file) {
      return res.status(400).json({ message: 'Product image is required' });
    }

    const product = await Product.create({
      name,
      description,
      price,
      category,
      sizes: sizes ? sizes.split(',') : ['S', 'M', 'L', 'XL'],
      colors: colors ? colors.split(',') : [],
      image: req.file.path,
      stock,
      createdBy: req.user.id,
    });

    res.status(201).json({
      message: 'Product created successfully',
      product,
    });

  } catch (error) {
    res.status(500).json({ message: 'Request failed' });
  }
};

// UPDATE product (admin only)
const updateProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const updates = Object.fromEntries(Object.entries(req.body).filter(([key]) => ['name','description','price','category','sizes','colors','stock'].includes(key)));
    if (req.file) {
      updates.image = req.file.path;
    }
    if (updates.sizes) {
      updates.sizes = updates.sizes.split(',');
    }
    if (updates.colors) {
      updates.colors = updates.colors.split(',');
    }

    const updatedProduct = await Product.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    );

    res.status(200).json({
      message: 'Product updated successfully',
      product: updatedProduct,
    });

  } catch (error) {
    res.status(500).json({ message: 'Request failed' });
  }
};

// DELETE product (admin only)
const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    await Product.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: 'Product deleted successfully' });

  } catch (error) {
    res.status(500).json({ message: 'Request failed' });
  }
};

module.exports = {
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
};