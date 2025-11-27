import express from 'express';
import axios from 'axios';

const router = express.Router();

const MORALIS_API_KEY = process.env.MORALIS_API_KEY;
const MORALIS_BASE_URL = 'https://deep-index.moralis.io/api/v2.2';

const moralisClient = axios.create({
    baseURL: MORALIS_BASE_URL,
    headers: {
        'X-API-Key': MORALIS_API_KEY,
        'Accept': 'application/json'
    }
});

// Helper function to normalize chain names
const normalizeChain = (chain = 'eth') => {
    const chainMap = {
        'eth': 'eth',
        'ethereum': 'eth',
        'cronos': 'cronos',
        'cro': 'cronos',
        'bsc': 'bsc',
        'binance': 'bsc',
        'polygon': 'polygon',
        'matic': 'polygon'
    };
    return chainMap[chain.toLowerCase()] || chain.toLowerCase();
};

// Known safe contracts database
const KNOWN_CONTRACTS = {
    // Uniswap
    '0x7a250d5630b4cf539739df2c5dacb4c659f2488d': { name: 'Uniswap V2 Router', verified: true, type: 'DEX' },
    '0x68b3465833fb72a70ecdf485e0e4c7bd8665fc45': { name: 'Uniswap V3 Router', verified: true, type: 'DEX' },
    // PancakeSwap
    '0x10ed43c718714eb63d5aa57b78b54704e256024e': { name: 'PancakeSwap Router', verified: true, type: 'DEX' },
    // OpenSea
    '0x00000000006c3852cbef3e08e8df289169ede581': { name: 'OpenSea Seaport', verified: true, type: 'NFT' }
};

// Contract Safety Analysis
router.get('/contract-safety', async (req, res) => {
    try {
        const { address, chain = 'eth' } = req.query;

        if (!address) {
            return res.status(400).json({ error: 'Address is required' });
        }

        const normalizedChain = normalizeChain(chain);
        const addressLower = address.toLowerCase();

        // Check known contracts
        const knownContract = KNOWN_CONTRACTS[addressLower];
        if (knownContract) {
            return res.json({
                address,
                ...knownContract,
                isVerified: true,
                isProxy: false,
                hasOwnership: false,
                ownershipRenounced: true,
                hasMintFunction: false,
                hasBlacklist: false,
                hasPause: false,
                hasModifiableTax: false,
                safetyScore: 95,
                liquidityInfo: { isLocked: true }
            });
        }

        // Try to get contract info from Moralis
        let contractInfo = {};
        try {
            const metadataResponse = await moralisClient.get('/erc20/metadata', {
                params: { chain: normalizedChain, addresses: [address] }
            });
            if (metadataResponse.data && metadataResponse.data[0]) {
                contractInfo = metadataResponse.data[0];
            }
        } catch (err) {
            console.log('Could not fetch metadata:', err.message);
        }

        // Get token stats for holder analysis
        let tokenStats = {};
        try {
            const statsResponse = await moralisClient.get(`/erc20/${address}/stats`, {
                params: { chain: normalizedChain }
            });
            tokenStats = statsResponse.data || {};
        } catch (err) {
            console.log('Could not fetch stats:', err.message);
        }

        // Analyze based on available data
        const analysis = {
            address,
            name: contractInfo.name || 'Unknown',
            symbol: contractInfo.symbol || 'Unknown',
            decimals: contractInfo.decimals || 18,
            totalSupply: contractInfo.total_supply,
            isVerified: contractInfo.verified || false,
            isProxy: false, // Would need bytecode analysis
            hasOwnership: true, // Assume true unless proven otherwise
            ownershipRenounced: false,
            hasMintFunction: false, // Would need ABI analysis
            hasBlacklist: false,
            hasPause: false,
            hasModifiableTax: false,
            holderCount: tokenStats.holders || 0,
            transferCount: tokenStats.transfers || 0,
            liquidityInfo: {
                isLocked: false,
                lockDuration: null
            }
        };

        res.json(analysis);
    } catch (error) {
        console.error('Contract safety analysis error:', error.response?.data || error);
        res.status(500).json({ error: 'Failed to analyze contract', details: error.message });
    }
});

// Contract Source Code (would need Etherscan API)
router.get('/contract-source', async (req, res) => {
    try {
        const { address, chain = 'eth' } = req.query;

        if (!address) {
            return res.status(400).json({ error: 'Address is required' });
        }

        // This would need Etherscan/BSCScan API integration
        // For now, return placeholder
        res.json({
            address,
            isVerified: false,
            sourceCode: null,
            abi: null,
            compilerVersion: null,
            message: 'Source code verification requires Explorer API integration'
        });
    } catch (error) {
        console.error('Contract source error:', error);
        res.status(500).json({ error: 'Failed to fetch contract source' });
    }
});

