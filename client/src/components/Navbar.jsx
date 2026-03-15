import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { FiShoppingBag, FiShoppingCart, FiUser, FiLogOut, FiMenu, FiX, FiPackage, FiSettings } from 'react-icons/fi';
import './Navbar.css';

const Navbar = () => {
  const { user, logout } = useAuth();
  const { cartCount } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [location]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className={`navbar ${scrolled ? 'navbar--scrolled' : ''}`}>
      <div className="navbar__inner">
        <Link to="/" className="navbar__brand" id="nav-brand">
          <FiShoppingBag className="navbar__brand-icon" />
          <span>Virtual TryOn</span>
          <span className="navbar__brand-accent">&</span>
          <span>Shopping</span>
        </Link>

        <button
          className="navbar__toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle menu"
          id="nav-toggle"
        >
          {menuOpen ? <FiX /> : <FiMenu />}
        </button>

        <div className={`navbar__menu ${menuOpen ? 'navbar__menu--open' : ''}`}>
          <Link to="/" className={`navbar__link ${location.pathname === '/' ? 'navbar__link--active' : ''}`} id="nav-home">
            Home
          </Link>
          <Link to="/products" className={`navbar__link ${location.pathname === '/products' ? 'navbar__link--active' : ''}`} id="nav-products">
            Products
          </Link>

          {user ? (
            <>
              <Link to="/cart" className="navbar__link navbar__cart" id="nav-cart">
                <FiShoppingCart />
                {cartCount > 0 && <span className="navbar__cart-badge">{cartCount}</span>}
              </Link>
              <Link to="/orders" className={`navbar__link ${location.pathname === '/orders' ? 'navbar__link--active' : ''}`} id="nav-orders">
                <FiPackage size={16} />
                Orders
              </Link>
              {user.role === 'admin' && (
                <Link to="/admin" className={`navbar__link ${location.pathname === '/admin' ? 'navbar__link--active' : ''}`} id="nav-admin">
                  <FiSettings size={16} />
                  Admin
                </Link>
              )}
              <div className="navbar__divider" />
              <span className="navbar__user">
                <FiUser size={14} />
                {user.name}
              </span>
              <button onClick={handleLogout} className="navbar__logout" id="nav-logout">
                <FiLogOut size={14} />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="navbar__link navbar__link--login" id="nav-login">
                <FiUser size={16} />
                Login
              </Link>
              <Link to="/register" className="navbar__cta" id="nav-register">
                Get Started
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;