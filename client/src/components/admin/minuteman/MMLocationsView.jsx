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
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#EBEBEB]">
        <div>
          <h2 className="font-display font-black text-2xl text-[#222222] flex items-center gap-2">
            <MapPin className="w-6 h-6 text-[#E23744]" /> Inventory Fulfilment Hubs
          </h2>
          <p className="text-xs text-[#6A6A6A]">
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
            className={`bg-[#FFFFFF] border rounded-3xl p-6 space-y-4 shadow-subtle transition ${
              loc.isActive ? 'border-[#EBEBEB] hover:border-[#FFE1E4]' : 'border-[#FFE1E4] opacity-75'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-mono font-bold text-xs text-[#E23744]">{loc.locationId}</span>
              <div className="flex items-center gap-2">
                {loc.isInventoryReady && (
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-[#F7F7F7] text-[#E23744] border border-[#FFE1E4]">
                    INVENTORY READY
                  </span>
                )}
                <button
                  onClick={() => handleToggleStatus(loc)}
                  title={loc.isActive ? 'Click to deactivate' : 'Click to activate'}
                  className={`px-2 py-0.5 text-[9px] font-bold rounded-md uppercase border ${
                    loc.isActive
                      ? 'bg-[#F7F7F7] text-[#222222] border-[#EBEBEB]'
                      : 'bg-[#FFF1F2] text-[#E23744] border-[#FFE1E4]'
                  }`}
                >
                  {loc.isActive ? 'ACTIVE' : 'INACTIVE'}
                </button>
              </div>
            </div>

            <div>
              <h3 className="font-display font-bold text-lg text-[#222222]">{loc.name}</h3>
              <p className="text-xs text-[#6A6A6A] mt-1 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#E23744] shrink-0" />
                {loc.address}
              </p>
            </div>

            <p className="text-xs text-[#6A6A6A] bg-[#F7F7F7] p-3 rounded-2xl border border-[#EBEBEB]">
              {loc.description || 'Primary campus fulfillment depot serving designated blocks.'}
            </p>

            <div className="pt-2 border-t border-[#EBEBEB] flex items-center justify-between text-[11px] text-[#6A6A6A]">
              <span className="flex items-center gap-1">
                <Building className="w-3.5 h-3.5 text-[#E23744]" /> Serving Hostels:
              </span>
              <span className="font-mono font-bold text-[#222222]">
                {loc.servingHostelIds?.length || 0} Hostels
              </span>
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#222222]/45 backdrop-blur-sm">
          <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-card space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#EBEBEB]">
              <h3 className="font-display font-black text-lg text-[#222222]">Add Fulfilment Hub</h3>
              <button onClick={() => setModalOpen(false)} className="text-[#6A6A6A] hover:text-[#222222]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#6A6A6A] mb-2 tracking-wider">
                  Hub ID Code
                </label>
                <input
                  type="text"
                  placeholder="e.g. LOC-WEST"
                  value={locationId}
                  onChange={(e) => setLocationId(e.target.value.toUpperCase())}
                  required
                  className="w-full bg-[#F7F7F7] border border-[#EBEBEB] focus:border-[#E23744] rounded-xl px-4 py-2.5 text-xs text-[#222222] outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-[#6A6A6A] mb-2 tracking-wider">
                  Hub Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. West Campus Stockroom"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full bg-[#F7F7F7] border border-[#EBEBEB] focus:border-[#E23744] rounded-xl px-4 py-2.5 text-xs text-[#222222] outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-[#6A6A6A] mb-2 tracking-wider">
                  Physical Location / Address
                </label>
                <input
                  type="text"
                  placeholder="e.g. Gate 3, Utility Building Ground Floor"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  required
                  className="w-full bg-[#F7F7F7] border border-[#EBEBEB] focus:border-[#E23744] rounded-xl px-4 py-2.5 text-xs text-[#222222] outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-[#6A6A6A] mb-2 tracking-wider">
                  Description
                </label>
                <textarea
                  rows="2"
                  placeholder="e.g. Central distribution point for west residential wings"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-[#F7F7F7] border border-[#EBEBEB] focus:border-[#E23744] rounded-xl p-3 text-xs text-[#222222] outline-none"
                />
              </div>

              <div className="flex items-center gap-3 p-3 bg-[#F7F7F7] border border-[#EBEBEB] rounded-xl">
                <input
                  type="checkbox"
                  id="inventoryReadyCheck"
                  checked={isInventoryReady}
                  onChange={(e) => setIsInventoryReady(e.target.checked)}
                  className="w-4 h-4 accent-[#E23744] rounded"
                />
                <label htmlFor="inventoryReadyCheck" className="text-xs text-[#222222] font-semibold cursor-pointer">
                  Inventory Management Ready
                </label>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="w-1/3 bg-[#F7F7F7] text-[#6A6A6A] py-2.5 rounded-xl text-xs font-bold border border-[#EBEBEB]"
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
