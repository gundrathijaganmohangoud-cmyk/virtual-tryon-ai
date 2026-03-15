import { useLocation, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { FiPackage, FiShoppingBag } from 'react-icons/fi';
import './OrderSuccess.css';

const OrderSuccess = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const order = location.state?.order;

  useEffect(() => {
    if (!order) navigate('/');
  }, []);

  if (!order) return null;

  return (
    <div className="success-page">
      <div className="success-card">
        <div className="success-icon">🎉</div>
        <h1>Order Placed Successfully!</h1>
        <p className="success-sub">Thank you for shopping with Virtual TryOn & Shopping!</p>

        <div className="order-id">
          <span>Order ID:</span>
          <strong>#{order._id?.slice(-8).toUpperCase()}</strong>
        </div>

        <div className="order-details">
          <div className="detail-row">
            <span>Payment Method</span>
            <span className="badge">{order.paymentMethod}</span>
          </div>
          <div className="detail-row">
            <span>Payment Status</span>
            <span className={`badge ${order.paymentStatus === 'Paid' ? 'paid' : 'pending'}`}>
              {order.paymentStatus}
            </span>
          </div>
          <div className="detail-row">
            <span>Order Status</span>
            <span className="badge processing">Processing</span>
          </div>
          <div className="detail-row">
            <span>Total Amount</span>
            <strong>₹{order.totalAmount}</strong>
          </div>
          <div className="detail-row">
            <span>Delivering to</span>
            <span>{order.shippingAddress?.city}, {order.shippingAddress?.state}</span>
          </div>
        </div>

        <div className="success-items">
          <h3>Items Ordered</h3>
          {order.items?.map((item, i) => (
            <div className="success-item" key={i}>
              <img src={item.image} alt={item.name} />
              <div>
                <p className="si-name">{item.name}</p>
                <p className="si-meta">Size: {item.size} × {item.quantity}</p>
              </div>
              <p className="si-price">₹{item.price * item.quantity}</p>
            </div>
          ))}
        </div>

        <div className="success-actions">
          <button className="success-actions__orders" onClick={() => navigate('/orders')}>
            <FiPackage /> View My Orders
          </button>
          <button className="success-actions__shop" onClick={() => navigate('/products')}>
            <FiShoppingBag /> Continue Shopping
          </button>
        </div>
      </div>
    </div>
  );
};

export default OrderSuccess;