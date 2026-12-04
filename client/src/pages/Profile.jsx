import { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../hooks/useAuth';
import {
  Camera, Save, User, Building, MapPin, Briefcase, Plus, X,
  Heart, Settings, Calendar, GraduationCap, Trash2,
  ShieldCheck, Mail, Edit3, CheckCircle2, ArrowRight,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import PrivacyPreferencesSection from '../components/privacy/PrivacyPreferencesSection';
import { resolveApiBaseUrl } from '../config/apiConfig';

const API_URL = resolveApiBaseUrl();

const Profile = () => {
  const { user, updateUser } = useAuth();

  const [profile, setProfile] = useState(user || null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [savingDetails, setSavingDetails] = useState(false);

  const [editFormData, setEditFormData] = useState({
    name: user?.name || '',
    registrationNumber: user?.registrationNumber || '',
    age: user?.age || '',
    gender: user?.gender || 'Male',
    college: user?.college || 'Lovely Professional University',
    department: user?.department || '',
  });

  const [department, setDepartment] = useState(user?.department || '');
  const [favoriteFoods, setFavoriteFoods] = useState(user?.favoriteFoods || []);
  const [foodInput, setFoodInput] = useState('');

  const fileInputRef = useRef(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageError, setImageError] = useState(false);

  const fetchProfile = useCallback(async () => {
    try {
      const token = localStorage.getItem('eatlays_token');
      if (token && !token.startsWith('demo-jwt')) {
        const { data } = await axios.get(`${API_URL}/api/profile`, {
          headers: { Authorization: `Bearer ${token}` },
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
            department: data.department || '',
          });
          if (updateUser) updateUser(data);
          setLoading(false);
          return;
        }
      }
    } catch (error) {
      console.warn('API profile fetch fallback to active user:', error.message);
    }

    let fallback = user;
    if (!fallback) {
      const saved = localStorage.getItem('eatlays_demo_user');
      if (saved) {
        try {
          fallback = JSON.parse(saved);
        } catch {}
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
        department: fallback.department || '',
      });
    }
    setLoading(false);
  }, [user, updateUser]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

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

    ['name', 'email', 'role', 'gender', 'college'].forEach((field) => {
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

    ['age', 'department', 'profileImage'].forEach((field) => {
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
          headers: { Authorization: `Bearer ${token}` },
        });
        setProfile(data);
        if (updateUser) updateUser(data);
        toast.success('Profile details updated');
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
      department: editFormData.department,
    };
    setProfile(updated);
    if (updateUser) updateUser(updated);
    toast.success('Profile details updated');
    setIsEditing(false);
    setSavingDetails(false);
  };

  const handleSavePreferences = async () => {
    setSaving(true);
    try {
      const token = localStorage.getItem('eatlays_token');
      if (token && !token.startsWith('demo-jwt')) {
        const { data } = await axios.put(
          `${API_URL}/api/profile/preferences`,
          { department, favoriteFoods },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setProfile(data);
        if (updateUser) updateUser(data);
        toast.success('Food preferences saved');
        setSaving(false);
        return;
      }
    } catch (err) {
      console.warn('Backend preferences failed, saving locally:', err.message);
    }

    const updated = { ...profile, department, favoriteFoods };
    setProfile(updated);
    if (updateUser) updateUser(updated);
    toast.success('Food preferences updated');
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
    setFavoriteFoods(favoriteFoods.filter((f) => f !== foodToRemove));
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
        formData.append('image', file);

        const { data } = await axios.post(`${API_URL}/api/profile/image`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
            Authorization: `Bearer ${token}`,
          },
        });

        const updatedUser = data?.user || { ...profile, profileImage: data?.imageUrl || profile?.profileImage };
        setProfile(updatedUser);
        if (updateUser) updateUser(updatedUser);
        toast.success('Profile photo updated');
        setUploadingImage(false);
        return;
      }
      toast.error('Please sign in to upload a profile photo.');
      setUploadingImage(false);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Profile image upload failed');
      setUploadingImage(false);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveImage = async () => {
    if (!window.confirm('Are you sure you want to remove your profile photo?')) return;
    try {
      const token = localStorage.getItem('eatlays_token');
      if (token && !token.startsWith('demo-jwt')) {
        await axios.delete(`${API_URL}/api/profile/image`, {
          headers: { Authorization: `Bearer ${token}` },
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
      <div className="flex justify-center items-center min-h-[60vh] bg-[#FFFFFF]">
        <div className="animate-spin rounded-full h-9 w-9 border-2 border-[#EBEBEB] border-t-[#E23744]"></div>
      </div>
    );
  }

  const currentProfile = profile || user || {
    name: 'Campus Student',
    email: 'student@demo.com',
    role: 'STUDENT',
    college: 'Lovely Professional University',
    registrationNumber: '12325606',
    age: 22,
    gender: 'Male',
  };

  const completion = calculateCompletion();
  const avatarUrl = getImageUrl(currentProfile.profileImage);
  const isStudent =
    currentProfile.role === 'STUDENT' ||
    !currentProfile.role ||
    currentProfile.role === 'VISITOR' ||
    currentProfile.role === 'DELIVERY_PARTNER';

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#222222] py-6 sm:py-14">
      <div className="max-w-[1160px] mx-auto px-4 sm:px-8 space-y-6 sm:space-y-8">
        {/* Clean Light Profile Header */}
        <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-[24px] sm:rounded-[28px] p-5 sm:p-9">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex flex-col sm:flex-row items-center sm:items-center gap-5">
              {/* Avatar */}
              <div className="relative group shrink-0">
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full border-4 border-[#FFFFFF] bg-[#FFFFFF] overflow-hidden shadow-[0_4px_16px_rgba(0,0,0,0.08)] flex items-center justify-center relative">
                  {uploadingImage ? (
                    <div className="animate-spin rounded-full h-7 w-7 border-2 border-[#EBEBEB] border-t-[#E23744]"></div>
                  ) : avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={currentProfile.name}
                      className="w-full h-full object-cover"
                      onError={() => setImageError(true)}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-[#E23744] text-[#FFFFFF]">
                      <span className="font-display font-bold text-3xl">
                        {currentProfile.name ? currentProfile.name.charAt(0).toUpperCase() : 'U'}
                      </span>
                    </div>
                  )}

                  <div className="absolute inset-0 bg-[#222222]/65 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1.5">
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="text-[#222222] text-[11px] font-semibold bg-[#FFFFFF] px-3 py-1 rounded-full flex items-center gap-1"
                    >
                      <Camera className="w-3 h-3" /> Change
                    </button>
                    {avatarUrl && (
                      <button
                        onClick={handleRemoveImage}
                        className="text-[#FFFFFF] text-[11px] font-medium hover:opacity-75 transition-opacity flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" /> Remove
                      </button>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title="Upload profile photo"
                  aria-label="Upload profile photo"
                  className="absolute bottom-0 right-0 w-10 h-10 bg-[#FFFFFF] hover:bg-[#FFF1F2] text-[#222222] hover:text-[#E23744] flex items-center justify-center rounded-full shadow-md border border-[#EBEBEB] transition-colors"
                >
                  <Camera className="w-4 h-4" />
                </button>

                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleImageUpload}
                  accept="image/jpeg,image/png,image/webp,image/jpg,image/gif"
                  className="hidden"
                />
              </div>

              <div className="text-center sm:text-left space-y-2">
                <h1 className="font-display font-bold text-[28px] sm:text-[34px] text-[#222222] tracking-[-0.03em] leading-tight">
                  {currentProfile.name || 'Campus Student'}
                </h1>

                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <span className="px-3 py-1 text-[12px] font-semibold rounded-full bg-[#FFFFFF] text-[#E23744] border border-[#EBEBEB] inline-flex items-center gap-1.5">
                    <GraduationCap className="w-3.5 h-3.5" />
                    {isStudent ? 'Campus Student' : currentProfile.role}
                  </span>

                  <span className="text-[12px] text-[#6A6A6A] inline-flex items-center gap-1 bg-[#FFFFFF] px-3 py-1 rounded-full border border-[#EBEBEB]">
                    <MapPin className="w-3.5 h-3.5 text-[#8C8C8C]" />
                    {currentProfile.college || 'Lovely Professional University'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
              <button
                onClick={() => setIsEditing(!isEditing)}
                className="btn-primary px-5 py-2.5 text-[13px]"
              >
                <Edit3 className="w-4 h-4" />
                {isEditing ? 'Cancel edit' : 'Edit details'}
              </button>

              <div className="bg-[#FFFFFF] rounded-2xl px-4 py-3 border border-[#EBEBEB] min-w-[190px]">
                <div className="flex justify-between items-center mb-1.5 text-[12px]">
                  <span className="font-medium text-[#6A6A6A]">Profile complete</span>
                  <span className="font-semibold text-[#E23744] tabular-nums">{completion}%</span>
                </div>
                <div className="w-full bg-[#F7F7F7] rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-[#E23744] h-full rounded-full transition-all duration-500"
                    style={{ width: `${completion}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column */}
          <div className="space-y-6">
            <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-[24px] p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#EBEBEB]">
                <h3 className="font-display font-bold text-[16px] text-[#222222] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#E23744]" /> Campus identity
                </h3>
                <span className="text-[11px] font-semibold text-[#E23744] bg-[#FFF1F2] px-2.5 py-0.5 rounded-full">
                  Verified
                </span>
              </div>

              <div className="space-y-3">
                <div className="p-3.5 bg-[#F7F7F7] rounded-xl flex items-start gap-3">
                  <GraduationCap className="w-4 h-4 text-[#E23744] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[11px] text-[#6A6A6A]">Registration number</p>
                    <p className="font-semibold text-[15px] text-[#222222] tabular-nums mt-0.5">
                      {currentProfile.registrationNumber || '12325606'}
                    </p>
                  </div>
                </div>

                <div className="p-3.5 bg-[#F7F7F7] rounded-xl flex items-start gap-3">
                  <Building className="w-4 h-4 text-[#6A6A6A] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[11px] text-[#6A6A6A]">Institution</p>
                    <p className="font-medium text-[13px] text-[#222222] mt-0.5">
                      {currentProfile.college || 'Lovely Professional University'}
                    </p>
                  </div>
                </div>

                <div className="p-3.5 bg-[#F7F7F7] rounded-xl flex items-start gap-3">
                  <Calendar className="w-4 h-4 text-[#6A6A6A] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[11px] text-[#6A6A6A]">Account type</p>
                    <p className="font-medium text-[13px] text-[#222222] mt-0.5">
                      Campus Pre-Order Member
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-[24px] p-6 space-y-4">
              <h3 className="font-display font-bold text-[16px] text-[#222222] flex items-center gap-2 pb-3 border-b border-[#EBEBEB]">
                <User className="w-4 h-4 text-[#E23744]" /> Personal information
              </h3>

              <div className="space-y-3.5 text-[14px]">
                <div>
                  <p className="text-[11px] text-[#6A6A6A] mb-1">Full name</p>
                  <div className="font-semibold text-[#222222] bg-[#F7F7F7] p-3 rounded-xl">
                    {currentProfile.name || 'Campus Student'}
                  </div>
                </div>

                <div>
                  <p className="text-[11px] text-[#6A6A6A] mb-1">Email address</p>
                  <div className="flex items-center gap-2 text-[#222222] text-[13px] bg-[#F7F7F7] p-3 rounded-xl">
                    <Mail className="w-4 h-4 text-[#8C8C8C] shrink-0" />
                    <span className="break-all">{currentProfile.email || 'student@demo.com'}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-[11px] text-[#6A6A6A] mb-1">Age</p>
                    <div className="font-semibold text-[#222222] p-2.5 bg-[#F7F7F7] rounded-xl text-center tabular-nums">
                      {currentProfile.age ? `${currentProfile.age} yrs` : '22 yrs'}
                    </div>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#6A6A6A] mb-1">Gender</p>
                    <div className="font-semibold text-[#222222] p-2.5 bg-[#F7F7F7] rounded-xl text-center">
                      {currentProfile.gender || 'Male'}
                    </div>
                  </div>
                </div>

                <div>
                  <p className="text-[11px] text-[#6A6A6A] mb-1">Department</p>
                  <div className="flex items-center gap-2 text-[#222222] text-[13px] bg-[#F7F7F7] p-3 rounded-xl">
                    <Briefcase className="w-4 h-4 text-[#E23744] shrink-0" />
                    <span>{currentProfile.department || 'Computer Science and Engineering'}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className="lg:col-span-2 space-y-6">
            <AnimatePresence>
              {isEditing && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-[24px] p-6 sm:p-7 mb-2">
                    <div className="flex justify-between items-center mb-5 pb-3 border-b border-[#EBEBEB]">
                      <div>
                        <h3 className="font-display font-bold text-[18px] text-[#222222]">
                          Edit profile details
                        </h3>
                        <p className="text-[13px] text-[#6A6A6A] mt-0.5">
                          Update your campus credentials and personal information
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsEditing(false)}
                        aria-label="Close edit form"
                        className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-[#F7F7F7] text-[#6A6A6A] shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <form onSubmit={handleSaveDetails} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[13px] font-medium text-[#222222] mb-1.5">Full name</label>
                          <input
                            type="text"
                            required
                            value={editFormData.name}
                            onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                            className="input-field"
                          />
                        </div>

                        <div>
                          <label className="block text-[13px] font-medium text-[#222222] mb-1.5">Registration number</label>
                          <input
                            type="text"
                            required
                            value={editFormData.registrationNumber}
                            onChange={(e) => setEditFormData({ ...editFormData, registrationNumber: e.target.value.toUpperCase() })}
                            className="input-field uppercase tabular-nums"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[13px] font-medium text-[#222222] mb-1.5">Age</label>
                          <input
                            type="number"
                            min="16"
                            max="90"
                            value={editFormData.age}
                            onChange={(e) => setEditFormData({ ...editFormData, age: e.target.value })}
                            className="input-field"
                          />
                        </div>

                        <div>
                          <label className="block text-[13px] font-medium text-[#222222] mb-1.5">Gender</label>
                          <select
                            value={editFormData.gender}
                            onChange={(e) => setEditFormData({ ...editFormData, gender: e.target.value })}
                            className="input-field"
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
                          <label className="block text-[13px] font-medium text-[#222222] mb-1.5">College / University</label>
                          <input
                            type="text"
                            value={editFormData.college}
                            onChange={(e) => setEditFormData({ ...editFormData, college: e.target.value })}
                            className="input-field"
                          />
                        </div>

                        <div>
                          <label className="block text-[13px] font-medium text-[#222222] mb-1.5">Academic department</label>
                          <input
                            type="text"
                            value={editFormData.department}
                            onChange={(e) => setEditFormData({ ...editFormData, department: e.target.value })}
                            className="input-field"
                          />
                        </div>
                      </div>

                      <div className="flex justify-end gap-3 pt-4 border-t border-[#EBEBEB]">
                        <button type="button" onClick={() => setIsEditing(false)} className="btn-secondary px-5 py-2.5 text-[13px]">
                          Cancel
                        </button>
                        <button type="submit" disabled={savingDetails} className="btn-primary px-6 py-2.5 text-[13px]">
                          <CheckCircle2 className="w-4 h-4" /> Save details
                        </button>
                      </div>
                    </form>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Food Preferences */}
            <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-[24px] p-6 sm:p-7 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EBEBEB]">
                <div>
                  <h3 className="font-display font-bold text-[18px] text-[#222222] flex items-center gap-2">
                    <Settings className="w-4 h-4 text-[#E23744]" /> Food preferences
                  </h3>
                  <p className="text-[13px] text-[#6A6A6A] mt-0.5">
                    Save your favourite campus meals for quick discovery
                  </p>
                </div>

                <button onClick={handleSavePreferences} disabled={saving} className="btn-primary py-2.5 px-5 text-[13px] self-start sm:self-auto">
                  <Save className="w-4 h-4" /> Save preferences
                </button>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="block text-[13px] font-medium text-[#222222] mb-2">
                    Department / Academic major
                  </label>
                  <select className="input-field max-w-md" value={department} onChange={(e) => setDepartment(e.target.value)}>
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

                <div>
                  <label className="block text-[13px] font-medium text-[#222222] mb-1.5 flex items-center gap-1.5">
                    <Heart className="w-4 h-4 text-[#E23744] fill-[#E23744]" /> Favourite canteen dishes
                  </label>
                  <p className="text-[13px] text-[#6A6A6A] mb-3">
                    Add tags like Cold Coffee, Masala Dosa, or Paneer Sandwich.
                  </p>

                  <div className="flex flex-wrap gap-2 mb-4 min-h-[48px] p-3.5 bg-[#F7F7F7] rounded-2xl border border-[#EBEBEB]">
                    <AnimatePresence>
                      {favoriteFoods.map((food, idx) => (
                        <motion.div
                          key={idx}
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.9 }}
                          className="bg-[#FFFFFF] text-[#222222] border border-[#EBEBEB] px-3.5 py-1.5 rounded-full text-[13px] font-medium flex items-center gap-2"
                        >
                          <span>{food}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveFood(food)}
                            className="w-7 h-7 -mr-1.5 rounded-full flex items-center justify-center text-[#8C8C8C] hover:text-[#E23744] hover:bg-[#FFF1F2] transition-colors"
                            title={`Remove ${food}`}
                            aria-label={`Remove ${food}`}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                    {favoriteFoods.length === 0 && (
                      <span className="text-[13px] text-[#8C8C8C]">
                        No favourite dishes added yet.
                      </span>
                    )}
                  </div>

                  <form onSubmit={handleAddFood} className="flex gap-2.5 max-w-md">
                    <input
                      type="text"
                      placeholder="e.g. Paneer Makhani Sandwich, Cold Coffee..."
                      className="input-field py-2.5"
                      value={foodInput}
                      onChange={(e) => setFoodInput(e.target.value)}
                    />
                    <button type="submit" className="btn-primary px-5 text-[14px] shrink-0">
                      <Plus className="w-4 h-4" /> Add
                    </button>
                  </form>
                </div>
              </div>
            </div>

            <PrivacyPreferencesSection currentUser={currentProfile} />

            {/* Closing Shortcut */}
            <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-[24px] p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h4 className="font-display font-bold text-[17px] text-[#222222]">
                  Ready for your next campus meal?
                </h4>
                <p className="text-[14px] text-[#6A6A6A] mt-0.5">
                  Pre-order from Campus Café and Apartment Food Courts.
                </p>
              </div>
              <Link to="/student/shops" className="btn-primary w-full sm:w-auto px-5 py-2.5 text-[13.5px] shrink-0">
                Browse canteens <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
