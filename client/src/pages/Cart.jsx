import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import { FiPlus, FiMinus, FiTrash2, FiShoppingBag } from 'react-icons/fi';
import { toast } from 'react-toastify';
import './Cart.css';

const Cart = () => {
  const { cart, updateQuantity, removeItem, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  if (!user) {
    return (
      <div className="cart-empty">
        <FiShoppingBag size={60} />
        <h2>Please login to view your cart</h2>
        <Link to="/login" className="btn-primary">Login</Link>
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="cart-empty">
        <FiShoppingBag size={60} />
        <h2>Your cart is empty</h2>
        <p>Add some products to get started!</p>
        <Link to="/products" className="btn-primary">Shop Now</Link>
      </div>
    );
  }

  const total = cart.items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  const handleClear = () => {
    if (window.confirm('Clear entire cart?')) {
      clearCart();
      toast.success('Cart cleared!');
    }
  };

  return (
    <div className="cart-page">
      <div className="cart-header">
        <h1>🛒 Your Cart</h1>
        <button className="clear-btn" onClick={handleClear}>
          <FiTrash2 /> Clear Cart
        </button>
      </div>

      <div className="cart-layout">
        <div className="cart-items">
          {cart.items.map((item) => (
            <div className="cart-item" key={item._id}>
              <img
                src={item.product.image}
                alt={item.product.name}
                onClick={() => navigate(`/products/${item.product._id}`)}
              />

              <div className="cart-item-info">
                <h3>{item.product.name}</h3>
                <p className="cart-item-meta">
                  {item.size && <span>Size: {item.size}</span>}
                  {item.color && <span>Color: {item.color}</span>}
                </p>
                <p className="cart-item-price">₹{item.product.price}</p>
              </div>

              <div className="cart-item-actions">
                <div className="quantity-controls">
                  <button onClick={() => updateQuantity(item._id, item.quantity - 1)}>
                    <FiMinus />
                  </button>
                  <span>{item.quantity}</span>
                  <button onClick={() => updateQuantity(item._id, item.quantity + 1)}>
                    <FiPlus />
                  </button>
                </div>
                <p className="item-total">₹{item.product.price * item.quantity}</p>
                <button
                  className="remove-btn"
                  onClick={() => {
                    removeItem(item._id);
                    toast.success('Item removed!');
                  }}
                >
                  <FiTrash2 /> Remove
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="cart-summary">
          <h2>Order Summary</h2>
          <div className="summary-row">
            <span>Items ({cart.items.length})</span>
            <span>₹{total}</span>
          </div>
          <div className="summary-row">
            <span>Delivery</span>
            <span className="free">FREE</span>
          </div>
          <hr />
          <div className="summary-row total-row">
            <span>Total</span>
            <span>₹{total}</span>
          </div>
          <button className="checkout-btn" onClick={() => navigate('/checkout')}>
  Proceed to Checkout
</button>
        </div>
      </div>
    </div>
  );
};

export default Cart;