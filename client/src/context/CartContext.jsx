import { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import API from '../api/axios';

const CartContext = createContext();

export const useCart = () => useContext(CartContext);

export const CartProvider = ({ children }) => {
  const { token } = useAuth();
  const [cart, setCart] = useState(null);
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    if (token) {
      fetchCart();
    } else {
      setCart(null);
      setCartCount(0);
    }
  }, [token]);

  const fetchCart = async () => {
    try {
      const res = await API.get('/api/cart');
      setCart(res.data);
      const itemCount = res.data?.items?.reduce((sum, item) => sum + item.quantity, 0) || 0;
      setCartCount(itemCount);
    } catch (err) {
      console.error('Error fetching cart:', err.response?.status, err.message);
      setCart(null);
      setCartCount(0);
    }
  };

  const addToCart = async (productId, quantity = 1, size, color) => {
    try {
      const res = await API.post('/api/cart/add', { productId, quantity, size, color });
      setCart(res.data);
      const itemCount = res.data?.items?.reduce((sum, item) => sum + item.quantity, 0) || 0;
      setCartCount(itemCount);
      return true;
    } catch (err) {
      console.error('Error adding to cart:', err.response?.status, err.message);
      return false;
    }
  };

  const updateQuantity = async (itemId, quantity) => {
    try {
      const res = await API.put('/api/cart/update', { itemId, quantity });
      setCart(res.data);
      const itemCount = res.data?.items?.reduce((sum, item) => sum + item.quantity, 0) || 0;
      setCartCount(itemCount);
    } catch (err) {
      console.error('Error updating cart:', err.response?.status, err.message);
    }
  };

  const removeItem = async (itemId) => {
    try {
      const res = await API.delete(`/api/cart/remove/${itemId}`);
      setCart(res.data);
      const itemCount = res.data?.items?.reduce((sum, item) => sum + item.quantity, 0) || 0;
      setCartCount(itemCount);
    } catch (err) {
      console.error('Error removing item:', err.response?.status, err.message);
    }
  };

  const clearCart = async () => {
    try {
      await API.delete('/api/cart/clear');
      setCart({ items: [] });
      setCartCount(0);
    } catch (err) {
      console.error('Error clearing cart:', err.response?.status, err.message);
    }
  };

  return (
    <CartContext.Provider value={{ cart, cartCount, addToCart, updateQuantity, removeItem, clearCart, fetchCart }}>
      {children}
    </CartContext.Provider>
  );
};