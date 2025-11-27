import React, { useState, useCallback } from 'react';
import {
  isValidTxHash,
  formatAddress,
  formatTokenAmount,
  decodeTransaction,
  SUPPORTED_CHAINS
} from '../services/toolsService';

const ParameterDisplay = ({ params, depth = 0 }) => {
  if (!params || typeof params !== 'object') {
    return <span className="text-text">{String(params)}</span>;
  }

  if (Array.isArray(params)) {
    return (
      <div className="space-y-1" style={{ marginLeft: depth * 16 }}>
        {params.map((item, index) => (
          <div key={index} className="flex items-start gap-2">
            <span className="text-text-secondary">[{index}]:</span>
            <ParameterDisplay params={item} depth={depth + 1} />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-1" style={{ marginLeft: depth * 16 }}>
      {Object.entries(params).map(([key, value]) => (
        <div key={key} className="flex items-start gap-2">
          <span className="text-primary">{key}:</span>
          {typeof value === 'object' ? (
            <ParameterDisplay params={value} depth={depth + 1} />
          ) : (
            <span className="text-text font-mono text-sm break-all">
              {String(value)}
            </span>
          )}
        </div>
      ))}
    </div>
  );
};

const EventCard = ({ event, index }) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="border border-primary/20 rounded-xl overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full p-4 flex items-center justify-between hover:bg-primary/5 transition-all"
      >
        <div className="flex items-center gap-3">
          <span className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary text-sm font-bold">
            {index + 1}
          </span>
          <div className="text-left">
            <p className="text-text font-medium">{event.name || 'Unknown Event'}</p>
            <p className="text-text-secondary text-sm font-mono">{formatAddress(event.address)}</p>
          </div>
        </div>
        <span className="text-text-secondary">{expanded ? '▼' : '▶'}</span>
      </button>

      {expanded && (
        <div className="p-4 bg-primary/5 border-t border-primary/10">
          <h4 className="text-sm font-medium text-text-secondary mb-2">Parameters</h4>
          {event.params ? (
            <ParameterDisplay params={event.params} />
          ) : (
            <span className="text-text-secondary text-sm">No parameters decoded</span>
          )}
        </div>
      )}
    </div>
  );
};

const TransferDisplay = ({ transfer }) => (
  <div className="flex items-center gap-3 p-3 rounded-xl bg-primary/5">
    <div className="flex-1">
      <div className="flex items-center gap-2 text-sm">
        <span className="text-text-secondary">From:</span>
        <span className="font-mono text-text">{formatAddress(transfer.from)}</span>
      </div>
      <div className="flex items-center gap-2 text-sm">
        <span className="text-text-secondary">To:</span>
        <span className="font-mono text-text">{formatAddress(transfer.to)}</span>
      </div>
    </div>
    <div className="text-right">
      <p className="text-text font-medium">
        {formatTokenAmount(transfer.value, transfer.decimals || 18, 4)}
      </p>
      <p className="text-text-secondary text-sm">{transfer.symbol || 'tokens'}</p>
    </div>
  </div>
);

function TransactionDecoder() {
  const [txHash, setTxHash] = useState('');
  const [selectedChain, setSelectedChain] = useState('eth');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [decodedTx, setDecodedTx] = useState(null);

  const handleDecode = useCallback(async () => {
    if (!txHash) {
      setError('Please enter a transaction hash');
      return;
    }

    if (!isValidTxHash(txHash)) {
      setError('Invalid transaction hash format');
      return;
    }

    setLoading(true);
    setError('');
    setDecodedTx(null);

    try {
      const data = await decodeTransaction(txHash, selectedChain);

      if (data.error) {
        setError(data.error.message || 'Failed to decode transaction');
        return;
      }

      setDecodedTx(data);
    } catch (err) {
      setError('Failed to decode transaction. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [txHash, selectedChain]);

  const getStatusColor = (status) => {
    if (status === 'success' || status === '1' || status === true) return 'text-green-400 bg-green-500/20';
    if (status === 'failed' || status === '0' || status === false) return 'text-red-400 bg-red-500/20';
    return 'text-yellow-400 bg-yellow-500/20';
  };

  const getStatusText = (status) => {
    if (status === 'success' || status === '1' || status === true) return 'Success';
    if (status === 'failed' || status === '0' || status === false) return 'Failed';
    return 'Pending';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-bold text-text">Transaction Decoder</h2>
        <p className="text-text-secondary">
          Understand exactly what happened. Every function call, every parameter.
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

          {/* Hash Input */}
          <div className="flex-1">
            <label className="block text-sm text-text-secondary mb-2">Transaction Hash</label>
            <input
              type="text"
              value={txHash}
              onChange={(e) => setTxHash(e.target.value)}
              placeholder="0x..."
              className="w-full px-4 py-3 rounded-xl bg-background border border-primary/20 text-text placeholder-text-secondary/50 focus:border-primary/50 focus:outline-none transition-all font-mono text-sm"
            />
          </div>

          {/* Decode Button */}
          <div className="flex items-end">
            <button
              onClick={handleDecode}
              disabled={loading}
              className="w-full md:w-auto px-8 py-3 rounded-xl bg-gradient-to-r from-primary to-secondary text-white font-bold transition-all hover:opacity-90 hover:scale-105 disabled:opacity-50 disabled:hover:scale-100"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Decoding...
                </span>
              ) : (
                '🔍 Decode Transaction'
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

      {/* Decoded Transaction */}
      {decodedTx && (
        <div className="space-y-6">
          {/* Overview */}
          <div className="component-card p-6 rounded-2xl">
            <h3 className="text-xl font-semibold text-text mb-4">Transaction Overview</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="p-3 rounded-lg bg-primary/5">
                <span className="text-text-secondary text-sm">Status</span>
                <p className={`font-medium px-2 py-0.5 rounded-full inline-block mt-1 ${getStatusColor(decodedTx.receipt_status)}`}>
                  {getStatusText(decodedTx.receipt_status)}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-primary/5">
                <span className="text-text-secondary text-sm">Block</span>
                <p className="text-text font-medium">{decodedTx.block_number || 'N/A'}</p>
              </div>
              <div className="p-3 rounded-lg bg-primary/5">
                <span className="text-text-secondary text-sm">Gas Used</span>
                <p className="text-text font-medium">
                  {decodedTx.receipt_gas_used ? parseInt(decodedTx.receipt_gas_used).toLocaleString() : 'N/A'}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-primary/5">
                <span className="text-text-secondary text-sm">From</span>
                <p className="text-text font-mono text-sm">{formatAddress(decodedTx.from_address)}</p>
              </div>
              <div className="p-3 rounded-lg bg-primary/5">
                <span className="text-text-secondary text-sm">To</span>
                <p className="text-text font-mono text-sm">{formatAddress(decodedTx.to_address)}</p>
              </div>
              <div className="p-3 rounded-lg bg-primary/5">
                <span className="text-text-secondary text-sm">Value</span>
                <p className="text-text font-medium">
                  {decodedTx.value ? formatTokenAmount(decodedTx.value, 18, 6) : '0'} {SUPPORTED_CHAINS[selectedChain]?.symbol}
                </p>
              </div>
            </div>
          </div>

          {/* Decoded Function Call */}
          {decodedTx.decoded_call && (
            <div className="component-card p-6 rounded-2xl">
              <h3 className="text-xl font-semibold text-text mb-4">Function Call</h3>
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-gradient-to-r from-primary/10 to-secondary/10 border border-primary/20">
                  <span className="text-text-secondary text-sm">Function</span>
                  <p className="text-xl font-bold text-text mt-1">
                    {decodedTx.decoded_call.label || decodedTx.decoded_call.signature || 'Unknown'}
                  </p>
                </div>

                {decodedTx.decoded_call.params && decodedTx.decoded_call.params.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium text-text-secondary mb-2">Parameters</h4>
                    <div className="space-y-2">
                      {decodedTx.decoded_call.params.map((param, index) => (
                        <div key={index} className="p-3 rounded-lg bg-primary/5 flex items-start gap-3">
                          <span className="text-primary font-medium min-w-[100px]">{param.name || `param${index}`}</span>
                          <span className="text-text-secondary text-sm">{param.type}</span>
                          <span className="text-text font-mono text-sm break-all flex-1">{String(param.value)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Token Transfers */}
          {decodedTx.erc20_transfers && decodedTx.erc20_transfers.length > 0 && (
            <div className="component-card p-6 rounded-2xl">
              <h3 className="text-xl font-semibold text-text mb-4">
                Token Transfers ({decodedTx.erc20_transfers.length})
              </h3>
              <div className="space-y-3">
                {decodedTx.erc20_transfers.map((transfer, index) => (
                  <TransferDisplay key={index} transfer={transfer} />
                ))}
              </div>
            </div>
          )}

          {/* Events/Logs */}
          {decodedTx.logs && decodedTx.logs.length > 0 && (
            <div className="component-card p-6 rounded-2xl">
              <h3 className="text-xl font-semibold text-text mb-4">
                Events ({decodedTx.logs.length})
              </h3>
              <div className="space-y-3 max-h-[500px] overflow-y-auto">
                {decodedTx.logs.map((event, index) => (
                  <EventCard key={index} event={event} index={index} />
                ))}
              </div>
            </div>
          )}

          {/* Raw Data */}
          <details className="component-card rounded-2xl">
            <summary className="p-6 cursor-pointer hover:bg-primary/5 transition-all">
              <span className="text-text font-semibold">View Raw Data</span>
            </summary>
            <div className="p-6 pt-0">
              <pre className="bg-background p-4 rounded-xl overflow-x-auto text-xs text-text-secondary font-mono">
                {JSON.stringify(decodedTx, null, 2)}
              </pre>
            </div>
          </details>
        </div>
      )}

      {/* Empty State */}
      {!decodedTx && !loading && (
        <div className="component-card p-8 rounded-2xl text-center">
          <span className="text-6xl block mb-4">🔍</span>
          <h3 className="text-xl font-semibold text-text mb-2">Decode Any Transaction</h3>
          <p className="text-text-secondary max-w-md mx-auto">
            Enter a transaction hash to see exactly what happened: function calls,
            parameters, token transfers, and all emitted events decoded and explained.
          </p>
        </div>
      )}

      {/* Tips */}
      <div className="component-card p-6 rounded-2xl">
        <h3 className="text-lg font-semibold text-text mb-3">🧠 What to Look For</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-text-secondary">
          <div className="flex items-start gap-2">
            <span className="text-green-400">✓</span>
            <span>Check the function called matches your intention</span>
          </div>
          <div className="flex items-start gap-2">
            <span className="text-green-400">✓</span>
            <span>Verify parameters match expected values exactly</span>
          </div>
          <div className="flex items-start gap-2">
            <span className="text-yellow-400">⚠</span>
            <span>Watch for unexpected token transfers</span>
          </div>
          <div className="flex items-start gap-2">
            <span className="text-yellow-400">⚠</span>
            <span>High gas usage may indicate complex operations</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default TransactionDecoder;
