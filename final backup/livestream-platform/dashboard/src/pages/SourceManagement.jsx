import React, { useState } from 'react';
import { useLiveData } from '../context/LiveDataContext';
import { api } from '../services/api';
import { Modal } from '../components/Modal';
import { Radio, Plus, CheckCircle2, XCircle, Trash2, Globe, ExternalLink } from 'lucide-react';

export function SourceManagement() {
  const { sources, refreshAllData } = useLiveData();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    websiteUrl: '',
    sourceType: 'cricket_feed',
    status: 'active',
    description: ''
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.websiteUrl) return;

    setLoading(true);
    try {
      await api.createSource(formData);
      await refreshAllData();
      setIsModalOpen(false);
      setFormData({
        name: '',
        websiteUrl: '',
        sourceType: 'cricket_feed',
        status: 'active',
        description: ''
      });
    } catch (err) {
      alert('Error creating source: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleSourceStatus = async (source) => {
    const nextStatus = source.status === 'active' ? 'paused' : 'active';
    try {
      await api.updateSource(source._id, { status: nextStatus });
      await refreshAllData();
    } catch (err) {
      alert('Error updating source: ' + err.message);
    }
  };

  const deleteSource = async (id) => {
    if (!confirm('Are you sure you want to remove this source?')) return;
    try {
      await api.deleteSource(id);
      await refreshAllData();
    } catch (err) {
      alert('Error deleting source: ' + err.message);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <Radio className="text-cyan-400" />
            Authorized Source Management
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Manage permitted websites, local testing feeds, and browser data origins.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-cyan-600/20"
        >
          <Plus size={16} />
          <span>Add Authorized Source</span>
        </button>
      </div>

      {/* Sources Table */}
      <div className="bg-[#111827] border border-[#1e293b] rounded-xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0a0f1d] border-b border-[#1e293b] text-slate-400 uppercase font-semibold">
              <tr>
                <th className="py-3 px-4">Source Name</th>
                <th className="py-3 px-4">URL</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Live Status</th>
                <th className="py-3 px-4">Configured Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e293b]/60">
              {sources.map((src) => {
                const isLive = src.liveStatus === 'connected';

                return (
                  <tr key={src._id} className="hover:bg-[#162035]/40 transition-colors">
                    <td className="py-3 px-4 font-bold text-white flex items-center gap-2">
                      <Globe size={14} className="text-cyan-400" />
                      {src.name}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-400">
                      <a
                        href={src.websiteUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="hover:text-cyan-400 flex items-center gap-1"
                      >
                        {src.websiteUrl}
                        <ExternalLink size={11} />
                      </a>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[11px]">
                        {src.sourceType}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        isLive ? 'bg-emerald-500/15 text-emerald-400' : 'bg-slate-800 text-slate-500'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${isLive ? 'bg-emerald-400' : 'bg-slate-500'}`} />
                        {isLive ? 'Connected' : 'Offline'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        onClick={() => toggleSourceStatus(src)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all ${
                          src.status === 'active'
                            ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30'
                            : 'bg-amber-600/20 text-amber-400 border border-amber-500/30'
                        }`}
                      >
                        {src.status.toUpperCase()}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => deleteSource(src._id)}
                        className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
                        title="Delete Source"
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Register Authorized Source">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Source Name</label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g. Local Authorized Cricket Feed"
              className="w-full bg-[#090d16] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Website URL</label>
            <input
              type="url"
              required
              value={formData.websiteUrl}
              onChange={(e) => setFormData({ ...formData, websiteUrl: e.target.value })}
              placeholder="http://localhost:4000/cricket-live"
              className="w-full bg-[#090d16] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Source Type</label>
            <select
              value={formData.sourceType}
              onChange={(e) => setFormData({ ...formData, sourceType: e.target.value })}
              className="w-full bg-[#090d16] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
            >
              <option value="cricket_feed">Cricket Feed</option>
              <option value="dom_monitor">DOM Monitor</option>
              <option value="authorized_api">Authorized API</option>
              <option value="live_stream">Live Stream</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Description / Notes</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Permitted source terms and verification details"
              rows={3}
              className="w-full bg-[#090d16] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 bg-slate-800 text-slate-300 hover:text-white rounded-lg text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-bold"
            >
              {loading ? 'Registering...' : 'Save Source'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
