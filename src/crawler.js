const axios = require('axios');
const cheerio = require('cheerio');
const { URL } = require('url');

class WebCrawler {
  constructor() {
    this.visited = new Set();
    this.toVisit = [];
    this.baseUrl = '';
    this.maxPages = 50; // Limit to prevent infinite crawling
  }

  async crawlSite(startUrl) {
    this.visited.clear();
    this.toVisit = [];
    
    try {
      const url = new URL(startUrl);
      this.baseUrl = `${url.protocol}//${url.hostname}`;
      this.toVisit.push(startUrl);
      
      const pages = [];
      
      while (this.toVisit.length > 0 && pages.length < this.maxPages) {
        const currentUrl = this.toVisit.shift();
        
        if (this.visited.has(currentUrl)) {
          continue;
        }
        
        this.visited.add(currentUrl);
        pages.push(currentUrl);
        
        try {
          const links = await this.extractLinks(currentUrl);
          this.toVisit.push(...links);
        } catch (error) {
          console.warn(`Failed to crawl ${currentUrl}:`, error.message);
        }
      }
      
      return pages;
    } catch (error) {
      throw new Error(`Invalid URL: ${startUrl}`);
    }
  }

  async extractLinks(url) {
    try {
      const response = await axios.get(url, {
        timeout: 15000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        },
        maxRedirects: 5
      });
      
      const $ = cheerio.load(response.data);
      const links = [];
      
      $('a[href]').each((_, element) => {
        const href = $(element).attr('href');
        const absoluteUrl = this.resolveUrl(href, url);
        
        if (this.isValidUrl(absoluteUrl)) {
          links.push(absoluteUrl);
        }
      });
      
      return [...new Set(links)]; // Remove duplicates
    } catch (error) {
      throw new Error(`Failed to fetch ${url}: ${error.message}`);
    }
  }

  resolveUrl(href, baseUrl) {
    try {
      return new URL(href, baseUrl).href;
    } catch {
      return null;
    }
  }

  isValidUrl(url) {
    if (!url) return false;
    
    try {
      const urlObj = new URL(url);
      
      // Only crawl pages from the same domain
      if (!url.startsWith(this.baseUrl)) {
        return false;
      }
      
      // Skip non-HTML resources
      const skipExtensions = ['.pdf', '.jpg', '.jpeg', '.png', '.gif', '.css', '.js', '.xml', '.zip'];
      if (skipExtensions.some(ext => urlObj.pathname.toLowerCase().endsWith(ext))) {
        return false;
      }
      
      // Skip already visited URLs
      if (this.visited.has(url)) {
        return false;
      }
      
      return true;
    } catch {
      return false;
    }
  }
}

module.exports = {
  crawlSite: async (url) => {
    const crawler = new WebCrawler();
    return await crawler.crawlSite(url);
  }
};