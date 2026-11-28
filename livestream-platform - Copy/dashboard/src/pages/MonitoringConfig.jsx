import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Sliders, Plus, Trash2, CheckCircle2 } from 'lucide-react';

export function MonitoringConfig() {
  const [configs, setConfigs] = useState([]);
  const [loading, setLoading] = useState(false);

  // Form state
  const [monitoringName, setMonitoringName] = useState('Live Match Score');
  const [targetUrl, setTargetUrl] = useState('http://localhost:4000/cricket-live');
  const [selectors, setSelectors] = useState([
    { fieldName: 'match_name', selector: '#match-title', dataType: 'string', detectionMode: 'childList' },
    { fieldName: 'batting_team', selector: '#batting-team', dataType: 'string', detectionMode: 'childList' },
    { fieldName: 'bowling_team', selector: '#bowling-team', dataType: 'string', detectionMode: 'childList' },
    { fieldName: 'runs', selector: '#score-runs', dataType: 'number', detectionMode: 'characterData' },
    { fieldName: 'wickets', selector: '#score-wickets', dataType: 'number', detectionMode: 'characterData' },
    { fieldName: 'overs', selector: '#score-overs', dataType: 'string', detectionMode: 'characterData' },
    { fieldName: 'run_rate', selector: '#run-rate', dataType: 'float', detectionMode: 'characterData' },
    { fieldName: 'match_status', selector: '#match-status', dataType: 'string', detectionMode: 'childList' }
  ]);

  const loadConfigs = async () => {
    try {
      const res = await api.getConfigurations();
      if (res.data) setConfigs(res.data);
    } catch (err) {
      console.warn('Could not load configs:', err.message);
    }
  };

  useEffect(() => {
    loadConfigs();
  }, []);

  const handleAddField = () => {
    setSelectors([
      ...selectors,
      { fieldName: 'new_field', selector: '.selector-class', dataType: 'string', detectionMode: 'characterData' }
    ]);
  };

  const handleRemoveField = (index) => {
    setSelectors(selectors.filter((_, i) => i !== index));
  };

  const handleFieldChange = (index, key, val) => {
    const updated = [...selectors];
    updated[index][key] = val;
    setSelectors(updated);
  };

  const handleSaveConfig = async () => {
    setLoading(true);
    try {
      await api.createConfiguration({
        monitoringName,
        targetUrl,
        selectors,
        enabled: true,
        configuration: {
          pollIntervalMs: 2000,
          debounceMs: 200,
          domainAllowlist: ['localhost', '127.0.0.1'],
          backendDestination: '/api/events'
        }
      });
      await loadConfigs();
      alert('Configuration saved successfully!');
    } catch (err) {
      alert('Error saving configuration: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto animate-fadeIn">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
          <Sliders className="text-cyan-400" />
          Monitoring Configuration
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Define DOM element mappings, selectors, data types, and update detection modes.
        </p>
      </div>

      {/* Configuration Builder */}
      <div className="bg-[#111827] border border-[#1e293b] rounded-2xl p-6 shadow-xl space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider">
              Monitoring Session Name
            </label>
            <input
              type="text"
              value={monitoringName}
              onChange={(e) => setMonitoringName(e.target.value)}
              className="w-full bg-[#090d16] border border-[#1e293b] rounded-lg px-3.5 py-2 text-xs text-white focus:outline-none focus:border-cyan-500 font-medium"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider">
              Target Page URL
            </label>
            <input
              type="text"
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              className="w-full bg-[#090d16] border border-[#1e293b] rounded-lg px-3.5 py-2 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
            />
          </div>
        </div>

        {/* Selected Fields Table */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">
              Target Element Selector Mappings ({selectors.length})
            </h3>
            <button
              onClick={handleAddField}
              className="flex items-center gap-1.5 px-3 py-1 bg-[#1e293b] hover:bg-[#334155] text-slate-200 rounded-lg text-xs font-semibold"
            >
              <Plus size={13} />
              <span>Add Field</span>
            </button>
          </div>

          <div className="space-y-2">
            {selectors.map((item, idx) => (
              <div
                key={idx}
                className="grid grid-cols-12 gap-3 items-center bg-[#090d16] border border-[#1e293b] p-2.5 rounded-lg text-xs"
              >
                <div className="col-span-3">
                  <input
                    type="text"
                    value={item.fieldName}
                    onChange={(e) => handleFieldChange(idx, 'fieldName', e.target.value)}
                    placeholder="field_name"
                    className="w-full bg-transparent border-0 text-cyan-400 font-mono font-bold focus:outline-none"
                  />
                </div>
                <div className="col-span-4">
                  <input
                    type="text"
                    value={item.selector}
                    onChange={(e) => handleFieldChange(idx, 'selector', e.target.value)}
                    placeholder="#css-selector"
                    className="w-full bg-[#111827] border border-[#1e293b] rounded px-2 py-1 text-slate-200 font-mono focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div className="col-span-2">
                  <select
                    value={item.dataType}
                    onChange={(e) => handleFieldChange(idx, 'dataType', e.target.value)}
                    className="w-full bg-[#111827] border border-[#1e293b] rounded px-2 py-1 text-slate-300 focus:outline-none"
                  >
                    <option value="string">string</option>
                    <option value="number">number</option>
                    <option value="float">float</option>
                  </select>
                </div>
                <div className="col-span-2">
                  <select
                    value={item.detectionMode}
                    onChange={(e) => handleFieldChange(idx, 'detectionMode', e.target.value)}
                    className="w-full bg-[#111827] border border-[#1e293b] rounded px-2 py-1 text-slate-300 focus:outline-none"
                  >
                    <option value="characterData">characterData</option>
                    <option value="childList">childList</option>
                    <option value="attributes">attributes</option>
                  </select>
                </div>
                <div className="col-span-1 text-right">
                  <button
                    onClick={() => handleRemoveField(idx)}
                    className="text-slate-500 hover:text-rose-400 p-1"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            onClick={handleSaveConfig}
            disabled={loading}
            className="px-6 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-cyan-600/20"
          >
            {loading ? 'Saving...' : 'Save Monitoring Configuration'}
          </button>
        </div>
      </div>
    </div>
  );
}
