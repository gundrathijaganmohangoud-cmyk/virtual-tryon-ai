import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import API from '../api/axios';
import { useCart } from '../context/CartContext';
import { toast } from 'react-toastify';
import './Payment.css';

const Payment = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { fetchCart } = useCart();

  const { shippingAddress, cart, cartTotal } = location.state || {};

  const [paymentMethod, setPaymentMethod] = useState('Card');
  const [processing, setProcessing] = useState(false);
  const [card, setCard] = useState({
    number: '',
    name: '',
    expiry: '',
    cvv: '',
  });

  const handleCardChange = (e) => {
    let { name, value } = e.target;
    if (name === 'number') value = value.replace(/\D/g, '').slice(0, 16)
      .replace(/(.{4})/g, '$1 ').trim();
    if (name === 'expiry') {
      value = value.replace(/\D/g, '').slice(0, 4);
      if (value.length > 2) value = value.slice(0, 2) + '/' + value.slice(2);
    }
    if (name === 'cvv') value = value.replace(/\D/g, '').slice(0, 3);
    setCard({ ...card, [name]: value });
  };

  const handlePlaceOrder = async () => {
    if (paymentMethod === 'Card') {
      if (!card.number || !card.name || !card.expiry || !card.cvv) {
        return toast.error('Please fill all card details!');
      }
    }

    setProcessing(true);

    // Simulate payment processing delay
    await new Promise(resolve => setTimeout(resolve, 2500));

    try {
      const res = await API.post('/api/orders', {
        shippingAddress,
        paymentMethod: paymentMethod,
        paymentStatus: paymentMethod === 'Card' ? 'Paid' : 'Pending',
      });

      toast.success('Order placed successfully! 🎉');
      fetchCart();
      navigate('/order-success', { state: { order: res.data.order } });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Order failed!');
      setProcessing(false);
    }
  };

  if (!shippingAddress) {
    navigate('/cart');
    return null;
  }

  return (
    <div className="payment-page">
      <div className="payment-header">
        <h1>💳 Payment</h1>
        <p>Complete your purchase securely</p>
      </div>

      <div className="payment-container">

        {/* LEFT - Payment Form */}
        <div className="payment-form">

          {/* Payment Method */}
          <h2>Select Payment Method</h2>
          <div className="payment-methods">
            <div
              className={`method-card ${paymentMethod === 'Card' ? 'active' : ''}`}
              onClick={() => setPaymentMethod('Card')}
            >
              <span>💳</span>
              <span>Credit / Debit Card</span>
            </div>
            <div
              className={`method-card ${paymentMethod === 'COD' ? 'active' : ''}`}
              onClick={() => setPaymentMethod('COD')}
            >
              <span>💵</span>
              <span>Cash on Delivery</span>
            </div>
          </div>

          {/* Card Form */}
          {paymentMethod === 'Card' && (
            <div className="card-form">
              <div className="card-preview">
                <div className="card-preview-top">
                  <span className="card-chip">▬▬</span>
                  <span className="card-brand">VISA</span>
                </div>
                <p className="card-number-preview">
                  {card.number || '•••• •••• •••• ••••'}
                </p>
                <div className="card-preview-bottom">
                  <span>{card.name || 'CARD HOLDER'}</span>
                  <span>{card.expiry || 'MM/YY'}</span>
                </div>
              </div>

              <div className="form-group">
                <label>Card Number</label>
                <input
                  type="text"
                  name="number"
                  value={card.number}
                  onChange={handleCardChange}
                  placeholder="1234 5678 9012 3456"
                />
              </div>

              <div className="form-group">
                <label>Cardholder Name</label>
                <input
                  type="text"
                  name="name"
                  value={card.name}
                  onChange={handleCardChange}
                  placeholder="JAGAN MOHAN GOUD"
                  style={{ textTransform: 'uppercase' }}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Expiry Date</label>
                  <input
                    type="text"
                    name="expiry"
                    value={card.expiry}
                    onChange={handleCardChange}
                    placeholder="MM/YY"
                  />
                </div>
                <div className="form-group">
                  <label>CVV</label>
                  <input
                    type="password"
                    name="cvv"
                    value={card.cvv}
                    onChange={handleCardChange}
                    placeholder="•••"
                    maxLength={3}
                  />
                </div>
              </div>
            </div>
          )}

          {paymentMethod === 'COD' && (
            <div className="cod-info">
              <p>💵 Pay when your order is delivered at your doorstep.</p>
              <p>No extra charges for COD.</p>
            </div>
          )}

          {/* Place Order Button */}
          <button
            className="pay-btn"
            onClick={handlePlaceOrder}
            disabled={processing}
          >
            {processing ? (
              <span className="processing">
                <span className="spinner" /> Processing Payment...
              </span>
            ) : (
              `${paymentMethod === 'COD' ? '📦 Place Order' : `💳 Pay ₹${cartTotal}`}`
            )}
          </button>

          <p className="secure-text">🔒 100% Secure & Encrypted</p>
        </div>

        {/* RIGHT - Order Summary */}
        <div className="payment-summary">
          <h2>Order Summary</h2>
          {cart?.map((item, i) => (
            <div className="ps-item" key={i}>
              <img src={item.product.image} alt={item.product.name} />
              <div>
                <p className="ps-name">{item.product.name}</p>
                <p className="ps-meta">Size: {item.size} × {item.quantity}</p>
              </div>
              <p className="ps-price">₹{item.product.price * item.quantity}</p>
            </div>
          ))}

          <div className="ps-divider" />
          <div className="ps-row"><span>Subtotal</span><span>₹{cartTotal}</span></div>
          <div className="ps-row"><span>Shipping</span><span className="free">FREE</span></div>
          <div className="ps-row total"><span>Total</span><span>₹{cartTotal}</span></div>

          <div className="shipping-info">
            <h3>📍 Delivering to:</h3>
            <p>{shippingAddress.fullName}</p>
            <p>{shippingAddress.address}</p>
            <p>{shippingAddress.city}, {shippingAddress.state} - {shippingAddress.pincode}</p>
            <p>📞 {shippingAddress.phone}</p>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Payment;