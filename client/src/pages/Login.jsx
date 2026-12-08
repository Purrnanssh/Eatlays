import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { ChefHat, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import BrandMark from '../components/common/BrandMark';
import { classifyAuthError } from '../utils/authErrors';
import { DEMO_CREDENTIALS } from '../data/demoAccounts';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [errorCategory, setErrorCategory] = useState('validation');
  const [loading, setLoading] = useState(false);
  const [demoNotice, setDemoNotice] = useState('');
  const submitButtonRef = useRef(null);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const demoFlag = (params.get('demo') || '').trim().toLowerCase();
    const roleParam = (params.get('role') || '').trim().toLowerCase();
    const demoEmailParam = (params.get('demoEmail') || '').trim().toLowerCase();

    if (demoFlag === 'admin' || roleParam === 'admin' || demoEmailParam === DEMO_CREDENTIALS.admin.email) {
      setEmail(DEMO_CREDENTIALS.admin.email);
      setPassword(DEMO_CREDENTIALS.admin.password);
      setDemoNotice('Admin demo credentials filled. Sign in to open the Become an EatLays Partner portal.');
      return;
    }

    if (demoFlag === 'student' || demoFlag === 'user' || demoEmailParam === DEMO_CREDENTIALS.user.email) {
      setEmail(DEMO_CREDENTIALS.user.email);
      setPassword(DEMO_CREDENTIALS.user.password);
      setDemoNotice('User demo credentials filled. Sign in to view your live food preparation status.');
    }
  }, [location.search]);

  const handleLoginSuccess = (loggedInUser) => {
    const role = loggedInUser?.role;
    if (role === 'ADMIN' || role === 'MASTER_ADMIN') {
      navigate('/admin');
    } else if (role === 'DELIVERY_PARTNER') {
      navigate('/minuteman/partner/dashboard');
    } else if (role === 'VENDOR') {
      navigate('/vendor/dashboard');
    } else if (loggedInUser?.isDemoAccount) {
      navigate('/student/order-status');
    } else if (role === 'STUDENT' || role === 'TEACHER' || role === 'VISITOR') {
      navigate('/student/shops');
    } else {
      navigate('/');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setErrorCategory('validation');
    setLoading(true);
    try {
      const signedInUser = await login(email, password);
      toast.success(`Welcome back, ${signedInUser.name || 'User'}`);
      handleLoginSuccess(signedInUser);
    } catch (err) {
      const classified = classifyAuthError(err, 'login');
      setErrorCategory(classified.category);
      setError(classified.message);
    } finally {
      setLoading(false);
    }
  };

  const fillDemoAccount = (type) => {
    const target = type === 'admin' ? DEMO_CREDENTIALS.admin : DEMO_CREDENTIALS.user;
    setEmail(target.email);
    setPassword(target.password);
    setError('');
    setErrorCategory('validation');
    setDemoNotice(
      type === 'admin'
        ? `Admin demo (${target.email}) ready — sign in to open the Become an EatLays Partner portal.`
        : `User demo (${target.email}) ready — sign in to track your live order preparation status.`
    );
    setTimeout(() => submitButtonRef.current?.focus(), 0);
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center py-8 sm:py-14 px-4 sm:px-5 bg-[#F7F7F7] text-[#222222]">
      <div className="w-full max-w-[460px] space-y-6 sm:space-y-7">
        {/* Welcome Header */}
        <div className="text-center space-y-2.5 sm:space-y-3">
          <div className="flex justify-center">
            <Link to="/" className="group inline-flex min-h-[44px] items-center">
              <BrandMark size="lg" />
            </Link>
          </div>
          <h1 className="font-display font-extrabold text-[28px] sm:text-[30px] text-[#222222] tracking-[-0.03em]">
            Welcome back
          </h1>
          <p className="text-[14.5px] sm:text-[15px] text-[#6A6A6A]">
            Sign in to track live kitchen orders or manage EatLays partnerships
          </p>
        </div>

        {/* Clean White Card */}
        <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-[24px] sm:rounded-[26px] p-5 sm:p-9 shadow-[0_12px_36px_-12px_rgba(20,20,20,0.08)]">
          {error && (
            <div
              role="alert"
              className={`mb-5 p-3.5 rounded-xl text-[13px] font-semibold border ${
                errorCategory === 'database' || errorCategory === 'timeout' || errorCategory === 'server'
                  ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
                  : 'bg-[#FFF1F2] border-[#FFE1E4] text-[#C81E2E]'
              }`}
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-[13px] font-bold text-[#222222] mb-1.5">
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                required
                placeholder="user2@email.com"
                className="input-field"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-[13px] font-bold text-[#222222] mb-1.5">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                placeholder="Enter your password"
                className="input-field"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button
              ref={submitButtonRef}
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-3.5 mt-2 text-[15px]"
            >
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <div className="mt-5 text-center text-[14px] text-[#6A6A6A]">
            New to EatLays?{' '}
            <Link
              to="/register"
              className="inline-flex items-center min-h-[40px] px-1 text-[#E23744] font-bold hover:text-[#B71C2B] transition-colors"
            >
              Create an account
            </Link>
          </div>

          {/* Demo Accounts Quick-Fill */}
          <div className="mt-6 pt-6 border-t border-[#EBEBEB] space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-[11.5px] font-bold uppercase tracking-wider text-[#6A6A6A]">
                Demo accounts
              </p>
              <span className="text-[11px] font-semibold text-[#E23744] bg-[#FFF1F2] border border-[#FFE1E4] px-2.5 py-0.5 rounded-full">
                Instant access
              </span>
            </div>

            {demoNotice && (
              <div className="rounded-xl bg-[#F7F7F7] border border-[#EBEBEB] px-3.5 py-2.5 text-[12.5px] text-[#484848]">
                {demoNotice}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => fillDemoAccount('user')}
                className={`p-3.5 rounded-2xl border text-left transition-colors focus-ring ${
                  email.trim().toLowerCase() === DEMO_CREDENTIALS.user.email
                    ? 'bg-[#FFF1F2] border-[#E23744]'
                    : 'bg-[#F7F7F7] border-[#EBEBEB] hover:bg-[#FFF1F2]/70 hover:border-[#FFE1E4]'
                }`}
              >
                <div className="flex items-center gap-2 text-[13px] font-bold text-[#222222]">
                  <ChefHat className="w-4 h-4 text-[#E23744] shrink-0" />
                  <span>User demo</span>
                </div>
                <p className="mt-1.5 text-[12px] font-medium text-[#484848] truncate">
                  {DEMO_CREDENTIALS.user.email}
                </p>
                <p className="text-[11.5px] text-[#6A6A6A] tabular-nums">
                  Pass: {DEMO_CREDENTIALS.user.password}
                </p>
              </button>

              <button
                type="button"
                onClick={() => fillDemoAccount('admin')}
                className={`p-3.5 rounded-2xl border text-left transition-colors focus-ring ${
                  email.trim().toLowerCase() === DEMO_CREDENTIALS.admin.email
                    ? 'bg-[#FFF1F2] border-[#E23744]'
                    : 'bg-[#F7F7F7] border-[#EBEBEB] hover:bg-[#FFF1F2]/70 hover:border-[#FFE1E4]'
                }`}
              >
                <div className="flex items-center gap-2 text-[13px] font-bold text-[#222222]">
                  <ShieldCheck className="w-4 h-4 text-[#E23744] shrink-0" />
                  <span>Admin demo</span>
                </div>
                <p className="mt-1.5 text-[12px] font-medium text-[#484848] truncate">
                  {DEMO_CREDENTIALS.admin.email}
                </p>
                <p className="text-[11.5px] text-[#6A6A6A] tabular-nums">
                  Pass: {DEMO_CREDENTIALS.admin.password}
                </p>
              </button>
            </div>

            <p className="text-[11.5px] text-[#6A6A6A] text-center leading-relaxed">
              Click a demo card above to prefill credentials, then tap <span className="font-semibold text-[#222222]">Sign in</span>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
