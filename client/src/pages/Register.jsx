import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { GraduationCap, BookOpen, UserRound, ArrowLeft, Building, User, Mail, Lock, CheckCircle2, AlertCircle, Store } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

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
    if (formData.password !== formData.confirmPassword) {
      return setError('Passwords do not match');
    }
    
    // Additional validations
    if (role === 'STUDENT' && !formData.registrationNumber) return setError('Registration Number is required for students');
    if (role === 'TEACHER' && !formData.teacherUID) return setError('Teacher UID is required for faculty');
    
    setLoading(true);
    setError('');

    try {
      const user = await register({
        ...formData,
        role,
        age: formData.age ? Number(formData.age) : undefined
      });
      
      if (user.role === 'STUDENT' || user.role === 'TEACHER' || user.role === 'VISITOR') {
        navigate('/student/shops'); // They all share the same shop view base
      } else if (user.role === 'VENDOR') {
        navigate('/vendor');
      } else if (user.role === 'ADMIN') {
        navigate('/admin');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to register');
    } finally {
      setLoading(false);
    }
  };

  const roleCards = [
    {
      id: 'STUDENT',
      title: 'Student',
      description: 'Order food around campus and manage your student profile.',
      icon: <GraduationCap className="w-10 h-10 mb-4" />
    },
    {
      id: 'TEACHER',
      title: 'Teacher / Faculty',
      description: 'Order conveniently from campus food outlets.',
      icon: <BookOpen className="w-10 h-10 mb-4" />
    },
    {
      id: 'VISITOR',
      title: 'Visitor',
      description: 'Order food while visiting the campus.',
      icon: <UserRound className="w-10 h-10 mb-4" />
    },
    {
      id: 'VENDOR',
      title: 'Vendor',
      description: 'Manage your food outlet and orders.',
      icon: <Store className="w-10 h-10 mb-4" />
    }
  ];

  return (
    <div className="max-w-4xl mx-auto mt-12 mb-20 px-4">
      <AnimatePresence mode="wait">
        {step === 1 && (
          <motion.div 
            key="step1"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, x: -50 }}
            className="text-center"
          >
            <h1 className="text-4xl font-extrabold text-text-primary mb-4">Tell us who you are</h1>
            <p className="text-text-secondary text-lg mb-12 max-w-2xl mx-auto">Choose your campus identity to personalize your EazyEats experience.</p>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
              {roleCards.map(card => (
                <div 
                  key={card.id}
                  onClick={() => handleRoleSelect(card.id)}
                  className="card p-8 cursor-pointer hover:border-primary hover:shadow-xl hover:shadow-blue-500/10 transition-all flex flex-col items-center text-center group border-2 border-transparent"
                >
                  <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-colors mb-4">
                    {card.icon}
                  </div>
                  <h3 className="text-2xl font-bold text-text-primary mb-2">{card.title}</h3>
                  <p className="text-text-secondary text-sm">{card.description}</p>
                </div>
              ))}
            </div>
            
            <div className="mt-12 text-center text-sm text-gray-600">
              Already have an account? <Link to="/login" className="text-primary font-bold hover:underline">Login here</Link>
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
              className="mb-6 flex items-center text-text-secondary hover:text-primary transition-colors font-medium text-sm"
            >
              <ArrowLeft className="w-4 h-4 mr-2" /> Back to roles
            </button>
            
            <div className="card p-8 border-t-4 border-t-primary">
              <div className="flex items-center gap-3 mb-2">
                <span className="bg-blue-100 text-primary px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
                  {role === 'STUDENT' ? 'Student Registration' : role === 'TEACHER' ? 'Faculty Registration' : 'Visitor Registration'}
                </span>
              </div>
              <h2 className="text-3xl font-extrabold text-text-primary mb-6">Create your Account</h2>
              
              {error && (
                <div className="bg-error/10 text-error p-4 rounded-xl mb-6 text-sm font-medium flex items-center gap-2">
                  <AlertCircle className="w-5 h-5" /> {error}
                </div>
              )}
              
              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Common Fields */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Full Name</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <User className="h-5 w-5 text-gray-400" />
                    </div>
                    <input type="text" name="name" required className="input-field pl-10" value={formData.name} onChange={handleChange} placeholder="John Doe" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {(role === 'STUDENT' || role === 'TEACHER') && (
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1">Age</label>
                      <input type="number" name="age" required min="16" max="100" className="input-field" value={formData.age} onChange={handleChange} placeholder="Years" />
                    </div>
                  )}
                  <div className={role === 'VISITOR' ? 'col-span-2' : ''}>
                    <label className="block text-sm font-bold text-gray-700 mb-1">Gender</label>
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
                    <label className="block text-sm font-bold text-gray-700 mb-1">Registration Number</label>
                    <input type="text" name="registrationNumber" required className="input-field uppercase" value={formData.registrationNumber} onChange={handleChange} placeholder="e.g. 12100000" />
                  </div>
                )}

                {role === 'TEACHER' && (
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">Teacher UID</label>
                    <input type="text" name="teacherUID" required className="input-field uppercase" value={formData.teacherUID} onChange={handleChange} placeholder="e.g. FAC2026" />
                  </div>
                )}

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">College / University</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Building className="h-5 w-5 text-gray-400" />
                    </div>
                    <input type="text" name="college" className="input-field pl-10 bg-gray-50 text-gray-500" value={formData.college} readOnly />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">Currently only available at LPU</p>
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Email</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Mail className="h-5 w-5 text-gray-400" />
                    </div>
                    <input type="email" name="email" required className="input-field pl-10" value={formData.email} onChange={handleChange} placeholder="you@example.com" />
                  </div>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">Password</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Lock className="h-5 w-5 text-gray-400" />
                      </div>
                      <input type="password" name="password" required className="input-field pl-10" value={formData.password} onChange={handleChange} placeholder="••••••••" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">Confirm Password</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Lock className="h-5 w-5 text-gray-400" />
                      </div>
                      <input type="password" name="confirmPassword" required className="input-field pl-10" value={formData.confirmPassword} onChange={handleChange} placeholder="••••••••" />
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-100 mt-6">
                  <p className="text-xs text-text-secondary mb-4">
                    Note: You can add your department, profile picture, and favorite foods from your Profile page after registration.
                  </p>
                  <button type="submit" disabled={loading} className="btn-primary w-full py-4 text-lg font-bold shadow-lg shadow-blue-500/30 flex justify-center items-center gap-2 transition-all">
                    {loading ? (
                      <span className="flex items-center gap-2"><div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> Creating Account...</span>
                    ) : (
                      <><CheckCircle2 className="w-5 h-5" /> Complete Registration</>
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
