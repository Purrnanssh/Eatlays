import { useState, useEffect } from 'react';
import axios from 'axios';
import { Tag, Plus, RotateCw, CheckCircle2, XCircle, X } from 'lucide-react';
import toast from 'react-hot-toast';

const MMCategoriesView = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [displayOrder, setDisplayOrder] = useState('0');
  const [submitting, setSubmitting] = useState(false);

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const { data } = await axios.get('/api/minuteman/categories?includeInactive=true');
      setCategories(data || []);
    } catch (err) {
      toast.error('Failed to load categories');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name) return;

    setSubmitting(true);
    try {
      await axios.post('/api/minuteman/admin/categories', {
        name,
        description,
        displayOrder: Number(displayOrder),
      });

      toast.success('Product category created successfully');
      setModalOpen(false);
      setName('');
      setDescription('');
      setDisplayOrder('0');
      fetchCategories();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create category');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (cat) => {
    try {
      await axios.put(`/api/minuteman/admin/categories/${cat._id}`, {
        isActive: !cat.isActive,
      });
      toast.success(`Category ${cat.isActive ? 'deactivated' : 'activated'}`);
      fetchCategories();
    } catch (err) {
      toast.error('Failed to update category status');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#263323]">
        <div>
          <h2 className="font-display font-black text-2xl text-[#F5F7F2] flex items-center gap-2">
            <Tag className="w-6 h-6 text-[#8FFF00]" /> Product Categories
          </h2>
          <p className="text-xs text-[#B1B9AF]">
            Manage strictly packaged snacks, drinks, instant foods, and everyday hostel essentials (no cooked food)
          </p>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="btn-lime px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Add Category
        </button>
      </div>

      <div className="bg-[#101710] border border-[#263323] rounded-3xl overflow-hidden shadow-xl">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#151F15] border-b border-[#263323] text-[10px] uppercase font-bold text-[#929B90] tracking-wider">
            <tr>
              <th className="py-3.5 px-6">Category Name</th>
              <th className="py-3.5 px-6">Description</th>
              <th className="py-3.5 px-6 text-center">Display Order</th>
              <th className="py-3.5 px-6 text-center">Status</th>
              <th className="py-3.5 px-6 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#263323]">
            {categories.map((cat) => (
              <tr key={cat._id} className="hover:bg-[#151F15]/50 transition">
                <td className="py-3.5 px-6 font-bold text-[#F5F7F2]">{cat.name}</td>
                <td className="py-3.5 px-6 text-[#B1B9AF]">{cat.description || '—'}</td>
                <td className="py-3.5 px-6 text-center font-mono font-bold text-[#8FFF00]">
                  {cat.displayOrder}
                </td>
                <td className="py-3.5 px-6 text-center">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      cat.isActive
                        ? 'bg-[#151F15] text-[#8FFF00] border border-[#8FFF00]/40'
                        : 'bg-[#151F15] text-[#FF5555] border border-[#FF5555]/30'
                    }`}
                  >
                    {cat.isActive ? 'Active' : 'Disabled'}
                  </span>
                </td>
                <td className="py-3.5 px-6 text-right">
                  <button
                    onClick={() => handleToggleActive(cat)}
                    className="text-xs font-semibold text-[#929B90] hover:text-[#8FFF00] transition"
                  >
                    {cat.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* CREATE MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#263323]">
              <h3 className="font-display font-black text-lg text-[#F5F7F2]">Create Product Category</h3>
              <button onClick={() => setModalOpen(false)} className="text-[#929B90] hover:text-[#F5F7F2]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#929B90] mb-2 tracking-wider">
                  Category Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Energy Drinks & Refreshments"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full bg-[#151F15] border border-[#263323] focus:border-[#8FFF00] rounded-xl px-4 py-2.5 text-xs text-[#F5F7F2] outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-[#929B90] mb-2 tracking-wider">
                  Description
                </label>
                <input
                  type="text"
                  placeholder="Brief description of category"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-[#151F15] border border-[#263323] focus:border-[#8FFF00] rounded-xl px-4 py-2.5 text-xs text-[#F5F7F2] outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-[#929B90] mb-2 tracking-wider">
                  Display Order
                </label>
                <input
                  type="number"
                  value={displayOrder}
                  onChange={(e) => setDisplayOrder(e.target.value)}
                  className="w-full bg-[#151F15] border border-[#263323] focus:border-[#8FFF00] rounded-xl px-4 py-2.5 text-xs text-[#F5F7F2] outline-none"
                />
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
                  {submitting ? 'Creating...' : 'Create Category →'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MMCategoriesView;
