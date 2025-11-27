import React, { useState, useCallback, useMemo } from 'react';
import {
  isValidAddress,
  formatAddress,
  formatNumber,
  formatTokenAmount,
  getWalletPortfolio,
  getMultipleTokenPrices,
  SUPPORTED_CHAINS
} from '../services/toolsService';

const TokenRow = ({ token, totalValue, onTokenClick }) => {
  const percentage = totalValue > 0 ? (token.usdValue / totalValue) * 100 : 0;
  const isSignificant = percentage > 5;

  return (
    <tr
      className="border-b border-primary/10 hover:bg-primary/5 transition-all cursor-pointer"
      onClick={() => onTokenClick(token)}
    >
      <td className="py-4 px-4">
        <div className="flex items-center gap-3">
          {token.logo ? (
            <img src={token.logo} alt={token.symbol} className="w-8 h-8 rounded-full" />
          ) : (
            <div className="w-8 h-8 rounded-full bg-gradient-to-r from-primary to-secondary flex items-center justify-center text-white font-bold text-xs">
              {token.symbol?.charAt(0) || '?'}
            </div>
          )}
          <div>
            <p className="text-text font-medium">{token.symbol || 'Unknown'}</p>
            <p className="text-text-secondary text-sm">{token.name || formatAddress(token.token_address)}</p>
          </div>
        </div>
      </td>
      <td className="py-4 px-4 text-right">
        <p className="text-text font-medium">
          {formatTokenAmount(token.balance, token.decimals || 18, 4)}
        </p>
      </td>
      <td className="py-4 px-4 text-right">
        <p className="text-text">
          ${token.usdPrice?.toFixed(6) || '0.00'}
        </p>
      </td>
      <td className="py-4 px-4 text-right">
        <p className={`font-medium ${isSignificant ? 'text-primary' : 'text-text'}`}>
          ${formatNumber(token.usdValue, 2)}
        </p>
      </td>
      <td className="py-4 px-4">
        <div className="flex items-center gap-2">
          <div className="flex-1 h-2 bg-primary/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-primary to-secondary rounded-full transition-all duration-500"
              style={{ width: `${Math.min(percentage, 100)}%` }}
            />
          </div>
          <span className="text-text-secondary text-sm w-12 text-right">
            {percentage.toFixed(1)}%
          </span>
        </div>
      </td>
    </tr>
  );
};

const AllocationChart = ({ tokens, totalValue }) => {
  const topTokens = tokens
    .filter(t => t.usdValue > 0)
    .sort((a, b) => b.usdValue - a.usdValue)
    .slice(0, 8);

  const othersValue = tokens
    .filter(t => !topTokens.includes(t))
    .reduce((sum, t) => sum + (t.usdValue || 0), 0);

  const chartData = [...topTokens];
  if (othersValue > 0) {
    chartData.push({ symbol: 'Others', usdValue: othersValue });
  }

  const colors = [
    '#8b5cf6', '#ec4899', '#06b6d4', '#22c55e',
    '#f59e0b', '#ef4444', '#6366f1', '#14b8a6', '#9ca3af'
  ];

  let currentAngle = 0;

  return (
    <div className="flex flex-col items-center gap-6">
      <svg viewBox="0 0 200 200" className="w-48 h-48">
        {chartData.map((token, index) => {
          const percentage = totalValue > 0 ? (token.usdValue / totalValue) * 100 : 0;
          const angle = (percentage / 100) * 360;
          const startAngle = currentAngle;
          const endAngle = currentAngle + angle;
          currentAngle = endAngle;

          // Calculate arc path
          const startRad = (startAngle - 90) * (Math.PI / 180);
          const endRad = (endAngle - 90) * (Math.PI / 180);
          const x1 = 100 + 80 * Math.cos(startRad);
          const y1 = 100 + 80 * Math.sin(startRad);
          const x2 = 100 + 80 * Math.cos(endRad);
          const y2 = 100 + 80 * Math.sin(endRad);
          const largeArc = angle > 180 ? 1 : 0;

          const path = percentage >= 100
            ? `M 100 100 m -80 0 a 80 80 0 1 0 160 0 a 80 80 0 1 0 -160 0`
            : `M 100 100 L ${x1} ${y1} A 80 80 0 ${largeArc} 1 ${x2} ${y2} Z`;

          return (
            <path
              key={token.symbol}
              d={path}
              fill={colors[index % colors.length]}
              className="transition-all duration-300 hover:opacity-80"
            >
              <title>{token.symbol}: {percentage.toFixed(1)}%</title>
            </path>
          );
        })}
        {/* Center circle */}
        <circle cx="100" cy="100" r="50" fill="rgb(var(--surface))" />
        <text x="100" y="95" textAnchor="middle" className="fill-text text-sm font-medium">
          Total
        </text>
        <text x="100" y="115" textAnchor="middle" className="fill-text text-lg font-bold">
          ${formatNumber(totalValue, 0)}
        </text>
      </svg>

      {/* Legend */}
      <div className="grid grid-cols-2 gap-2 w-full">
        {chartData.map((token, index) => {
          const percentage = totalValue > 0 ? (token.usdValue / totalValue) * 100 : 0;
          return (
            <div key={token.symbol} className="flex items-center gap-2 text-sm">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: colors[index % colors.length] }}
              />
              <span className="text-text-secondary">{token.symbol}</span>
              <span className="text-text ml-auto">{percentage.toFixed(1)}%</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const StatsCard = ({ icon, label, value, subValue, trend, color = 'text-text' }) => (
  <div className="component-card p-4 rounded-xl">
    <div className="flex items-center gap-3 mb-2">
      <span className="text-2xl">{icon}</span>
      <span className="text-text-secondary text-sm">{label}</span>
    </div>
    <p className={`text-2xl font-bold ${color}`}>{value}</p>
    {subValue && (
      <p className={`text-sm ${trend === 'up' ? 'text-green-400' : trend === 'down' ? 'text-red-400' : 'text-text-secondary'}`}>
        {subValue}
      </p>
    )}
  </div>
);

function Portfolio() {
  const [walletAddress, setWalletAddress] = useState('');
  const [selectedChain, setSelectedChain] = useState('eth');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [tokens, setTokens] = useState([]);
  const [sortBy, setSortBy] = useState('value');
  const [sortOrder, setSortOrder] = useState('desc');
  const [hideSmallBalances, setHideSmallBalances] = useState(false);
  const [selectedToken, setSelectedToken] = useState(null);

  const handleLoad = useCallback(async () => {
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
    setTokens([]);

    try {
      // Fetch token balances
      const balances = await getWalletPortfolio(walletAddress, selectedChain);

      if (balances.error) {
        setError(balances.error.message || 'Failed to fetch portfolio');
        return;
      }

      const tokenList = Array.isArray(balances) ? balances : balances.result || [];

      if (tokenList.length === 0) {
        setTokens([]);
        return;
      }

      // Fetch prices for all tokens
      const tokenAddresses = tokenList.map(t => t.token_address).filter(Boolean);

      let prices = {};
      if (tokenAddresses.length > 0) {
        const priceData = await getMultipleTokenPrices(tokenAddresses, selectedChain);
        if (priceData && !priceData.error) {
          priceData.forEach(p => {
            if (p.tokenAddress) {
              prices[p.tokenAddress.toLowerCase()] = p;
            }
          });
        }
      }

      // Enrich tokens with price data
      const enrichedTokens = tokenList.map(token => {
        const priceInfo = prices[token.token_address?.toLowerCase()] || {};
        const balance = parseFloat(token.balance) / Math.pow(10, token.decimals || 18);
        const usdPrice = priceInfo.usdPrice || token.usd_price || 0;
        const usdValue = balance * usdPrice;

        return {
          ...token,
          balance: token.balance,
          usdPrice,
          usdValue,
          usdPriceChange24h: priceInfo.usdPricePercentChange24h || 0,
        };
      });

      setTokens(enrichedTokens);
    } catch (err) {
      setError('Failed to fetch portfolio. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [walletAddress, selectedChain]);

  // Calculate stats
  const stats = useMemo(() => {
    const totalValue = tokens.reduce((sum, t) => sum + (t.usdValue || 0), 0);
    const tokenCount = tokens.filter(t => t.usdValue > 0).length;
    const topToken = tokens.reduce((max, t) => t.usdValue > (max?.usdValue || 0) ? t : max, null);
    const avgChange = tokens.length > 0
      ? tokens.reduce((sum, t) => sum + (t.usdPriceChange24h || 0), 0) / tokens.length
      : 0;

    return { totalValue, tokenCount, topToken, avgChange };
  }, [tokens]);

  // Sort and filter tokens
  const displayedTokens = useMemo(() => {
    let filtered = [...tokens];

    if (hideSmallBalances) {
      filtered = filtered.filter(t => t.usdValue > 1);
    }

    filtered.sort((a, b) => {
      let aVal, bVal;
      switch (sortBy) {
        case 'value':
          aVal = a.usdValue || 0;
          bVal = b.usdValue || 0;
          break;
        case 'balance':
          aVal = parseFloat(a.balance) / Math.pow(10, a.decimals || 18);
          bVal = parseFloat(b.balance) / Math.pow(10, b.decimals || 18);
          break;
        case 'price':
          aVal = a.usdPrice || 0;
          bVal = b.usdPrice || 0;
          break;
        case 'change':
          aVal = a.usdPriceChange24h || 0;
          bVal = b.usdPriceChange24h || 0;
          break;
        default:
          aVal = a.usdValue || 0;
          bVal = b.usdValue || 0;
      }
      return sortOrder === 'desc' ? bVal - aVal : aVal - bVal;
    });

    return filtered;
  }, [tokens, sortBy, sortOrder, hideSmallBalances]);

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-bold text-text">Portfolio Dashboard</h2>
        <p className="text-text-secondary">
          Complete visibility into your holdings. Every token, every detail.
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

          {/* Load Button */}
          <div className="flex items-end">
            <button
              onClick={handleLoad}
              disabled={loading}
              className="w-full md:w-auto px-8 py-3 rounded-xl bg-gradient-to-r from-primary to-secondary text-white font-bold transition-all hover:opacity-90 hover:scale-105 disabled:opacity-50 disabled:hover:scale-100"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Loading...
                </span>
              ) : (
                '📊 Load Portfolio'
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

      {/* Stats & Chart */}
      {tokens.length > 0 && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatsCard
              icon="💰"
              label="Total Value"
              value={`$${formatNumber(stats.totalValue, 2)}`}
            />
            <StatsCard
              icon="🪙"
              label="Tokens"
              value={stats.tokenCount}
              subValue={`${tokens.length} total holdings`}
            />
            <StatsCard
              icon="👑"
              label="Largest Holding"
              value={stats.topToken?.symbol || 'N/A'}
              subValue={stats.topToken ? `$${formatNumber(stats.topToken.usdValue, 2)}` : ''}
            />
            <StatsCard
              icon="📈"
              label="Avg 24h Change"
              value={`${stats.avgChange >= 0 ? '+' : ''}${stats.avgChange.toFixed(2)}%`}
              trend={stats.avgChange >= 0 ? 'up' : 'down'}
              color={stats.avgChange >= 0 ? 'text-green-400' : 'text-red-400'}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Allocation Chart */}
            <div className="component-card p-6 rounded-2xl">
              <h3 className="text-xl font-semibold text-text mb-4">Allocation</h3>
              <AllocationChart tokens={tokens} totalValue={stats.totalValue} />
            </div>

            {/* Token Table */}
            <div className="component-card p-6 rounded-2xl lg:col-span-2">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-semibold text-text">Holdings</h3>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 text-sm text-text-secondary cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hideSmallBalances}
                      onChange={(e) => setHideSmallBalances(e.target.checked)}
                      className="rounded border-primary/30 bg-background text-primary focus:ring-primary/50"
                    />
                    Hide dust (&lt;$1)
                  </label>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-primary/20">
                      <th className="py-3 px-4 text-left text-text-secondary text-sm">Token</th>
                      <th
                        className="py-3 px-4 text-right text-text-secondary text-sm cursor-pointer hover:text-text"
                        onClick={() => handleSort('balance')}
                      >
                        Balance {sortBy === 'balance' && (sortOrder === 'desc' ? '↓' : '↑')}
                      </th>
                      <th
                        className="py-3 px-4 text-right text-text-secondary text-sm cursor-pointer hover:text-text"
                        onClick={() => handleSort('price')}
                      >
                        Price {sortBy === 'price' && (sortOrder === 'desc' ? '↓' : '↑')}
                      </th>
                      <th
                        className="py-3 px-4 text-right text-text-secondary text-sm cursor-pointer hover:text-text"
                        onClick={() => handleSort('value')}
                      >
                        Value {sortBy === 'value' && (sortOrder === 'desc' ? '↓' : '↑')}
                      </th>
                      <th className="py-3 px-4 text-text-secondary text-sm">Allocation</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayedTokens.map((token, index) => (
                      <TokenRow
                        key={token.token_address || index}
                        token={token}
                        totalValue={stats.totalValue}
                        onTokenClick={setSelectedToken}
                      />
                    ))}
                  </tbody>
                </table>
              </div>

              {displayedTokens.length === 0 && (
                <div className="text-center py-8 text-text-secondary">
                  No tokens match your filters
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* Empty State */}
      {tokens.length === 0 && !loading && !error && (
        <div className="component-card p-8 rounded-2xl text-center">
          <span className="text-6xl block mb-4">📊</span>
          <h3 className="text-xl font-semibold text-text mb-2">Portfolio Tracker</h3>
          <p className="text-text-secondary max-w-md mx-auto">
            Enter any wallet address to view complete token holdings with real-time
            valuations, allocation breakdown, and detailed analytics.
          </p>
        </div>
      )}

      {/* Token Detail Modal */}
      {selectedToken && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setSelectedToken(null)}
        >
          <div
            className="component-card p-6 rounded-2xl max-w-md w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                {selectedToken.logo ? (
                  <img src={selectedToken.logo} alt={selectedToken.symbol} className="w-12 h-12 rounded-full" />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-gradient-to-r from-primary to-secondary flex items-center justify-center text-white font-bold">
                    {selectedToken.symbol?.charAt(0) || '?'}
                  </div>
                )}
                <div>
                  <h3 className="text-xl font-bold text-text">{selectedToken.symbol}</h3>
                  <p className="text-text-secondary text-sm">{selectedToken.name}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedToken(null)}
                className="p-2 rounded-lg hover:bg-primary/10 text-text-secondary"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between py-2 border-b border-primary/10">
                <span className="text-text-secondary">Balance</span>
                <span className="text-text font-medium">
                  {formatTokenAmount(selectedToken.balance, selectedToken.decimals || 18, 6)}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-primary/10">
                <span className="text-text-secondary">Price</span>
                <span className="text-text font-medium">${selectedToken.usdPrice?.toFixed(8) || '0'}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-primary/10">
                <span className="text-text-secondary">Value</span>
                <span className="text-text font-medium">${formatNumber(selectedToken.usdValue, 2)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-primary/10">
                <span className="text-text-secondary">24h Change</span>
                <span className={selectedToken.usdPriceChange24h >= 0 ? 'text-green-400' : 'text-red-400'}>
                  {selectedToken.usdPriceChange24h >= 0 ? '+' : ''}{selectedToken.usdPriceChange24h?.toFixed(2) || 0}%
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-text-secondary">Contract</span>
                <a
                  href={`${SUPPORTED_CHAINS[selectedChain]?.explorer}/token/${selectedToken.token_address}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline font-mono text-sm"
                >
                  {formatAddress(selectedToken.token_address)}
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Portfolio;
