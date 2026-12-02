import { useState, useEffect } from 'react';
import axios from 'axios';
import { MapPin, Plus, RotateCw, X, Building, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';

const MMLocationsView = () => {
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [locationId, setLocationId] = useState('');
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [description, setDescription] = useState('');
  const [isInventoryReady, setIsInventoryReady] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const fetchLocations = async () => {
    setLoading(true);
    try {
      const { data } = await axios.get('/api/minuteman/locations?includeInactive=true');
      setLocations(data || []);
    } catch (err) {
      toast.error('Failed to load inventory locations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLocations();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await axios.post('/api/minuteman/admin/locations', {
        locationId,
        name,
        address,
        description,
        isInventoryReady,
      });
      toast.success('Fulfilment hub created successfully');
      setModalOpen(false);
      setLocationId('');
      setName('');
      setAddress('');
      setDescription('');
      fetchLocations();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create location');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (loc) => {
    try {
      await axios.put(`/api/minuteman/admin/locations/${loc._id}`, {
        isActive: !loc.isActive,
      });
      toast.success(`Location ${loc.name} status updated`);
      fetchLocations();
    } catch (err) {
      toast.error('Failed to update location status');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#263323]">
        <div>
          <h2 className="font-display font-black text-2xl text-[#F5F7F2] flex items-center gap-2">
            <MapPin className="w-6 h-6 text-[#8FFF00]" /> Inventory Fulfilment Hubs
          </h2>
          <p className="text-xs text-[#B1B9AF]">
            Physical campus warehouses and stock depots where student delivery partners pick up order parcels
          </p>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="btn-lime px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Add Fulfilment Hub
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {locations.map((loc) => (
          <div
            key={loc._id}
            className={`bg-[#101710] border rounded-3xl p-6 space-y-4 shadow-xl transition ${
              loc.isActive ? 'border-[#263323] hover:border-[#8FFF00]/40' : 'border-red-900/30 opacity-75'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-mono font-bold text-xs text-[#8FFF00]">{loc.locationId}</span>
              <div className="flex items-center gap-2">
                {loc.isInventoryReady && (
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-[#151F15] text-[#8FFF00] border border-[#8FFF00]/30">
                    INVENTORY READY
                  </span>
                )}
                <button
                  onClick={() => handleToggleStatus(loc)}
                  title={loc.isActive ? 'Click to deactivate' : 'Click to activate'}
                  className={`px-2 py-0.5 text-[9px] font-bold rounded-md uppercase border ${
                    loc.isActive
                      ? 'bg-emerald-950/40 text-emerald-400 border-emerald-800/40'
                      : 'bg-red-950/40 text-red-400 border-red-800/40'
                  }`}
                >
                  {loc.isActive ? 'ACTIVE' : 'INACTIVE'}
                </button>
              </div>
            </div>

            <div>
              <h3 className="font-display font-bold text-lg text-[#F5F7F2]">{loc.name}</h3>
              <p className="text-xs text-[#B1B9AF] mt-1 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#8FFF00] shrink-0" />
                {loc.address}
              </p>
            </div>

            <p className="text-xs text-[#929B90] bg-[#151F15] p-3 rounded-2xl border border-[#263323]">
              {loc.description || 'Primary campus fulfillment depot serving designated blocks.'}
            </p>

            <div className="pt-2 border-t border-[#263323] flex items-center justify-between text-[11px] text-[#B1B9AF]">
              <span className="flex items-center gap-1">
                <Building className="w-3.5 h-3.5 text-[#8FFF00]" /> Serving Hostels:
              </span>
              <span className="font-mono font-bold text-[#F5F7F2]">
                {loc.servingHostelIds?.length || 0} Hostels
              </span>
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#263323]">
              <h3 className="font-display font-black text-lg text-[#F5F7F2]">Add Fulfilment Hub</h3>
              <button onClick={() => setModalOpen(false)} className="text-[#929B90] hover:text-[#F5F7F2]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#929B90] mb-2 tracking-wider">
                  Hub ID Code
                </label>
                <input
                  type="text"
                  placeholder="e.g. LOC-WEST"
                  value={locationId}
                  onChange={(e) => setLocationId(e.target.value.toUpperCase())}
                  required
                  className="w-full bg-[#151F15] border border-[#263323] focus:border-[#8FFF00] rounded-xl px-4 py-2.5 text-xs text-[#F5F7F2] outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-[#929B90] mb-2 tracking-wider">
                  Hub Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. West Campus Stockroom"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full bg-[#151F15] border border-[#263323] focus:border-[#8FFF00] rounded-xl px-4 py-2.5 text-xs text-[#F5F7F2] outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-[#929B90] mb-2 tracking-wider">
                  Physical Location / Address
                </label>
                <input
                  type="text"
                  placeholder="e.g. Gate 3, Utility Building Ground Floor"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  required
                  className="w-full bg-[#151F15] border border-[#263323] focus:border-[#8FFF00] rounded-xl px-4 py-2.5 text-xs text-[#F5F7F2] outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-[#929B90] mb-2 tracking-wider">
                  Description
                </label>
                <textarea
                  rows="2"
                  placeholder="e.g. Central distribution point for west residential wings"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-[#151F15] border border-[#263323] focus:border-[#8FFF00] rounded-xl p-3 text-xs text-[#F5F7F2] outline-none"
                />
              </div>

              <div className="flex items-center gap-3 p-3 bg-[#151F15] border border-[#263323] rounded-xl">
                <input
                  type="checkbox"
                  id="inventoryReadyCheck"
                  checked={isInventoryReady}
                  onChange={(e) => setIsInventoryReady(e.target.checked)}
                  className="w-4 h-4 accent-[#8FFF00] rounded"
                />
                <label htmlFor="inventoryReadyCheck" className="text-xs text-[#F5F7F2] font-semibold cursor-pointer">
                  Inventory Management Ready
                </label>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="w-1/3 bg-[#151F15] text-[#B1B9AF] py-2.5 rounded-xl text-xs font-bold border border-[#263323]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-2/3 btn-lime py-2.5 rounded-xl text-xs font-black"
                >
                  {submitting ? 'Creating...' : 'Create Hub →'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MMLocationsView;
