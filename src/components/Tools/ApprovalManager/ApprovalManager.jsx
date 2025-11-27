import React, { useState, useCallback } from 'react';
import {
  isValidAddress,
  formatAddress,
  formatTokenAmount,
  getWalletApprovals,
  getTokenMetadata,
  SUPPORTED_CHAINS
} from '../services/toolsService';

const RiskBadge = ({ risk }) => {
  const getConfig = () => {
    switch (risk) {
      case 'critical':
        return { bg: 'bg-red-500/20', border: 'border-red-500/50', text: 'text-red-400', label: 'Critical Risk' };
      case 'high':
        return { bg: 'bg-orange-500/20', border: 'border-orange-500/50', text: 'text-orange-400', label: 'High Risk' };
      case 'medium':
        return { bg: 'bg-yellow-500/20', border: 'border-yellow-500/50', text: 'text-yellow-400', label: 'Medium Risk' };
      case 'low':
        return { bg: 'bg-green-500/20', border: 'border-green-500/50', text: 'text-green-400', label: 'Low Risk' };
      default:
        return { bg: 'bg-primary/20', border: 'border-primary/50', text: 'text-text-secondary', label: 'Unknown' };
    }
  };

  const config = getConfig();

  return (
    <span className={`px-3 py-1 rounded-full text-xs font-medium ${config.bg} ${config.border} ${config.text} border`}>
      {config.label}
    </span>
  );
};

