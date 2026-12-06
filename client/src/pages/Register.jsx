import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { GraduationCap, BookOpen, UserRound, ArrowLeft, Building, User, Mail, Lock, CheckCircle2, AlertCircle, Store, Shield } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ConsentCheckbox from '../components/legal/ConsentCheckbox';
import BrandMark from '../components/common/BrandMark';
import { classifyAuthError } from '../utils/authErrors';

const Register = () => {
  const [step, setStep] = useState(1);
  const [role, setRole] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    age: '',
    gender: 'Male',
    college: 'Lovely Professional University',
    registrationNumber: '',
    teacherUID: '',
  });

  const [termsAccepted, setTermsAccepted] = useState(false);
  const [privacyPolicyAcknowledged, setPrivacyPolicyAcknowledged] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);

  const [error, setError] = useState('');
  const [errorCategory, setErrorCategory] = useState('validation');
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleRoleSelect = (selectedRole) => {
    setRole(selectedRole);
    setStep(2);
    setError('');
    setErrorCategory('validation');
    setFieldErrors({});
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = String(formData.name || '').trim();
    const trimmedEmail = String(formData.email || '').trim().toLowerCase();
    const cleanRegNo = String(formData.registrationNumber || '').trim().toUpperCase();
    const cleanTeacherUid = String(formData.teacherUID || '').trim().toUpperCase();
    const trimmedCollege = String(formData.college || '').trim() || 'Lovely Professional University';
    const parsedAge =
      formData.age !== '' && formData.age !== null && formData.age !== undefined
        ? Number(formData.age)
        : undefined;

    const nextFieldErrors = {};

    if (!trimmedName) {
      nextFieldErrors.name = 'Full name is required';
    }
    if (!trimmedEmail) {
      nextFieldErrors.email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextFieldErrors.email = 'Please enter a valid email address';
    }
    if (!formData.password || formData.password.length < 6) {
      nextFieldErrors.password = 'Password must be at least 6 characters long';
    }
    if (!formData.confirmPassword || formData.password !== formData.confirmPassword) {
      nextFieldErrors.confirmPassword = 'Passwords do not match';
    }

    if (
      (role === 'STUDENT' || role === 'TEACHER') &&
      (parsedAge === undefined || !Number.isInteger(parsedAge) || parsedAge < 16 || parsedAge > 100)
    ) {
      nextFieldErrors.age = 'Enter a valid whole-number age between 16 and 100';
    }

    if (role === 'STUDENT' && !cleanRegNo) {
      nextFieldErrors.registrationNumber = 'Registration Number is required for students';
    }
    if (role === 'TEACHER' && !cleanTeacherUid) {
      nextFieldErrors.teacherUID = 'Teacher UID is required for faculty';
    }

    if (!termsAccepted) {
      nextFieldErrors.termsAccepted = 'You must accept the Terms & Conditions to create an account';
    }
    if (!privacyPolicyAcknowledged) {
      nextFieldErrors.privacyPolicyAcknowledged = 'You must acknowledge the Privacy Notice to create an account';
    }

    const firstValidationMsg = Object.values(nextFieldErrors)[0];
    if (firstValidationMsg) {
      setFieldErrors(nextFieldErrors);
      setErrorCategory('validation');
      return setError(firstValidationMsg);
    }

    setLoading(true);
    setError('');
    setErrorCategory('validation');
    setFieldErrors({});

    const payload = {
      name: trimmedName,
      email: trimmedEmail,
      password: formData.password,
      role,
      gender: formData.gender || 'Prefer not to say',
      college: trimmedCollege,
      ...(parsedAge !== undefined ? { age: parsedAge } : {}),
      ...(role === 'STUDENT' ? { registrationNumber: cleanRegNo } : {}),
      ...(role === 'TEACHER' ? { teacherUID: cleanTeacherUid } : {}),
      termsAccepted: true,
      privacyPolicyAcknowledged: true,
      marketingConsent: Boolean(marketingConsent),
      policyVersion: 'v1.0-draft',
    };

    try {
      const user = await register(payload);

      if (user.role === 'STUDENT' || user.role === 'TEACHER' || user.role === 'VISITOR') {
        navigate('/student/shops');
      } else if (user.role === 'DELIVERY_PARTNER') {
        navigate('/minuteman/partner/dashboard');
      } else if (user.role === 'VENDOR') {
        navigate('/vendor/dashboard');
      } else if (user.role === 'ADMIN' || user.role === 'MASTER_ADMIN') {
        navigate('/admin');
      }
    } catch (err) {
      const classified = classifyAuthError(err, 'register');
      setErrorCategory(classified.category);
      setError(classified.message);
      if (classified.field) {
        setFieldErrors({ [classified.field]: classified.message });
      }
    } finally {
      setLoading(false);
    }
  };

  const roleCards = [
    {
      id: 'STUDENT',
      title: 'Student',
      description: 'Order food ahead around campus and pick up hot between classes.',
      icon: <GraduationCap className="w-6 h-6" />,
    },
    {
      id: 'TEACHER',
      title: 'Teacher / Faculty',
      description: 'Order meals conveniently to save time between faculty periods.',
      icon: <BookOpen className="w-6 h-6" />,
    },
    {
      id: 'VISITOR',
      title: 'Campus Visitor',
      description: 'Pre-order food while visiting university campus facilities.',
      icon: <UserRound className="w-6 h-6" />,
    },
    {
      id: 'VENDOR',
      title: 'Canteen Vendor',
      description: 'Manage your campus food counter and live preparation queues.',
      icon: <Store className="w-6 h-6" />,
    },
  ];

  return (
    <div className="min-h-[85vh] py-8 sm:py-14 px-4 sm:px-5 bg-[#F7F7F7] text-[#222222]">
      <div className="max-w-4xl mx-auto">
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.2 }}
              className="text-center"
            >
              <div className="flex justify-center mb-3 sm:mb-4">
                <Link to="/" className="group inline-flex min-h-[44px] items-center">
                  <BrandMark size="lg" />
                </Link>
              </div>
              <p className="text-[12.5px] font-bold uppercase tracking-[0.1em] text-[#E23744] mb-1.5 sm:mb-2">
                Create an account
              </p>
              <h1 className="font-display font-extrabold text-[30px] sm:text-[42px] text-[#222222] tracking-[-0.03em] mb-2.5 sm:mb-3">
                Tell us who you are.
              </h1>
              <p className="text-[#6A6A6A] text-[14.5px] sm:text-[16px] mb-7 sm:mb-12 max-w-lg mx-auto">
                Choose your campus role so we can tailor EatLays for you.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
                {roleCards.map((card) => (
                  <button
                    type="button"
                    key={card.id}
                    onClick={() => handleRoleSelect(card.id)}
                    className="bg-[#FFFFFF] border border-[#EBEBEB] hover:border-[#E23744] rounded-[20px] sm:rounded-[24px] p-4 sm:p-6 cursor-pointer hover:shadow-[0_18px_40px_-14px_rgba(20,20,20,0.14)] hover:-translate-y-1 active:scale-[0.99] transition-all flex flex-row sm:flex-col items-center text-left sm:text-center gap-4 sm:gap-0 group"
                  >
                    <div className="w-12 h-12 sm:w-14 sm:h-14 shrink-0 bg-[#F7F7F7] group-hover:bg-[#FFF1F2] rounded-2xl flex items-center justify-center text-[#222222] group-hover:text-[#E23744] transition-colors sm:mb-4">
                      {card.icon}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-[16.5px] sm:text-[17px] font-bold text-[#222222] mb-0.5 sm:mb-1.5 group-hover:text-[#E23744] transition-colors">
                        {card.title}
                      </h3>
                      <p className="text-[#6A6A6A] text-[13px] leading-relaxed">
                        {card.description}
                      </p>
                    </div>
                  </button>
                ))}
              </div>

              <div className="mt-8 sm:mt-12 text-center text-[14px] text-[#6A6A6A]">
                Already have an account?{' '}
                <Link to="/login" className="inline-flex items-center min-h-[40px] px-1 text-[#E23744] font-bold hover:text-[#B71C2B] transition-colors">
                  Sign in
                </Link>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.2 }}
              className="max-w-xl mx-auto"
            >
              <button
                type="button"
                onClick={() => setStep(1)}
                className="mb-4 sm:mb-6 inline-flex items-center min-h-[44px] gap-1.5 text-[14px] font-medium text-[#6A6A6A] hover:text-[#222222] transition-colors"
              >
                <ArrowLeft className="w-4 h-4" /> Back to roles
              </button>

              <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-[24px] p-5 sm:p-10 shadow-[0_4px_24px_rgba(0,0,0,0.04)]">
                <p className="text-[13px] font-semibold text-[#E23744] mb-1">
                  {role === 'STUDENT'
                    ? 'Student registration'
                    : role === 'TEACHER'
                    ? 'Faculty registration'
                    : role === 'VENDOR'
                    ? 'Vendor registration'
                    : 'Visitor registration'}
                </p>
                <h2 className="font-display text-[26px] sm:text-[30px] font-bold text-[#222222] tracking-[-0.03em] mb-6">
                  Create your account
                </h2>

                {role === 'VENDOR' && (
                  <div className="bg-[#FFF1F2] border border-[#FFE1E4] text-[#222222] p-4 rounded-2xl mb-6 text-[13px] flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 text-[#E23744] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold">Administrator provisioning required for vendors</p>
                      <p className="text-[#6A6A6A] mt-1 leading-relaxed">
                        Public self-registration is restricted to campus members (Student, Teacher, Visitor). Canteen vendor accounts are provisioned by campus administrators.
                      </p>
                    </div>
                  </div>
                )}

                {error && (
                  <div
                    role="alert"
                    className={`p-4 rounded-2xl mb-6 text-[13px] font-medium flex items-start gap-2.5 border ${
                      errorCategory === 'database' || errorCategory === 'timeout' || errorCategory === 'server'
                        ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
                        : 'bg-[#FFF1F2] border-[#FFE1E4] text-[#C81E2E]'
                    }`}
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="uppercase tracking-wider text-[10.5px] font-bold mb-0.5 opacity-90">
                        {errorCategory === 'database' || errorCategory === 'timeout'
                          ? 'Database / Server Connectivity Error'
                          : errorCategory === 'duplicate'
                            ? 'Account Already Exists'
                            : errorCategory === 'server'
                              ? 'Server Error'
                              : 'Please Check Submitted Fields'}
                      </p>
                      <p>{error}</p>
                    </div>
                  </div>
                )}

                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                  <div>
                    <label className="block text-[13px] font-medium text-[#222222] mb-1.5">Full name</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                        <User className="h-4 w-4 text-[#8C8C8C]" />
                      </div>
                      <input
                        type="text"
                        name="name"
                        required
                        className={`input-field pl-10 ${fieldErrors.name ? 'border-[#E23744]' : ''}`}
                        value={formData.name}
                        onChange={handleChange}
                        placeholder="e.g. Aarav Sharma"
                      />
                    </div>
                    {fieldErrors.name && <p className="mt-1 text-[11.5px] font-medium text-[#C81E2E]">{fieldErrors.name}</p>}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    {(role === 'STUDENT' || role === 'TEACHER') && (
                      <div>
                        <label className="block text-[13px] font-medium text-[#222222] mb-1.5">Age</label>
                        <input
                          type="number"
                          name="age"
                          required
                          min="16"
                          max="100"
                          className={`input-field ${fieldErrors.age ? 'border-[#E23744]' : ''}`}
                          value={formData.age}
                          onChange={handleChange}
                          placeholder="Years"
                        />
                        {fieldErrors.age && <p className="mt-1 text-[11.5px] font-medium text-[#C81E2E]">{fieldErrors.age}</p>}
                      </div>
                    )}
                    <div className={role === 'VISITOR' || role === 'VENDOR' ? 'col-span-2' : ''}>
                      <label className="block text-[13px] font-medium text-[#222222] mb-1.5">Gender</label>
                      <select
                        name="gender"
                        required
                        className={`input-field ${fieldErrors.gender ? 'border-[#E23744]' : ''}`}
                        value={formData.gender}
                        onChange={handleChange}
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Non-binary">Non-binary</option>
                        <option value="Prefer not to say">Prefer not to say</option>
                      </select>
                      {fieldErrors.gender && <p className="mt-1 text-[11.5px] font-medium text-[#C81E2E]">{fieldErrors.gender}</p>}
                    </div>
                  </div>

                  {role === 'STUDENT' && (
                    <div>
                      <label className="block text-[13px] font-medium text-[#222222] mb-1.5">Registration number</label>
                      <input
                        type="text"
                        name="registrationNumber"
                        required
                        className={`input-field uppercase tabular-nums ${fieldErrors.registrationNumber ? 'border-[#E23744]' : ''}`}
                        value={formData.registrationNumber}
                        onChange={handleChange}
                        placeholder="e.g. 12325606"
                      />
                      {fieldErrors.registrationNumber && <p className="mt-1 text-[11.5px] font-medium text-[#C81E2E]">{fieldErrors.registrationNumber}</p>}
                    </div>
                  )}

                  {role === 'TEACHER' && (
                    <div>
                      <label className="block text-[13px] font-medium text-[#222222] mb-1.5">Teacher UID</label>
                      <input
                        type="text"
                        name="teacherUID"
                        required
                        className={`input-field uppercase tabular-nums ${fieldErrors.teacherUID ? 'border-[#E23744]' : ''}`}
                        value={formData.teacherUID}
                        onChange={handleChange}
                        placeholder="e.g. FAC2026"
                      />
                      {fieldErrors.teacherUID && <p className="mt-1 text-[11.5px] font-medium text-[#C81E2E]">{fieldErrors.teacherUID}</p>}
                    </div>
                  )}

                  <div>
                    <label className="block text-[13px] font-medium text-[#222222] mb-1.5">College / University</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                        <Building className="h-4 w-4 text-[#8C8C8C]" />
                      </div>
                      <input type="text" name="college" className="input-field pl-10 bg-[#F7F7F7] text-[#6A6A6A]" value={formData.college} readOnly />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[13px] font-medium text-[#222222] mb-1.5">Email address</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                        <Mail className="h-4 w-4 text-[#8C8C8C]" />
                      </div>
                      <input
                        type="email"
                        name="email"
                        required
                        className={`input-field pl-10 ${fieldErrors.email ? 'border-[#E23744]' : ''}`}
                        value={formData.email}
                        onChange={handleChange}
                        placeholder="you@campus.edu"
                      />
                    </div>
                    {fieldErrors.email && <p className="mt-1 text-[11.5px] font-medium text-[#C81E2E]">{fieldErrors.email}</p>}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[13px] font-medium text-[#222222] mb-1.5">Password</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                          <Lock className="h-4 w-4 text-[#8C8C8C]" />
                        </div>
                        <input
                          type="password"
                          name="password"
                          required
                          className={`input-field pl-10 ${fieldErrors.password ? 'border-[#E23744]' : ''}`}
                          value={formData.password}
                          onChange={handleChange}
                          placeholder="••••••••"
                        />
                      </div>
                      {fieldErrors.password && <p className="mt-1 text-[11.5px] font-medium text-[#C81E2E]">{fieldErrors.password}</p>}
                    </div>
                    <div>
                      <label className="block text-[13px] font-medium text-[#222222] mb-1.5">Confirm password</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                          <Lock className="h-4 w-4 text-[#8C8C8C]" />
                        </div>
                        <input
                          type="password"
                          name="confirmPassword"
                          required
                          className={`input-field pl-10 ${fieldErrors.confirmPassword ? 'border-[#E23744]' : ''}`}
                          value={formData.confirmPassword}
                          onChange={handleChange}
                          placeholder="••••••••"
                        />
                      </div>
                      {fieldErrors.confirmPassword && <p className="mt-1 text-[11.5px] font-medium text-[#C81E2E]">{fieldErrors.confirmPassword}</p>}
                    </div>
                  </div>

                  <div className="pt-5 border-t border-[#EBEBEB] mt-6 space-y-3">
                    <div className="flex items-center gap-2 mb-1">
                      <Shield className="w-4 h-4 text-[#E23744]" />
                      <span className="text-[13px] font-semibold text-[#222222]">
                        Privacy & Legal Acknowledgements
                      </span>
                    </div>

                    <ConsentCheckbox
                      id="reg-terms-consent"
                      name="termsAccepted"
                      checked={termsAccepted}
                      onChange={(val) => {
                        setTermsAccepted(val);
                        if (val) setFieldErrors((prev) => ({ ...prev, termsAccepted: undefined }));
                      }}
                      required={true}
                      title="Terms & Conditions Acceptance"
                      description="I acknowledge and agree to the EatLays prototype Terms of Service governing campus food ordering, pickup responsibilities, and prototype limitations."
                      policyLinkText="Read Terms of Service"
                      policyLinkHref="/terms"
                      error={fieldErrors.termsAccepted}
                    />

                    <ConsentCheckbox
                      id="reg-privacy-notice"
                      name="privacyPolicyAcknowledged"
                      checked={privacyPolicyAcknowledged}
                      onChange={(val) => {
                        setPrivacyPolicyAcknowledged(val);
                        if (val) setFieldErrors((prev) => ({ ...prev, privacyPolicyAcknowledged: undefined }));
                      }}
                      required={true}
                      title="Privacy Notice Acknowledgement"
                      description="I have received and reviewed the EatLays Privacy Policy detailing how my personal and academic data is collected and processed under DPDP Act 2023 principles."
                      policyLinkText="Read Privacy Policy"
                      policyLinkHref="/privacy-policy"
                      error={fieldErrors.privacyPolicyAcknowledged}
                    />

                    <ConsentCheckbox
                      id="reg-marketing-consent"
                      name="marketingConsent"
                      checked={marketingConsent}
                      onChange={setMarketingConsent}
                      required={false}
                      title="Campus Menu Updates & Offers"
                      description="Send me occasional notifications about campus canteen meal drops and queue time alerts. You can withdraw this anytime in your Profile."
                    />
                  </div>

                  <div className="pt-5">
                    <button type="submit" disabled={loading} className="btn-primary w-full py-3.5 text-[15px]">
                      {loading ? (
                        <span className="flex items-center gap-2">
                          <div className="w-4 h-4 border-2 border-[#FFFFFF] border-t-transparent rounded-full animate-spin"></div>
                          Creating account...
                        </span>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4" /> Complete registration
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default Register;
