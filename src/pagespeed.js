const axios = require('axios');

const PAGESPEED_API_URL = 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed';

async function analyzeUrl(url, retries = 2) {
  const apiKey = process.env.PAGESPEED_API_KEY;
  
  if (!apiKey) {
    throw new Error('PageSpeed API key not configured');
  }

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const params = {
        url: url,
        key: apiKey,
        category: ['PERFORMANCE'], // Focus on performance only since other categories are unreliable
        strategy: 'DESKTOP', // Desktop tends to return more complete results
        locale: 'en'
      };

      const response = await axios.get(PAGESPEED_API_URL, { 
        params,
        timeout: 30000 // 30 second timeout
      });
      const data = response.data;

    // Check if we have valid lighthouse results
    if (!data.lighthouseResult || !data.lighthouseResult.categories) {
      throw new Error('Invalid PageSpeed API response - missing lighthouse results');
    }

    // Extract key metrics with safe access
    const lighthouse = data.lighthouseResult;
    const categories = lighthouse.categories;
    
    // Debug logging to see what categories are available
    console.log(`Available categories for ${url}:`, Object.keys(categories));
    
    // Helper function to extract numeric score from audit
    const getAuditScore = (auditKey) => {
      const audit = lighthouse.audits?.[auditKey];
      if (!audit) return null;
      
      // Convert score (0-1) to percentage, or use numericValue for metrics
      if (audit.score !== null && audit.score !== undefined) {
        return Math.round(audit.score * 100);
      }
      return null;
    };

    // Helper function to get metric value in seconds
    const getMetricInSeconds = (auditKey) => {
      const audit = lighthouse.audits?.[auditKey];
      if (!audit || !audit.numericValue) return null;
      return Math.round(audit.numericValue / 1000 * 10) / 10; // Convert ms to seconds, 1 decimal
    };

    const result = {
      url: url,
      timestamp: new Date().toISOString(),
      scores: {
        performance: categories.performance?.score ? Math.round(categories.performance.score * 100) : null,
        fcp: getMetricInSeconds('first-contentful-paint'), // First Contentful Paint in seconds
        lcp: getMetricInSeconds('largest-contentful-paint'), // Largest Contentful Paint in seconds
        cls: lighthouse.audits?.['cumulative-layout-shift']?.numericValue || null // CLS score (already 0-1 scale)
      },
      metrics: {
        firstContentfulPaint: lighthouse.audits?.['first-contentful-paint']?.displayValue || 'N/A',
        largestContentfulPaint: lighthouse.audits?.['largest-contentful-paint']?.displayValue || 'N/A',
        cumulativeLayoutShift: lighthouse.audits?.['cumulative-layout-shift']?.displayValue || 'N/A',
        totalBlockingTime: lighthouse.audits?.['total-blocking-time']?.displayValue || 'N/A',
        speedIndex: lighthouse.audits?.['speed-index']?.displayValue || 'N/A',
        timeToInteractive: lighthouse.audits?.['interactive']?.displayValue || 'N/A',
        firstMeaningfulPaint: lighthouse.audits?.['first-meaningful-paint']?.displayValue || 'N/A'
      },
      loadingExperience: data.loadingExperience || null
    };
    
    // Debug logging to see what scores we extracted
    console.log(`Extracted scores for ${url}:`, result.scores);

      return result;
      
    } catch (error) {
      // If this is the last attempt, throw the error
      if (attempt === retries) {
        if (error.response) {
          const errorMsg = error.response.data?.error?.message || error.response.statusText;
          throw new Error(`PageSpeed API error: ${errorMsg}`);
        }
        throw new Error(`Network error: ${error.message}`);
      }
      
      // Wait before retrying (exponential backoff)
      const waitTime = Math.pow(2, attempt) * 1000;
      console.log(`Attempt ${attempt + 1} failed for ${url}, retrying in ${waitTime}ms...`);
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
  }
}

module.exports = {
  analyzeUrl
};