const ApprovalCard = ({ approval, chain, onSelect, isSelected }) => {
  const isUnlimited = approval.value === 'unlimited' ||
    approval.value_formatted === 'unlimited' ||
    parseFloat(approval.value || 0) > 1e30;

  const getRisk = () => {
    if (isUnlimited) return 'critical';
    if (!approval.spender_verified) return 'high';
    if (parseFloat(approval.value_formatted || 0) > 1000000) return 'medium';
    return 'low';
  };

  const risk = getRisk();

  return (
    <div
      className={`p-4 rounded-xl border transition-all hover:scale-[1.01] cursor-pointer ${
        isSelected
          ? 'border-primary bg-primary/10'
          : risk === 'critical'
            ? 'border-red-500/30 bg-red-500/5'
            : 'border-primary/20 bg-primary/5'
      }`}
      onClick={() => onSelect(approval)}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={isSelected}
            onChange={() => onSelect(approval)}
            className="w-5 h-5 rounded border-primary/30 bg-background text-primary focus:ring-primary/50"
            onClick={(e) => e.stopPropagation()}
          />
          <div>
            <span className="text-text font-medium">{approval.token_symbol || 'Unknown Token'}</span>
            {isUnlimited && <span className="ml-2 text-red-400 text-sm">UNLIMITED</span>}
          </div>
        </div>
        <RiskBadge risk={risk} />
      </div>

      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-text-secondary">Token:</span>
          <span className="font-mono text-text">{formatAddress(approval.token_address)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-text-secondary">Spender:</span>
          <div className="flex items-center gap-2">
            <span className="font-mono text-text">{formatAddress(approval.spender_address)}</span>
            {approval.spender_name && (
              <span className="text-primary text-xs">({approval.spender_name})</span>
            )}
          </div>
        </div>
        <div className="flex justify-between">
          <span className="text-text-secondary">Approved Amount:</span>
          <span className={`font-medium ${isUnlimited ? 'text-red-400' : 'text-text'}`}>
            {isUnlimited ? 'Unlimited' : formatTokenAmount(approval.value, approval.token_decimals || 18, 2)}
          </span>
        </div>
        {approval.block_timestamp && (
          <div className="flex justify-between">
            <span className="text-text-secondary">Approved On:</span>
            <span className="text-text">{new Date(approval.block_timestamp).toLocaleDateString()}</span>
          </div>
        )}
      </div>

      <div className="mt-3 pt-3 border-t border-primary/10 flex justify-between items-center">
        <a
          href={`${SUPPORTED_CHAINS[chain]?.explorer}/address/${approval.spender_address}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary text-sm hover:underline"
          onClick={(e) => e.stopPropagation()}
        >
          View Spender →
        </a>
        <button
          className="px-3 py-1 rounded-lg bg-red-500/20 text-red-400 text-sm font-medium hover:bg-red-500/30 transition-all"
          onClick={(e) => {
            e.stopPropagation();
            // Would trigger revoke transaction
            alert('Connect wallet to revoke this approval');
          }}
        >
          Revoke
        </button>
      </div>
    </div>
  );
};

const StatsCard = ({ icon, label, value, subValue, color = 'text-text' }) => (
  <div className="component-card p-4 rounded-xl">
    <div className="flex items-center gap-3 mb-2">
      <span className="text-2xl">{icon}</span>
      <span className="text-text-secondary text-sm">{label}</span>
    </div>
    <p className={`text-2xl font-bold ${color}`}>{value}</p>
    {subValue && <p className="text-text-secondary text-sm">{subValue}</p>}
  </div>
);

function ApprovalManager() {
  const [walletAddress, setWalletAddress] = useState('');
  const [selectedChain, setSelectedChain] = useState('eth');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [approvals, setApprovals] = useState([]);
  const [selectedApprovals, setSelectedApprovals] = useState(new Set());
  const [filterRisk, setFilterRisk] = useState('all');
  const [sortBy, setSortBy] = useState('risk');

  const handleScan = useCallback(async () => {
    if (!walletAddress) {
      setError('Please enter a wallet address');
      return;
    }

    if (!isValidAddress(walletAddress)) {
      setError('Invalid wallet address format');
      return;
    }

    setLoading(true);
    setError('');
    setApprovals([]);
    setSelectedApprovals(new Set());

    try {
      const data = await getWalletApprovals(walletAddress, selectedChain);

      if (data.error) {
        setError(data.error.message || 'Failed to fetch approvals');
        return;
      }

      // Process and enrich approval data
      const processedApprovals = (Array.isArray(data) ? data : data.result || []).map(approval => ({
        ...approval,
        risk: calculateRisk(approval)
      }));

      setApprovals(processedApprovals);
    } catch (err) {
      setError('Failed to fetch approvals. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [walletAddress, selectedChain]);

  const calculateRisk = (approval) => {
    const isUnlimited = approval.value === 'unlimited' ||
      approval.value_formatted === 'unlimited' ||
      parseFloat(approval.value || 0) > 1e30;

    if (isUnlimited) return 'critical';
    if (!approval.spender_verified) return 'high';
    if (parseFloat(approval.value_formatted || 0) > 1000000) return 'medium';
    return 'low';
  };

  const handleSelectApproval = (approval) => {
    const key = `${approval.token_address}-${approval.spender_address}`;
    setSelectedApprovals(prev => {
      const newSet = new Set(prev);
      if (newSet.has(key)) {
        newSet.delete(key);
      } else {
        newSet.add(key);
      }
      return newSet;
    });
  };

  const handleSelectAll = () => {
    if (selectedApprovals.size === filteredApprovals.length) {
      setSelectedApprovals(new Set());
    } else {
      const allKeys = filteredApprovals.map(a => `${a.token_address}-${a.spender_address}`);
      setSelectedApprovals(new Set(allKeys));
    }
  };

  const handleBatchRevoke = () => {
    alert(`Connect wallet to revoke ${selectedApprovals.size} approvals`);
  };

  // Filter and sort approvals
  const filteredApprovals = approvals
    .filter(a => filterRisk === 'all' || a.risk === filterRisk)
    .sort((a, b) => {
      if (sortBy === 'risk') {
        const riskOrder = { critical: 0, high: 1, medium: 2, low: 3 };
        return riskOrder[a.risk] - riskOrder[b.risk];
      }
      if (sortBy === 'date') {
        return new Date(b.block_timestamp || 0) - new Date(a.block_timestamp || 0);
      }
      return 0;
    });

  // Calculate stats
  const stats = {
    total: approvals.length,
    critical: approvals.filter(a => a.risk === 'critical').length,
    high: approvals.filter(a => a.risk === 'high').length,
    unlimited: approvals.filter(a =>
      a.value === 'unlimited' || parseFloat(a.value || 0) > 1e30
    ).length
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-bold text-text">Token Approval Manager</h2>
        <p className="text-text-secondary">
          Systematic security review. Every approval is a potential vulnerability.
        </p>
      </div>

      {/* Input Section */}
      <div className="component-card p-6 rounded-2xl space-y-4">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Chain Selector */}
          <div className="md:w-48">
            <label className="block text-sm text-text-secondary mb-2">Network</label>
            <select
              value={selectedChain}
              onChange={(e) => setSelectedChain(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-background border border-primary/20 text-text focus:border-primary/50 focus:outline-none transition-all"
            >
              {Object.entries(SUPPORTED_CHAINS).map(([key, chain]) => (
                <option key={key} value={key}>{chain.name}</option>
              ))}
            </select>
          </div>

          {/* Address Input */}
          <div className="flex-1">
            <label className="block text-sm text-text-secondary mb-2">Wallet Address</label>
            <input
              type="text"
              value={walletAddress}
              onChange={(e) => setWalletAddress(e.target.value)}
              placeholder="0x..."
              className="w-full px-4 py-3 rounded-xl bg-background border border-primary/20 text-text placeholder-text-secondary/50 focus:border-primary/50 focus:outline-none transition-all font-mono"
            />
          </div>

          {/* Scan Button */}
          <div className="flex items-end">
            <button
              onClick={handleScan}
              disabled={loading}
              className="w-full md:w-auto px-8 py-3 rounded-xl bg-gradient-to-r from-primary to-secondary text-white font-bold transition-all hover:opacity-90 hover:scale-105 disabled:opacity-50 disabled:hover:scale-100"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Scanning...
                </span>
              ) : (
                '🔐 Scan Approvals'
              )}
            </button>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400">
            {error}
          </div>
        )}
      </div>

      {/* Stats */}
      {approvals.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatsCard
            icon="📋"
            label="Total Approvals"
            value={stats.total}
          />
          <StatsCard
            icon="🚨"
            label="Critical Risk"
            value={stats.critical}
            color={stats.critical > 0 ? 'text-red-400' : 'text-green-400'}
          />
          <StatsCard
            icon="⚠️"
            label="High Risk"
            value={stats.high}
            color={stats.high > 0 ? 'text-orange-400' : 'text-green-400'}
          />
          <StatsCard
            icon="♾️"
            label="Unlimited"
            value={stats.unlimited}
            color={stats.unlimited > 0 ? 'text-red-400' : 'text-green-400'}
          />
        </div>
      )}

      {/* Filters and Actions */}
      {approvals.length > 0 && (
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setFilterRisk('all')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                filterRisk === 'all' ? 'bg-primary text-white' : 'bg-primary/10 text-text hover:bg-primary/20'
              }`}
            >
              All ({approvals.length})
            </button>
            <button
              onClick={() => setFilterRisk('critical')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                filterRisk === 'critical' ? 'bg-red-500 text-white' : 'bg-red-500/10 text-red-400 hover:bg-red-500/20'
              }`}
            >
              Critical ({stats.critical})
            </button>
            <button
              onClick={() => setFilterRisk('high')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                filterRisk === 'high' ? 'bg-orange-500 text-white' : 'bg-orange-500/10 text-orange-400 hover:bg-orange-500/20'
              }`}
            >
              High ({stats.high})
            </button>
            <button
              onClick={() => setFilterRisk('medium')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                filterRisk === 'medium' ? 'bg-yellow-500 text-white' : 'bg-yellow-500/10 text-yellow-400 hover:bg-yellow-500/20'
              }`}
            >
              Medium
            </button>
            <button
              onClick={() => setFilterRisk('low')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                filterRisk === 'low' ? 'bg-green-500 text-white' : 'bg-green-500/10 text-green-400 hover:bg-green-500/20'
              }`}
            >
              Low
            </button>
          </div>

          <div className="flex items-center gap-3">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-2 rounded-lg bg-background border border-primary/20 text-text text-sm"
            >
              <option value="risk">Sort by Risk</option>
              <option value="date">Sort by Date</option>
            </select>

            {selectedApprovals.size > 0 && (
              <button
                onClick={handleBatchRevoke}
                className="px-4 py-2 rounded-lg bg-red-500 text-white text-sm font-medium hover:bg-red-600 transition-all"
              >
                Revoke Selected ({selectedApprovals.size})
              </button>
            )}

            <button
              onClick={handleSelectAll}
              className="px-4 py-2 rounded-lg bg-primary/10 text-text text-sm font-medium hover:bg-primary/20 transition-all"
            >
              {selectedApprovals.size === filteredApprovals.length ? 'Deselect All' : 'Select All'}
            </button>
          </div>
        </div>
      )}

      {/* Approvals Grid */}
      {filteredApprovals.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredApprovals.map((approval, index) => (
            <ApprovalCard
              key={`${approval.token_address}-${approval.spender_address}-${index}`}
              approval={approval}
              chain={selectedChain}
              onSelect={handleSelectApproval}
              isSelected={selectedApprovals.has(`${approval.token_address}-${approval.spender_address}`)}
            />
          ))}
        </div>
      )}

      {/* Empty State */}
      {approvals.length === 0 && !loading && walletAddress && (
        <div className="component-card p-8 rounded-2xl text-center">
          <span className="text-6xl block mb-4">🎉</span>
          <h3 className="text-xl font-semibold text-text mb-2">No Approvals Found</h3>
          <p className="text-text-secondary">
            This wallet has no active token approvals on {SUPPORTED_CHAINS[selectedChain]?.name}.
          </p>
        </div>
      )}

      {/* Initial State */}
      {!walletAddress && !loading && (
        <div className="component-card p-8 rounded-2xl">
          <h3 className="text-xl font-semibold text-text mb-4">🧠 Why Check Approvals?</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-text-secondary">
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <span className="text-red-400 text-xl">🚨</span>
                <div>
                  <p className="text-text font-medium">Unlimited Approvals</p>
                  <p className="text-sm">Contracts with unlimited approval can drain your entire token balance</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-orange-400 text-xl">⚠️</span>
                <div>
                  <p className="text-text font-medium">Forgotten Approvals</p>
                  <p className="text-sm">Old DeFi approvals stay active even if you stop using the protocol</p>
                </div>
              </div>
            </div>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <span className="text-yellow-400 text-xl">🎯</span>
                <div>
                  <p className="text-text font-medium">Compromised Contracts</p>
                  <p className="text-sm">If a contract you approved gets exploited, your tokens are at risk</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-green-400 text-xl">✅</span>
                <div>
                  <p className="text-text font-medium">Regular Audits</p>
                  <p className="text-sm">Systematic review of approvals is essential security hygiene</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ApprovalManager;
