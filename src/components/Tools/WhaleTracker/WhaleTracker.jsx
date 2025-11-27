import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  isValidAddress,
  formatAddress,
  formatNumber,
  formatTokenAmount,
  getTopHolders,
  getTokenTransfers,
  getTokenMetadata,
  getTokenPrice,
  SUPPORTED_CHAINS
} from '../services/toolsService';

const TransactionRow = ({ tx, tokenInfo }) => {
  const isLargeTransaction = parseFloat(tx.value_decimal || 0) > 10000;
  const decimals = tokenInfo?.decimals || 18;
  const value = formatTokenAmount(tx.value, decimals, 2);

  return (
    <tr className={`border-b border-primary/10 hover:bg-primary/5 transition-all ${isLargeTransaction ? 'bg-yellow-500/5' : ''}`}>
      <td className="py-3 px-4">
        <div className="flex items-center gap-2">
          {isLargeTransaction && <span className="text-lg">🐋</span>}
          <span className="font-mono text-sm text-text">{formatAddress(tx.from_address)}</span>
        </div>
      </td>
      <td className="py-3 px-4 text-center text-text-secondary">→</td>
      <td className="py-3 px-4">
        <span className="font-mono text-sm text-text">{formatAddress(tx.to_address)}</span>
      </td>
      <td className="py-3 px-4 text-right">
        <span className={`font-medium ${isLargeTransaction ? 'text-yellow-400' : 'text-text'}`}>
          {value}
        </span>
        <span className="text-text-secondary text-sm ml-1">{tokenInfo?.symbol || ''}</span>
      </td>
      <td className="py-3 px-4 text-right text-text-secondary text-sm">
        {tx.block_timestamp ? new Date(tx.block_timestamp).toLocaleString() : 'N/A'}
      </td>
      <td className="py-3 px-4 text-center">
        <a
          href={`${SUPPORTED_CHAINS[tx.chain || 'eth']?.explorer}/tx/${tx.transaction_hash}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary hover:text-primary/80 transition-colors"
        >
          🔗
        </a>
      </td>
    </tr>
  );
};

const HolderCard = ({ holder, index, tokenInfo, totalSupply }) => {
  const percentage = holder.percentage_relative_to_total_supply
    ? parseFloat(holder.percentage_relative_to_total_supply)
    : (parseFloat(holder.balance) / parseFloat(totalSupply)) * 100;

  const isWhale = percentage > 5;

  return (
    <div className={`p-4 rounded-xl border transition-all hover:scale-[1.02] ${
      isWhale ? 'border-yellow-500/30 bg-yellow-500/5' : 'border-primary/20 bg-primary/5'
    }`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
            index < 3 ? 'bg-gradient-to-r from-yellow-500 to-orange-500 text-white' : 'bg-primary/20 text-text'
          }`}>
            {index + 1}
          </span>
          {isWhale && <span className="text-xl">🐋</span>}
        </div>
        <span className={`text-lg font-bold ${isWhale ? 'text-yellow-400' : 'text-text'}`}>
          {percentage.toFixed(2)}%
        </span>
      </div>
      <div className="font-mono text-sm text-text-secondary break-all">
        {holder.owner_address}
      </div>
      <div className="mt-2 text-sm text-text">
        {formatTokenAmount(holder.balance, tokenInfo?.decimals || 18, 2)} {tokenInfo?.symbol || 'tokens'}
      </div>
      {holder.is_contract && (
        <span className="inline-block mt-2 px-2 py-1 rounded-full text-xs bg-blue-500/20 text-blue-400">
          Contract
        </span>
      )}
    </div>
  );
};

const WhaleActivityFeed = ({ transfers, tokenInfo }) => {
  const whaleTransfers = transfers.filter(tx => {
    const value = parseFloat(tx.value_decimal || 0);
    return value > 10000;
  }).slice(0, 5);

  if (whaleTransfers.length === 0) {
    return (
      <div className="text-center py-8 text-text-secondary">
        <span className="text-4xl block mb-2">🐋</span>
        No whale activity detected recently
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {whaleTransfers.map((tx, index) => (
        <div
          key={tx.transaction_hash || index}
          className="p-3 rounded-xl bg-gradient-to-r from-yellow-500/10 to-orange-500/10 border border-yellow-500/20"
        >
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xl">🐋</span>
            <span className="text-yellow-400 font-medium">
              {formatTokenAmount(tx.value, tokenInfo?.decimals || 18, 2)} {tokenInfo?.symbol}
            </span>
          </div>
          <div className="text-sm text-text-secondary">
            {formatAddress(tx.from_address)} → {formatAddress(tx.to_address)}
          </div>
          <div className="text-xs text-text-secondary/70 mt-1">
            {tx.block_timestamp ? new Date(tx.block_timestamp).toLocaleString() : ''}
          </div>
        </div>
      ))}
    </div>
  );
};

function WhaleTracker() {
  const [tokenAddress, setTokenAddress] = useState('');
  const [selectedChain, setSelectedChain] = useState('eth');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [tokenInfo, setTokenInfo] = useState(null);
  const [holders, setHolders] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [priceInfo, setPriceInfo] = useState(null);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const refreshInterval = useRef(null);

  const fetchData = useCallback(async () => {
    if (!tokenAddress || !isValidAddress(tokenAddress)) return;

    setLoading(true);
    setError('');

    try {
      const [metadata, holderData, transferData, price] = await Promise.all([
        getTokenMetadata(tokenAddress, selectedChain),
        getTopHolders(tokenAddress, selectedChain),
        getTokenTransfers(tokenAddress, selectedChain),
        getTokenPrice(tokenAddress, selectedChain)
      ]);

      if (metadata && !metadata.error) {
        setTokenInfo(metadata);
      }

      if (holderData && !holderData.error && Array.isArray(holderData)) {
        setHolders(holderData);
      }

      if (transferData && !transferData.error && Array.isArray(transferData)) {
        setTransfers(transferData);
      }

      if (price && !price.error) {
        setPriceInfo(price);
      }
    } catch (err) {
      setError('Failed to fetch whale data. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [tokenAddress, selectedChain]);

  const handleTrack = useCallback(async () => {
    if (!tokenAddress) {
      setError('Please enter a token address');
      return;
    }

    if (!isValidAddress(tokenAddress)) {
      setError('Invalid token address format');
      return;
    }

    await fetchData();
  }, [tokenAddress, fetchData]);

  // Auto-refresh effect
  useEffect(() => {
    if (autoRefresh && tokenAddress && isValidAddress(tokenAddress)) {
      refreshInterval.current = setInterval(fetchData, 30000); // Refresh every 30 seconds
    }

    return () => {
      if (refreshInterval.current) {
        clearInterval(refreshInterval.current);
      }
    };
  }, [autoRefresh, tokenAddress, fetchData]);

  const concentrationScore = holders.length > 0
    ? holders.slice(0, 10).reduce((sum, h) => sum + parseFloat(h.percentage_relative_to_total_supply || 0), 0)
    : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-bold text-text">🐋 Whale Tracker</h2>
        <p className="text-text-secondary">
          Track the big players. Your hyperfocus on patterns will love this.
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
            <label className="block text-sm text-text-secondary mb-2">Token Address</label>
            <input
              type="text"
              value={tokenAddress}
              onChange={(e) => setTokenAddress(e.target.value)}
              placeholder="0x..."
              className="w-full px-4 py-3 rounded-xl bg-background border border-primary/20 text-text placeholder-text-secondary/50 focus:border-primary/50 focus:outline-none transition-all font-mono"
            />
          </div>

          {/* Track Button */}
          <div className="flex items-end gap-2">
            <button
              onClick={handleTrack}
              disabled={loading}
              className="w-full md:w-auto px-8 py-3 rounded-xl bg-gradient-to-r from-primary to-secondary text-white font-bold transition-all hover:opacity-90 hover:scale-105 disabled:opacity-50 disabled:hover:scale-100"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Tracking...
                </span>
              ) : (
                '🐋 Track Whales'
              )}
            </button>
          </div>
        </div>

        {/* Auto Refresh Toggle */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`relative w-12 h-6 rounded-full transition-all ${
              autoRefresh ? 'bg-green-500' : 'bg-primary/20'
            }`}
          >
            <span className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${
              autoRefresh ? 'left-7' : 'left-1'
            }`} />
          </button>
          <span className="text-text-secondary text-sm">
            Auto-refresh every 30s {autoRefresh && '(Active)'}
          </span>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400">
            {error}
          </div>
        )}
      </div>

      {/* Results Section */}
      {tokenInfo && (
        <>
          {/* Token Overview */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="component-card p-4 rounded-xl">
              <span className="text-text-secondary text-sm">Token</span>
              <p className="text-xl font-bold text-text">{tokenInfo.name}</p>
              <p className="text-text-secondary">{tokenInfo.symbol}</p>
            </div>
            <div className="component-card p-4 rounded-xl">
              <span className="text-text-secondary text-sm">Price</span>
              <p className="text-xl font-bold text-text">
                ${priceInfo?.usdPrice?.toFixed(6) || 'N/A'}
              </p>
              {priceInfo?.usdPricePercentChange24h && (
                <p className={priceInfo.usdPricePercentChange24h >= 0 ? 'text-green-400' : 'text-red-400'}>
                  {priceInfo.usdPricePercentChange24h >= 0 ? '+' : ''}
                  {priceInfo.usdPricePercentChange24h.toFixed(2)}%
                </p>
              )}
            </div>
            <div className="component-card p-4 rounded-xl">
              <span className="text-text-secondary text-sm">Top 10 Concentration</span>
              <p className={`text-xl font-bold ${concentrationScore > 50 ? 'text-red-400' : concentrationScore > 30 ? 'text-yellow-400' : 'text-green-400'}`}>
                {concentrationScore.toFixed(2)}%
              </p>
              <p className="text-text-secondary text-sm">
                {concentrationScore > 50 ? 'High Risk' : concentrationScore > 30 ? 'Medium Risk' : 'Distributed'}
              </p>
            </div>
            <div className="component-card p-4 rounded-xl">
              <span className="text-text-secondary text-sm">Total Holders</span>
              <p className="text-xl font-bold text-text">{holders.length}+</p>
              <p className="text-text-secondary text-sm">tracked addresses</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Top Holders */}
            <div className="component-card p-6 rounded-2xl lg:col-span-2">
              <h3 className="text-xl font-semibold text-text mb-4">Top Holders</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[500px] overflow-y-auto">
                {holders.slice(0, 20).map((holder, index) => (
                  <HolderCard
                    key={holder.owner_address}
                    holder={holder}
                    index={index}
                    tokenInfo={tokenInfo}
                    totalSupply={tokenInfo?.total_supply}
                  />
                ))}
              </div>
            </div>

            {/* Whale Activity Feed */}
            <div className="component-card p-6 rounded-2xl">
              <h3 className="text-xl font-semibold text-text mb-4">Whale Activity</h3>
              <WhaleActivityFeed transfers={transfers} tokenInfo={tokenInfo} />
            </div>
          </div>

          {/* Recent Transfers Table */}
          <div className="component-card p-6 rounded-2xl">
            <h3 className="text-xl font-semibold text-text mb-4">Recent Transfers</h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-primary/20">
                    <th className="py-3 px-4 text-left text-text-secondary text-sm">From</th>
                    <th className="py-3 px-4 text-center text-text-secondary text-sm"></th>
                    <th className="py-3 px-4 text-left text-text-secondary text-sm">To</th>
                    <th className="py-3 px-4 text-right text-text-secondary text-sm">Amount</th>
                    <th className="py-3 px-4 text-right text-text-secondary text-sm">Time</th>
                    <th className="py-3 px-4 text-center text-text-secondary text-sm">Tx</th>
                  </tr>
                </thead>
                <tbody>
                  {transfers.slice(0, 20).map((tx, index) => (
                    <TransactionRow key={tx.transaction_hash || index} tx={tx} tokenInfo={tokenInfo} />
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Empty State */}
      {!tokenInfo && !loading && (
        <div className="component-card p-8 rounded-2xl text-center">
          <span className="text-6xl block mb-4">🐋</span>
          <h3 className="text-xl font-semibold text-text mb-2">Track the Whales</h3>
          <p className="text-text-secondary max-w-md mx-auto">
            Enter a token contract address to see who the biggest holders are,
            watch their movements in real-time, and detect when whales are accumulating or dumping.
          </p>
        </div>
      )}
    </div>
  );
}

export default WhaleTracker;
