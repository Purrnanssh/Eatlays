import { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { useAuth } from '../hooks/useAuth';
import { 
  Camera, Save, User, Building, MapPin, Briefcase, Pizza, Plus, X, 
  Heart, Settings, Calendar, GraduationCap, Shield, Trash2, 
  ShieldCheck, Mail, Edit3, CheckCircle2, ArrowRight, Sparkles 
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import PrivacyPreferencesSection from '../components/privacy/PrivacyPreferencesSection';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const Profile = () => {
  const { user, updateUser } = useAuth();
  
  const [profile, setProfile] = useState(user || null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [savingDetails, setSavingDetails] = useState(false);
  
  // Edit Details State
  const [editFormData, setEditFormData] = useState({
    name: user?.name || '',
    registrationNumber: user?.registrationNumber || '',
    age: user?.age || '',
    gender: user?.gender || 'Male',
    college: user?.college || 'Lovely Professional University',
    department: user?.department || ''
  });

  // Preferences State
  const [department, setDepartment] = useState(user?.department || '');
  const [favoriteFoods, setFavoriteFoods] = useState(user?.favoriteFoods || []);
  const [foodInput, setFoodInput] = useState('');
  
  // Image Upload State
  const fileInputRef = useRef(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageError, setImageError] = useState(false);

  const fetchProfile = useCallback(async () => {
    try {
      const token = localStorage.getItem('eatlays_token');
      if (token && !token.startsWith('demo-jwt')) {
        const { data } = await axios.get(`${API_URL}/api/profile`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        if (data && data._id) {
          setProfile(data);
          setDepartment(data.department || '');
          setFavoriteFoods(data.favoriteFoods || []);
          setEditFormData({
            name: data.name || '',
            registrationNumber: data.registrationNumber || '',
            age: data.age || '',
            gender: data.gender || 'Male',
            college: data.college || 'Lovely Professional University',
            department: data.department || ''
          });
          if (updateUser) updateUser(data);
          setLoading(false);
          return;
        }
      }
    } catch (error) {
      console.warn('API profile fetch fallback to active user:', error.message);
    }

    // Offline / Demo fallback
    let fallback = user;
    if (!fallback) {
      const saved = localStorage.getItem('eatlays_demo_user');
      if (saved) {
        try { fallback = JSON.parse(saved); } catch (e) {}
      }
    }

    if (fallback) {
      setProfile(fallback);
      setDepartment(fallback.department || '');
      setFavoriteFoods(fallback.favoriteFoods || []);
      setEditFormData({
        name: fallback.name || '',
        registrationNumber: fallback.registrationNumber || '',
        age: fallback.age || '',
        gender: fallback.gender || 'Male',
        college: fallback.college || 'Lovely Professional University',
        department: fallback.department || ''
      });
    }
    setLoading(false);
  }, [user, updateUser]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  // Safe image URL resolver
  const getImageUrl = (imgPath) => {
    if (!imgPath || imageError) return null;
    if (imgPath.startsWith('http://') || imgPath.startsWith('https://') || imgPath.startsWith('data:')) {
      return imgPath;
    }
    return `${API_URL}${imgPath.startsWith('/') ? '' : '/'}${imgPath}`;
  };

  const calculateCompletion = () => {
    if (!profile) return 0;
    let total = 0;
    let completed = 0;
    
    const required = ['name', 'email', 'role', 'gender', 'college'];
    required.forEach(field => {
      total++;
      if (profile[field]) completed++;
    });

    if (profile.role === 'STUDENT' || !profile.role) {
      total++; 
      if (profile.registrationNumber) completed++;
    } else if (profile.role === 'TEACHER') {
      total++; 
      if (profile.teacherUID) completed++;
    }

    const optional = ['age', 'department', 'profileImage'];
    optional.forEach(field => {
      total++;
      if (profile[field]) completed++;
    });

    total++;
    if (favoriteFoods && favoriteFoods.length > 0) completed++;

    return Math.round((completed / total) * 100);
  };

  const handleSaveDetails = async (e) => {
    e.preventDefault();
    setSavingDetails(true);
    try {
      const token = localStorage.getItem('eatlays_token');
      if (token && !token.startsWith('demo-jwt')) {
        const { data } = await axios.put(`${API_URL}/api/profile`, editFormData, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        setProfile(data);
        if (updateUser) updateUser(data);
        toast.success('Student details updated successfully!');
        setIsEditing(false);
        setSavingDetails(false);
        return;
      }
    } catch (err) {
      console.warn('Backend update failed, saving locally:', err.message);
    }

    const updated = {
      ...profile,
      name: editFormData.name,
      registrationNumber: editFormData.registrationNumber,
      age: editFormData.age ? Number(editFormData.age) : profile?.age,
      gender: editFormData.gender,
      college: editFormData.college,
      department: editFormData.department
    };
    setProfile(updated);
    if (updateUser) updateUser(updated);
    toast.success('Student details updated!');
    setIsEditing(false);
    setSavingDetails(false);
  };

  const handleSavePreferences = async () => {
    setSaving(true);
    try {
      const token = localStorage.getItem('eatlays_token');
      if (token && !token.startsWith('demo-jwt')) {
        const { data } = await axios.put(`${API_URL}/api/profile/preferences`, {
          department,
          favoriteFoods
        }, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        setProfile(data);
        if (updateUser) updateUser(data);
        toast.success('Food preferences saved successfully!');
        setSaving(false);
        return;
      }
    } catch (err) {
      console.warn('Backend preferences failed, saving locally:', err.message);
    }

    const updated = { ...profile, department, favoriteFoods };
    setProfile(updated);
    if (updateUser) updateUser(updated);
    toast.success('Food preferences updated!');
    setSaving(false);
  };

  const handleAddFood = (e) => {
    e.preventDefault();
    if (!foodInput.trim()) return;
    if (!favoriteFoods.includes(foodInput.trim())) {
      setFavoriteFoods([...favoriteFoods, foodInput.trim()]);
    }
    setFoodInput('');
  };

  const handleRemoveFood = (foodToRemove) => {
    setFavoriteFoods(favoriteFoods.filter(f => f !== foodToRemove));
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.match(/^image\/(jpeg|jpg|png|webp|gif)$/i)) {
      toast.error('Please upload an image file (PNG, JPG, WEBP)');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be under 5MB');
      return;
    }

    setUploadingImage(true);
    setImageError(false);

    try {
      const token = localStorage.getItem('eatlays_token');
      if (token && !token.startsWith('demo-jwt')) {
        const formData = new FormData();
        formData.append('profileImage', file);

        const { data } = await axios.post(`${API_URL}/api/profile/image`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
            'Authorization': `Bearer ${token}`
          }
        });

        setProfile(data);
        if (updateUser) updateUser(data);
        toast.success('Profile photo uploaded successfully!');
        setUploadingImage(false);
        return;
      }
    } catch (error) {
      console.warn('Backend image upload fallback to local DataURL');
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target.result;
      const updated = { ...profile, profileImage: dataUrl };
      setProfile(updated);
      if (updateUser) updateUser(updated);
      toast.success('Profile photo updated!');
      setUploadingImage(false);
    };
    reader.onerror = () => {
      toast.error('Failed to read image file');
      setUploadingImage(false);
    };
    reader.readAsDataURL(file);

    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleRemoveImage = async () => {
    if (!window.confirm('Are you sure you want to remove your profile photo?')) return;
    try {
      const token = localStorage.getItem('eatlays_token');
      if (token && !token.startsWith('demo-jwt')) {
        await axios.delete(`${API_URL}/api/profile/image`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
      }
    } catch (error) {
      console.warn('Backend remove image failed:', error);
    }

    const updated = { ...profile, profileImage: null };
    setProfile(updated);
    if (updateUser) updateUser(updated);
    setImageError(false);
    toast.success('Profile photo removed');
  };

  if (loading && !profile) {
    return (
      <div className="flex justify-center items-center min-h-[60vh] bg-[#050705]">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#8FFF00] border-t-transparent"></div>
      </div>
    );
  }

  const currentProfile = profile || user || {
    name: 'Shivansh Teotia',
    email: 'shivanshteotia1803@gmail.com',
    role: 'STUDENT',
    college: 'Lovely Professional University',
    registrationNumber: '12325606',
    age: 22,
    gender: 'Male'
  };

  const completion = calculateCompletion();
  const avatarUrl = getImageUrl(currentProfile.profileImage);
  const isStudent = currentProfile.role === 'STUDENT' || !currentProfile.role || currentProfile.role === 'VISITOR';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 mb-20 bg-[#050705] text-[#F5F7F2]">
      
      {/* 1. Profile Header Card */}
      <div className="bg-[#101710] rounded-3xl shadow-2xl border border-[#263323] overflow-hidden mb-8 relative">
        {/* Banner with Dark Gradient & Ambient Lime */}
        <div className="h-44 bg-gradient-to-r from-[#101710] via-[#151F15] to-[#151F15] relative overflow-hidden border-b border-[#263323]">
          <div className="absolute top-0 right-1/4 w-80 h-80 bg-[#8FFF00]/10 rounded-full blur-3xl pointer-events-none"></div>
          <div className="absolute top-4 right-6 flex items-center gap-2">
            <span className="px-3.5 py-1.5 bg-[#050705]/80 backdrop-blur-md rounded-full text-[#8FFF00] text-xs font-bold border border-[#1B261B] flex items-center gap-1.5 shadow-sm">
              <Sparkles className="w-3.5 h-3.5 text-[#8FFF00]" /> EatLays Campus Member
            </span>
          </div>
        </div>

        <div className="px-6 sm:px-8 pb-8 relative">
          <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-6 -mt-16 relative">
            
            <div className="flex flex-col sm:flex-row items-center sm:items-end gap-5">
              {/* Profile Avatar with Upload Controls */}
              <div className="relative group shrink-0">
                <div className="w-32 h-32 rounded-full border-4 border-[#050705] bg-[#151F15] overflow-hidden shadow-xl flex items-center justify-center relative">
                  {uploadingImage ? (
                    <div className="animate-spin rounded-full h-8 w-8 border-4 border-[#8FFF00] border-t-transparent"></div>
                  ) : avatarUrl ? (
                    <img 
                      src={avatarUrl} 
                      alt={currentProfile.name} 
                      className="w-full h-full object-cover"
                      onError={() => setImageError(true)} 
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-[#151F15] text-[#8FFF00]">
                      <span className="font-display font-black text-4xl">
                        {currentProfile.name ? currentProfile.name.charAt(0).toUpperCase() : 'U'}
                      </span>
                    </div>
                  )}
                  
                  {/* Hover Overlay Controls */}
                  <div className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 backdrop-blur-xs">
                    <button 
                      onClick={() => fileInputRef.current?.click()} 
                      className="text-[#050705] text-xs font-bold bg-[#8FFF00] hover:bg-[#A3FF12] px-3 py-1 rounded-full transition flex items-center gap-1"
                    >
                      <Camera className="w-3 h-3" /> Change
                    </button>
                    {avatarUrl && (
                      <button 
                        onClick={handleRemoveImage} 
                        className="text-[#FF5555] text-xs font-bold hover:text-white bg-[#FF5555]/20 hover:bg-[#FF5555] px-2.5 py-0.5 rounded-full transition flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" /> Remove
                      </button>
                    )}
                  </div>
                </div>

                {/* Add Photo Badge Icon Button */}
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  title="Upload profile photo"
                  className="absolute bottom-1 right-1 bg-[#8FFF00] hover:bg-[#A3FF12] text-[#050705] p-2 rounded-full shadow-lg transition-transform active:scale-95 border-2 border-[#050705] flex items-center justify-center"
                >
                  <Camera className="w-4 h-4 stroke-[2.5]" />
                </button>

                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleImageUpload} 
                  accept="image/jpeg,image/png,image/webp,image/jpg,image/gif" 
                  className="hidden" 
                />
              </div>

              {/* Name & Role Header */}
              <div className="text-center sm:text-left pt-2 sm:pt-0">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                  <h1 className="font-display font-black text-2xl sm:text-3xl text-[#F5F7F2] tracking-tight">
                    {currentProfile.name || 'Campus Student'}
                  </h1>
                </div>

                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-2">
                  {isStudent ? (
                    <span className="px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-full bg-[#151F15] text-[#8FFF00] border border-[#1B261B] flex items-center gap-1.5 shadow-sm">
                      <GraduationCap className="w-3.5 h-3.5 text-[#8FFF00]" /> Campus Student
                    </span>
                  ) : currentProfile.role === 'TEACHER' ? (
                    <span className="px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-full bg-[#151F15] text-[#67A6C8] border border-[#1B261B] flex items-center gap-1.5 shadow-sm">
                      <Briefcase className="w-3.5 h-3.5" /> Faculty / Teacher
                    </span>
                  ) : (
                    <span className="px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-full bg-[#151F15] text-[#FFB547] border border-[#1B261B]">
                      {currentProfile.role}
                    </span>
                  )}

                  <span className="text-xs text-[#B1B9AF] font-medium flex items-center gap-1 bg-[#101710] px-3 py-1 rounded-full border border-[#263323]">
                    <MapPin className="w-3.5 h-3.5 text-[#8FFF00]" /> {currentProfile.college || 'Lovely Professional University'}
                  </span>
                </div>
              </div>
            </div>

            {/* Actions: Edit Details & Completion */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
              <button
                onClick={() => setIsEditing(!isEditing)}
                className="btn-lime px-4 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-[0_2px_10px_rgba(143, 255, 0,0.25)]"
              >
                <Edit3 className="w-4 h-4" />
                {isEditing ? 'Cancel Edit' : 'Edit Student Details'}
              </button>

              <div className="bg-[#151F15] rounded-2xl p-3 border border-[#263323] min-w-[200px]">
                <div className="flex justify-between items-center mb-1.5">
                  <span className="text-[10px] font-bold uppercase text-[#929B90] tracking-wider">Profile Status</span>
                  <span className="text-xs font-bold text-[#8FFF00]">{completion}%</span>
                </div>
                <div className="w-full bg-[#101710] rounded-full h-2 overflow-hidden border border-[#263323]">
                  <div 
                    className="bg-gradient-to-r from-[#70D900] to-[#8FFF00] h-2 rounded-full transition-all duration-700 shadow-[0_0_10px_rgba(143, 255, 0,0.4)]" 
                    style={{ width: `${completion}%` }}
                  ></div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* 2. Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Campus Identity & Personal Details */}
        <div className="space-y-6">
          
          {/* Student Campus Identity Card */}
          <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 shadow-xl relative overflow-hidden">
            <div className="flex items-center justify-between mb-5 border-b border-[#263323] pb-3">
              <h3 className="font-display font-bold text-base text-[#F5F7F2] flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#8FFF00]" /> Campus Identity
              </h3>
              <span className="badge-token text-[10px] py-0.5">Verified</span>
            </div>
            
            <div className="space-y-4">
              <div className="p-3.5 bg-[#151F15] rounded-2xl border border-[#263323] flex items-start gap-3">
                <GraduationCap className="w-5 h-5 text-[#8FFF00] shrink-0 mt-0.5" />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#929B90]">Registration Number</p>
                  <p className="font-mono font-bold text-base text-[#F5F7F2] mt-0.5">
                    {currentProfile.registrationNumber || '12325606'}
                  </p>
                </div>
              </div>

              <div className="p-3.5 bg-[#151F15] rounded-2xl border border-[#263323] flex items-start gap-3">
                <Building className="w-5 h-5 text-[#929B90] shrink-0 mt-0.5" />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#929B90]">Institution</p>
                  <p className="font-medium text-xs text-[#F5F7F2] mt-0.5">
                    {currentProfile.college || 'Lovely Professional University'}
                  </p>
                </div>
              </div>
              
              <div className="p-3.5 bg-[#151F15] rounded-2xl border border-[#263323] flex items-start gap-3">
                <Calendar className="w-5 h-5 text-[#929B90] shrink-0 mt-0.5" />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#929B90]">Account Type</p>
                  <p className="font-medium text-xs text-[#F5F7F2] mt-0.5">
                    Campus Student Pre-Order Member
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Student Personal Information Card */}
          <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 shadow-xl">
            <h3 className="font-display font-bold text-base text-[#F5F7F2] flex items-center gap-2 mb-5 border-b border-[#263323] pb-3">
              <User className="w-5 h-5 text-[#8FFF00]" /> Personal Information
            </h3>
            
            <div className="space-y-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#929B90] mb-1">Full Name</p>
                <div className="flex items-center gap-2 text-[#F5F7F2] font-bold text-sm bg-[#151F15] p-3 rounded-xl border border-[#263323]">
                  <User className="w-4 h-4 text-[#929B90] shrink-0" />
                  <span>{currentProfile.name || 'Shivansh Teotia'}</span>
                </div>
              </div>

              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#929B90] mb-1">Email Address</p>
                <div className="flex items-center gap-2 text-[#F5F7F2] font-medium text-xs bg-[#151F15] p-3 rounded-xl border border-[#263323]">
                  <Mail className="w-4 h-4 text-[#929B90] shrink-0" />
                  <span className="break-all">{currentProfile.email || 'shivanshteotia1803@gmail.com'}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#929B90] mb-1">Age</p>
                  <div className="font-bold text-sm text-[#F5F7F2] p-2.5 bg-[#151F15] rounded-xl border border-[#263323] text-center">
                    {currentProfile.age ? `${currentProfile.age} yrs` : '22 yrs'}
                  </div>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#929B90] mb-1">Gender</p>
                  <div className="font-bold text-sm text-[#F5F7F2] p-2.5 bg-[#151F15] rounded-xl border border-[#263323] text-center">
                    {currentProfile.gender || 'Male'}
                  </div>
                </div>
              </div>

              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#929B90] mb-1">Academic Department</p>
                <div className="flex items-center gap-2 text-[#F5F7F2] font-medium text-xs bg-[#151F15] p-3 rounded-xl border border-[#263323]">
                  <Briefcase className="w-4 h-4 text-[#8FFF00] shrink-0" />
                  <span>{currentProfile.department || 'Computer Science and Engineering'}</span>
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* Right Column: Edit Form or Preferences */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Edit Student Details Modal / Section */}
          <AnimatePresence>
            {isEditing && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 sm:p-7 shadow-2xl mb-6">
                  <div className="flex justify-between items-center mb-5 pb-3 border-b border-[#263323]">
                    <div>
                      <h3 className="font-display font-bold text-lg text-[#F5F7F2] flex items-center gap-2">
                        <Edit3 className="w-5 h-5 text-[#8FFF00]" /> Edit Student Information
                      </h3>
                      <p className="text-xs text-[#B1B9AF] font-normal mt-0.5">
                        Update your campus credentials and personal profile
                      </p>
                    </div>
                    <button 
                      onClick={() => setIsEditing(false)}
                      className="p-1.5 rounded-full hover:bg-[#151F15] text-[#929B90] hover:text-[#F5F7F2] transition"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <form onSubmit={handleSaveDetails} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-[#B1B9AF] mb-1.5">
                          Full Name
                        </label>
                        <input
                          type="text"
                          required
                          value={editFormData.name}
                          onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                          className="input-field text-sm"
                          placeholder="e.g. Shivansh Teotia"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-[#B1B9AF] mb-1.5">
                          Student Registration Number
                        </label>
                        <input
                          type="text"
                          required
                          value={editFormData.registrationNumber}
                          onChange={(e) => setEditFormData({ ...editFormData, registrationNumber: e.target.value.toUpperCase() })}
                          className="input-field text-sm uppercase font-mono"
                          placeholder="e.g. 12325606"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-[#B1B9AF] mb-1.5">
                          Age (Years)
                        </label>
                        <input
                          type="number"
                          min="16"
                          max="90"
                          value={editFormData.age}
                          onChange={(e) => setEditFormData({ ...editFormData, age: e.target.value })}
                          className="input-field text-sm"
                          placeholder="e.g. 22"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-[#B1B9AF] mb-1.5">
                          Gender
                        </label>
                        <select
                          value={editFormData.gender}
                          onChange={(e) => setEditFormData({ ...editFormData, gender: e.target.value })}
                          className="input-field text-sm"
                        >
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                          <option value="Non-binary">Non-binary</option>
                          <option value="Prefer not to say">Prefer not to say</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-[#B1B9AF] mb-1.5">
                          College / University
                        </label>
                        <input
                          type="text"
                          value={editFormData.college}
                          onChange={(e) => setEditFormData({ ...editFormData, college: e.target.value })}
                          className="input-field text-sm"
                          placeholder="Lovely Professional University"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-[#B1B9AF] mb-1.5">
                          Academic Department
                        </label>
                        <input
                          type="text"
                          value={editFormData.department}
                          onChange={(e) => setEditFormData({ ...editFormData, department: e.target.value })}
                          className="input-field text-sm"
                          placeholder="e.g. Computer Science and Engineering"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-4 border-t border-[#263323]">
                      <button
                        type="button"
                        onClick={() => setIsEditing(false)}
                        className="btn-secondary px-4 py-2 text-xs font-bold"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingDetails}
                        className="btn-lime px-5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-[0_2px_10px_rgba(143, 255, 0,0.25)]"
                      >
                        {savingDetails ? (
                          <div className="w-4 h-4 border-2 border-[#050705] border-t-transparent rounded-full animate-spin"></div>
                        ) : (
                          <CheckCircle2 className="w-4 h-4" />
                        )}
                        Save Details
                      </button>
                    </div>
                  </form>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Preferences & Personalization Card */}
          <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 sm:p-7 shadow-xl">
            <div className="flex justify-between items-center mb-6 border-b border-[#263323] pb-4">
              <div>
                <h3 className="font-display font-bold text-lg text-[#F5F7F2] flex items-center gap-2">
                  <Settings className="w-5 h-5 text-[#8FFF00]" /> Food Preferences & Recommendations
                </h3>
                <p className="text-xs text-[#B1B9AF] font-normal mt-0.5">
                  Customize your favorite dishes for tailored canteen meal suggestions
                </p>
              </div>
              
              <button 
                onClick={handleSavePreferences} 
                disabled={saving}
                className="btn-lime py-2 px-4 text-xs font-bold flex items-center gap-1.5 shadow-[0_2px_8px_rgba(143, 255, 0,0.2)]"
              >
                {saving ? (
                  <div className="w-4 h-4 border-2 border-[#050705] border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <Save className="w-4 h-4" />
                )} 
                Save Preferences
              </button>
            </div>

            <div className="space-y-6">
              {/* Department Dropdown */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#B1B9AF] mb-2 flex items-center gap-1.5">
                  <Briefcase className="w-4 h-4 text-[#8FFF00]" /> Department / Academic Major
                </label>
                <select 
                  className="input-field max-w-md text-sm"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                >
                  <option value="">Select your department...</option>
                  <option value="Computer Science and Engineering">Computer Science and Engineering</option>
                  <option value="Mechanical Engineering">Mechanical Engineering</option>
                  <option value="Electrical & Electronics Engineering">Electrical & Electronics Engineering</option>
                  <option value="Civil Engineering">Civil Engineering</option>
                  <option value="Management & Commerce (MBA/BBA)">Management & Commerce (MBA/BBA)</option>
                  <option value="Design & Architecture">Design & Architecture</option>
                  <option value="Biotechnology & Sciences">Biotechnology & Sciences</option>
                  <option value="Hotel Management & Tourism">Hotel Management & Tourism</option>
                  <option value="Law">School of Law</option>
                  <option value="Pharmacy">School of Pharmacy</option>
                  <option value="Other">Other Campus Department</option>
                </select>
              </div>

              {/* Favorite Foods */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#B1B9AF] mb-1.5 flex items-center gap-1.5">
                  <Heart className="w-4 h-4 text-[#FF5555] fill-current" /> Favorite Canteen Dishes & Snacks
                </label>
                <p className="text-xs text-[#929B90] mb-3 font-normal">
                  Add tags to receive priority alerts when your favorite campus meals are hot and ready!
                </p>
                
                <div className="flex flex-wrap gap-2 mb-4 min-h-[44px] p-3 bg-[#151F15] rounded-2xl border border-[#263323]">
                  <AnimatePresence>
                    {favoriteFoods.map((food, idx) => (
                      <motion.div 
                        key={idx}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        className="bg-[#101710] text-[#8FFF00] border border-[#1B261B] px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 shadow-sm"
                      >
                        <Pizza className="w-3.5 h-3.5 text-[#8FFF00]" />
                        <span>{food}</span>
                        <button 
                          type="button"
                          onClick={() => handleRemoveFood(food)} 
                          className="ml-0.5 hover:text-[#FF5555] text-[#929B90] rounded-full p-0.5 transition"
                          title={`Remove ${food}`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                  {favoriteFoods.length === 0 && (
                    <span className="text-xs text-[#929B90] italic flex items-center gap-1">
                      No favorite foods added yet. Try adding Pizza, Cold Coffee, Momos, or Thali!
                    </span>
                  )}
                </div>

                <form onSubmit={handleAddFood} className="flex gap-2 max-w-md">
                  <input 
                    type="text" 
                    placeholder="e.g. Paneer Makhani Sandwich, Cold Coffee..." 
                    className="input-field text-xs py-2.5"
                    value={foodInput}
                    onChange={(e) => setFoodInput(e.target.value)}
                  />
                  <button 
                    type="submit" 
                    className="btn-lime px-4 rounded-xl font-bold transition shadow-[0_2px_8px_rgba(143, 255, 0,0.2)] flex items-center gap-1.5 text-xs shrink-0"
                  >
                    <Plus className="w-4 h-4 stroke-[3]" /> Add Food
                  </button>
                </form>
              </div>
            </div>
          </div>

          {/* Privacy & Legal Preferences Section */}
          <PrivacyPreferencesSection currentUser={currentProfile} />

          {/* Quick Shortcuts & Orders Card */}
          <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h4 className="font-display font-bold text-base text-[#F5F7F2]">
                Ready for your next campus meal?
              </h4>
              <p className="text-xs text-[#B1B9AF] font-normal mt-0.5">
                Pre-order from verified outlets across Campus Café & Apartment Food Courts.
              </p>
            </div>
            <a
              href="/student/shops"
              className="btn-lime px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-1.5 shrink-0 shadow-[0_2px_8px_rgba(143, 255, 0,0.2)]"
            >
              Browse Food Outlets <ArrowRight className="w-4 h-4" />
            </a>
          </div>

        </div>
      </div>
    </div>
  );
};

export default Profile;
