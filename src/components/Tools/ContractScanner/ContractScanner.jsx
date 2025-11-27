import React, { useState, useCallback } from 'react';
import {
  isValidAddress,
  formatAddress,
  analyzeContractSafety,
  getTokenMetadata,
  getTopHolders,
  calculateSafetyScore,
  checkKnownContract,
  SUPPORTED_CHAINS
} from '../services/toolsService';

const SafetyGauge = ({ score, grade }) => {
  const getColor = () => {
    if (score >= 80) return 'text-green-400';
    if (score >= 60) return 'text-yellow-400';
    if (score >= 40) return 'text-orange-400';
    return 'text-red-400';
  };

  const getGradient = () => {
    if (score >= 80) return 'from-green-500 to-green-400';
    if (score >= 60) return 'from-yellow-500 to-yellow-400';
    if (score >= 40) return 'from-orange-500 to-orange-400';
    return 'from-red-500 to-red-400';
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative w-40 h-40">
        {/* Background circle */}
        <svg className="w-full h-full transform -rotate-90">
          <circle
            cx="80"
            cy="80"
            r="70"
            fill="none"
            stroke="currentColor"
            strokeWidth="12"
            className="text-primary/10"
          />
          <circle
            cx="80"
            cy="80"
            r="70"
            fill="none"
            stroke="url(#scoreGradient)"
            strokeWidth="12"
            strokeDasharray={`${(score / 100) * 440} 440`}
            strokeLinecap="round"
            className="transition-all duration-1000"
          />
          <defs>
            <linearGradient id="scoreGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" className={`${getGradient().split(' ')[0].replace('from-', 'stop-')}`} />
              <stop offset="100%" className={`${getGradient().split(' ')[1].replace('to-', 'stop-')}`} />
            </linearGradient>
          </defs>
        </svg>
        {/* Score text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-4xl font-bold ${getColor()}`}>{score}</span>
          <span className="text-text-secondary text-sm">/ 100</span>
        </div>
      </div>
      <div className={`text-2xl font-bold ${getColor()}`}>
        Grade: {grade}
      </div>
    </div>
  );
};

const IssueCard = ({ issue }) => {
  const getSeverityColor = () => {
    switch (issue.severity) {
      case 'high': return 'border-red-500/50 bg-red-500/10';
      case 'medium': return 'border-yellow-500/50 bg-yellow-500/10';
      case 'low': return 'border-blue-500/50 bg-blue-500/10';
      default: return 'border-primary/20 bg-primary/5';
    }
  };

  const getSeverityIcon = () => {
    switch (issue.severity) {
      case 'high': return '🚨';
      case 'medium': return '⚠️';
      case 'low': return 'ℹ️';
      default: return '📋';
    }
  };

  return (
    <div className={`p-4 rounded-xl border ${getSeverityColor()} transition-all hover:scale-[1.02]`}>
      <div className="flex items-start gap-3">
        <span className="text-xl">{getSeverityIcon()}</span>
        <div>
          <span className="text-xs uppercase font-bold text-text-secondary">
            {issue.severity} risk
          </span>
          <p className="text-text mt-1">{issue.message}</p>
        </div>
      </div>
    </div>
  );
};

const HolderDistribution = ({ holders }) => {
  if (!holders || holders.length === 0) return null;

  const topHolders = holders.slice(0, 10);
  const maxPercentage = Math.max(...topHolders.map(h => parseFloat(h.percentage_relative_to_total_supply || 0)));

  return (
    <div className="space-y-3">
      <h4 className="text-lg font-semibold text-text">Top Holders Distribution</h4>
      {topHolders.map((holder, index) => {
        const percentage = parseFloat(holder.percentage_relative_to_total_supply || 0);
        const width = (percentage / maxPercentage) * 100;

        return (
          <div key={holder.owner_address} className="space-y-1">
            <div className="flex justify-between text-sm">
              <span className="text-text-secondary">
                #{index + 1} {formatAddress(holder.owner_address)}
              </span>
              <span className="text-text font-medium">{percentage.toFixed(2)}%</span>
            </div>
            <div className="h-2 bg-primary/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-primary to-secondary rounded-full transition-all duration-500"
                style={{ width: `${width}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

function ContractScanner() {
  const [contractAddress, setContractAddress] = useState('');
  const [selectedChain, setSelectedChain] = useState('eth');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [analysis, setAnalysis] = useState(null);
  const [tokenInfo, setTokenInfo] = useState(null);
  const [holders, setHolders] = useState([]);
  const [safetyResult, setSafetyResult] = useState(null);

  const handleAnalyze = useCallback(async () => {
    if (!contractAddress) {
      setError('Please enter a contract address');
      return;
    }

    if (!isValidAddress(contractAddress)) {
      setError('Invalid contract address format');
      return;
    }

    setLoading(true);
    setError('');
    setAnalysis(null);
    setTokenInfo(null);
    setHolders([]);
    setSafetyResult(null);

    try {
      // Check if it's a known contract
      const knownContract = checkKnownContract(contractAddress);
      if (knownContract) {
        setTokenInfo({ name: knownContract.name, isKnown: true, safe: knownContract.safe });
      }

      // Fetch all data in parallel
      const [safetyData, metadata, holderData] = await Promise.all([
        analyzeContractSafety(contractAddress, selectedChain),
        getTokenMetadata(contractAddress, selectedChain),
        getTopHolders(contractAddress, selectedChain)
      ]);

      if (safetyData.error) {
        // If safety API fails, create mock analysis from available data
        const mockAnalysis = {
          isVerified: metadata?.verified || false,
          isProxy: false,
          hasOwnership: true,
          ownershipRenounced: false,
          hasMintFunction: false,
          hasBlacklist: false,
          hasPause: false,
          hasModifiableTax: false,
          liquidityInfo: { isLocked: false }
        };
        setAnalysis(mockAnalysis);
        setSafetyResult(calculateSafetyScore(mockAnalysis));
      } else {
        setAnalysis(safetyData);
        setSafetyResult(calculateSafetyScore(safetyData));
      }

      if (metadata && !metadata.error) {
        setTokenInfo(prev => ({ ...prev, ...metadata }));
      }

      if (holderData && !holderData.error && Array.isArray(holderData)) {
        setHolders(holderData);
      }
    } catch (err) {
      setError('Failed to analyze contract. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [contractAddress, selectedChain]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-bold text-text">Contract Safety Scanner</h2>
        <p className="text-text-secondary">
          Deep-dive analysis for the pattern-obsessed mind. Every detail matters.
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
            <label className="block text-sm text-text-secondary mb-2">Contract Address</label>
            <input
              type="text"
              value={contractAddress}
              onChange={(e) => setContractAddress(e.target.value)}
              placeholder="0x..."
              className="w-full px-4 py-3 rounded-xl bg-background border border-primary/20 text-text placeholder-text-secondary/50 focus:border-primary/50 focus:outline-none transition-all font-mono"
            />
          </div>

          {/* Scan Button */}
          <div className="flex items-end">
            <button
              onClick={handleAnalyze}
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
                '🔍 Scan Contract'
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

      {/* Results Section */}
      {safetyResult && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Safety Score */}
          <div className="component-card p-6 rounded-2xl flex flex-col items-center justify-center">
            <h3 className="text-xl font-semibold text-text mb-4">Safety Score</h3>
            <SafetyGauge score={safetyResult.score} grade={safetyResult.grade} />
          </div>

          {/* Token Info */}
          <div className="component-card p-6 rounded-2xl lg:col-span-2">
            <h3 className="text-xl font-semibold text-text mb-4">Token Information</h3>
            {tokenInfo && (
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 rounded-lg bg-primary/5">
                  <span className="text-text-secondary text-sm">Name</span>
                  <p className="text-text font-medium">{tokenInfo.name || 'Unknown'}</p>
                </div>
                <div className="p-3 rounded-lg bg-primary/5">
                  <span className="text-text-secondary text-sm">Symbol</span>
                  <p className="text-text font-medium">{tokenInfo.symbol || 'N/A'}</p>
                </div>
                <div className="p-3 rounded-lg bg-primary/5">
                  <span className="text-text-secondary text-sm">Decimals</span>
                  <p className="text-text font-medium">{tokenInfo.decimals || '18'}</p>
                </div>
                <div className="p-3 rounded-lg bg-primary/5">
                  <span className="text-text-secondary text-sm">Total Supply</span>
                  <p className="text-text font-medium">
                    {tokenInfo.total_supply
                      ? (parseFloat(tokenInfo.total_supply) / Math.pow(10, tokenInfo.decimals || 18)).toLocaleString()
                      : 'N/A'
                    }
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-primary/5 col-span-2">
                  <span className="text-text-secondary text-sm">Contract</span>
                  <p className="text-text font-mono text-sm break-all">{contractAddress}</p>
                </div>
              </div>
            )}
          </div>

          {/* Issues */}
          <div className="component-card p-6 rounded-2xl lg:col-span-2">
            <h3 className="text-xl font-semibold text-text mb-4">
              Security Analysis
              <span className="text-sm text-text-secondary font-normal ml-2">
                ({safetyResult.issues.length} issues found)
              </span>
            </h3>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {safetyResult.issues.length > 0 ? (
                safetyResult.issues.map((issue, index) => (
                  <IssueCard key={index} issue={issue} />
                ))
              ) : (
                <div className="p-4 rounded-xl bg-green-500/10 border border-green-500/30 text-green-400 text-center">
                  ✅ No security issues detected!
                </div>
              )}
            </div>
          </div>

          {/* Holder Distribution */}
          <div className="component-card p-6 rounded-2xl">
            <HolderDistribution holders={holders} />
            {(!holders || holders.length === 0) && (
              <div className="text-center text-text-secondary py-8">
                <span className="text-4xl block mb-2">📊</span>
                No holder data available
              </div>
            )}
          </div>
        </div>
      )}

      {/* Quick Tips */}
      {!safetyResult && !loading && (
        <div className="component-card p-6 rounded-2xl">
          <h3 className="text-xl font-semibold text-text mb-4">🧠 Pattern Recognition Tips</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-text-secondary">
            <div className="flex items-start gap-3">
              <span className="text-green-400">✓</span>
              <span>Verified source code = transparency (check the patterns!)</span>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-green-400">✓</span>
              <span>Locked liquidity = harder to rug (time-based locks matter)</span>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-yellow-400">⚠</span>
              <span>Mint functions can inflate supply (watch for hidden ones)</span>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-yellow-400">⚠</span>
              <span>Ownership = control (renounced is often safer)</span>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-red-400">✗</span>
              <span>High holder concentration = whale manipulation risk</span>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-red-400">✗</span>
              <span>Modifiable taxes can be set to 100% (ultimate rug)</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ContractScanner;
