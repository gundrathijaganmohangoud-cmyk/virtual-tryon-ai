import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { toast } from 'react-toastify';
import { FiArrowLeft, FiShoppingCart, FiCamera } from 'react-icons/fi';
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
    <div className="detail-page">
      <button className="detail-page__back" onClick={() => navigate(-1)} id="detail-back-btn">
        <FiArrowLeft /> Back
      </button>

      <div className="detail-page__grid">
        <div className="detail-page__image">
          <img src={product.image} alt={product.name} />
          <span className="detail-page__category">{product.category}</span>
        </div>

        <div className="detail-page__info">
          <h1>{product.name}</h1>
          <p className="detail-page__price">₹{product.price}</p>
          <p className="detail-page__desc">{product.description}</p>

          <div className="detail-page__options">
            {product.sizes?.length > 0 && (
              <div className="option-group">
                <label>Size</label>
                <div className="option-buttons">
                  {product.sizes.map((size) => (
                    <button
                      key={size}
                      className={`option-btn ${selectedSize === size ? 'option-btn--selected' : ''}`}
                      onClick={() => setSelectedSize(size)}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {product.colors?.length > 0 && (
              <div className="option-group">
                <label>Color</label>
                <div className="option-buttons">
                  {product.colors.map((color) => (
                    <button
                      key={color}
                      className={`option-btn ${selectedColor === color ? 'option-btn--selected' : ''}`}
                      onClick={() => setSelectedColor(color)}
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <p className="detail-page__stock">
            {product.stock > 0
              ? <span className="detail-page__stock--in">✓ In Stock ({product.stock} available)</span>
              : <span className="detail-page__stock--out">✗ Out of Stock</span>
            }
          </p>

          <div className="detail-page__actions">
            <button
              className="detail-page__cart-btn"
              onClick={handleAddToCart}
              disabled={adding || product.stock === 0}
              id="detail-add-cart"
            >
              <FiShoppingCart />
              {adding ? 'Adding...' : 'Add to Cart'}
            </button>

            <button className="detail-page__tryon-btn" onClick={handleTryOn} id="detail-tryon">
              <FiCamera />
              Virtual Try-On
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetail;