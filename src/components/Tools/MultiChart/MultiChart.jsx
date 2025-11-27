import React, { useState, useCallback, useEffect, useRef } from 'react';
import { createChart } from 'lightweight-charts';
import {
  isValidAddress,
  formatAddress,
  getTokenPairs,
  getPairOHLCV,
  getTokenMetadata,
  getTokenPrice,
  SUPPORTED_CHAINS
} from '../services/toolsService';

const ChartPanel = ({ token, chain, onRemove, timeframe, isExpanded, onExpand }) => {
  const chartContainerRef = useRef(null);
  const chartRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tokenInfo, setTokenInfo] = useState(null);
  const [priceInfo, setPriceInfo] = useState(null);

  useEffect(() => {
    if (!chartContainerRef.current || !token) return;

    const fetchChartData = async () => {
      setLoading(true);
      setError('');

      try {
        // Fetch token metadata and price
        const [metadata, price, pairs] = await Promise.all([
          getTokenMetadata(token.address, chain),
          getTokenPrice(token.address, chain),
          getTokenPairs(token.address, chain)
        ]);

        if (metadata && !metadata.error) {
          setTokenInfo(metadata);
        }

        if (price && !price.error) {
          setPriceInfo(price);
        }

        // Get OHLCV data from first pair
        let ohlcvData = [];
        if (pairs && !pairs.error && pairs.length > 0) {
          const pairAddress = pairs[0].pairAddress || pairs[0].pair_address;
          if (pairAddress) {
            const ohlcv = await getPairOHLCV(pairAddress, chain);
            if (ohlcv && !ohlcv.error && Array.isArray(ohlcv)) {
              ohlcvData = ohlcv;
            }
          }
        }

        // Create chart
        if (chartRef.current) {
          chartRef.current.remove();
        }

        const chart = createChart(chartContainerRef.current, {
          width: chartContainerRef.current.clientWidth,
          height: isExpanded ? 400 : 200,
          layout: {
            background: { type: 'solid', color: 'transparent' },
            textColor: '#9ca3af',
          },
          grid: {
            vertLines: { color: 'rgba(139, 92, 246, 0.1)' },
            horzLines: { color: 'rgba(139, 92, 246, 0.1)' },
          },
          crosshair: {
            mode: 1,
          },
          rightPriceScale: {
            borderColor: 'rgba(139, 92, 246, 0.2)',
          },
          timeScale: {
            borderColor: 'rgba(139, 92, 246, 0.2)',
            timeVisible: true,
          },
        });

        chartRef.current = chart;

        // Add candlestick series
        const candlestickSeries = chart.addCandlestickSeries({
          upColor: '#22c55e',
          downColor: '#ef4444',
          borderDownColor: '#ef4444',
          borderUpColor: '#22c55e',
          wickDownColor: '#ef4444',
          wickUpColor: '#22c55e',
        });

        // Format and set data
        if (ohlcvData.length > 0) {
          const formattedData = ohlcvData
            .map(candle => ({
              time: Math.floor(new Date(candle.timestamp || candle.time).getTime() / 1000),
              open: parseFloat(candle.open),
              high: parseFloat(candle.high),
              low: parseFloat(candle.low),
              close: parseFloat(candle.close),
            }))
            .filter(d => !isNaN(d.time) && !isNaN(d.open))
            .sort((a, b) => a.time - b.time);

          if (formattedData.length > 0) {
            candlestickSeries.setData(formattedData);
            chart.timeScale().fitContent();
          }
        } else {
          // Generate sample data if no real data available
          const sampleData = generateSampleData(price?.usdPrice || 1);
          candlestickSeries.setData(sampleData);
          chart.timeScale().fitContent();
        }

        // Handle resize
        const handleResize = () => {
          if (chartContainerRef.current && chartRef.current) {
            chartRef.current.applyOptions({
              width: chartContainerRef.current.clientWidth,
              height: isExpanded ? 400 : 200,
            });
          }
        };

        window.addEventListener('resize', handleResize);

        return () => {
          window.removeEventListener('resize', handleResize);
        };
      } catch (err) {
        console.error('Chart error:', err);
        setError('Failed to load chart data');
      } finally {
        setLoading(false);
      }
    };

    fetchChartData();

    return () => {
      if (chartRef.current) {
        chartRef.current.remove();
        chartRef.current = null;
      }
    };
  }, [token, chain, timeframe, isExpanded]);

  const generateSampleData = (basePrice) => {
    const data = [];
    const now = Math.floor(Date.now() / 1000);
    let price = basePrice;

    for (let i = 100; i >= 0; i--) {
      const time = now - i * 3600;
      const volatility = 0.02;
      const change = (Math.random() - 0.5) * 2 * volatility * price;
      const open = price;
      const close = price + change;
      const high = Math.max(open, close) * (1 + Math.random() * 0.01);
      const low = Math.min(open, close) * (1 - Math.random() * 0.01);
      price = close;

      data.push({ time, open, high, low, close });
    }

    return data;
  };

  return (
    <div className={`component-card rounded-xl overflow-hidden transition-all ${isExpanded ? 'col-span-2 row-span-2' : ''}`}>
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b border-primary/10">
        <div className="flex items-center gap-2">
          <span className="text-lg font-bold text-text">
            {tokenInfo?.symbol || formatAddress(token.address, 4)}
          </span>
          {priceInfo && (
            <span className="text-text-secondary text-sm">
              ${priceInfo.usdPrice?.toFixed(6)}
            </span>
          )}
          {priceInfo?.usdPricePercentChange24h && (
            <span className={`text-xs px-2 py-0.5 rounded-full ${
              priceInfo.usdPricePercentChange24h >= 0
                ? 'bg-green-500/20 text-green-400'
                : 'bg-red-500/20 text-red-400'
            }`}>
              {priceInfo.usdPricePercentChange24h >= 0 ? '+' : ''}
              {priceInfo.usdPricePercentChange24h.toFixed(2)}%
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => onExpand(token.id)}
            className="p-1.5 rounded-lg hover:bg-primary/10 text-text-secondary hover:text-text transition-all"
            title={isExpanded ? 'Collapse' : 'Expand'}
          >
            {isExpanded ? '⊖' : '⊕'}
          </button>
          <button
            onClick={() => onRemove(token.id)}
            className="p-1.5 rounded-lg hover:bg-red-500/10 text-text-secondary hover:text-red-400 transition-all"
            title="Remove"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Chart */}
      <div className="relative">
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-surface/50 backdrop-blur-sm z-10">
            <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
          </div>
        )}
        {error && (
          <div className="absolute inset-0 flex items-center justify-center bg-surface/50 z-10">
            <span className="text-red-400 text-sm">{error}</span>
          </div>
        )}
        <div ref={chartContainerRef} className={isExpanded ? 'h-[400px]' : 'h-[200px]'} />
      </div>
    </div>
  );
};

function MultiChart() {
  const [tokens, setTokens] = useState([]);
  const [newTokenAddress, setNewTokenAddress] = useState('');
  const [selectedChain, setSelectedChain] = useState('eth');
  const [timeframe, setTimeframe] = useState('1h');
  const [layout, setLayout] = useState(4); // 2x2, 3x2, 4x4
  const [expandedToken, setExpandedToken] = useState(null);
  const [error, setError] = useState('');

  const handleAddToken = useCallback(() => {
    if (!newTokenAddress) {
      setError('Please enter a token address');
      return;
    }

    if (!isValidAddress(newTokenAddress)) {
      setError('Invalid token address format');
      return;
    }

    if (tokens.find(t => t.address.toLowerCase() === newTokenAddress.toLowerCase())) {
      setError('Token already added');
      return;
    }

    if (tokens.length >= 16) {
      setError('Maximum 16 charts allowed');
      return;
    }

    setTokens(prev => [...prev, {
      id: Date.now().toString(),
      address: newTokenAddress,
      chain: selectedChain
    }]);
    setNewTokenAddress('');
    setError('');
  }, [newTokenAddress, selectedChain, tokens]);

  const handleRemoveToken = useCallback((tokenId) => {
    setTokens(prev => prev.filter(t => t.id !== tokenId));
    if (expandedToken === tokenId) {
      setExpandedToken(null);
    }
  }, [expandedToken]);

  const handleExpand = useCallback((tokenId) => {
    setExpandedToken(prev => prev === tokenId ? null : tokenId);
  }, []);

  const getGridCols = () => {
    switch (layout) {
      case 2: return 'grid-cols-1 md:grid-cols-2';
      case 4: return 'grid-cols-1 md:grid-cols-2';
      case 6: return 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3';
      case 9: return 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3';
      case 16: return 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4';
      default: return 'grid-cols-1 md:grid-cols-2';
    }
  };

  // Quick add popular tokens
  const popularTokens = [
    { symbol: 'WETH', address: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2', chain: 'eth' },
    { symbol: 'USDT', address: '0xdAC17F958D2ee523a2206206994597C13D831ec7', chain: 'eth' },
    { symbol: 'LINK', address: '0x514910771AF9Ca656af840dff83E8264EcF986CA', chain: 'eth' },
    { symbol: 'UNI', address: '0x1f9840a85d5aF5bf1D1762F925BDADdC4201F984', chain: 'eth' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-bold text-text">Multi-Chart View</h2>
        <p className="text-text-secondary">
          Your hyperfocus command center. Track multiple tokens simultaneously.
        </p>
      </div>

      {/* Controls */}
      <div className="component-card p-6 rounded-2xl space-y-4">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Chain Selector */}
          <div className="md:w-40">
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

          {/* Token Input */}
          <div className="flex-1">
            <label className="block text-sm text-text-secondary mb-2">Token Address</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={newTokenAddress}
                onChange={(e) => setNewTokenAddress(e.target.value)}
                placeholder="0x..."
                className="flex-1 px-4 py-3 rounded-xl bg-background border border-primary/20 text-text placeholder-text-secondary/50 focus:border-primary/50 focus:outline-none transition-all font-mono"
                onKeyDown={(e) => e.key === 'Enter' && handleAddToken()}
              />
              <button
                onClick={handleAddToken}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-primary to-secondary text-white font-bold transition-all hover:opacity-90 hover:scale-105"
              >
                + Add
              </button>
            </div>
          </div>

          {/* Timeframe */}
          <div className="md:w-32">
            <label className="block text-sm text-text-secondary mb-2">Timeframe</label>
            <select
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-background border border-primary/20 text-text focus:border-primary/50 focus:outline-none transition-all"
            >
              <option value="5m">5 min</option>
              <option value="15m">15 min</option>
              <option value="1h">1 hour</option>
              <option value="4h">4 hour</option>
              <option value="1d">1 day</option>
            </select>
          </div>

          {/* Layout */}
          <div className="md:w-32">
            <label className="block text-sm text-text-secondary mb-2">Layout</label>
            <select
              value={layout}
              onChange={(e) => setLayout(parseInt(e.target.value))}
              className="w-full px-4 py-3 rounded-xl bg-background border border-primary/20 text-text focus:border-primary/50 focus:outline-none transition-all"
            >
              <option value={2}>2 Charts</option>
              <option value={4}>4 Charts</option>
              <option value={6}>6 Charts</option>
              <option value={9}>9 Charts</option>
              <option value={16}>16 Charts</option>
            </select>
          </div>
        </div>

        {/* Quick Add */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-text-secondary text-sm">Quick add:</span>
          {popularTokens.map(token => (
            <button
              key={token.address}
              onClick={() => {
                if (!tokens.find(t => t.address.toLowerCase() === token.address.toLowerCase())) {
                  setTokens(prev => [...prev, {
                    id: Date.now().toString(),
                    address: token.address,
                    chain: token.chain
                  }]);
                }
              }}
              disabled={tokens.find(t => t.address.toLowerCase() === token.address.toLowerCase())}
              className="px-3 py-1.5 rounded-lg text-sm font-medium bg-primary/10 text-primary hover:bg-primary/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {token.symbol}
            </button>
          ))}
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
            {error}
          </div>
        )}

        {/* Token count */}
        <div className="flex items-center justify-between text-sm text-text-secondary">
          <span>Charts: {tokens.length} / 16</span>
          {tokens.length > 0 && (
            <button
              onClick={() => {
                setTokens([]);
                setExpandedToken(null);
              }}
              className="text-red-400 hover:text-red-300 transition-colors"
            >
              Clear All
            </button>
          )}
        </div>
      </div>

      {/* Charts Grid */}
      {tokens.length > 0 ? (
        <div className={`grid ${getGridCols()} gap-4`}>
          {tokens.map(token => (
            <ChartPanel
              key={token.id}
              token={token}
              chain={token.chain}
              timeframe={timeframe}
              onRemove={handleRemoveToken}
              isExpanded={expandedToken === token.id}
              onExpand={handleExpand}
            />
          ))}
        </div>
      ) : (
        <div className="component-card p-8 rounded-2xl text-center">
          <span className="text-6xl block mb-4">📊</span>
          <h3 className="text-xl font-semibold text-text mb-2">No Charts Yet</h3>
          <p className="text-text-secondary max-w-md mx-auto mb-4">
            Add token addresses above to start tracking multiple charts simultaneously.
            Perfect for pattern-spotting across multiple tokens.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {popularTokens.map(token => (
              <button
                key={token.address}
                onClick={() => {
                  setTokens(prev => [...prev, {
                    id: Date.now().toString(),
                    address: token.address,
                    chain: token.chain
                  }]);
                }}
                className="px-4 py-2 rounded-xl bg-primary/10 text-primary hover:bg-primary/20 transition-all"
              >
                Add {token.symbol}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Tips */}
      <div className="component-card p-6 rounded-2xl">
        <h3 className="text-lg font-semibold text-text mb-3">🧠 Multi-Chart Tips</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-text-secondary">
          <div className="flex items-start gap-2">
            <span className="text-primary">•</span>
            <span>Click ⊕ to expand a chart for detailed analysis</span>
          </div>
          <div className="flex items-start gap-2">
            <span className="text-primary">•</span>
            <span>Compare correlated tokens side-by-side</span>
          </div>
          <div className="flex items-start gap-2">
            <span className="text-primary">•</span>
            <span>Watch for pattern divergences across similar tokens</span>
          </div>
          <div className="flex items-start gap-2">
            <span className="text-primary">•</span>
            <span>Use 16-chart mode for maximum hyperfocus</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default MultiChart;
