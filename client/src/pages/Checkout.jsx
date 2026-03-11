import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import './Checkout.css';

const Checkout = () => {
  const { cart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const cartItems = cart?.items || [];
  const cartTotal = cartItems.reduce(
    (sum, item) => sum + item.product.price * item.quantity, 0
  );

  const [form, setForm] = useState({
    fullName: user?.name || '',
    phone: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
  });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = () => {
    const { fullName, phone, address, city, state, pincode } = form;
    if (!fullName || !phone || !address || !city || !state || !pincode) {
      return toast.error('Please fill all fields!');
    }
    if (phone.length !== 10) return toast.error('Enter valid 10 digit phone number!');
    if (pincode.length !== 6) return toast.error('Enter valid 6 digit pincode!');

    navigate('/payment', {
      state: {
        shippingAddress: form,
        cart: cartItems,
        cartTotal,
      }
    });
  };

  if (cartItems.length === 0) {
    navigate('/cart');
    return null;
  }

  return (
    <div className="checkout-page">
      <div className="checkout-header">
        <h1>🚚 Checkout</h1>
        <p>Enter your shipping details</p>
      </div>

      <div className="checkout-container">

        {/* LEFT - Form */}
        <div className="checkout-form">
          <h2>Shipping Address</h2>

          <div className="form-group">
            <label>Full Name</label>
            <input
              type="text"
              name="fullName"
              value={form.fullName}
              onChange={handleChange}
              placeholder="Jagan Mohan Goud"
            />
          </div>

          <div className="form-group">
            <label>Phone Number</label>
            <input
              type="text"
              name="phone"
              value={form.phone}
              onChange={handleChange}
              placeholder="10 digit mobile number"
              maxLength={10}
            />
          </div>

          <div className="form-group">
            <label>Address</label>
            <textarea
              name="address"
              value={form.address}
              onChange={handleChange}
              placeholder="House No, Street, Area"
              rows={3}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>City</label>
              <input
                type="text"
                name="city"
                value={form.city}
                onChange={handleChange}
                placeholder="Hyderabad"
              />
            </div>
            <div className="form-group">
              <label>State</label>
              <input
                type="text"
                name="state"
                value={form.state}
                onChange={handleChange}
                placeholder="Telangana"
              />
            </div>
          </div>

          <div className="form-group">
            <label>Pincode</label>
            <input
              type="text"
              name="pincode"
              value={form.pincode}
              onChange={handleChange}
              placeholder="6 digit pincode"
              maxLength={6}
            />
          </div>

          <button className="proceed-btn" onClick={handleSubmit}>
            Proceed to Payment →
          </button>
        </div>

        {/* RIGHT - Order Summary */}
        <div className="checkout-summary">
          <h2>Order Summary</h2>
          <div className="summary-items">
            {cartItems.map((item, index) => (
              <div className="summary-item" key={index}>
                <img src={item.product.image} alt={item.product.name} />
                <div className="summary-item-info">
                  <p className="summary-item-name">{item.product.name}</p>
                  <p className="summary-item-meta">Size: {item.size} | Qty: {item.quantity}</p>
                  <p className="summary-item-price">₹{item.product.price * item.quantity}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="summary-divider" />
          <div className="summary-row">
            <span>Subtotal</span>
            <span>₹{cartTotal}</span>
          </div>
          <div className="summary-row">
            <span>Shipping</span>
            <span className="free">FREE</span>
          </div>
          <div className="summary-row total">
            <span>Total</span>
            <span>₹{cartTotal}</span>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Checkout;