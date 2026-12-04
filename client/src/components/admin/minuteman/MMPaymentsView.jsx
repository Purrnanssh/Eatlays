import { useState, useEffect } from 'react';
import axios from 'axios';
import { CreditCard, RotateCw, AlertCircle, CheckCircle2, ShieldAlert } from 'lucide-react';
import toast from 'react-hot-toast';

const MMPaymentsView = () => {
  const [data, setData] = useState({ payments: [], overdueOrders: [], metrics: {} });
  const [loading, setLoading] = useState(true);

  const fetchPayments = async () => {
    setLoading(true);
    try {
      const { data: res } = await axios.get('/api/minuteman/admin/payments');
      setData(res || { payments: [], overdueOrders: [], metrics: {} });
    } catch (err) {
      toast.error('Failed to load payment transactions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#EBEBEB]">
        <div>
          <h2 className="font-display font-black text-2xl text-[#222222] flex items-center gap-2">
            <CreditCard className="w-6 h-6 text-[#E23744]" /> Payments & Delinquency Management
          </h2>
          <p className="text-xs text-[#6A6A6A]">
            Audit digital prepaid transactions, track post-delivery receivables, and monitor overdue student accounts
          </p>
        </div>

        <button
          onClick={fetchPayments}
          className="btn-secondary px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2"
        >
          <RotateCw className={`w-4 h-4 text-[#E23744] ${loading ? 'animate-spin' : ''}`} /> Refresh Transactions
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] font-bold uppercase text-[#6A6A6A]">Total Collected Online</span>
          <p className="font-display font-black text-2xl text-[#E23744]">
            ₹{data.metrics?.totalCollected || 0}
          </p>
          <span className="text-[10px] text-[#6A6A6A]">Verified digital payments</span>
        </div>

        <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] font-bold uppercase text-[#E23744]">Overdue Post-Delivery Receivables</span>
          <p className="font-display font-black text-2xl text-[#E23744]">
            ₹{data.metrics?.totalOverdue || 0}
          </p>
          <span className="text-[10px] text-[#E23744]">{data.metrics?.overdueCount || 0} orders pending payment</span>
        </div>

        <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] font-bold uppercase text-[#6A6A6A]">Payment Enforcement Safeguard</span>
          <p className="font-display font-black text-lg text-[#222222]">Active Lockout</p>
          <span className="text-[10px] text-[#E23744]">Defaulters blocked from placing new post-delivery orders</span>
        </div>
      </div>

      {/* Overdue Alerts Section if any */}
      {data.overdueOrders?.length > 0 && (
        <div className="bg-[#FFF1F2] border-2 border-[#FFE1E4] rounded-3xl p-5 space-y-3 shadow-subtle">
          <div className="flex items-center gap-2 text-[#E23744] font-bold text-sm">
            <ShieldAlert className="w-5 h-5" /> Overdue Post-Delivery Orders Requiring Student Settlement
          </div>
          <div className="space-y-2">
            {data.overdueOrders.map((ord) => (
              <div
                key={ord._id}
                className="bg-[#FFFFFF] p-3 rounded-xl border border-[#EBEBEB] flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-2"
              >
                <div>
                  <span className="font-mono font-bold text-[#E23744]">{ord.orderNumber}</span> • Student:{' '}
                  <strong>{ord.studentId?.name}</strong> ({ord.studentId?.email})
                  <p className="text-[10px] text-[#6A6A6A] mt-0.5">
                    Location: {ord.hostelId?.name} • {ord.blockId?.name} (Room {ord.roomNumber})
                  </p>
                </div>
                <div className="text-right">
                  <span className="font-mono font-black text-sm text-[#E23744]">₹{ord.total}</span>
                  <span className="block text-[10px] text-[#6A6A6A]">Status: {ord.orderStatus}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Verified Transactions Table */}
      <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-3xl overflow-hidden shadow-subtle">
        <div className="p-5 border-b border-[#EBEBEB]">
          <h3 className="font-display font-bold text-base text-[#222222]">Verified Transactions Stream</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F7F7F7] border-b border-[#EBEBEB] text-[10px] uppercase font-bold text-[#6A6A6A] tracking-wider">
              <tr>
                <th className="py-3.5 px-6">Txn ID</th>
                <th className="py-3.5 px-6">Order #</th>
                <th className="py-3.5 px-6">Student</th>
                <th className="py-3.5 px-6">Mode</th>
                <th className="py-3.5 px-6 text-center">Gateway Signature</th>
                <th className="py-3.5 px-6 text-right">Amount</th>
                <th className="py-3.5 px-6 text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EBEBEB]">
              {data.payments?.map((txn) => (
                <tr key={txn._id} className="hover:bg-[#F7F7F7] transition">
                  <td className="py-3.5 px-6 font-mono font-bold text-[#E23744]">{txn.transactionId}</td>
                  <td className="py-3.5 px-6 font-mono text-[#222222]">{txn.orderId?.orderNumber}</td>
                  <td className="py-3.5 px-6 text-[#6A6A6A]">{txn.studentId?.name || 'Student'}</td>
                  <td className="py-3.5 px-6 font-medium text-[#222222]">{txn.paymentMode}</td>
                  <td className="py-3.5 px-6 text-center">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#F7F7F7] text-[#E23744] border border-[#FFE1E4]">
                      VERIFIED
                    </span>
                  </td>
                  <td className="py-3.5 px-6 text-right font-mono font-bold text-sm text-[#E23744]">
                    ₹{txn.amount}
                  </td>
                  <td className="py-3.5 px-6 text-right text-[#6A6A6A]">
                    {new Date(txn.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </td>
                </tr>
              ))}
              {(!data.payments || data.payments.length === 0) && (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-[#6A6A6A]">
                    No online transactions recorded yet.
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

export default MMPaymentsView;
