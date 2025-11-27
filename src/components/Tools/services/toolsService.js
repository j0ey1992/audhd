import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

// Etherscan-like APIs for different chains
const EXPLORER_APIS = {
  eth: 'https://api.etherscan.io/api',
  bsc: 'https://api.bscscan.com/api',
  polygon: 'https://api.polygonscan.com/api',
  cronos: 'https://api.cronoscan.com/api'
};

// Chain configurations
export const SUPPORTED_CHAINS = {
  eth: { name: 'Ethereum', symbol: 'ETH', explorer: 'https://etherscan.io', color: '#627EEA' },
  bsc: { name: 'BNB Chain', symbol: 'BNB', explorer: 'https://bscscan.com', color: '#F3BA2F' },
  polygon: { name: 'Polygon', symbol: 'MATIC', explorer: 'https://polygonscan.com', color: '#8247E5' },
  cronos: { name: 'Cronos', symbol: 'CRO', explorer: 'https://cronoscan.com', color: '#002D74' }
};

// Common known contract addresses (for safety checks)
const KNOWN_MALICIOUS_PATTERNS = [
  'selfdestruct',
  'delegatecall',
  'tx.origin',
  'block.timestamp'
];

const KNOWN_SAFE_CONTRACTS = {
  // Uniswap
  '0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D': { name: 'Uniswap V2 Router', safe: true },
  '0x68b3465833fb72A70ecDF485E0e4C7bD8665Fc45': { name: 'Uniswap V3 Router', safe: true },
  // PancakeSwap
  '0x10ED43C718714eb63d5aA57B78B54704E256024E': { name: 'PancakeSwap Router', safe: true },
  // OpenSea
  '0x00000000006c3852cbEf3e08E8dF289169EdE581': { name: 'OpenSea Seaport', safe: true }
};

// Validate Ethereum address format
export const isValidAddress = (address) => {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
};

// Validate transaction hash format
export const isValidTxHash = (hash) => {
  return /^0x[a-fA-F0-9]{64}$/.test(hash);
};

// Format address for display
export const formatAddress = (address, chars = 6) => {
  if (!address) return '';
  return `${address.slice(0, chars + 2)}...${address.slice(-chars)}`;
};

// Format large numbers
export const formatNumber = (num, decimals = 2) => {
  if (num === null || num === undefined) return '0';
  if (num >= 1e9) return (num / 1e9).toFixed(decimals) + 'B';
  if (num >= 1e6) return (num / 1e6).toFixed(decimals) + 'M';
  if (num >= 1e3) return (num / 1e3).toFixed(decimals) + 'K';
  return num.toFixed(decimals);
};

// Format token amount with decimals
export const formatTokenAmount = (amount, decimals = 18, displayDecimals = 4) => {
  if (!amount) return '0';
  const value = parseFloat(amount) / Math.pow(10, decimals);
  return value.toLocaleString(undefined, { maximumFractionDigits: displayDecimals });
};

