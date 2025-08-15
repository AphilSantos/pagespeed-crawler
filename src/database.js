const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'data', 'pagespeed.db');

let db;

function init() {
  // Create data directory if it doesn't exist
  const fs = require('fs');
  const dataDir = path.dirname(DB_PATH);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  db = new sqlite3.Database(DB_PATH);
  
  // Create tables
  db.serialize(() => {
    // Crawl status table
    db.run(`
      CREATE TABLE IF NOT EXISTS crawl_status (
        crawl_id TEXT PRIMARY KEY,
        original_url TEXT,
        status TEXT NOT NULL,
        total_pages INTEGER DEFAULT 0,
        completed_pages INTEGER DEFAULT 0,
        error_message TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Add original_url column if it doesn't exist (migration)
    db.run(`
      ALTER TABLE crawl_status ADD COLUMN original_url TEXT
    `, (err) => {
      if (err && !err.message.includes('duplicate column name')) {
        console.error('Error adding original_url column:', err);
      }
    });

    // Crawled pages table
    db.run(`
      CREATE TABLE IF NOT EXISTS crawled_pages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        crawl_id TEXT NOT NULL,
        url TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (crawl_id) REFERENCES crawl_status (crawl_id)
      )
    `);

    // Results table
    db.run(`
      CREATE TABLE IF NOT EXISTS pagespeed_results (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        crawl_id TEXT NOT NULL,
        url TEXT NOT NULL,
        performance_score INTEGER,
        fcp_score REAL,
        lcp_score REAL,
        cls_score REAL,
        first_contentful_paint TEXT,
        largest_contentful_paint TEXT,
        cumulative_layout_shift TEXT,
        total_blocking_time TEXT,
        speed_index TEXT,
        time_to_interactive TEXT,
        first_meaningful_paint TEXT,
        error_message TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (crawl_id) REFERENCES crawl_status (crawl_id)
      )
    `);

    // Add new columns for existing databases (migration)
    db.run(`ALTER TABLE pagespeed_results ADD COLUMN fcp_score REAL`, () => {});
    db.run(`ALTER TABLE pagespeed_results ADD COLUMN lcp_score REAL`, () => {});
    db.run(`ALTER TABLE pagespeed_results ADD COLUMN cls_score REAL`, () => {});
    db.run(`ALTER TABLE pagespeed_results ADD COLUMN time_to_interactive TEXT`, () => {});
    db.run(`ALTER TABLE pagespeed_results ADD COLUMN first_meaningful_paint TEXT`, () => {});
  });
}

async function updateCrawlStatus(crawlId, status, totalPages = 0, completedPages = 0, errorMessage = null) {
  return new Promise((resolve, reject) => {
    db.run(
      `INSERT OR REPLACE INTO crawl_status 
       (crawl_id, original_url, status, total_pages, completed_pages, error_message, updated_at) 
       VALUES (?, COALESCE((SELECT original_url FROM crawl_status WHERE crawl_id = ?), ''), ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
      [crawlId, crawlId, status, totalPages, completedPages, errorMessage],
      function(err) {
        if (err) reject(err);
        else resolve(this.changes);
      }
    );
  });
}

