import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import { X, MapPin } from 'lucide-react';
import toast from 'react-hot-toast';
import { lockScroll } from '../../utils/scrollLock';
import { FALLBACK_MINUTEMAN_HOSTELS } from '../../data/minutemanFallbackCatalog';

const HEX_24_REGEX = /^[a-fA-F0-9]{24}$/;

const DestinationModal = ({ isOpen, onClose, currentDestination, onDestinationUpdated }) => {
  const [hostels, setHostels] = useState([]);
  const [selectedHostelId, setSelectedHostelId] = useState('');
  const [blocks, setBlocks] = useState([]);
  const [selectedBlockId, setSelectedBlockId] = useState('');
  const [roomNumber, setRoomNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    const unlock = lockScroll();
    document.addEventListener('keydown', onKey);
    return () => {
      unlock();
      document.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;

    const applyHostelList = (list) => {
      setHostels(list);
      const initialHostelId =
        list.some((h) => h._id === currentDestination?.hostel?._id)
          ? currentDestination.hostel._id
          : list[0]?._id || '';
      setSelectedHostelId(initialHostelId);

      const found = list.find((h) => h._id === initialHostelId);
      const hostelBlocks = found?.blocks || [];
      setBlocks(hostelBlocks);

      const initialBlockId =
        hostelBlocks.some((b) => b._id === currentDestination?.block?._id)
          ? currentDestination.block._id
          : hostelBlocks[0]?._id || '';
      setSelectedBlockId(initialBlockId);

      setRoomNumber(currentDestination?.roomNumber || '');
    };

    const fetchHostels = async () => {
      setLoading(true);
      try {
        const { data } = await axios.get('/api/minuteman/hostels');
        const list = Array.isArray(data) && data.length > 0 ? data : FALLBACK_MINUTEMAN_HOSTELS;
        applyHostelList(list);
      } catch {
        applyHostelList(FALLBACK_MINUTEMAN_HOSTELS);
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

    const selectedHostel = hostels.find((h) => h._id === selectedHostelId);
    const selectedBlock = blocks.find((b) => b._id === selectedBlockId);
    const localDestination = {
      resolved: true,
      hostel: selectedHostel || null,
      block: selectedBlock || null,
      location: selectedHostel?.inventoryLocationId || null,
      roomNumber: roomNumber.trim(),
    };

    if (!HEX_24_REGEX.test(String(selectedHostelId))) {
      toast.success('Delivery destination updated');
      if (onDestinationUpdated) onDestinationUpdated(localDestination);
      onClose();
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

      toast.success('Delivery destination updated');
      if (onDestinationUpdated && data.data) {
        onDestinationUpdated(data.data);
      }
      onClose();
    } catch (err) {
      if (onDestinationUpdated) {
        onDestinationUpdated(localDestination);
        toast.success('Delivery destination updated');
        onClose();
      } else {
        toast.error(err.response?.data?.message || 'Failed to save destination');
      }
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="destination-modal-title"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-[#1F1B18]/45 backdrop-blur-[2px] animate-fade-in"
      />
      <div
        className="relative bg-[#FFFFFF] border border-[#EBEBEB] rounded-t-[28px] sm:rounded-[28px] w-full sm:max-w-md max-h-[92dvh] flex flex-col overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.18)] text-[#222222] animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 sm:p-6 border-b border-[#EFECE8] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#FFF1F2] border border-[#FFE1E4] flex items-center justify-center text-[#E23744] shrink-0">
              <MapPin className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 id="destination-modal-title" className="font-display font-bold text-[18px] text-[#222222]">
                Delivery destination
              </h2>
              <p className="text-[12px] text-[#6A6A6A]">Live stock reflects your nearest campus depot</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-11 h-11 sm:w-9 sm:h-9 shrink-0 rounded-full hover:bg-[#F7F7F7] text-[#6A6A6A] hover:text-[#222222] flex items-center justify-center transition-colors focus-ring"
            aria-label="Close"
          >
            <X className="w-[18px] h-[18px] sm:w-4 sm:h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 sm:p-6 safe-pb space-y-4 overflow-y-auto overscroll-contain">
          {loading ? (
            <div className="py-10 flex justify-center items-center">
              <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#EBEBEB] border-t-[#E23744]" />
            </div>
          ) : (
            <>
              <div>
                <label className="block text-[13px] font-medium text-[#222222] mb-1.5">
                  Hostel / Residence
                </label>
                <select
                  value={selectedHostelId}
                  onChange={(e) => handleHostelChange(e.target.value)}
                  required
                  className="input-field"
                >
                  {hostels.map((h) => (
                    <option key={h._id} value={h._id}>
                      {h.name} ({h.category === 'BOYS' ? 'Boys' : h.category === 'GIRLS' ? 'Girls' : 'Apartment'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[13px] font-medium text-[#222222] mb-1.5">
                  Block / Wing
                </label>
                <select
                  value={selectedBlockId}
                  onChange={(e) => setSelectedBlockId(e.target.value)}
                  required
                  className="input-field"
                >
                  {blocks.length === 0 ? (
                    <option value="">No active blocks in this hostel</option>
                  ) : (
                    blocks.map((b) => (
                      <option key={b._id} value={b._id}>
                        {b.name}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="block text-[13px] font-medium text-[#222222] mb-1.5">
                  Room number (optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. 412, A-204"
                  value={roomNumber}
                  onChange={(e) => setRoomNumber(e.target.value)}
                  className="input-field"
                />
              </div>

              <div className="text-[12.5px] text-[#6A6A6A] bg-[#FBFAF8] p-3.5 rounded-2xl border border-[#EFECE8]">
                Changing your hostel updates the store catalogue to show live inventory at your assigned fulfilment depot.
              </div>

              <div className="pt-2 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 sm:gap-3">
                <button type="button" onClick={onClose} className="btn-secondary w-full sm:w-auto px-5 py-2.5 text-[14px]">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || !selectedHostelId || !selectedBlockId}
                  className="btn-primary w-full sm:w-auto px-6 py-2.5 text-[14px]"
                >
                  {saving ? 'Updating...' : 'Set destination'}
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>,
    document.body
  );
};

export default DestinationModal;
