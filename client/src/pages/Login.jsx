import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { GraduationCap, Store, Shield, Truck, ShieldAlert } from 'lucide-react';
import toast from 'react-hot-toast';
import BrandMark from '../components/common/BrandMark';

const formatAuthError = (err) => {
  if (!err?.response) {
    return 'Unable to reach EatLays API server. Verify backend server and database connectivity (/api/health).';
  }
  const status = err.response.status;
  const serverMsg = err.response?.data?.message;
  if (status === 503) {
    return serverMsg || 'Authentication service unavailable (503). Verify MongoDB connection is active.';
  }
  if (status >= 500) {
    return serverMsg || `Server error (${status}) while signing in. Verify backend API and database status.`;
  }
  return serverMsg || 'Invalid email or password';
};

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
      toast.success(`Welcome back, ${user.name || 'User'}`);
      handleLoginSuccess(user.role);
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail, roleSpecificEnvVar) => {
    const envPass = roleSpecificEnvVar || import.meta.env.VITE_DEMO_PASSWORD || '';
    setEmail(demoEmail);
    setPassword(envPass);
    setError('');
    if (!envPass) {
      setDemoNotice(
        `Prefilled ${demoEmail}. Enter your local EATLAYS_DEMO_PASSWORD (or set VITE_DEMO_PASSWORD in client/.env for one-click autofill).`
      );
      setTimeout(() => passwordInputRef.current?.focus(), 0);
    } else {
      setDemoNotice('');
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center py-14 px-5 bg-[#F7F7F7] text-[#222222]">
      <div className="w-full max-w-[440px] space-y-7">
        {/* Welcome Header with Pure Cursive Logo */}
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <Link to="/" className="group inline-flex">
              <BrandMark size="lg" />
            </Link>
          </div>
          <h1 className="font-display font-extrabold text-[30px] text-[#222222] tracking-[-0.03em]">
            Welcome back
          </h1>
          <p className="text-[15px] text-[#6A6A6A]">
            Sign in to order fresh campus meals & hostel essentials
          </p>
        </div>

        {/* Clean White Card */}
        <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-[26px] p-7 sm:p-9 shadow-[0_12px_36px_-12px_rgba(20,20,20,0.08)]">
          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-[#FFF1F2] border border-[#FFE1E4] text-[#C81E2E] text-[13px] font-semibold">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[13px] font-bold text-[#222222] mb-1.5">
                Campus email
              </label>
              <input
                type="email"
                required
                placeholder="student@demo.com"
                className="input-field"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-[13px] font-bold text-[#222222] mb-1.5">
                Password
              </label>
              <input
                ref={passwordInputRef}
                type="password"
                required
                placeholder="Enter your password"
                className="input-field"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-3.5 mt-2 text-[15px]"
            >
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <div className="mt-6 text-center text-[14px] text-[#6A6A6A]">
            New to EatLays?{' '}
            <Link to="/register" className="text-[#E23744] font-bold hover:text-[#B71C2B] transition-colors">
              Create an account
            </Link>
          </div>

          {/* Demo Account Quick-Fill */}
          <div className="mt-7 pt-6 border-t border-[#EBEBEB]">
            <p className="text-[12px] font-semibold text-[#6A6A6A] text-center mb-3.5">
              Quick-fill a demo account
            </p>
            {demoNotice && (
              <div className="mb-3 rounded-xl bg-[#F7F7F7] border border-[#EBEBEB] px-3.5 py-2.5 text-[12px] text-[#6A6A6A]">
                {demoNotice}
              </div>
            )}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => fillDemo('student@demo.com', import.meta.env.VITE_DEMO_STUDENT_PASSWORD)}
                className="p-2.5 bg-[#F7F7F7] hover:bg-[#FFF1F2] hover:border-[#FFE1E4] text-[#222222] hover:text-[#E23744] border border-[#EBEBEB] rounded-xl text-[12px] font-semibold transition-colors flex flex-col items-center gap-1.5"
              >
                <GraduationCap className="w-4 h-4 text-[#E23744]" />
                <span>Student</span>
              </button>

              <button
                type="button"
                onClick={() => fillDemo('vendor.nescafe@eatlays.local', import.meta.env.VITE_DEMO_VENDOR_PASSWORD)}
                className="p-2.5 bg-[#F7F7F7] hover:bg-[#FFF1F2] hover:border-[#FFE1E4] text-[#222222] hover:text-[#E23744] border border-[#EBEBEB] rounded-xl text-[12px] font-semibold transition-colors flex flex-col items-center gap-1.5"
              >
                <Store className="w-4 h-4 text-[#E23744]" />
                <span>Vendor</span>
              </button>

              <button
                type="button"
                onClick={() => fillDemo('partner@demo.com', import.meta.env.VITE_DEMO_PARTNER_PASSWORD)}
                className="p-2.5 bg-[#F7F7F7] hover:bg-[#FFF1F2] hover:border-[#FFE1E4] text-[#222222] hover:text-[#E23744] border border-[#EBEBEB] rounded-xl text-[12px] font-semibold transition-colors flex flex-col items-center gap-1.5"
              >
                <Truck className="w-4 h-4 text-[#E23744]" />
                <span>Partner</span>
              </button>

              <button
                type="button"
                onClick={() => fillDemo('admin@demo.com', import.meta.env.VITE_DEMO_ADMIN_PASSWORD)}
                className="p-2.5 bg-[#F7F7F7] hover:bg-[#FFF1F2] hover:border-[#FFE1E4] text-[#222222] hover:text-[#E23744] border border-[#EBEBEB] rounded-xl text-[12px] font-semibold transition-colors flex flex-col items-center gap-1.5 col-span-1"
              >
                <Shield className="w-4 h-4 text-[#E23744]" />
                <span>Admin</span>
              </button>

              <button
                type="button"
                onClick={() => fillDemo('masteradmin@demo.com', import.meta.env.VITE_DEMO_MASTER_ADMIN_PASSWORD)}
                className="p-2.5 bg-[#F7F7F7] hover:bg-[#FFF1F2] hover:border-[#FFE1E4] text-[#222222] hover:text-[#E23744] border border-[#EBEBEB] rounded-xl text-[12px] font-semibold transition-colors flex flex-col items-center gap-1.5 col-span-2"
              >
                <ShieldAlert className="w-4 h-4 text-[#E23744]" />
                <span>Master Admin</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
