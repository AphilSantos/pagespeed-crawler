const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const crawler = require('./src/crawler');
const database = require('./src/database');
const pagespeed = require('./src/pagespeed');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Initialize database
database.init();

// Routes
app.post('/api/crawl', async (req, res) => {
  try {
    const { url } = req.body;
    
    if (!url) {
      return res.status(400).json({ error: 'URL is required' });
    }

    // Start crawling process
    const crawlId = Date.now().toString();
    res.json({ crawlId, message: 'Crawling started', status: 'crawling' });

    // Run crawling in background
    crawlSite(url, crawlId);
    
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/analyze', async (req, res) => {
  try {
    const { crawlId, selectedUrls } = req.body;
    
    if (!crawlId || !selectedUrls || !Array.isArray(selectedUrls)) {
      return res.status(400).json({ error: 'Crawl ID and selected URLs are required' });
    }

    // Start analysis in background
    analyzeSelectedPages(crawlId, selectedUrls);
    
    res.json({ message: 'Analysis started', status: 'analyzing' });
    
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/results/:crawlId', async (req, res) => {
  try {
    const { crawlId } = req.params;
    const results = await database.getResults(crawlId);
    res.json(results);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/status/:crawlId', async (req, res) => {
  try {
    const { crawlId } = req.params;
    const status = await database.getCrawlStatus(crawlId);
    res.json(status);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/history', async (req, res) => {
  try {
    const history = await database.getCrawlHistory();
    // Ensure we always return an array
    res.json(Array.isArray(history) ? history : []);
  } catch (error) {
    console.error('Error getting crawl history:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/pages/:crawlId', async (req, res) => {
  try {
    const { crawlId } = req.params;
    const pages = await database.getCrawledPages(crawlId);
    res.json(pages);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

async function crawlSite(url, crawlId) {
  try {
    // Update status to crawling
    await database.updateCrawlStatus(crawlId, 'crawling', 0, 0);
    await database.saveCrawlUrl(crawlId, url);
    
    // Crawl the website
    console.log(`Starting crawl for: ${url}`);
    const pages = await crawler.crawlSite(url);
    console.log(`Found ${pages.length} pages`);
    
    // Save discovered pages
    await database.saveCrawledPages(crawlId, pages);
    
    // Update status to pages_ready (ready for user selection)
    await database.updateCrawlStatus(crawlId, 'pages_ready', pages.length, 0);
    console.log(`Crawl completed for crawl ID: ${crawlId}`);
    
  } catch (error) {
    console.error('Crawling error:', error);
    await database.updateCrawlStatus(crawlId, 'error', 0, 0, error.message);
  }
}

async function analyzeSelectedPages(crawlId, selectedUrls) {
  try {
    // Update status to analyzing
    await database.updateCrawlStatus(crawlId, 'analyzing', selectedUrls.length, 0);
    
    // Analyze each selected page with PageSpeed Insights
    for (let i = 0; i < selectedUrls.length; i++) {
      const pageUrl = selectedUrls[i];
      console.log(`Analyzing page ${i + 1}/${selectedUrls.length}: ${pageUrl}`);
      
      try {
        const results = await pagespeed.analyzeUrl(pageUrl);
        await database.saveResult(crawlId, pageUrl, results);
        await database.updateCrawlStatus(crawlId, 'analyzing', selectedUrls.length, i + 1);
        console.log(`✓ Successfully analyzed: ${pageUrl}`);
      } catch (error) {
        console.error(`✗ Error analyzing ${pageUrl}:`, error.message);
        await database.saveResult(crawlId, pageUrl, { error: error.message });
        await database.updateCrawlStatus(crawlId, 'analyzing', selectedUrls.length, i + 1);
      }
      
      // Rate limiting - wait 2 seconds between requests to avoid hitting limits
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
    
    // Update status to completed
    await database.updateCrawlStatus(crawlId, 'completed', selectedUrls.length, selectedUrls.length);
    console.log(`Analysis completed for crawl ID: ${crawlId}`);
    
  } catch (error) {
    console.error('Analysis error:', error);
    await database.updateCrawlStatus(crawlId, 'error', 0, 0, error.message);
  }
}

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});