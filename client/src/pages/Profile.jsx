import { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { Camera, Save, User, Building, MapPin, Briefcase, Pizza, Plus, X, Heart, Settings, Key, Calendar, GraduationCap, Shield, Trash2, ShieldCheck, Mail } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'; // Make sure this matches backend if images are served absolutely

const Profile = () => {
  // We might need to update auth context user if profile changes in the future
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // Preferences State
  const [department, setDepartment] = useState('');
  const [favoriteFoods, setFavoriteFoods] = useState([]);
  const [foodInput, setFoodInput] = useState('');
  
  // Image Upload State
  const fileInputRef = useRef(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  const fetchProfile = useCallback(async () => {
    try {
      const token = localStorage.getItem('eazyeats_token');
      const { data } = await axios.get(`${API_URL}/api/profile`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      setProfile(data);
      setDepartment(data.department || '');
      setFavoriteFoods(data.favoriteFoods || []);
    } catch (error) {
      console.error(error);
      toast.error('Failed to load profile');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    const initFetch = async () => {
      if (isMounted) await fetchProfile();
    };
    initFetch();
    return () => { isMounted = false; };
  }, [fetchProfile]);

  const calculateCompletion = () => {
    if (!profile) return 0;
    let total = 0;
    let completed = 0;
    
    // Required base fields
    const required = ['name', 'email', 'role', 'gender', 'college'];
    required.forEach(field => {
      total++;
      if (profile[field]) completed++;
    });

    // Identity specific
    if (profile.role === 'STUDENT') {
      total++; if (profile.registrationNumber) completed++;
    } else if (profile.role === 'TEACHER') {
      total++; if (profile.teacherUID) completed++;
    }

    // Optional fields
    const optional = ['department', 'profileImage'];
    optional.forEach(field => {
      total++;
      if (profile[field]) completed++;
    });

    // Arrays
    total += 2;
    if (profile.favoriteFoods && profile.favoriteFoods.length > 0) completed++;
    if (profile.favoriteFoodOutlets && profile.favoriteFoodOutlets.length > 0) completed++;

    return Math.round((completed / total) * 100);
  };

  const handleSavePreferences = async () => {
    setSaving(true);
    try {
      const token = localStorage.getItem('eazyeats_token');
      await axios.put(`${API_URL}/api/profile/preferences`, {
        department,
        favoriteFoods
      }, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      toast.success('Preferences updated!');
      fetchProfile();
    } catch (error) {
      console.error(error);
      toast.error('Failed to update preferences');
    } finally {
      setSaving(false);
    }
  };

  const handleAddFood = (e) => {
    e.preventDefault();
    if (foodInput.trim() && !favoriteFoods.includes(foodInput.trim())) {
      setFavoriteFoods([...favoriteFoods, foodInput.trim()]);
      setFoodInput('');
    }
  };

  const handleRemoveFood = (foodToRemove) => {
    setFavoriteFoods(favoriteFoods.filter(f => f !== foodToRemove));
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      return toast.error('Image must be less than 5MB');
    }

    setUploadingImage(true);
    const formData = new FormData();
    formData.append('image', file);

    try {
      const token = localStorage.getItem('eazyeats_token');
      await axios.post(`${API_URL}/api/profile/image`, formData, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      toast.success('Profile image updated successfully');
      fetchProfile();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to upload image');
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveImage = async () => {
    if (!window.confirm('Are you sure you want to remove your profile photo?')) return;
    
    try {
      const token = localStorage.getItem('eazyeats_token');
      await axios.delete(`${API_URL}/api/profile/image`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      toast.success('Profile photo removed');
      fetchProfile();
    } catch (error) {
      console.error(error);
      toast.error('Failed to remove photo');
    }
  };

  if (loading) return (
    <div className="flex justify-center items-center min-h-[60vh]">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent"></div>
    </div>
  );

  const completion = calculateCompletion();
  const imageUrl = profile.profileImage ? `${API_URL}${profile.profileImage}` : null;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 mb-20">
      
      {/* Profile Header */}
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden mb-8 relative">
        <div className="h-40 bg-gradient-to-r from-primary to-primary-dark"></div>
        <div className="px-8 pb-8 relative">
          <div className="flex flex-col md:flex-row items-start md:items-end gap-6 -mt-16 relative">
            
            {/* Avatar */}
            <div className="relative group">
              <div className="w-32 h-32 rounded-full border-4 border-white bg-white overflow-hidden shadow-lg flex items-center justify-center bg-gray-50 relative">
                {uploadingImage ? (
                  <div className="animate-spin rounded-full h-8 w-8 border-4 border-primary border-t-transparent"></div>
                ) : imageUrl ? (
                  <img src={imageUrl} alt={profile.name} className="w-full h-full object-cover" />
                ) : (
                  <User className="w-16 h-16 text-gray-300" />
                )}
                
                {/* Image Overlay Controls */}
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 backdrop-blur-sm">
                  <button onClick={() => fileInputRef.current?.click()} className="text-white text-xs font-bold hover:text-blue-300 flex items-center gap-1">
                    <Camera className="w-4 h-4" /> Change
                  </button>
                  {imageUrl && (
                    <button onClick={handleRemoveImage} className="text-white text-xs font-bold hover:text-red-400 flex items-center gap-1">
                      <Trash2 className="w-4 h-4" /> Remove
                    </button>
                  )}
                </div>
              </div>
              <input type="file" ref={fileInputRef} onChange={handleImageUpload} accept="image/*" className="hidden" />
              
              {!imageUrl && !uploadingImage && (
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute bottom-0 right-0 bg-primary text-white p-2 rounded-full shadow-lg hover:bg-primary-dark transition-colors border-2 border-white"
                >
                  <Plus className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex-grow pt-4 md:pt-0">
              <h1 className="text-3xl font-extrabold text-text-primary">{profile.name}</h1>
              <div className="flex flex-wrap items-center gap-3 mt-2">
                <span className={`px-3 py-1 text-xs font-black uppercase tracking-wider rounded-md border ${
                  profile.role === 'STUDENT' ? 'bg-blue-100 text-blue-700 border-blue-200' :
                  profile.role === 'TEACHER' ? 'bg-purple-100 text-purple-700 border-purple-200' :
                  'bg-orange-100 text-orange-700 border-orange-200'
                }`}>
                  {profile.role === 'TEACHER' ? 'Teacher / Faculty' : profile.role}
                </span>
                <span className="text-sm text-gray-500 font-medium flex items-center gap-1">
                  <MapPin className="w-4 h-4" /> {profile.college}
                </span>
              </div>
            </div>
            
            {/* Completion Indicator */}
            <div className="w-full md:w-64 bg-gray-50 rounded-xl p-4 border border-gray-100">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-bold text-gray-700">Profile Completion</span>
                <span className="text-sm font-black text-primary">{completion}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2.5">
                <div className="bg-gradient-to-r from-blue-400 to-primary h-2.5 rounded-full transition-all duration-1000" style={{ width: `${completion}%` }}></div>
              </div>
              {completion < 100 && <p className="text-xs text-gray-500 mt-2 text-center">Add optional details to complete</p>}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Identity & Personal */}
        <div className="space-y-8">
          
          {/* Identity Card */}
          <div className="card p-6 border-t-4 border-t-primary">
            <h3 className="text-lg font-bold text-text-primary flex items-center gap-2 mb-6">
              <ShieldCheck className="w-5 h-5 text-primary" /> Campus Identity
            </h3>
            
            <div className="space-y-4">
              {profile.role === 'STUDENT' && (
                <div className="flex items-start gap-3 p-3 bg-blue-50/50 rounded-lg border border-blue-100">
                  <GraduationCap className="w-5 h-5 text-primary mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-gray-500 uppercase">Registration Number</p>
                    <p className="font-bold text-text-primary tracking-wide">{profile.registrationNumber || 'Not provided'}</p>
                  </div>
                </div>
              )}

              {profile.role === 'TEACHER' && (
                <div className="flex items-start gap-3 p-3 bg-purple-50/50 rounded-lg border border-purple-100">
                  <Shield className="w-5 h-5 text-purple-600 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-gray-500 uppercase">Teacher UID</p>
                    <p className="font-bold text-text-primary tracking-wide">{profile.teacherUID || 'Not provided'}</p>
                  </div>
                </div>
              )}

              <div className="flex items-start gap-3 p-3">
                <Building className="w-5 h-5 text-gray-400 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-gray-500 uppercase">Institution</p>
                  <p className="font-medium text-text-primary">{profile.college}</p>
                </div>
              </div>
              
              <div className="flex items-start gap-3 p-3">
                <Calendar className="w-5 h-5 text-gray-400 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-gray-500 uppercase">Member Since</p>
                  <p className="font-medium text-text-primary">{new Date(profile.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long' })}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Personal Info Card */}
          <div className="card p-6">
            <h3 className="text-lg font-bold text-text-primary flex items-center gap-2 mb-6">
              <User className="w-5 h-5 text-primary" /> Personal Information
            </h3>
            
            <div className="space-y-4">
              <div>
                <p className="text-xs font-bold text-gray-500 uppercase mb-1">Email Address</p>
                <div className="flex items-center gap-2 text-text-primary font-medium bg-gray-50 p-2.5 rounded-lg border border-gray-100">
                  <Mail className="w-4 h-4 text-gray-400" /> {profile.email}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-bold text-gray-500 uppercase mb-1">Age</p>
                  <p className="font-medium text-text-primary px-3 py-2 bg-gray-50 rounded-lg">{profile.age ? `${profile.age} years` : 'Not set'}</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-500 uppercase mb-1">Gender</p>
                  <p className="font-medium text-text-primary px-3 py-2 bg-gray-50 rounded-lg">{profile.gender || 'Not set'}</p>
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* Right Column: Preferences */}
        <div className="lg:col-span-2 space-y-8">
          
          <div className="card p-6">
            <div className="flex justify-between items-center mb-6 border-b border-gray-100 pb-4">
              <h3 className="text-xl font-bold text-text-primary flex items-center gap-2">
                <Settings className="w-5 h-5 text-primary" /> Personalization & Preferences
              </h3>
              <button 
                onClick={handleSavePreferences} 
                disabled={saving}
                className="btn-primary py-2 px-4 text-sm flex items-center gap-2"
              >
                {saving ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : <Save className="w-4 h-4" />} 
                Save Changes
              </button>
            </div>

            <div className="space-y-8">
              {/* Department */}
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-primary" /> Department / Academic Area <span className="text-xs font-normal text-gray-400 ml-2">(Optional)</span>
                </label>
                <select 
                  className="input-field max-w-md bg-gray-50 border-gray-200"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                >
                  <option value="">Select Department...</option>
                  <option value="Computer Science and Engineering">Computer Science and Engineering</option>
                  <option value="Mechanical Engineering">Mechanical Engineering</option>
                  <option value="Electrical Engineering">Electrical Engineering</option>
                  <option value="Management">Management</option>
                  <option value="Design">Design</option>
                  <option value="Law">Law</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              {/* Favorite Foods */}
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
                  <Heart className="w-4 h-4 text-red-500 fill-current" /> Favorite Food Types <span className="text-xs font-normal text-gray-400 ml-2">(Optional)</span>
                </label>
                <p className="text-sm text-gray-500 mb-3">Add your favorite foods to get personalized recommendations in the future.</p>
                
                <div className="flex flex-wrap gap-2 mb-4">
                  <AnimatePresence>
                    {favoriteFoods.map((food, idx) => (
                      <motion.div 
                        key={idx}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        className="bg-red-50 text-red-600 border border-red-100 px-3 py-1.5 rounded-full text-sm font-bold flex items-center gap-1 shadow-sm"
                      >
                        <Pizza className="w-3 h-3" /> {food}
                        <button onClick={() => handleRemoveFood(food)} className="ml-1 hover:text-red-800 focus:outline-none bg-red-100 rounded-full p-0.5">
                          <X className="w-3 h-3" />
                        </button>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                  {favoriteFoods.length === 0 && <span className="text-sm text-gray-400 italic">No favorite foods added yet.</span>}
                </div>

                <form onSubmit={handleAddFood} className="flex gap-2 max-w-md">
                  <input 
                    type="text" 
                    placeholder="e.g. Pizza, Momos, Coffee..." 
                    className="input-field bg-gray-50 py-2 border-gray-200 text-sm"
                    value={foodInput}
                    onChange={(e) => setFoodInput(e.target.value)}
                  />
                  <button type="submit" className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 rounded-xl font-bold transition-colors shadow-sm flex items-center gap-1 text-sm border border-gray-200">
                    <Plus className="w-4 h-4" /> Add
                  </button>
                </form>
              </div>
            </div>
          </div>

          <div className="card p-6 border border-gray-100">
            <h3 className="text-lg font-bold text-text-primary flex items-center gap-2 mb-4">
              <Key className="w-5 h-5 text-gray-400" /> Security
            </h3>
            <p className="text-sm text-gray-500 mb-4">Need to change your password? Update your security credentials to keep your account safe.</p>
            <button className="bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 font-bold py-2 px-4 rounded-xl shadow-sm transition-colors text-sm">
              Change Password
            </button>
          </div>

        </div>
      </div>
    </div>
  );
};

export default Profile;
