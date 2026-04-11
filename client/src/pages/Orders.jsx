import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import API from '../api/axios';
import { toast } from 'react-toastify';
import './Orders.css';

const Orders = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    fetchOrders();
  }, [user, navigate]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await API.get('/api/orders/my-orders');
      setOrders(res.data || []);
    } catch (err) {
      const errorMsg = err.response?.data?.message || err.message || 'Failed to load orders';
      console.error('Error fetching orders:', err);
      setError(errorMsg);
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    if (status === 'Delivered') return 'green';
    if (status === 'Shipped') return 'blue';
    if (status === 'Cancelled') return 'red';
    return 'orange';
  };

  if (loading) return <div className="orders-loading">Loading orders...</div>;

  if (error) {
    return (
      <div className="orders-error">
        <h2>Error Loading Orders</h2>
        <p>{error}</p>
        <button onClick={fetchOrders}>Retry</button>
      </div>
    );
  }

  return (
    <div className="orders-page">
      <div className="orders-header">
        <h1>📦 My Orders</h1>
        <p>Track all your orders here</p>
      </div>

      {orders.length === 0 ? (
        <div className="no-orders">
          <p>😔 No orders yet!</p>
          <button onClick={() => navigate('/products')}>Start Shopping</button>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map(order => (
            <div className="order-card" key={order._id}>
              <div className="order-card-header">
                <div>
                  <p className="order-id">Order #{order._id?.slice(-8)?.toUpperCase()}</p>
                  <p className="order-date">
                    {new Date(order.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric', month: 'long', year: 'numeric'
                    })}
                  </p>
                </div>
                <div className="order-badges">
                  <span className={`status-badge ${getStatusColor(order.orderStatus)}`}>
                    {order.orderStatus || 'Processing'}
                  </span>
                  <span className={`status-badge ${order.paymentStatus === 'Paid' ? 'green' : 'orange'}`}>
                    {order.paymentStatus || 'Pending'}
                  </span>
                </div>
              </div>

              <div className="order-items">
                {(order.items || []).map((item, i) => (
                  <div className="order-item" key={i}>
                    <img src={item.image} alt={item.name} />
                    <div className="order-item-info">
                      <p className="oi-name">{item.name}</p>
                      <p className="oi-meta">Size: {item.size || 'N/A'} | Qty: {item.quantity}</p>
                    </div>
                    <p className="oi-price">₹{item.price * item.quantity}</p>
                  </div>
                ))}
              </div>

              <div className="order-card-footer">
                <div className="order-address">
                  📍 {order.shippingAddress.city}, {order.shippingAddress.state}
                </div>
                <div className="order-total">
                  Total: <strong>₹{order.totalAmount}</strong>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Orders;