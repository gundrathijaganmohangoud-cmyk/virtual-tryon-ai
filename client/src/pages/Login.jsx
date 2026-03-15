import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import API from '../api/axios';
import { toast } from 'react-toastify';
import { FiShoppingBag, FiMail, FiLock } from 'react-icons/fi';
import './Auth.css';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await API.post('/api/auth/login', { email, password });
      login(res.data.user, res.data.token);
      toast.success('Login successful!');
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
    }
    setLoading(false);
  };

  return (
    <div className="auth-container">
      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="auth-form__brand">
          <FiShoppingBag />
          <span>Virtual TryOn & Shopping</span>
        </div>
        <h2>Welcome Back</h2>
        <p className="auth-form__subtitle">Sign in to your account</p>
        <div className="auth-form__field">
          <FiMail className="auth-form__icon" />
          <input
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            id="login-email"
          />
        </div>
        <div className="auth-form__field">
          <FiLock className="auth-form__icon" />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            id="login-password"
          />
        </div>
        <button type="submit" disabled={loading} id="login-submit">
          {loading ? 'Signing in...' : 'Sign In'}
        </button>
        <p className="auth-form__footer">
          Don't have an account? <Link to="/register">Create one</Link>
        </p>
      </form>
    </div>
  );
};

export default Login;