// server.js - Complete Stock API Backend for adv.html
const express = require('express');
const cors = require('cors');
const axios = require('axios');
const path = require('path');

const app = express();
const PORT = 3000;

// Enable CORS for frontend
app.use(cors());
app.use(express.json());

// Serve static files from current directory
app.use(express.static(__dirname));

// Simple cache (stores data for 2 minutes)
const cache = new Map();

// ============================================================
// SERVE YOUR HTML FILE AT ROOT
// ============================================================
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'adv.html'));
});

// ============================================================
// HEALTH CHECK
// ============================================================
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'OK', 
        timestamp: new Date().toISOString(),
        cacheSize: cache.size
    });
});

// ============================================================
// FETCH SINGLE STOCK
// ============================================================
app.get('/api/stock/:symbol', async (req, res) => {
    const symbol = req.params.symbol.toUpperCase();
    
    // Check cache first
    if (cache.has(symbol)) {
        const cached = cache.get(symbol);
        if (Date.now() - cached.timestamp < 120000) { // 2 minutes cache
            console.log(`✅ Cache hit for ${symbol}`);
            return res.json(cached.data);
        }
    }
    
    console.log(`📡 Fetching live data for ${symbol}...`);
    
    try {
        // Try Yahoo Finance first
        const yahooSymbol = `${symbol}.NS`;
        const url = `https://query1.finance.yahoo.com/v8/finance/chart/${yahooSymbol}`;
        
        const response = await axios.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                'Accept': 'application/json'
            },
            timeout: 10000
        });
        
        const data = response.data;
        
        if (data.chart && data.chart.result && data.chart.result[0]) {
            const result = data.chart.result[0];
            const meta = result.meta;
            const currentPrice = meta.regularMarketPrice;
            const openPrice = meta.chartPreviousClose || meta.previousClose || currentPrice;
            const changePercent = ((currentPrice - openPrice) / openPrice * 100);
            const stockName = meta.longName || symbol;
            
            // Generate simulated AI predictions
            const buyCount = Math.floor(Math.random() * 20) + 5;
            const holdCount = Math.floor(Math.random() * 12) + 2;
            const sellCount = Math.floor(Math.random() * 6);
            const neuralSignalValue = changePercent > 0 ? `+${changePercent.toFixed(2)}%` : `${changePercent.toFixed(2)}%`;
            const neuralConfidence = Math.min(92, Math.max(55, Math.abs(changePercent) * 2 + 65));
            const predictedReturn = (changePercent * 1.15 + (Math.random() * 6 - 2)).toFixed(1);
            
            const stockData = {
                success: true,
                name: stockName,
                symbol: yahooSymbol,
                openPrice: openPrice,
                currentPrice: currentPrice,
                changePercent: changePercent,
                source: "Yahoo Finance",
                analyst: { buy: buyCount, hold: holdCount, sell: sellCount },
                neuralSignal: neuralSignalValue,
                neuralConf: Math.floor(neuralConfidence),
                predictedReturn: parseFloat(predictedReturn),
                lastUpdated: new Date().toISOString()
            };
            
            // Store in cache
            cache.set(symbol, { data: stockData, timestamp: Date.now() });
            
            // Clean old cache entries
            for (const [key, value] of cache.entries()) {
                if (Date.now() - value.timestamp > 300000) {
                    cache.delete(key);
                }
            }
            
            return res.json(stockData);
        }
        
        throw new Error("No data from Yahoo");
        
    } catch (error) {
        console.log(`⚠️ Yahoo failed for ${symbol}, using mock data...`);
        
        // Mock data fallback
        const mockPrices = {
            'SBIN': { price: 825.50, open: 820.00, name: "State Bank of India" },
            'RELIANCE': { price: 2910.00, open: 2850.00, name: "Reliance Industries" },
            'TCS': { price: 3890.00, open: 3950.00, name: "Tata Consultancy Services" },
            'INFY': { price: 1525.00, open: 1490.00, name: "Infosys" },
            'HDFCBANK': { price: 1695.00, open: 1680.00, name: "HDFC Bank" },
            'ICICIBANK': { price: 1158.00, open: 1120.00, name: "ICICI Bank" },
            'MRF': { price: 136450, open: 135200, name: "MRF Limited" },
            'TITAN': { price: 3520, open: 3450, name: "Titan Company" },
            'WIPRO': { price: 479, open: 465, name: "Wipro" },
            'AXISBANK': { price: 1080, open: 1060, name: "Axis Bank" }
        };
        
        const mock = mockPrices[symbol];
        
        if (mock) {
            const changePercent = ((mock.price - mock.open) / mock.open * 100);
            const buyCount = Math.floor(Math.random() * 20) + 5;
            const holdCount = Math.floor(Math.random() * 12) + 2;
            const sellCount = Math.floor(Math.random() * 6);
            const neuralSignalValue = changePercent > 0 ? `+${changePercent.toFixed(2)}%` : `${changePercent.toFixed(2)}%`;
            const neuralConfidence = Math.min(92, Math.max(55, Math.abs(changePercent) * 2 + 65));
            
            const stockData = {
                success: true,
                name: mock.name,
                symbol: `${symbol}.NSE`,
                openPrice: mock.open,
                currentPrice: mock.price,
                changePercent: changePercent,
                source: "Mock Data (Offline)",
                isMock: true,
                analyst: { buy: buyCount, hold: holdCount, sell: sellCount },
                neuralSignal: neuralSignalValue,
                neuralConf: Math.floor(neuralConfidence),
                predictedReturn: (changePercent * 1.15).toFixed(1),
                lastUpdated: new Date().toISOString()
            };
            
            cache.set(symbol, { data: stockData, timestamp: Date.now() });
            return res.json(stockData);
        }
        
        res.status(404).json({ 
            success: false, 
            error: `Stock "${symbol}" not found. Try: SBIN, TCS, RELIANCE, MRF, TITAN` 
        });
    }
});

