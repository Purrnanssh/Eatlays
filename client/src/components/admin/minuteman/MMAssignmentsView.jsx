import { useState, useEffect } from 'react';
import axios from 'axios';
import { Radio, RotateCw, Clock, CheckCircle2, AlertTriangle, UserCheck } from 'lucide-react';
import toast from 'react-hot-toast';

const MMAssignmentsView = () => {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchAssignments = async () => {
    setLoading(true);
    try {
      const { data } = await axios.get('/api/minuteman/admin/assignments');
      setAssignments(data || []);
    } catch (err) {
      toast.error('Failed to load delivery assignment records');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssignments();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#263323]">
        <div>
          <h2 className="font-display font-black text-2xl text-[#F5F7F2] flex items-center gap-2">
            <Radio className="w-6 h-6 text-[#8FFF00]" /> Smart Allocation Engine Waves & Fallbacks
          </h2>
          <p className="text-xs text-[#B1B9AF]">
            Real-time audit log of block-priority allocation pings, hostel fallbacks, rejections, and window expirations
          </p>
        </div>

        <button
          onClick={fetchAssignments}
          className="btn-secondary px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2"
        >
          <RotateCw className={`w-4 h-4 text-[#8FFF00] ${loading ? 'animate-spin' : ''}`} /> Refresh Wave Stream
        </button>
      </div>

      <div className="bg-[#101710] border border-[#263323] rounded-3xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#151F15] border-b border-[#263323] text-[10px] uppercase font-bold text-[#929B90] tracking-wider">
              <tr>
                <th className="py-3.5 px-6">Order #</th>
                <th className="py-3.5 px-6">Allocation Wave</th>
                <th className="py-3.5 px-6 text-center">Pings Sent</th>
                <th className="py-3.5 px-6 text-center">Wave Status</th>
                <th className="py-3.5 px-6">Accepted By</th>
                <th className="py-3.5 px-6 text-center">Rejections</th>
                <th className="py-3.5 px-6 text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#263323]">
              {assignments.map((asg) => (
                <tr key={asg._id} className="hover:bg-[#151F15]/50 transition">
                  <td className="py-3.5 px-6 font-mono font-bold text-[#8FFF00]">
                    {asg.orderId?.orderNumber || 'MM-Order'}
                  </td>
                  <td className="py-3.5 px-6">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                        asg.attemptWave === 'PRIMARY_BLOCK'
                          ? 'bg-[#151F15] text-[#8FFF00] border border-[#8FFF00]/40'
                          : asg.attemptWave === 'HOSTEL_FALLBACK'
                          ? 'bg-[#151F15] text-[#FFB547] border border-[#FFB547]/40'
                          : 'bg-[#151F15] text-[#67A6C8] border border-[#67A6C8]/40'
                      }`}
                    >
                      {asg.attemptWave}
                    </span>
                  </td>
                  <td className="py-3.5 px-6 text-center font-mono font-bold text-[#F5F7F2]">
                    {asg.targetedPartnerIds?.length || 0} partners
                  </td>
                  <td className="py-3.5 px-6 text-center">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        asg.status === 'ACCEPTED' || asg.status === 'MANUALLY_ASSIGNED'
                          ? 'text-[#8FFF00] bg-[#151F15] border border-[#8FFF00]/30'
                          : asg.status === 'TIMED_OUT' || asg.status === 'REJECTED_ALL'
                          ? 'text-[#FF5555] bg-[#151F15] border border-[#FF5555]/30'
                          : 'text-[#FFB547] bg-[#151F15] border border-[#FFB547]/30'
                      }`}
                    >
                      {asg.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-6">
                    {asg.acceptedByPartnerId ? (
                      <span className="font-bold text-[#F5F7F2]">
                        {asg.acceptedByPartnerId.userId?.name || asg.acceptedByPartnerId.studentId}
                      </span>
                    ) : (
                      <span className="text-[#929B90]">—</span>
                    )}
                  </td>
                  <td className="py-3.5 px-6 text-center font-mono text-[#FF5555]">
                    {asg.rejectedByPartnerIds?.length || 0}
                  </td>
                  <td className="py-3.5 px-6 text-right text-[#929B90]">
                    {new Date(asg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </td>
                </tr>
              ))}
              {assignments.length === 0 && (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-[#929B90]">
                    No assignment attempts recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default MMAssignmentsView;
