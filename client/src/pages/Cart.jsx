import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import { FiPlus, FiMinus, FiTrash2, FiShoppingBag, FiArrowRight, FiTag } from 'react-icons/fi';
import { toast } from 'react-toastify';
import './Cart.css';

const Cart = () => {
  const { cart, updateQuantity, removeItem, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  if (!user) {
    return (
      <div className="cart-empty-page">
        <div className="cart-empty-box">
          <FiShoppingBag className="cart-empty-icon" />
          <h2>Please login to view your cart</h2>
          <p>Login to see the items you added to your cart</p>
          <Link to="/login" className="cart-login-btn">Login</Link>
        </div>
      </div>
    );
  }

  if (!cart || cart.items?.length === 0) {
    return (
      <div className="cart-empty-page">
        <div className="cart-empty-box">
          <FiShoppingBag className="cart-empty-icon" />
          <h2>Your cart is empty!</h2>
          <p>Looks like you haven't added anything to your cart yet</p>
          <Link to="/products" className="cart-login-btn">Start Shopping</Link>
        </div>
      </div>
    );
  }

  const cartItems = cart.items || [];
  const subtotal = cartItems.reduce(
    (sum, item) => sum + item.product.price * item.quantity, 0
  );
  const discount = Math.round(subtotal * 0.1);
  const delivery = subtotal > 499 ? 0 : 49;
  const total = subtotal - discount + delivery;

  return (
    <div className="cart-page">

      {/* Header */}
      <div className="cart-header">
        <div className="cart-header-inner">
          <h1>Shopping Bag</h1>
          <p>{cartItems.length} item{cartItems.length > 1 ? 's' : ''}</p>
        </div>
      </div>

      <div className="cart-layout">

        {/* Left - Items */}
        <div className="cart-items-section">

          {/* Coupon */}
          <div className="coupon-bar">
            <FiTag className="coupon-icon" />
            <span>Apply Coupon</span>
            <input type="text" placeholder="Enter coupon code" className="coupon-input" />
            <button className="coupon-apply-btn">Apply</button>
          </div>

          {/* Items */}
          {cartItems.map((item) => (
            <div className="cart-item" key={item._id}>
              <div
                className="cart-item-img"
                onClick={() => navigate(`/products/${item.product._id}`)}
              >
                <img src={item.product.image} alt={item.product.name} />
              </div>

              <div className="cart-item-details">
                <div className="cart-item-top">
                  <div>
                    <p className="cart-item-brand">FITAI FASHION</p>
                    <p className="cart-item-name">{item.product.name}</p>
                    <div className="cart-item-meta">
                      {item.size && <span>Size: <strong>{item.size}</strong></span>}
                      {item.color && <span>Color: <strong>{item.color}</strong></span>}
                    </div>
                    <p className="cart-item-return">🔄 30 days return available</p>
                  </div>
                  <button
                    className="cart-remove-btn"
                    onClick={() => { removeItem(item._id); toast.success('Item removed!'); }}
                  >
                    <FiTrash2 />
                  </button>
                </div>

                <div className="cart-item-bottom">
                  <div className="cart-quantity">
                    <button
                      onClick={() => updateQuantity(item._id, item.quantity - 1)}
                      disabled={item.quantity <= 1}
                    >
                      <FiMinus />
                    </button>
                    <span>{item.quantity}</span>
                    <button onClick={() => updateQuantity(item._id, item.quantity + 1)}>
                      <FiPlus />
                    </button>
                  </div>
                  <div className="cart-item-price">
                    <span className="cart-price-current">₹{item.product.price * item.quantity}</span>
                    <span className="cart-price-original">₹{Math.round(item.product.price * 1.4 * item.quantity)}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}

          {/* Clear Cart */}
          <button
            className="clear-cart-btn"
            onClick={() => { if (window.confirm('Clear entire cart?')) { clearCart(); toast.success('Cart cleared!'); } }}
          >
            <FiTrash2 /> Clear Cart
          </button>
        </div>

        {/* Right - Summary */}
        <div className="cart-summary-section">
          <h2>Price Details</h2>

          <div className="summary-rows">
            <div className="summary-row">
              <span>Price ({cartItems.length} items)</span>
              <span>₹{subtotal}</span>
            </div>
            <div className="summary-row">
              <span>Discount</span>
              <span className="summary-discount">- ₹{discount}</span>
            </div>
            <div className="summary-row">
              <span>Delivery Charges</span>
              <span className={delivery === 0 ? 'summary-free' : ''}>
                {delivery === 0 ? 'FREE' : `₹${delivery}`}
              </span>
            </div>
          </div>

          <div className="summary-divider" />

          <div className="summary-total">
            <span>Total Amount</span>
            <span>₹{total}</span>
          </div>

          <p className="summary-savings">
            🎉 You will save ₹{discount} on this order!
          </p>

          <button
            className="checkout-btn"
            onClick={() => navigate('/checkout')}
          >
            Proceed to Checkout <FiArrowRight />
          </button>

          {/* Safe Shopping */}
          <div className="safe-shopping">
            <p>🔒 Safe and Secure Payments</p>
            <p>Easy Returns. 100% Authentic Products</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Cart;