// Get contract source code (for safety analysis)
export const getContractSource = async (address, chain = 'eth') => {
  try {
    const response = await axios.get(`${API_BASE_URL}/api/tools/contract-source`, {
      params: { address, chain }
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching contract source:', error);
    return { error: error.message };
  }
};

// Analyze contract for safety
export const analyzeContractSafety = async (address, chain = 'eth') => {
  try {
    const response = await axios.get(`${API_BASE_URL}/api/tools/contract-safety`, {
      params: { address, chain }
    });
    return response.data;
  } catch (error) {
    console.error('Error analyzing contract:', error);
    return { error: error.message };
  }
};

// Get wallet token approvals
export const getWalletApprovals = async (address, chain = 'eth') => {
  try {
    const response = await axios.get(`${API_BASE_URL}/api/moralis/wallets/${address}/approvals`, {
      params: { chain }
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching approvals:', error);
    return { error: error.message };
  }
};

// Get whale transactions for a token
export const getWhaleTransactions = async (tokenAddress, chain = 'eth', minValue = 10000) => {
  try {
    const response = await axios.get(`${API_BASE_URL}/api/tools/whale-transactions`, {
      params: { tokenAddress, chain, minValue }
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching whale transactions:', error);
    return { error: error.message };
  }
};

// Get top holders for a token
export const getTopHolders = async (tokenAddress, chain = 'eth') => {
  try {
    const response = await axios.get(`${API_BASE_URL}/api/moralis/erc20/${tokenAddress}/owners`, {
      params: { chain }
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching top holders:', error);
    return { error: error.message };
  }
};

// Decode transaction
export const decodeTransaction = async (txHash, chain = 'eth') => {
  try {
    const response = await axios.get(`${API_BASE_URL}/api/moralis/transaction/${txHash}/decoded`, {
      params: { chain }
    });
    return response.data;
  } catch (error) {
    console.error('Error decoding transaction:', error);
    return { error: error.message };
  }
};

// Get token metadata
export const getTokenMetadata = async (tokenAddress, chain = 'eth') => {
  try {
    const response = await axios.get(`${API_BASE_URL}/api/moralis/erc20/${tokenAddress}/metadata`, {
      params: { chain }
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching token metadata:', error);
    return { error: error.message };
  }
};

// Get wallet portfolio
export const getWalletPortfolio = async (address, chain = 'eth') => {
  try {
    const response = await axios.get(`${API_BASE_URL}/api/moralis/erc20/${address}/balances`, {
      params: { chain }
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching portfolio:', error);
    return { error: error.message };
  }
};

// Get token price
export const getTokenPrice = async (tokenAddress, chain = 'eth') => {
  try {
    const response = await axios.get(`${API_BASE_URL}/api/moralis/erc20/${tokenAddress}/price`, {
      params: { chain }
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching token price:', error);
    return { error: error.message };
  }
};

// Get multiple token prices
export const getMultipleTokenPrices = async (addresses, chain = 'eth') => {
  try {
    const response = await axios.post(`${API_BASE_URL}/api/moralis/erc20/prices`, {
      addresses,
      chain
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching multiple prices:', error);
    return { error: error.message };
  }
};

// Get token transfers for address
export const getTokenTransfers = async (address, chain = 'eth') => {
  try {
    const response = await axios.get(`${API_BASE_URL}/api/moralis/erc20/${address}/transfers`, {
      params: { chain }
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching transfers:', error);
    return { error: error.message };
  }
};

// Get token pairs
export const getTokenPairs = async (tokenAddress, chain = 'eth') => {
  try {
    const response = await axios.get(`${API_BASE_URL}/api/moralis/pairs/${tokenAddress}`, {
      params: { chain }
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching pairs:', error);
    return { error: error.message };
  }
};

// Get pair OHLCV data
export const getPairOHLCV = async (pairAddress, chain = 'eth') => {
  try {
    const response = await axios.get(`${API_BASE_URL}/api/moralis/pairs/${pairAddress}/ohlcv`, {
      params: { chain }
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching OHLCV:', error);
    return { error: error.message };
  }
};

// Safety score calculation helper
export const calculateSafetyScore = (analysis) => {
  let score = 100;
  const issues = [];

  if (!analysis) return { score: 0, issues: ['Unable to analyze contract'] };

  // Check if contract is verified
  if (!analysis.isVerified) {
    score -= 30;
    issues.push({ severity: 'high', message: 'Contract source code is not verified' });
  }

  // Check for proxy contract
  if (analysis.isProxy) {
    score -= 10;
    issues.push({ severity: 'medium', message: 'Contract uses proxy pattern - check implementation' });
  }

  // Check for ownership
  if (analysis.hasOwnership && !analysis.ownershipRenounced) {
    score -= 15;
    issues.push({ severity: 'medium', message: 'Contract has active ownership - owner can modify' });
  }

  // Check for mint function
  if (analysis.hasMintFunction) {
    score -= 20;
    issues.push({ severity: 'high', message: 'Contract has mint function - supply can increase' });
  }

  // Check for blacklist
  if (analysis.hasBlacklist) {
    score -= 15;
    issues.push({ severity: 'medium', message: 'Contract has blacklist functionality' });
  }

  // Check for pause function
  if (analysis.hasPause) {
    score -= 10;
    issues.push({ severity: 'low', message: 'Contract can be paused by owner' });
  }

  // Check for tax/fee modification
  if (analysis.hasModifiableTax) {
    score -= 15;
    issues.push({ severity: 'medium', message: 'Tax/fees can be modified after deployment' });
  }

  // Check liquidity lock
  if (analysis.liquidityInfo && !analysis.liquidityInfo.isLocked) {
    score -= 25;
    issues.push({ severity: 'high', message: 'Liquidity is not locked' });
  }

  return {
    score: Math.max(0, score),
    issues,
    grade: score >= 80 ? 'A' : score >= 60 ? 'B' : score >= 40 ? 'C' : score >= 20 ? 'D' : 'F'
  };
};

// Check if address is a known safe contract
export const checkKnownContract = (address) => {
  const checksumAddress = address; // In production, use ethers.utils.getAddress()
  return KNOWN_SAFE_CONTRACTS[checksumAddress] || null;
};

export default {
  isValidAddress,
  isValidTxHash,
  formatAddress,
  formatNumber,
  formatTokenAmount,
  getContractSource,
  analyzeContractSafety,
  getWalletApprovals,
  getWhaleTransactions,
  getTopHolders,
  decodeTransaction,
  getTokenMetadata,
  getWalletPortfolio,
  getTokenPrice,
  getMultipleTokenPrices,
  getTokenTransfers,
  getTokenPairs,
  getPairOHLCV,
  calculateSafetyScore,
  checkKnownContract,
  SUPPORTED_CHAINS
};
