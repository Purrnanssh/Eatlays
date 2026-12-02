import { useState, useEffect } from 'react';
import axios from 'axios';
import { Building2, Plus, RotateCw, MapPin, X, ChevronRight, CheckCircle2, AlertCircle, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

const MMHostelsView = () => {
  const [hostels, setHostels] = useState([]);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);

  // Add Hostel Modal
  const [hostelModalOpen, setHostelModalOpen] = useState(false);
  const [hostelId, setHostelId] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('BOYS');
  const [residentTypeSelect, setResidentTypeSelect] = useState('STUDENT');
  const [inventoryLocationId, setInventoryLocationId] = useState('');

  // Add Block Modal
  const [blockModalOpen, setBlockModalOpen] = useState(false);
  const [targetHostel, setTargetHostel] = useState(null);
  const [blockId, setBlockId] = useState('');
  const [blockName, setBlockName] = useState('');
  const [isDeliveryEligible, setIsDeliveryEligible] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [{ data: hList }, { data: locList }] = await Promise.all([
        axios.get('/api/minuteman/hostels?includeInactive=true'),
        axios.get('/api/minuteman/locations'),
      ]);
      setHostels(hList || []);
      setLocations(locList || []);
    } catch (err) {
      toast.error('Failed to load hostel configuration');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateHostel = async (e) => {
    e.preventDefault();
    try {
      let residentTypes = ['STUDENT'];
      if (category === 'UNIVERSITY_APARTMENT' || residentTypeSelect === 'BOTH') {
        residentTypes = ['STUDENT', 'TEACHER'];
      } else if (residentTypeSelect === 'TEACHER') {
        residentTypes = ['TEACHER'];
      }

      await axios.post('/api/minuteman/admin/hostels', {
        hostelId,
        name,
        category,
        residentTypes,
        inventoryLocationId: inventoryLocationId || null,
      });
      toast.success('Hostel added successfully');
      setHostelModalOpen(false);
      setHostelId('');
      setName('');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add hostel');
    }
  };

  const handleCreateBlock = async (e) => {
    e.preventDefault();
    if (!targetHostel) return;
    try {
      await axios.post('/api/minuteman/admin/blocks', {
        blockId,
        hostelId: targetHostel._id,
        name: blockName,
        isDeliveryEligible,
      });
      toast.success('Block added successfully');
      setBlockModalOpen(false);
      setBlockId('');
      setBlockName('');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add block');
    }
  };

  const handleToggleBlockEligibility = async (block) => {
    try {
      await axios.put(`/api/minuteman/admin/blocks/${block._id}`, {
        isDeliveryEligible: !block.isDeliveryEligible,
      });
      toast.success(`Block ${block.name} eligibility updated`);
      fetchData();
    } catch (err) {
      toast.error('Failed to update block delivery status');
    }
  };

  const handleToggleHostelStatus = async (hostel) => {
    try {
      await axios.put(`/api/minuteman/admin/hostels/${hostel._id}`, {
        isActive: !hostel.isActive,
      });
      toast.success(`Hostel ${hostel.name} status updated`);
      fetchData();
    } catch (err) {
      toast.error('Failed to update hostel status');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#263323]">
        <div>
          <h2 className="font-display font-black text-2xl text-[#F5F7F2] flex items-center gap-2">
            <Building2 className="w-6 h-6 text-[#8FFF00]" /> Hostel & Block Management
          </h2>
          <p className="text-xs text-[#B1B9AF]">
            Configured 13 boys hostels, 12 girls hostels, and university apartments with mapped fulfilment hubs
          </p>
        </div>

        <button
          onClick={() => setHostelModalOpen(true)}
          className="btn-lime px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Add Hostel
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {hostels.map((h) => (
          <div
            key={h._id}
            className={`bg-[#101710] border rounded-3xl p-5 space-y-4 shadow-xl transition ${
              h.isActive ? 'border-[#263323] hover:border-[#8FFF00]/40' : 'border-red-900/30 opacity-75'
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="font-mono font-bold text-xs text-[#8FFF00]">{h.hostelId}</span>
                <h3 className="font-display font-bold text-base text-[#F5F7F2]">{h.name}</h3>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                    h.category === 'BOYS'
                      ? 'bg-[#151F15] text-[#67A6C8] border border-[#67A6C8]/40'
                      : h.category === 'GIRLS'
                      ? 'bg-[#151F15] text-[#FF5555] border border-[#FF5555]/40'
                      : 'bg-[#151F15] text-[#8FFF00] border border-[#8FFF00]/40'
                  }`}
                >
                  {h.category.replace('_', ' ')}
                </span>
                <button
                  onClick={() => handleToggleHostelStatus(h)}
                  title={h.isActive ? 'Click to deactivate' : 'Click to activate'}
                  className={`px-2 py-0.5 text-[9px] font-bold rounded-md uppercase border ${
                    h.isActive
                      ? 'bg-emerald-950/40 text-emerald-400 border-emerald-800/40'
                      : 'bg-red-950/40 text-red-400 border-red-800/40'
                  }`}
                >
                  {h.isActive ? 'ACTIVE' : 'INACTIVE'}
                </button>
              </div>
            </div>

            {/* Resident Types */}
            <div className="flex items-center gap-2 text-[10px] text-[#929B90]">
              <span className="font-bold uppercase">Residents:</span>
              <span className="text-[#F5F7F2] font-semibold bg-[#151F15] px-2 py-0.5 rounded-md border border-[#263323]">
                {h.residentTypes?.join(' & ') || 'STUDENT'}
              </span>
            </div>

            <div className="text-xs text-[#B1B9AF] space-y-1">
              <span className="text-[10px] uppercase font-bold text-[#929B90] block">Assigned Fulfilment Hub</span>
              <p className="font-medium text-[#F5F7F2]">
                {h.inventoryLocationId?.name || 'Default Central Hub'}
              </p>
            </div>

            {/* Blocks */}
            <div className="space-y-1.5 pt-2 border-t border-[#263323]">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase text-[#929B90]">
                <span>Configured Blocks ({h.blocks?.length || 0})</span>
                <button
                  onClick={() => {
                    setTargetHostel(h);
                    setBlockId(`${h.hostelId}-BLOCK-`);
                    setBlockName('');
                    setIsDeliveryEligible(true);
                    setBlockModalOpen(true);
                  }}
                  className="text-[#8FFF00] hover:underline"
                >
                  + Add Block
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {h.blocks?.map((b) => (
                  <span
                    key={b._id}
                    onClick={() => handleToggleBlockEligibility(b)}
                    title={b.isDeliveryEligible ? 'Delivery eligible (Click to toggle)' : 'Delivery disabled (Click to enable)'}
                    className={`cursor-pointer px-2.5 py-1 rounded-xl border text-xs font-mono font-semibold transition ${
                      b.isDeliveryEligible
                        ? 'bg-[#151F15] border-[#263323] text-[#F5F7F2] hover:border-[#8FFF00]'
                        : 'bg-red-950/30 border-red-800/40 text-red-300 line-through'
                    }`}
                  >
                    {b.name}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* CREATE HOSTEL MODAL */}
      {hostelModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#263323]">
              <h3 className="font-display font-black text-lg text-[#F5F7F2]">Add Residential Hostel</h3>
              <button onClick={() => setHostelModalOpen(false)} className="text-[#929B90] hover:text-[#F5F7F2]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateHostel} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#929B90] mb-2 tracking-wider">
                  Hostel Code / ID
                </label>
                <input
                  type="text"
                  placeholder="e.g. BH-14"
                  value={hostelId}
                  onChange={(e) => setHostelId(e.target.value.toUpperCase())}
                  required
                  className="w-full bg-[#151F15] border border-[#263323] focus:border-[#8FFF00] rounded-xl px-4 py-2.5 text-xs text-[#F5F7F2] outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-[#929B90] mb-2 tracking-wider">
                  Hostel Display Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Boys Hostel 14"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full bg-[#151F15] border border-[#263323] focus:border-[#8FFF00] rounded-xl px-4 py-2.5 text-xs text-[#F5F7F2] outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-[#929B90] mb-2 tracking-wider">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => {
                    const cat = e.target.value;
                    setCategory(cat);
                    if (cat === 'UNIVERSITY_APARTMENT') {
                      setResidentTypeSelect('BOTH');
                    }
                  }}
                  className="w-full bg-[#151F15] border border-[#263323] focus:border-[#8FFF00] rounded-xl px-4 py-2.5 text-xs text-[#F5F7F2] outline-none"
                >
                  <option value="BOYS">Boys Hostel</option>
                  <option value="GIRLS">Girls Hostel</option>
                  <option value="UNIVERSITY_APARTMENT">University Apartment (Students & Teachers)</option>
                  <option value="COED">Co-Ed Facility</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-[#929B90] mb-2 tracking-wider">
                  Eligible Resident Types
                </label>
                <select
                  value={residentTypeSelect}
                  onChange={(e) => setResidentTypeSelect(e.target.value)}
                  className="w-full bg-[#151F15] border border-[#263323] focus:border-[#8FFF00] rounded-xl px-4 py-2.5 text-xs text-[#F5F7F2] outline-none"
                >
                  <option value="STUDENT">Students Only</option>
                  <option value="BOTH">Students and Teachers (University Apartment)</option>
                  <option value="TEACHER">Teachers / Faculty Only</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-[#929B90] mb-2 tracking-wider">
                  Assigned Fulfilment Hub
                </label>
                <select
                  value={inventoryLocationId}
                  onChange={(e) => setInventoryLocationId(e.target.value)}
                  className="w-full bg-[#151F15] border border-[#263323] focus:border-[#8FFF00] rounded-xl px-4 py-2.5 text-xs text-[#F5F7F2] outline-none"
                >
                  <option value="">Default Central Hub</option>
                  {locations.map((loc) => (
                    <option key={loc._id} value={loc._id}>
                      {loc.name} ({loc.locationId})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setHostelModalOpen(false)}
                  className="w-1/3 bg-[#151F15] text-[#B1B9AF] py-2.5 rounded-xl text-xs font-bold border border-[#263323]"
                >
                  Cancel
                </button>
                <button type="submit" className="w-2/3 btn-lime py-2.5 rounded-xl text-xs font-black">
                  Save Hostel →
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE BLOCK MODAL */}
      {blockModalOpen && targetHostel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#263323]">
              <h3 className="font-display font-black text-lg text-[#F5F7F2]">
                Add Block to {targetHostel.name}
              </h3>
              <button onClick={() => setBlockModalOpen(false)} className="text-[#929B90] hover:text-[#F5F7F2]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateBlock} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#929B90] mb-2 tracking-wider">
                  Block Code / ID
                </label>
                <input
                  type="text"
                  placeholder="e.g. BH-1-BLOCK-D"
                  value={blockId}
                  onChange={(e) => setBlockId(e.target.value.toUpperCase())}
                  required
                  className="w-full bg-[#151F15] border border-[#263323] focus:border-[#8FFF00] rounded-xl px-4 py-2.5 text-xs text-[#F5F7F2] outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-[#929B90] mb-2 tracking-wider">
                  Block Display Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Block D"
                  value={blockName}
                  onChange={(e) => setBlockName(e.target.value)}
                  required
                  className="w-full bg-[#151F15] border border-[#263323] focus:border-[#8FFF00] rounded-xl px-4 py-2.5 text-xs text-[#F5F7F2] outline-none"
                />
              </div>

              <div className="flex items-center gap-3 p-3 bg-[#151F15] border border-[#263323] rounded-xl">
                <input
                  type="checkbox"
                  id="deliveryEligibleCheck"
                  checked={isDeliveryEligible}
                  onChange={(e) => setIsDeliveryEligible(e.target.checked)}
                  className="w-4 h-4 accent-[#8FFF00] rounded"
                />
                <label htmlFor="deliveryEligibleCheck" className="text-xs text-[#F5F7F2] font-semibold cursor-pointer">
                  Eligible for Room Delivery
                </label>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setBlockModalOpen(false)}
                  className="w-1/3 bg-[#151F15] text-[#B1B9AF] py-2.5 rounded-xl text-xs font-bold border border-[#263323]"
                >
                  Cancel
                </button>
                <button type="submit" className="w-2/3 btn-lime py-2.5 rounded-xl text-xs font-black">
                  Save Block →
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MMHostelsView;