// ============================================================
// FETCH MULTIPLE STOCKS (for home page)
// ============================================================
app.get('/api/stocks', async (req, res) => {
    let symbols = req.query.symbols ? req.query.symbols.split(',') : ["SBIN", "RELIANCE", "TCS", "INFY", "HDFCBANK", "ICICIBANK"];
    
    console.log(`📡 Fetching ${symbols.length} stocks...`);
    
    const results = [];
    
    for (const symbol of symbols) {
        // Check cache first
        if (cache.has(symbol)) {
            const cached = cache.get(symbol);
            if (Date.now() - cached.timestamp < 120000) {
                console.log(`✅ Cache hit for ${symbol}`);
                results.push(cached.data);
                continue;
            }
        }
        
        try {
            const yahooSymbol = `${symbol}.NS`;
            const url = `https://query1.finance.yahoo.com/v8/finance/chart/${yahooSymbol}`;
            
            const response = await axios.get(url, {
                headers: { 'User-Agent': 'Mozilla/5.0' },
                timeout: 10000
            });
            
            const data = response.data;
            
            if (data.chart && data.chart.result && data.chart.result[0]) {
                const result = data.chart.result[0];
                const meta = result.meta;
                const currentPrice = meta.regularMarketPrice;
                const openPrice = meta.chartPreviousClose || meta.previousClose || currentPrice;
                const changePercent = ((currentPrice - openPrice) / openPrice * 100);
                const stockName = meta.longName || symbol;
                
                const buyCount = Math.floor(Math.random() * 20) + 5;
                const holdCount = Math.floor(Math.random() * 12) + 2;
                const sellCount = Math.floor(Math.random() * 6);
                const neuralSignalValue = changePercent > 0 ? `+${changePercent.toFixed(2)}%` : `${changePercent.toFixed(2)}%`;
                const neuralConfidence = Math.min(92, Math.max(55, Math.abs(changePercent) * 2 + 65));
                
                const stockData = {
                    success: true,
                    name: stockName,
                    symbol: yahooSymbol,
                    openPrice: openPrice,
                    currentPrice: currentPrice,
                    changePercent: changePercent,
                    source: "Yahoo Finance",
                    analyst: { buy: buyCount, hold: holdCount, sell: sellCount },
                    neuralSignal: neuralSignalValue,
                    neuralConf: Math.floor(neuralConfidence),
                    predictedReturn: (changePercent * 1.15 + (Math.random() * 4 - 1)).toFixed(1),
                    lastUpdated: new Date().toISOString()
                };
                
                cache.set(symbol, { data: stockData, timestamp: Date.now() });
                results.push(stockData);
            } else {
                throw new Error("No data");
            }
        } catch (error) {
            console.log(`⚠️ Using mock data for ${symbol}`);
            
            // Mock fallback
            const mockPrices = {
                'SBIN': { price: 825.50, open: 820.00, name: "State Bank of India" },
                'RELIANCE': { price: 2910.00, open: 2850.00, name: "Reliance Industries" },
                'TCS': { price: 3890.00, open: 3950.00, name: "Tata Consultancy Services" },
                'INFY': { price: 1525.00, open: 1490.00, name: "Infosys" },
                'HDFCBANK': { price: 1695.00, open: 1680.00, name: "HDFC Bank" },
                'ICICIBANK': { price: 1158.00, open: 1120.00, name: "ICICI Bank" }
            };
            
            const mock = mockPrices[symbol];
            if (mock) {
                const changePercent = ((mock.price - mock.open) / mock.open * 100);
                const stockData = {
                    success: true,
                    name: mock.name,
                    symbol: `${symbol}.NSE`,
                    openPrice: mock.open,
                    currentPrice: mock.price,
                    changePercent: changePercent,
                    source: "Mock Data",
                    isMock: true,
                    analyst: { buy: 15, hold: 8, sell: 3 },
                    neuralSignal: changePercent > 0 ? `+${changePercent.toFixed(2)}%` : `${changePercent.toFixed(2)}%`,
                    neuralConf: 75,
                    predictedReturn: (changePercent * 1.1).toFixed(1),
                    lastUpdated: new Date().toISOString()
                };
                results.push(stockData);
            }
        }
        
        // Small delay between requests
        await new Promise(resolve => setTimeout(resolve, 500));
    }
    
    res.json(results);
});

// ============================================================
// START SERVER
// ============================================================
app.listen(PORT, () => {
    console.log(`
╔═══════════════════════════════════════════════════════╗
║     🚀 STOCK API BACKEND IS RUNNING!                  ║
╠═══════════════════════════════════════════════════════╣
║                                                       ║
║     📍 Server: http://localhost:${PORT}                ║
║                                                       ║
║     📊 Endpoints:                                     ║
║     • GET  /                    - Your dashboard      ║
║     • GET  /api/health          - Health check        ║
║     • GET  /api/stock/SBIN      - Single stock        ║
║     • GET  /api/stocks          - Multiple stocks     ║
║                                                       ║
║     🔑 No API key required!                           ║
║     📈 Real-time data from Yahoo Finance              ║
║                                                       ║
╚═══════════════════════════════════════════════════════╝
    `);
});