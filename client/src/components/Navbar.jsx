import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { FiShoppingBag, FiSearch, FiUser, FiHeart, FiShoppingCart, FiChevronDown, FiLogOut, FiPackage, FiSettings } from 'react-icons/fi';
import './Navbar.css';

const Navbar = () => {
  const { user, logout } = useAuth();
  const { cartCount } = useCart();
  const navigate = useNavigate();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleLogout = () => {
    logout();
    navigate('/login');
    setShowUserMenu(false);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/products?search=${searchQuery}`);
    }
  };

  return (
    <header className="navbar-wrapper">
      {/* Top Bar */}
      <div className="navbar-top">
        <div className="navbar-top-inner">
          <span>🎉 Free Delivery on orders above ₹499</span>
          <span>|</span>
          <span>Use code <strong>FITAI20</strong> for 20% off</span>
        </div>
      </div>

      {/* Main Navbar */}
      <nav className="navbar">
        {/* Logo */}
        <Link to="/" className="navbar-logo">
          <FiShoppingBag className="logo-icon" />
          <div>
            <span className="logo-text">Virtual</span>
            <span className="logo-sub">TRYON STORE</span>
          </div>
        </Link>

        {/* Search Bar */}
        <form className="navbar-search" onSubmit={handleSearch}>
          <FiSearch className="search-icon" />
          <input
            type="text"
            placeholder="Search for products, brands and more"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <button type="submit" className="search-btn">Search</button>
        </form>

        {/* Nav Actions */}
        <div className="navbar-actions">

          {/* Profile */}
          <div
            className="nav-action"
            onMouseEnter={() => setShowUserMenu(true)}
            onMouseLeave={() => setShowUserMenu(false)}
          >
            <FiUser className="action-icon" />
            <span>{user ? user.name.split(' ')[0] : 'Login'}</span>
            <FiChevronDown size={12} />

            {/* Dropdown */}
            <div className={`user-dropdown ${showUserMenu ? 'show' : ''}`}>
              {!user ? (
                <div className="dropdown-auth">
                  <p>Hello, User!</p>
                  <div className="dropdown-auth-btns">
                    <Link to="/login" className="dropdown-login-btn">Login</Link>
                    <span>or</span>
                    <Link to="/register">Register</Link>
                  </div>
                </div>
              ) : (
                <div className="dropdown-user">
                  <div className="dropdown-user-info">
                    <div className="dropdown-avatar">{user.name[0]}</div>
                    <div>
                      <p className="dropdown-name">{user.name}</p>
                      <p className="dropdown-email">{user.email}</p>
                    </div>
                  </div>
                  <div className="dropdown-divider" />
                  <Link to="/orders" className="dropdown-item" onClick={() => setShowUserMenu(false)}>
                    <FiPackage /> My Orders
                  </Link>
                  {user.role === 'admin' && (
                    <Link to="/admin" className="dropdown-item" onClick={() => setShowUserMenu(false)}>
                      <FiSettings /> Admin Panel
                    </Link>
                  )}
                  <div className="dropdown-divider" />
                  <button className="dropdown-item logout" onClick={handleLogout}>
                    <FiLogOut /> Logout
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Wishlist */}
          <div className="nav-action">
            <FiHeart className="action-icon" />
            <span>Wishlist</span>
          </div>

          {/* Cart */}
          <Link to="/cart" className="nav-action cart-action">
            <div className="cart-icon-wrap">
              <FiShoppingCart className="action-icon" />
              {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
            </div>
            <span>Bag</span>
          </Link>
        </div>
      </nav>

      {/* Category Nav */}
      <div className="navbar-categories">
        <div className="categories-inner">
          {['Men', 'Women', 'Kids', 'Home & Living', 'Beauty', 'Studio'].map(cat => (
            <Link
              key={cat}
              to={`/products?category=${cat.toLowerCase()}`}
              className="category-link"
            >
              {cat}
            </Link>
          ))}
          <Link to="/tryon" className="category-link tryon-link">
            ✨ Virtual Try-On
          </Link>
        </div>
      </div>
    </header>
  );
};

export default Navbar;