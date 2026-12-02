import { useState, useEffect } from 'react';
import axios from 'axios';
import { X, MapPin, Building, Home, Check, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';

const DestinationModal = ({ isOpen, onClose, currentDestination, onDestinationUpdated }) => {
  const [hostels, setHostels] = useState([]);
  const [selectedHostelId, setSelectedHostelId] = useState('');
  const [blocks, setBlocks] = useState([]);
  const [selectedBlockId, setSelectedBlockId] = useState('');
  const [roomNumber, setRoomNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const fetchHostels = async () => {
      setLoading(true);
      try {
        const { data } = await axios.get('/api/minuteman/hostels');
        setHostels(data || []);

        const initialHostelId = currentDestination?.hostel?._id || (data?.[0]?._id || '');
        setSelectedHostelId(initialHostelId);

        const found = data?.find((h) => h._id === initialHostelId);
        const hostelBlocks = found?.blocks || [];
        setBlocks(hostelBlocks);

        const initialBlockId = currentDestination?.block?._id || (hostelBlocks[0]?._id || '');
        setSelectedBlockId(initialBlockId);

        setRoomNumber(currentDestination?.roomNumber || '');
      } catch (err) {
        toast.error('Failed to load hostels list');
      } finally {
        setLoading(false);
      }
    };

    fetchHostels();
  }, [isOpen, currentDestination]);

  const handleHostelChange = (hId) => {
    setSelectedHostelId(hId);
    const found = hostels.find((h) => h._id === hId);
    const hostelBlocks = found?.blocks || [];
    setBlocks(hostelBlocks);
    setSelectedBlockId(hostelBlocks[0]?._id || '');
  };

  const handleSave = async (e) => {
    e.preventDefault();

    if (!selectedHostelId || !selectedBlockId) {
      toast.error('Please select both hostel and block');
      return;
    }

    setSaving(true);
    try {
      const token = localStorage.getItem('eatlays_token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      const { data } = await axios.put(
        '/api/minuteman/my-destination',
        {
          hostelId: selectedHostelId,
          blockId: selectedBlockId,
          roomNumber: roomNumber.trim(),
        },
        { headers }
      );

      toast.success('Residential delivery destination updated!');
      if (onDestinationUpdated && data.data) {
        onDestinationUpdated(data.data);
      }
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save destination');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div 
        className="bg-[#101710] border border-[#263323] rounded-3xl w-full max-w-md overflow-hidden shadow-2xl relative text-[#F5F7F2]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b border-[#263323] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#151F15] border border-[#8FFF00]/30 flex items-center justify-center text-[#8FFF00]">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-black text-lg text-[#F5F7F2]">Select Delivery Destination</h2>
              <p className="text-xs text-[#929B90]">Packaged stock is tailored to your hostel hub</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-full bg-[#151F15] hover:bg-[#202E20] text-[#929B90] hover:text-[#F5F7F2] transition"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSave} className="p-6 space-y-4">
          {loading ? (
            <div className="py-8 flex justify-center items-center">
              <div className="animate-spin rounded-full h-8 w-8 border-3 border-[#8FFF00] border-t-transparent"></div>
            </div>
          ) : (
            <>
              {/* Hostel dropdown */}
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#929B90] mb-2 tracking-wider">
                  Hostel / Residence
                </label>
                <select
                  value={selectedHostelId}
                  onChange={(e) => handleHostelChange(e.target.value)}
                  required
                  className="w-full bg-[#151F15] border border-[#263323] focus:border-[#8FFF00] rounded-xl px-4 py-2.5 text-xs text-[#F5F7F2] outline-none"
                >
                  {hostels.map((h) => (
                    <option key={h._id} value={h._id} className="bg-[#101710] text-[#F5F7F2]">
                      {h.name} ({h.category === 'BOYS' ? "Boys" : h.category === 'GIRLS' ? "Girls" : "Apartment"})
                    </option>
                  ))}
                </select>
              </div>

              {/* Block dropdown */}
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#929B90] mb-2 tracking-wider">
                  Hostel Block / Wing
                </label>
                <select
                  value={selectedBlockId}
                  onChange={(e) => setSelectedBlockId(e.target.value)}
                  required
                  className="w-full bg-[#151F15] border border-[#263323] focus:border-[#8FFF00] rounded-xl px-4 py-2.5 text-xs text-[#F5F7F2] outline-none"
                >
                  {blocks.length === 0 ? (
                    <option value="">No active blocks in this hostel</option>
                  ) : (
                    blocks.map((b) => (
                      <option key={b._id} value={b._id} className="bg-[#101710] text-[#F5F7F2]">
                        {b.name}
                      </option>
                    ))
                  )}
                </select>
              </div>

              {/* Room number */}
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#929B90] mb-2 tracking-wider">
                  Room Number (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. 412, A-204"
                  value={roomNumber}
                  onChange={(e) => setRoomNumber(e.target.value)}
                  className="w-full bg-[#151F15] border border-[#263323] focus:border-[#8FFF00] rounded-xl px-4 py-2.5 text-xs text-[#F5F7F2] outline-none"
                />
              </div>

              <div className="pt-2 text-[11px] text-[#B1B9AF] bg-[#151F15]/50 p-3 rounded-xl border border-[#263323]">
                <p>
                  Changing your hostel updates the product catalogue to reflect the stock at your newly assigned fulfilment depot.
                </p>
              </div>

              <div className="pt-4 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-[#929B90] hover:text-[#F5F7F2] transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || !selectedHostelId || !selectedBlockId}
                  className="btn-lime px-6 py-2.5 rounded-xl font-black text-xs flex items-center gap-2 disabled:opacity-40"
                >
                  {saving ? 'Updating...' : 'Set Destination'}
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
};

export default DestinationModal;