async function saveCrawlUrl(crawlId, url) {
  return new Promise((resolve, reject) => {
    db.run(
      `INSERT OR REPLACE INTO crawl_status 
       (crawl_id, original_url, status, total_pages, completed_pages, created_at, updated_at) 
       VALUES (?, ?, 'crawling', 0, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      [crawlId, url],
      function(err) {
        if (err) reject(err);
        else resolve(this.changes);
      }
    );
  });
}

async function saveCrawledPages(crawlId, pages) {
  return new Promise((resolve, reject) => {
    if (!pages || pages.length === 0) {
      resolve(0);
      return;
    }

    db.serialize(() => {
      db.run('BEGIN TRANSACTION', (err) => {
        if (err) {
          reject(err);
          return;
        }

        const stmt = db.prepare('INSERT INTO crawled_pages (crawl_id, url) VALUES (?, ?)');
        let completed = 0;
        let hasError = false;

        pages.forEach((page, index) => {
          stmt.run(crawlId, page, function(err) {
            if (err && !hasError) {
              hasError = true;
              stmt.finalize();
              db.run('ROLLBACK');
              reject(err);
              return;
            }
            
            completed++;
            if (completed === pages.length && !hasError) {
              stmt.finalize((err) => {
                if (err) {
                  db.run('ROLLBACK');
                  reject(err);
                } else {
                  db.run('COMMIT', (err) => {
                    if (err) reject(err);
                    else resolve(pages.length);
                  });
                }
              });
            }
          });
        });
      });
    });
  });
}

async function getCrawledPages(crawlId) {
  return new Promise((resolve, reject) => {
    db.all(
      'SELECT url FROM crawled_pages WHERE crawl_id = ? ORDER BY created_at',
      [crawlId],
      (err, rows) => {
        if (err) reject(err);
        else resolve(rows.map(row => row.url));
      }
    );
  });
}

async function getCrawlStatus(crawlId) {
  return new Promise((resolve, reject) => {
    db.get(
      'SELECT * FROM crawl_status WHERE crawl_id = ?',
      [crawlId],
      (err, row) => {
        if (err) reject(err);
        else resolve(row);
      }
    );
  });
}

async function saveResult(crawlId, url, result) {
  return new Promise((resolve, reject) => {
    if (result.error) {
      // Save error result
      db.run(
        `INSERT INTO pagespeed_results 
         (crawl_id, url, error_message) 
         VALUES (?, ?, ?)`,
        [crawlId, url, result.error],
        function(err) {
          if (err) reject(err);
          else resolve(this.lastID);
        }
      );
    } else {
      // Save successful result
      db.run(
        `INSERT INTO pagespeed_results 
         (crawl_id, url, performance_score, fcp_score, lcp_score, cls_score,
          first_contentful_paint, largest_contentful_paint, cumulative_layout_shift, 
          total_blocking_time, speed_index, time_to_interactive, first_meaningful_paint) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          crawlId, url, 
          result.scores.performance, result.scores.fcp, result.scores.lcp, result.scores.cls,
          result.metrics.firstContentfulPaint, result.metrics.largestContentfulPaint,
          result.metrics.cumulativeLayoutShift, result.metrics.totalBlockingTime,
          result.metrics.speedIndex, result.metrics.timeToInteractive, result.metrics.firstMeaningfulPaint
        ],
        function(err) {
          if (err) reject(err);
          else resolve(this.lastID);
        }
      );
    }
  });
}

async function getResults(crawlId) {
  return new Promise((resolve, reject) => {
    db.all(
      'SELECT * FROM pagespeed_results WHERE crawl_id = ? ORDER BY created_at',
      [crawlId],
      (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      }
    );
  });
}

async function getCrawlHistory() {
  return new Promise((resolve, reject) => {
    db.all(
      `SELECT 
        cs.*,
        COUNT(pr.id) as total_analyzed,
        COUNT(CASE WHEN pr.error_message IS NULL THEN 1 END) as successful_analyzed,
        COUNT(CASE WHEN pr.error_message IS NOT NULL THEN 1 END) as failed_analyzed,
        ROUND(AVG(CASE WHEN pr.performance_score IS NOT NULL THEN pr.performance_score END), 1) as avg_performance,
        COALESCE(cs.original_url, MIN(pr.url)) as sample_url
      FROM crawl_status cs
      LEFT JOIN pagespeed_results pr ON cs.crawl_id = pr.crawl_id
      GROUP BY cs.crawl_id
      ORDER BY cs.created_at DESC`,
      (err, rows) => {
        if (err) {
          console.error('Database error in getCrawlHistory:', err);
          reject(err);
        } else {
          console.log('getCrawlHistory returned:', rows ? rows.length : 'null', 'rows');
          resolve(rows || []);
        }
      }
    );
  });
}

module.exports = {
  init,
  updateCrawlStatus,
  saveCrawlUrl,
  saveCrawledPages,
  getCrawledPages,
  getCrawlStatus,
  saveResult,
  getResults,
  getCrawlHistory
};