import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { UtensilsCrossed, GraduationCap, Store, Shield, Truck, ShieldAlert, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';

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
      toast.success(`Welcome back, ${user.name || 'User'}!`);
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
              Demo Account Quick-Fill
            </p>
            {demoNotice && (
              <div className="mb-3 rounded-xl bg-[#151F15] border border-[#263323] px-3 py-2 text-[11px] text-[#929B90]">
                {demoNotice}
              </div>
            )}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => fillDemo('student@demo.com', import.meta.env.VITE_DEMO_STUDENT_PASSWORD)}
                className="p-2.5 bg-[#151F15] hover:border-[#8FFF00] text-[#8FFF00] border border-[#263323] rounded-xl text-xs font-bold transition flex flex-col items-center gap-1.5"
              >
                <GraduationCap className="w-4 h-4 text-[#8FFF00]" />
                <span>Student</span>
              </button>

              <button
                type="button"
                onClick={() => fillDemo('vendor.nescafe@eatlays.local', import.meta.env.VITE_DEMO_VENDOR_PASSWORD)}
                className="p-2.5 bg-[#151F15] hover:border-[#FFB547] text-[#FFB547] border border-[#263323] rounded-xl text-xs font-bold transition flex flex-col items-center gap-1.5"
              >
                <Store className="w-4 h-4 text-[#FFB547]" />
                <span>Vendor</span>
              </button>

              <button
                type="button"
                onClick={() => fillDemo('partner@demo.com', import.meta.env.VITE_DEMO_PARTNER_PASSWORD)}
                className="p-2.5 bg-[#151F15] hover:border-[#8FFF00] text-[#C8E6A5] border border-[#263323] rounded-xl text-xs font-bold transition flex flex-col items-center gap-1.5"
              >
                <Truck className="w-4 h-4 text-[#8FFF00]" />
                <span>Partner</span>
              </button>

              <button
                type="button"
                onClick={() => fillDemo('admin@demo.com', import.meta.env.VITE_DEMO_ADMIN_PASSWORD)}
                className="p-2.5 bg-[#151F15] hover:border-[#67A6C8] text-[#67A6C8] border border-[#263323] rounded-xl text-xs font-bold transition flex flex-col items-center gap-1.5 col-span-1"
              >
                <Shield className="w-4 h-4 text-[#67A6C8]" />
                <span>Admin</span>
              </button>

              <button
                type="button"
                onClick={() => fillDemo('masteradmin@demo.com', import.meta.env.VITE_DEMO_MASTER_ADMIN_PASSWORD)}
                className="p-2.5 bg-[#151F15] hover:border-[#A78BFA] text-[#A78BFA] border border-[#263323] rounded-xl text-xs font-bold transition flex flex-col items-center gap-1.5 col-span-2"
              >
                <ShieldAlert className="w-4 h-4 text-[#A78BFA]" />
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
