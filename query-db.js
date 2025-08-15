#!/usr/bin/env node

/**
 * PageSpeed Crawler Database Query Tool
 * 
 * This utility script provides a command-line interface to query
 * the PageSpeed Crawler database and display results in a formatted way.
 * 
 * Usage: npm run query-db
 */

const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = path.join(__dirname, 'data', 'pagespeed.db');

console.log('📊 PageSpeed Crawler Database Contents\n');
console.log(`Database: ${DB_PATH}\n`);

// Check if database exists
const fs = require('fs');
if (!fs.existsSync(DB_PATH)) {
  console.error('❌ Database not found. Run the application first to create it.');
  process.exit(1);
}

const db = new sqlite3.Database(DB_PATH);

// Query crawl status
db.all('SELECT * FROM crawl_status ORDER BY created_at DESC', (err, rows) => {
  if (err) {
    console.error('Error querying crawl_status:', err);
    return;
  }
  
  console.log('🔍 CRAWL STATUS:');
  console.log('================');
  rows.forEach(row => {
    console.log(`Crawl ID: ${row.crawl_id}`);
    console.log(`Status: ${row.status}`);
    console.log(`Pages: ${row.completed_pages}/${row.total_pages}`);
    console.log(`Created: ${row.created_at}`);
    console.log(`Updated: ${row.updated_at}`);
    if (row.error_message) {
      console.log(`Error: ${row.error_message}`);
    }
    console.log('---');
  });
  
  // Query results for the latest crawl
  if (rows.length > 0) {
    const latestCrawlId = rows[0].crawl_id;
    console.log(`\n📈 ANALYSIS RESULTS (Crawl ID: ${latestCrawlId}):`);
    console.log('================================================');
    
    db.all('SELECT * FROM pagespeed_results WHERE crawl_id = ? ORDER BY created_at', [latestCrawlId], (err, results) => {
      if (err) {
        console.error('Error querying results:', err);
        return;
      }
      
      let successCount = 0;
      let errorCount = 0;
      
      results.forEach((result, index) => {
        console.log(`\n${index + 1}. ${result.url}`);
        
        if (result.error_message) {
          console.log(`   ❌ ERROR: ${result.error_message}`);
          errorCount++;
        } else {
          console.log(`   ✅ Performance: ${result.performance_score || 'N/A'}`);
          console.log(`   ♿ Accessibility: ${result.accessibility_score || 'N/A'}`);
          console.log(`   🏆 Best Practices: ${result.best_practices_score || 'N/A'}`);
          console.log(`   🔍 SEO: ${result.seo_score || 'N/A'}`);
          console.log(`   ⚡ FCP: ${result.first_contentful_paint || 'N/A'}`);
          console.log(`   🎯 LCP: ${result.largest_contentful_paint || 'N/A'}`);
          console.log(`   📏 CLS: ${result.cumulative_layout_shift || 'N/A'}`);
          successCount++;
        }
      });
      
      console.log(`\n📊 SUMMARY:`);
      console.log(`Total Pages: ${results.length}`);
      console.log(`Successful: ${successCount}`);
      console.log(`Failed: ${errorCount}`);
      console.log(`Success Rate: ${((successCount / results.length) * 100).toFixed(1)}%`);
      
      db.close();
    });
  } else {
    console.log('No crawl data found.');
    db.close();
  }
});