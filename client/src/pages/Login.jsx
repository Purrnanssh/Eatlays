import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { GraduationCap } from 'lucide-react';
import toast from 'react-hot-toast';
import BrandMark from '../components/common/BrandMark';
import { classifyAuthError } from '../utils/authErrors';

const RESTRICTED_DEMO_STUDENT_EMAIL = (
  import.meta.env.VITE_DEMO_STUDENT_EMAIL || 'student@demo.com'
).trim();

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [errorCategory, setErrorCategory] = useState('validation');
  const [loading, setLoading] = useState(false);
  const [demoNotice, setDemoNotice] = useState('');
  const passwordInputRef = useRef(null);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const demoFlag = params.get('demo');
    const demoEmailParam = (params.get('demoEmail') || '').trim().toLowerCase();
    if (demoFlag === 'student' || demoEmailParam === RESTRICTED_DEMO_STUDENT_EMAIL.toLowerCase()) {
      setEmail(RESTRICTED_DEMO_STUDENT_EMAIL);
      setPassword('');
      setDemoNotice(
        `Limited-access STUDENT demo (${RESTRICTED_DEMO_STUDENT_EMAIL}) selected. Enter the documented Student Demo password provisioned for this deployment to sign in.`
      );
      setTimeout(() => passwordInputRef.current?.focus(), 0);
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
    setErrorCategory('validation');
    setLoading(true);
    try {
      const user = await login(email, password);
      toast.success(`Welcome back, ${user.name || 'User'}`);
      handleLoginSuccess(user.role);
    } catch (err) {
      const classified = classifyAuthError(err, 'login');
      setErrorCategory(classified.category);
      setError(classified.message);
    } finally {
      setLoading(false);
    }
  };

  const fillStudentDemo = () => {
    setEmail(RESTRICTED_DEMO_STUDENT_EMAIL);
    setPassword('');
    setError('');
    setErrorCategory('validation');
    setDemoNotice(
      `Limited-access STUDENT demo email (${RESTRICTED_DEMO_STUDENT_EMAIL}) prefilled. Enter the documented Student Demo password to sign in (grants student ordering & tracking access only).`
    );
    setTimeout(() => passwordInputRef.current?.focus(), 0);
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center py-8 sm:py-14 px-4 sm:px-5 bg-[#F7F7F7] text-[#222222]">
      <div className="w-full max-w-[440px] space-y-6 sm:space-y-7">
        {/* Welcome Header with Pure Cursive Logo */}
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
            Sign in to order fresh campus meals & hostel essentials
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

          <div className="mt-5 text-center text-[14px] text-[#6A6A6A]">
            New to EatLays?{' '}
            <Link to="/register" className="inline-flex items-center min-h-[40px] px-1 text-[#E23744] font-bold hover:text-[#B71C2B] transition-colors">
              Create an account
            </Link>
          </div>

          {/* Limited-Access Student Demo Switcher */}
          <div className="mt-7 pt-6 border-t border-[#EBEBEB]">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#6A6A6A] text-center mb-3">
              Limited-Access Student Demo (STUDENT Role Only)
            </p>
            {demoNotice && (
              <div className="mb-3 rounded-xl bg-[#F7F7F7] border border-[#EBEBEB] px-3.5 py-2.5 text-[12px] text-[#4A4A4A]">
                {demoNotice}
              </div>
            )}
            <button
              type="button"
              onClick={fillStudentDemo}
              className="w-full p-3 bg-[#F7F7F7] hover:bg-[#FFF1F2] hover:border-[#FFE1E4] text-[#222222] hover:text-[#E23744] border border-[#EBEBEB] rounded-xl text-[13px] font-semibold transition-colors flex items-center justify-center gap-2"
            >
              <GraduationCap className="w-4 h-4 text-[#E23744]" />
              <span>Fill Limited-Access Student Demo</span>
            </button>
            <p className="mt-2.5 text-[11px] text-[#6A6A6A] text-center leading-relaxed">
              Grants STUDENT permissions only (ordering &amp; queue tracking). No vendor, partner, or admin credentials are exposed publicly.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
