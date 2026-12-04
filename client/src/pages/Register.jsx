import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { GraduationCap, BookOpen, UserRound, ArrowLeft, Building, User, Mail, Lock, CheckCircle2, AlertCircle, Store, Shield } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ConsentCheckbox from '../components/legal/ConsentCheckbox';
import { formatAuthError } from '../utils/authErrors';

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
    teacherUID: ''
  });
  
  // Legal & Privacy Consent State
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [privacyPolicyAcknowledged, setPrivacyPolicyAcknowledged] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false); // Unchecked by default per DPDP Act

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleRoleSelect = (selectedRole) => {
    setRole(selectedRole);
    setStep(2);
    setError('');
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = String(formData.name || '').trim();
    const trimmedEmail = String(formData.email || '').trim().toLowerCase();
    const cleanRegNo = String(formData.registrationNumber || '').trim().toUpperCase();
    const cleanTeacherUid = String(formData.teacherUID || '').trim().toUpperCase();
    const parsedAge = formData.age !== '' && formData.age !== null && formData.age !== undefined
      ? Number(formData.age)
      : undefined;

    if (!trimmedName || !trimmedEmail || !formData.password) {
      return setError('Name, email, and password are required');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return setError('Please enter a valid email address');
    }
    if (formData.password.length < 6) {
      return setError('Password must be at least 6 characters long');
    }
    if (formData.password !== formData.confirmPassword) {
      return setError('Passwords do not match');
    }

    if ((role === 'STUDENT' || role === 'TEACHER') && (parsedAge === undefined || !Number.isInteger(parsedAge) || parsedAge < 16 || parsedAge > 100)) {
      return setError('Please enter a valid age between 16 and 100');
    }

    // Additional validations
    if (role === 'STUDENT' && !cleanRegNo) {
      return setError('Registration Number is required for students');
    }
    if (role === 'TEACHER' && !cleanTeacherUid) {
      return setError('Teacher UID is required for faculty');
    }

    // Mandatory Legal Consents
    if (!termsAccepted) {
      return setError('You must accept the Terms & Conditions to create an account');
    }
    if (!privacyPolicyAcknowledged) {
      return setError('You must acknowledge the Privacy Notice to create an account');
    }

    setLoading(true);
    setError('');

    const payload = {
      name: trimmedName,
      email: trimmedEmail,
      password: formData.password,
      role,
      gender: formData.gender || 'Prefer not to say',
      college: String(formData.college || '').trim() || 'Lovely Professional University',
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
      setError(formatAuthError(err, 'register'));
    } finally {
      setLoading(false);
    }
  };

  const roleCards = [
    {
      id: 'STUDENT',
      title: 'Student',
      description: 'Order food ahead around campus and pick up hot between classes.',
      icon: <GraduationCap className="w-8 h-8" />
    },
    {
      id: 'TEACHER',
      title: 'Teacher / Faculty',
      description: 'Order meals conveniently to save time between faculty periods.',
      icon: <BookOpen className="w-8 h-8" />
    },
    {
      id: 'VISITOR',
      title: 'Campus Visitor',
      description: 'Pre-order food while visiting the university campus facilities.',
      icon: <UserRound className="w-8 h-8" />
    },
    {
      id: 'VENDOR',
      title: 'Canteen Vendor',
      description: 'Manage your campus food counter and live preparation queues.',
      icon: <Store className="w-8 h-8" />
    }
  ];

  return (
    <div className="min-h-[85vh] py-12 px-4 max-w-4xl mx-auto bg-[#050705] text-[#F5F7F2]">
      <AnimatePresence mode="wait">
        {step === 1 && (
          <motion.div 
            key="step1"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, x: -50 }}
            className="text-center"
          >
            <span className="inline-block px-3.5 py-1 rounded-full bg-[#101710] border border-[#8FFF00]/40 text-[#8FFF00] text-xs font-bold uppercase tracking-wider mb-3">
              Campus Identification
            </span>
            <h1 className="text-4xl font-black text-[#F5F7F2] mb-3 tracking-tight">Tell us who you are</h1>
            <p className="text-[#B1B9AF] text-sm sm:text-base mb-10 max-w-xl mx-auto">
              Choose your campus identity to customize your EatLays pre-order experience.
            </p>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 max-w-4xl mx-auto">
              {roleCards.map(card => (
                <div 
                  key={card.id}
                  onClick={() => handleRoleSelect(card.id)}
                  className="bg-[#101710] border border-[#263323] rounded-2xl p-6 cursor-pointer hover:border-[#8FFF00] hover:-translate-y-1 transition-all flex flex-col items-center text-center group shadow-xl"
                >
                  <div className="w-16 h-16 bg-[#151F15] border border-[#263323] rounded-2xl flex items-center justify-center text-[#8FFF00] group-hover:border-[#8FFF00] group-hover:shadow-[0_0_15px_rgba(143, 255, 0,0.3)] transition-all mb-4">
                    {card.icon}
                  </div>
                  <h3 className="text-lg font-bold text-[#F5F7F2] mb-1.5 group-hover:text-[#8FFF00] transition-colors">{card.title}</h3>
                  <p className="text-[#929B90] text-xs leading-relaxed">{card.description}</p>
                </div>
              ))}
            </div>
            
            <div className="mt-12 text-center text-xs text-[#B1B9AF]">
              Already have an account? <Link to="/login" className="text-[#8FFF00] font-bold hover:underline">Sign In here</Link>
            </div>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div 
            key="step2"
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="max-w-xl mx-auto"
          >
            <button 
              onClick={() => setStep(1)} 
              className="mb-6 flex items-center text-[#8FFF00] hover:text-[#A3FF12] transition-colors font-bold text-xs"
            >
              <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to roles
            </button>
            
            <div className="bg-[#101710] border border-[#263323] rounded-3xl p-7 sm:p-9 shadow-2xl">
              <div className="flex items-center gap-3 mb-2">
                <span className="bg-[#151F15] text-[#8FFF00] border border-[#1B261B] px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
                  {role === 'STUDENT' ? 'Student Registration' : role === 'TEACHER' ? 'Faculty Registration' : role === 'VENDOR' ? 'Vendor Registration' : 'Visitor Registration'}
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-[#F5F7F2] mb-6">Create your Account</h2>

              {role === 'VENDOR' && (
                <div className="bg-[#151F15] border border-[#FFB547]/40 text-[#FFB547] p-4 rounded-xl mb-6 text-xs font-medium flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Administrator Provisioning Required for Vendors</p>
                    <p className="text-[#B1B9AF] mt-1">
                      Public self-registration is restricted to campus members (Student, Teacher, Visitor) to prevent unauthorized privilege assignment. Canteen Vendor and Outlet assignments require administrator provisioning.
                    </p>
                  </div>
                </div>
              )}
              
              {error && (
                <div className="bg-[#151F15] border border-[#FF5555]/40 text-[#FF5555] p-4 rounded-xl mb-6 text-xs font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" /> {error}
                </div>
              )}
              
              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                {/* Common Fields */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#B1B9AF] mb-1.5">Full Name</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                      <User className="h-4 w-4 text-[#929B90]" />
                    </div>
                    <input type="text" name="name" required className="input-field pl-10" value={formData.name} onChange={handleChange} placeholder="e.g. John Doe" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {(role === 'STUDENT' || role === 'TEACHER') && (
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#B1B9AF] mb-1.5">Age</label>
                      <input type="number" name="age" required min="16" max="100" className="input-field" value={formData.age} onChange={handleChange} placeholder="Years" />
                    </div>
                  )}
                  <div className={role === 'VISITOR' || role === 'VENDOR' ? 'col-span-2' : ''}>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#B1B9AF] mb-1.5">Gender</label>
                    <select name="gender" required className="input-field" value={formData.gender} onChange={handleChange}>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Non-binary">Non-binary</option>
                      <option value="Prefer not to say">Prefer not to say</option>
                    </select>
                  </div>
                </div>

                {/* Role Specific Fields */}
                {role === 'STUDENT' && (
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#B1B9AF] mb-1.5">Registration Number</label>
                    <input type="text" name="registrationNumber" required className="input-field uppercase font-mono" value={formData.registrationNumber} onChange={handleChange} placeholder="e.g. 12325606" />
                  </div>
                )}

                {role === 'TEACHER' && (
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#B1B9AF] mb-1.5">Teacher UID</label>
                    <input type="text" name="teacherUID" required className="input-field uppercase font-mono" value={formData.teacherUID} onChange={handleChange} placeholder="e.g. FAC2026" />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#B1B9AF] mb-1.5">College / University</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                      <Building className="h-4 w-4 text-[#929B90]" />
                    </div>
                    <input type="text" name="college" className="input-field pl-10 opacity-70" value={formData.college} readOnly />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#B1B9AF] mb-1.5">Email</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                      <Mail className="h-4 w-4 text-[#929B90]" />
                    </div>
                    <input type="email" name="email" required className="input-field pl-10" value={formData.email} onChange={handleChange} placeholder="you@example.com" />
                  </div>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#B1B9AF] mb-1.5">Password</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                        <Lock className="h-4 w-4 text-[#929B90]" />
                      </div>
                      <input type="password" name="password" required className="input-field pl-10" value={formData.password} onChange={handleChange} placeholder="••••••••" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#B1B9AF] mb-1.5">Confirm Password</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                        <Lock className="h-4 w-4 text-[#929B90]" />
                      </div>
                      <input type="password" name="confirmPassword" required className="input-field pl-10" value={formData.confirmPassword} onChange={handleChange} placeholder="••••••••" />
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#263323] mt-6 space-y-3">
                  <div className="flex items-center gap-2 mb-1">
                    <Shield className="w-4 h-4 text-[#8FFF00]" />
                    <span className="text-xs font-bold uppercase tracking-wider text-[#F5F7F2]">
                      Legal Acknowledgements & Consent
                    </span>
                  </div>

                  {/* 1. Required Terms & Conditions Checkbox */}
                  <ConsentCheckbox
                    id="reg-terms-consent"
                    name="termsAccepted"
                    checked={termsAccepted}
                    onChange={setTermsAccepted}
                    required={true}
                    title="Terms & Conditions Acceptance"
                    description="I acknowledge and agree to the EatLays prototype Terms of Service governing campus food ordering, pickup responsibilities, and prototype limitations."
                    policyLinkText="Read Terms of Service →"
                    policyLinkHref="/terms"
                  />

                  {/* 2. Required Privacy Policy Checkbox */}
                  <ConsentCheckbox
                    id="reg-privacy-notice"
                    name="privacyPolicyAcknowledged"
                    checked={privacyPolicyAcknowledged}
                    onChange={setPrivacyPolicyAcknowledged}
                    required={true}
                    title="Privacy Notice Acknowledgement"
                    description="I have received and reviewed the EatLays Privacy Policy detailing how my personal and academic data is collected and processed under DPDP Act 2023 principles."
                    policyLinkText="Read Privacy Policy →"
                    policyLinkHref="/privacy-policy"
                  />

                  {/* 3. Optional Marketing Consent Checkbox (unchecked by default) */}
                  <ConsentCheckbox
                    id="reg-marketing-consent"
                    name="marketingConsent"
                    checked={marketingConsent}
                    onChange={setMarketingConsent}
                    required={false}
                    title="Campus Menu Updates & Offers"
                    description="Send me occasional notifications about campus canteen meal drops, food court discounts, and queue time alerts. You can withdraw this optional consent anytime in your Profile."
                  />
                </div>

                <div className="pt-4 border-t border-[#263323] mt-4">
                  <button type="submit" disabled={loading} className="btn-lime w-full py-3.5 text-sm font-bold shadow-[0_4px_16px_rgba(143, 255, 0,0.3)] flex justify-center items-center gap-2">
                    {loading ? (
                      <span className="flex items-center gap-2"><div className="w-4 h-4 border-2 border-[#050705] border-t-transparent rounded-full animate-spin"></div> Creating Account...</span>
                    ) : (
                      <><CheckCircle2 className="w-4 h-4" /> Complete Registration</>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Register;