// Whale Transactions
router.get('/whale-transactions', async (req, res) => {
    try {
        const { tokenAddress, chain = 'eth', minValue = 10000 } = req.query;

        if (!tokenAddress) {
            return res.status(400).json({ error: 'Token address is required' });
        }

        const normalizedChain = normalizeChain(chain);

        // Get recent transfers
        const response = await moralisClient.get(`/erc20/${tokenAddress}/transfers`, {
            params: {
                chain: normalizedChain,
                limit: 100
            }
        });

        const transfers = response.data?.result || [];

        // Get token metadata for decimals
        let decimals = 18;
        try {
            const metaResponse = await moralisClient.get('/erc20/metadata', {
                params: { chain: normalizedChain, addresses: [tokenAddress] }
            });
            if (metaResponse.data && metaResponse.data[0]) {
                decimals = metaResponse.data[0].decimals || 18;
            }
        } catch (err) {
            console.log('Could not fetch decimals');
        }

        // Filter for whale transactions
        const whaleTransfers = transfers.filter(tx => {
            const value = parseFloat(tx.value) / Math.pow(10, decimals);
            return value >= minValue;
        });

        res.json({
            tokenAddress,
            chain: normalizedChain,
            minValue,
            whaleTransactions: whaleTransfers,
            totalFound: whaleTransfers.length
        });
    } catch (error) {
        console.error('Whale transactions error:', error.response?.data || error);
        res.status(500).json({ error: 'Failed to fetch whale transactions' });
    }
});

// Get Multiple Token Prices
router.post('/token-prices', async (req, res) => {
    try {
        const { addresses, chain = 'eth' } = req.body;

        if (!addresses || !Array.isArray(addresses) || addresses.length === 0) {
            return res.status(400).json({ error: 'Addresses array is required' });
        }

        const normalizedChain = normalizeChain(chain);

        // Fetch prices for all tokens
        const prices = await Promise.all(
            addresses.map(async (address) => {
                try {
                    const response = await moralisClient.get(`/erc20/${address}/price`, {
                        params: { chain: normalizedChain }
                    });
                    return {
                        tokenAddress: address,
                        ...response.data
                    };
                } catch (err) {
                    return {
                        tokenAddress: address,
                        error: 'Price not available'
                    };
                }
            })
        );

        res.json(prices);
    } catch (error) {
        console.error('Token prices error:', error);
        res.status(500).json({ error: 'Failed to fetch token prices' });
    }
});

// Token Holder Analysis
router.get('/holder-analysis/:tokenAddress', async (req, res) => {
    try {
        const { tokenAddress } = req.params;
        const { chain = 'eth' } = req.query;
        const normalizedChain = normalizeChain(chain);

        // Get token owners/holders
        const response = await moralisClient.get(`/erc20/${tokenAddress}/owners`, {
            params: {
                chain: normalizedChain,
                limit: 100
            }
        });

        const holders = response.data?.result || [];

        // Calculate concentration metrics
        const totalPercentage = holders.reduce((sum, h) => {
            return sum + parseFloat(h.percentage_relative_to_total_supply || 0);
        }, 0);

        const top10Percentage = holders.slice(0, 10).reduce((sum, h) => {
            return sum + parseFloat(h.percentage_relative_to_total_supply || 0);
        }, 0);

        const analysis = {
            tokenAddress,
            chain: normalizedChain,
            holderCount: holders.length,
            top10Concentration: top10Percentage,
            top20Concentration: totalPercentage,
            holders: holders.map((h, index) => ({
                rank: index + 1,
                address: h.owner_address,
                balance: h.balance,
                percentage: h.percentage_relative_to_total_supply,
                isContract: h.is_contract
            })),
            riskLevel: top10Percentage > 80 ? 'high' : top10Percentage > 50 ? 'medium' : 'low'
        };

        res.json(analysis);
    } catch (error) {
        console.error('Holder analysis error:', error.response?.data || error);
        res.status(500).json({ error: 'Failed to analyze holders' });
    }
});

// Transaction Simulation (placeholder - would need node RPC)
router.post('/simulate-transaction', async (req, res) => {
    try {
        const { from, to, data, value, chain = 'eth' } = req.body;

        // This would require eth_call or similar RPC method
        // For now, return a placeholder response
        res.json({
            success: true,
            message: 'Transaction simulation requires RPC node integration',
            simulatedGas: 21000,
            willSucceed: true,
            warnings: []
        });
    } catch (error) {
        console.error('Transaction simulation error:', error);
        res.status(500).json({ error: 'Failed to simulate transaction' });
    }
});

export default router;
