import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { toast } from 'react-toastify';
import { FiHeart, FiShare2, FiTruck, FiRefreshCw, FiShield, FiStar } from 'react-icons/fi';
import API from '../api/axios';
import './ProductDetail.css';

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [adding, setAdding] = useState(false);
  const [wishlist, setWishlist] = useState(false);
  const [activeTab, setActiveTab] = useState('description');

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const res = await API.get(`/api/products/${id}`);
        setProduct(res.data);
        if (res.data.sizes?.length) setSelectedSize(res.data.sizes[0]);
        if (res.data.colors?.length) setSelectedColor(res.data.colors[0]);
      } catch (err) {
        toast.error('Product not found');
        navigate('/products');
      }
      setLoading(false);
    };
    fetchProduct();
  }, [id]);

  const handleAddToCart = async () => {
    if (!user) {
      toast.error('Please login first!');
      return navigate('/login');
    }
    if (!selectedSize) return toast.error('Please select a size!');
    setAdding(true);
    const success = await addToCart(id, 1, selectedSize, selectedColor);
    if (success) toast.success(`${product.name} added to cart! 🛒`);
    else toast.error('Failed to add to cart');
    setAdding(false);
  };

  const handleTryOn = () => {
    if (!user) {
      toast.error('Please login to use Try-On');
      return navigate('/login');
    }
    navigate('/tryon', { state: { product } });
  };

  const handleBuyNow = async () => {
    if (!user) {
      toast.error('Please login first!');
      return navigate('/login');
    }
    if (!selectedSize) return toast.error('Please select a size!');
    setAdding(true);
    const success = await addToCart(id, 1, selectedSize, selectedColor);
    if (success) navigate('/checkout');
    setAdding(false);
  };

  if (loading) return (
    <div className="page-loading">
      <div className="spinner" />
      <p>Loading product...</p>
    </div>
  );

  if (!product) return null;

  const discountedPrice = Math.round(product.price * 1.4);
  const discount = Math.round(((discountedPrice - product.price) / discountedPrice) * 100);

  return (
    <div className="product-detail-page">

      {/* Breadcrumb */}
      <div className="breadcrumb">
        <span onClick={() => navigate('/')}>Home</span>
        <span>/</span>
        <span onClick={() => navigate('/products')}>Products</span>
        <span>/</span>
        <span className="breadcrumb-current">{product.name}</span>
      </div>

      <div className="product-detail-grid">

        {/* Left - Image */}
        <div className="product-image-section">
          <div className="product-main-image-wrap">
            <img src={product.image} alt={product.name} className="product-main-image" />
            <button
              className={`wishlist-btn ${wishlist ? 'active' : ''}`}
              onClick={() => { setWishlist(!wishlist); toast.success(wishlist ? 'Removed from wishlist' : 'Added to wishlist! ❤️'); }}
            >
              <FiHeart />
            </button>
            <button className="share-btn" onClick={() => { navigator.clipboard.writeText(window.location.href); toast.success('Link copied!'); }}>
              <FiShare2 />
            </button>
            <div className="discount-tag">-{discount}%</div>
          </div>

          {/* Try-On CTA */}
          <button className="tryon-cta" onClick={handleTryOn}>
            <span>✨</span>
            <div>
              <p>Try this on virtually</p>
              <span>See how it looks on you!</span>
            </div>
            <span>→</span>
          </button>
        </div>

        {/* Right - Info */}
        <div className="product-info-section">
          <p className="product-detail-brand">FITAI FASHION</p>
          <h1 className="product-detail-name">{product.name}</h1>

          {/* Rating */}
          <div className="product-rating-row">
            <div className="rating-badge">
              <span>4.5</span>
              <FiStar />
            </div>
            <span className="rating-count">128 Ratings & 43 Reviews</span>
            <span className="rating-divider">|</span>
            <span className="rating-sold">500+ sold</span>
          </div>

          {/* Price */}
          <div className="product-price-section">
            <span className="detail-price-current">₹{product.price}</span>
            <span className="detail-price-original">₹{discountedPrice}</span>
            <span className="detail-price-discount">{discount}% OFF</span>
          </div>
          <p className="price-tax">inclusive of all taxes</p>

          {/* Sizes */}
          <div className="option-section">
            <div className="option-header">
              <p className="option-title">SELECT SIZE</p>
              <button className="size-guide-btn">Size Guide</button>
            </div>
            <div className="size-options">
              {product.sizes?.map(size => (
                <button
                  key={size}
                  className={`size-option ${selectedSize === size ? 'selected' : ''}`}
                  onClick={() => setSelectedSize(size)}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          {/* Colors */}
          {product.colors?.length > 0 && (
            <div className="option-section">
              <p className="option-title">SELECT COLOR: <span>{selectedColor}</span></p>
              <div className="color-options">
                {product.colors.map(color => (
                  <button
                    key={color}
                    className={`color-option ${selectedColor === color ? 'selected' : ''}`}
                    onClick={() => setSelectedColor(color)}
                  >
                    {color}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Stock */}
          <p className={`stock-status ${product.stock > 0 ? 'in-stock' : 'out-stock'}`}>
            {product.stock > 0 ? `✅ In Stock (${product.stock} available)` : '❌ Out of Stock'}
          </p>

          {/* Action Buttons */}
          <div className="detail-actions">
            <button
              className="add-cart-btn"
              onClick={handleAddToCart}
              disabled={adding || product.stock === 0}
            >
              🛒 {adding ? 'Adding...' : 'Add to Cart'}
            </button>
            <button
              className="buy-now-btn"
              onClick={handleBuyNow}
              disabled={adding || product.stock === 0}
            >
              ⚡ Buy Now
            </button>
          </div>

          <button className="tryon-btn-detail" onClick={handleTryOn}>
            👗 Virtual Try-On — See how it looks on you!
          </button>

          {/* Delivery Info */}
          <div className="delivery-info">
            <div className="delivery-item">
              <FiTruck className="delivery-icon" />
              <div>
                <p>Free Delivery</p>
                <span>On orders above ₹499</span>
              </div>
            </div>
            <div className="delivery-item">
              <FiRefreshCw className="delivery-icon" />
              <div>
                <p>30 Day Returns</p>
                <span>Easy return policy</span>
              </div>
            </div>
            <div className="delivery-item">
              <FiShield className="delivery-icon" />
              <div>
                <p>100% Authentic</p>
                <span>Quality guaranteed</span>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="product-tabs">
            <div className="tabs-header">
              {['description', 'details', 'reviews'].map(tab => (
                <button
                  key={tab}
                  className={`tab-btn ${activeTab === tab ? 'active' : ''}`}
                  onClick={() => setActiveTab(tab)}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </button>
              ))}
            </div>
            <div className="tab-content">
              {activeTab === 'description' && (
                <p>{product.description || 'Premium quality clothing made with the finest materials for ultimate comfort and style.'}</p>
              )}
              {activeTab === 'details' && (
                <ul>
                  <li>Category: {product.category}</li>
                  <li>Available Sizes: {product.sizes?.join(', ')}</li>
                  <li>Colors: {product.colors?.join(', ')}</li>
                  <li>Stock: {product.stock} units</li>
                </ul>
              )}
              {activeTab === 'reviews' && (
                <div className="reviews-placeholder">
                  <p>⭐⭐⭐⭐⭐ Great product! Very comfortable.</p>
                  <p>⭐⭐⭐⭐ Good quality, fits well.</p>
                  <p>⭐⭐⭐⭐⭐ Loved the fabric quality!</p>
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default ProductDetail;