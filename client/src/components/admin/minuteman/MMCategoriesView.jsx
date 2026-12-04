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
  const [image, setImage] = useState('');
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
        image,
        displayOrder: Number(displayOrder),
      });

      toast.success('Product category created successfully');
      setModalOpen(false);
      setName('');
      setDescription('');
      setImage('');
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
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#EBEBEB]">
        <div>
          <h2 className="font-display font-black text-2xl text-[#222222] flex items-center gap-2">
            <Tag className="w-6 h-6 text-[#E23744]" /> Product Categories
          </h2>
          <p className="text-xs text-[#6A6A6A]">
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

      <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-3xl overflow-hidden shadow-subtle">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
          <thead className="bg-[#F7F7F7] border-b border-[#EBEBEB] text-[10px] uppercase font-bold text-[#6A6A6A] tracking-wider">
            <tr>
              <th className="py-3.5 px-6">Category Name</th>
              <th className="py-3.5 px-6">Description</th>
              <th className="py-3.5 px-6 text-center">Display Order</th>
              <th className="py-3.5 px-6 text-center">Status</th>
              <th className="py-3.5 px-6 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EBEBEB]">
            {categories.map((cat) => (
              <tr key={cat._id} className="hover:bg-[#F7F7F7] transition">
                <td className="py-3.5 px-6 font-bold text-[#222222]">
                  <div className="flex items-center gap-3">
                    {cat.image ? (
                      <span className="w-10 h-10 rounded-xl bg-[#FDF0F1] shrink-0 overflow-hidden flex items-center justify-center p-1">
                        <img src={cat.image} alt="" className="w-full h-full object-contain" />
                      </span>
                    ) : null}
                    <span>{cat.name}</span>
                  </div>
                </td>
                <td className="py-3.5 px-6 text-[#6A6A6A]">{cat.description || '—'}</td>
                <td className="py-3.5 px-6 text-center font-mono font-bold text-[#E23744]">
                  {cat.displayOrder}
                </td>
                <td className="py-3.5 px-6 text-center">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      cat.isActive
                        ? 'bg-[#F7F7F7] text-[#E23744] border border-[#FFE1E4]'
                        : 'bg-[#F7F7F7] text-[#E23744] border border-[#FFE1E4]'
                    }`}
                  >
                    {cat.isActive ? 'Active' : 'Disabled'}
                  </span>
                </td>
                <td className="py-3.5 px-6 text-right">
                  <button
                    onClick={() => handleToggleActive(cat)}
                    className="text-xs font-semibold text-[#6A6A6A] hover:text-[#E23744] transition"
                  >
                    {cat.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>

      {/* CREATE MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#222222]/45 backdrop-blur-sm">
          <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-card space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#EBEBEB]">
              <h3 className="font-display font-black text-lg text-[#222222]">Create Product Category</h3>
              <button onClick={() => setModalOpen(false)} className="text-[#6A6A6A] hover:text-[#222222]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#6A6A6A] mb-2 tracking-wider">
                  Category Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Energy Drinks & Refreshments"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full bg-[#F7F7F7] border border-[#EBEBEB] focus:border-[#E23744] rounded-xl px-4 py-2.5 text-xs text-[#222222] outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-[#6A6A6A] mb-2 tracking-wider">
                  Description
                </label>
                <input
                  type="text"
                  placeholder="Brief description of category"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-[#F7F7F7] border border-[#EBEBEB] focus:border-[#E23744] rounded-xl px-4 py-2.5 text-xs text-[#222222] outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-[#6A6A6A] mb-2 tracking-wider">
                  Category Image URL (Optional)
                </label>
                <input
                  type="text"
                  placeholder="/images/minuteman-categories/snacks-munchies.png"
                  value={image}
                  onChange={(e) => setImage(e.target.value)}
                  className="w-full bg-[#F7F7F7] border border-[#EBEBEB] focus:border-[#E23744] rounded-xl px-4 py-2.5 text-xs text-[#222222] outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-[#6A6A6A] mb-2 tracking-wider">
                  Display Order
                </label>
                <input
                  type="number"
                  value={displayOrder}
                  onChange={(e) => setDisplayOrder(e.target.value)}
                  className="w-full bg-[#F7F7F7] border border-[#EBEBEB] focus:border-[#E23744] rounded-xl px-4 py-2.5 text-xs text-[#222222] outline-none"
                />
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
