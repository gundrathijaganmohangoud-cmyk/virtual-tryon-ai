import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { toast } from 'react-toastify';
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
  const handleTryOn = () => {
  if (!user) {
    toast.error('Please login to use Try-On');
    return navigate('/login');
  }
  navigate('/tryon', { state: { product } });
};

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const res = await API.get(`/api/products/${id}`);
        setProduct(res.data);
        if (res.data.sizes?.length) setSelectedSize(res.data.sizes[0]);
        if (res.data.colors?.length) setSelectedColor(res.data.colors[0]);
      } catch (err) {
        console.error('Error:', err);
      }
      setLoading(false);
    };
    fetchProduct();
  }, [id]);

  const handleAddToCart = async () => {
    if (!user) {
      toast.error('Please login to add to cart!');
      navigate('/login');
      return;
    }
    setAdding(true);
    const success = await addToCart(id, 1, selectedSize, selectedColor);
    if (success) {
      toast.success(`${product.name} added to cart!`);
    } else {
      toast.error('Failed to add to cart');
    }
    setAdding(false);
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (!product) return <div className="loading">Product not found</div>;

  return (
    <div className="product-detail">
      <button className="back-btn" onClick={() => navigate(-1)}>← Back</button>

      <div className="detail-container">
        <div className="detail-image">
          <img src={product.image} alt={product.name} />
        </div>

        <div className="detail-info">
          <h1>{product.name}</h1>
          <p className="detail-price">₹{product.price}</p>
          <p className="detail-desc">{product.description}</p>

          <div className="detail-options">
            <div className="option-group">
              <label>Size:</label>
              <div className="option-buttons">
                {product.sizes?.map((size) => (
                  <button
                    key={size}
                    className={selectedSize === size ? 'active' : ''}
                    onClick={() => setSelectedSize(size)}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            <div className="option-group">
              <label>Color:</label>
              <div className="option-buttons">
                {product.colors?.map((color) => (
                  <button
                    key={color}
                    className={selectedColor === color ? 'active' : ''}
                    onClick={() => setSelectedColor(color)}
                  >
                    {color}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <p className="detail-stock">
            {product.stock > 0 ? `✅ In Stock (${product.stock})` : '❌ Out of Stock'}
          </p>

          <button
            className="add-cart-btn"
            onClick={handleAddToCart}
            disabled={adding || product.stock === 0}
          >
            {adding ? 'Adding...' : '🛒 Add to Cart'}
          </button>

          <button className="try-on-btn" onClick={handleTryOn}>
  👗 Virtual Try-On
</button>
        </div>
      </div>
    </div>
  );
};

export default ProductDetail;