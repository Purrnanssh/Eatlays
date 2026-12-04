import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { UtensilsCrossed, GraduationCap, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { formatAuthError } from '../utils/authErrors';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [demoNotice, setDemoNotice] = useState('');
  const passwordInputRef = useRef(null);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const demoEmail = params.get('demoEmail');
    if (demoEmail) {
      setEmail(demoEmail);
      const envPass = import.meta.env.VITE_DEMO_PASSWORD || '';
      if (envPass) {
        setPassword(envPass);
      } else {
        setDemoNotice('Demo email prefilled. Enter your configured local EATLAYS_DEMO_PASSWORD to sign in.');
      }
    }
  }, [location.search]);

  const handleLoginSuccess = (role) => {
    if (role === 'STUDENT' || role === 'TEACHER' || role === 'VISITOR') {
      navigate('/student/shops');
    } else if (role === 'DELIVERY_PARTNER') {
      navigate('/minuteman/partner/dashboard');
    } else if (role === 'VENDOR') {
      navigate('/vendor/dashboard');
    } else if (role === 'ADMIN' || role === 'MASTER_ADMIN') {
      navigate('/admin');
    } else {
      navigate('/');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password);
      toast.success(`Welcome back, ${user.name || 'User'}!`);
      handleLoginSuccess(user.role);
    } catch (err) {
      setError(formatAuthError(err, 'login'));
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail, demoPass) => {
    const envPass = demoPass || import.meta.env.VITE_DEMO_PASSWORD || '';
    setEmail(demoEmail);
    setPassword(envPass);
    setError('');
    if (!envPass) {
      setDemoNotice(
        `Prefilled ${demoEmail}. Enter the provisioned demo student password (or configure VITE_DEMO_STUDENT_PASSWORD in your deployment environment).`
      );
      setTimeout(() => passwordInputRef.current?.focus(), 0);
    } else {
      setDemoNotice('');
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-[#050705] text-[#F5F7F2]">
      <div className="w-full max-w-md space-y-6">
        {/* Brand header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#101710] border border-[#1B261B] text-[#8FFF00] shadow-[0_0_15px_rgba(143, 255, 0,0.2)] mb-1">
            <UtensilsCrossed className="w-6 h-6 stroke-[2.4]" />
          </div>
          <h2 className="font-display font-black text-3xl text-[#F5F7F2] tracking-tight">
            Sign In to Eat<span className="text-[#8FFF00]">Lays</span>
          </h2>
          <p className="text-xs text-[#B1B9AF] font-medium">
            Campus food pre-ordering & queue management
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-[#101710] border border-[#263323] rounded-3xl p-7 sm:p-8 shadow-2xl">
          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-[#151F15] border border-[#FF5555]/40 text-[#FF5555] text-xs font-bold">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#B1B9AF] mb-1.5">
                Campus Email
              </label>
              <input
                type="email"
                required
                placeholder="e.g. student@demo.com"
                className="input-field"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#B1B9AF] mb-1.5">
                Password
              </label>
              <input
                ref={passwordInputRef}
                type="password"
                required
                placeholder="••••••••"
                className="input-field"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-lime w-full py-3 mt-3 font-bold text-sm shadow-[0_4px_16px_rgba(143, 255, 0,0.3)]"
            >
              {loading ? 'Signing in...' : 'Sign In →'}
            </button>
          </form>

          <div className="mt-6 text-center text-xs text-[#B1B9AF] font-normal">
            Don't have an account?{' '}
            <Link to="/register" className="text-[#8FFF00] font-bold hover:underline">
              Create student account
            </Link>
          </div>

          {/* Quick Demo Switcher */}
          <div className="mt-6 pt-5 border-t border-[#263323]">
            <p className="text-[10px] font-bold uppercase tracking-widest text-[#929B90] text-center mb-3">
              Student Demo Quick-Fill
            </p>
            {demoNotice && (
              <div className="mb-3 rounded-xl bg-[#151F15] border border-[#263323] px-3 py-2 text-[11px] text-[#929B90]">
                {demoNotice}
              </div>
            )}
            <button
              type="button"
              onClick={() =>
                fillDemo(
                  (import.meta.env.VITE_DEMO_STUDENT_EMAIL || 'student@demo.com').trim(),
                  import.meta.env.VITE_DEMO_STUDENT_PASSWORD
                )
              }
              className="w-full p-3 bg-[#151F15] hover:border-[#8FFF00] text-[#8FFF00] border border-[#263323] rounded-xl text-xs font-bold transition flex items-center justify-center gap-2"
            >
              <GraduationCap className="w-4 h-4 text-[#8FFF00]" />
              <span>Fill Provisioned Student Demo Account</span>
            </button>
            <p className="mt-2.5 text-[10px] text-[#929B90] text-center">
              Vendor, partner, and administrator roles require provisioned credentials.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
