# PageSpeed Crawler 🚀

A powerful web application that crawls websites and analyzes their performance using Google's PageSpeed Insights API. Get comprehensive performance insights for all pages on any website with an intuitive interface and detailed reporting.

![PageSpeed Crawler Demo](https://img.shields.io/badge/Status-Production%20Ready-brightgreen)
![Node.js](https://img.shields.io/badge/Node.js-18%2B-green)
![License](https://img.shields.io/badge/License-MIT-blue)

## ✨ Features

### 🕷️ **Smart Web Crawler**
- Automatically discovers all pages on a website
- Respects robots.txt and follows internal links only
- Configurable crawl depth and page limits
- Handles redirects and complex site structures

### 📊 **Performance Analysis**
- **Core Web Vitals**: FCP, LCP, CLS with Google's official thresholds
- **Performance Scores**: Overall performance ratings (0-100)
- **Detailed Metrics**: Speed Index, Time to Interactive, Total Blocking Time
- **Real User Data**: Chrome User Experience Report integration

### 🎯 **Two-Step Process**
1. **Crawl & Discover**: Find all pages without using API quota
2. **Select & Analyze**: Choose specific pages to analyze for cost control

### 💾 **Data Management**
- SQLite database for reliable local storage
- Analysis history with success/failure tracking
- Export capabilities for reporting
- Persistent storage across sessions

### 🖥️ **Modern Interface**
- Clean, responsive web interface
- Real-time progress tracking
- Interactive results with color-coded metrics
- Hover tooltips with performance thresholds
- Mobile-friendly design

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- Google Cloud account for PageSpeed Insights API

### Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/yourusername/pagespeed-crawler.git
   cd pagespeed-crawler
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Get PageSpeed Insights API Key**:
   - Visit [Google Cloud Console](https://console.cloud.google.com/)
   - Create a new project or select existing one
   - Enable the PageSpeed Insights API
   - Create credentials (API key)
   - Copy your API key

4. **Configure environment**:
   ```bash
   cp .env.example .env
   ```
   Edit `.env` with your API key:
   ```env
   PAGESPEED_API_KEY=your_google_api_key_here
   PORT=3000
   ```

5. **Start the application**:
   ```bash
   npm start
   ```

6. **Open your browser**:
   Navigate to `http://localhost:3000`

## 📖 Usage Guide

### Basic Workflow
1. **Enter URL**: Input any website URL (e.g., `https://example.com`)
2. **Crawl Pages**: App discovers all internal pages automatically
3. **Select Pages**: Choose which pages to analyze (saves API quota)
4. **View Results**: Get detailed performance insights with actionable data

### Understanding Results

#### Performance Scores
- **🟢 Good (90-100)**: Excellent performance
- **🟡 Needs Improvement (50-89)**: Room for optimization  
- **🔴 Poor (0-49)**: Significant issues need attention

#### Core Web Vitals Thresholds
- **FCP (First Contentful Paint)**
  - 🟢 Good: ≤ 1.8s
  - 🟡 Needs Improvement: 1.8s - 3.0s
  - 🔴 Poor: > 3.0s

- **LCP (Largest Contentful Paint)**
  - 🟢 Good: ≤ 2.5s
  - 🟡 Needs Improvement: 2.5s - 4.0s
  - 🔴 Poor: > 4.0s

- **CLS (Cumulative Layout Shift)**
  - 🟢 Good: ≤ 0.1
  - 🟡 Needs Improvement: 0.1 - 0.25
  - 🔴 Poor: > 0.25

## 🛠️ Configuration

### Environment Variables
```env
PAGESPEED_API_KEY=your_google_api_key    # Required: Google PageSpeed Insights API key
PORT=3000                                # Optional: Server port (default: 3000)
```

### Crawler Settings
Edit `src/crawler.js` to customize:
```javascript
this.maxPages = 50;        // Maximum pages to crawl
timeout: 15000,            // Request timeout (ms)
maxRedirects: 5            // Maximum redirects to follow
```

### Analysis Settings  
Edit `src/pagespeed.js` to customize:
```javascript
strategy: 'DESKTOP',       // 'MOBILE' or 'DESKTOP'
locale: 'en',             // Analysis locale
timeout: 30000            // API timeout (ms)
```

## 📊 API Reference

### Endpoints

#### `POST /api/crawl`
Start website crawling
```json
{
  "url": "https://example.com"
}
```

#### `POST /api/analyze`  
Analyze selected pages
```json
{
  "crawlId": "1234567890",
  "selectedUrls": ["https://example.com", "https://example.com/about"]
}
```

#### `GET /api/status/:crawlId`
Get crawl/analysis status
```json
{
  "status": "analyzing",
  "total_pages": 10,
  "completed_pages": 7
}
```

#### `GET /api/results/:crawlId`
Get analysis results
```json
[
  {
    "url": "https://example.com",
    "performance_score": 85,
    "first_contentful_paint": "1.2 s",
    "largest_contentful_paint": "2.1 s",
    "cumulative_layout_shift": "0.05"
  }
]
```

#### `GET /api/history`
Get analysis history
```json
[
  {
    "crawl_id": "1234567890",
    "original_url": "https://example.com",
    "status": "completed",
    "total_pages": 10,
    "avg_performance": 78.5
  }
]
```

## 🗄️ Database Schema

### Tables

#### `crawl_status`
| Column | Type | Description |
|--------|------|-------------|
| crawl_id | TEXT | Unique crawl identifier |
| original_url | TEXT | Starting URL |
| status | TEXT | Current status |
| total_pages | INTEGER | Pages discovered |
| completed_pages | INTEGER | Pages analyzed |
| created_at | DATETIME | Crawl start time |

#### `crawled_pages`
| Column | Type | Description |
|--------|------|-------------|
| crawl_id | TEXT | Links to crawl_status |
| url | TEXT | Discovered page URL |
| created_at | DATETIME | Discovery time |

#### `pagespeed_results`
| Column | Type | Description |
|--------|------|-------------|
| crawl_id | TEXT | Links to crawl_status |
| url | TEXT | Analyzed page URL |
| performance_score | INTEGER | Performance score (0-100) |
| fcp_score | REAL | First Contentful Paint (seconds) |
| lcp_score | REAL | Largest Contentful Paint (seconds) |
| cls_score | REAL | Cumulative Layout Shift |
| first_contentful_paint | TEXT | FCP display value |
| largest_contentful_paint | TEXT | LCP display value |
| cumulative_layout_shift | TEXT | CLS display value |
| total_blocking_time | TEXT | TBT display value |
| speed_index | TEXT | Speed Index display value |
| time_to_interactive | TEXT | TTI display value |
| error_message | TEXT | Error if analysis failed |

## 🔧 Development

### Scripts
```bash
npm start          # Start production server
npm run dev        # Start with nodemon (auto-restart)
npm test           # Run tests (if implemented)
```

### Project Structure
```
pagespeed-crawler/
├── src/
│   ├── crawler.js      # Web crawling logic
│   ├── pagespeed.js    # PageSpeed Insights API
│   └── database.js     # SQLite database operations
├── public/
│   ├── index.html      # Web interface
│   └── app.js         # Frontend JavaScript
├── data/              # SQLite database files (gitignored)
├── server.js          # Express server
├── package.json       # Dependencies and scripts
└── README.md         # This file
```

## 🚨 Limitations & Considerations

### API Limitations
- **Daily Quota**: Google PageSpeed Insights has daily limits
- **Rate Limiting**: Built-in delays prevent hitting rate limits
- **Incomplete Data**: Some metrics may not be available for all pages

### Crawling Limitations  
- **Same Domain Only**: Only crawls pages from the starting domain
- **HTML Pages Only**: Skips images, PDFs, and other non-HTML resources
- **JavaScript Rendering**: May miss dynamically loaded content
- **Page Limit**: Default 50 pages per crawl (configurable)

### Performance Considerations
- **Large Sites**: Consider crawling in batches for very large websites
- **API Costs**: Each PageSpeed analysis counts against your quota
- **Storage**: SQLite database grows with analysis history

## 🐛 Troubleshooting

### Common Issues

#### API Key Problems
```bash
Error: PageSpeed API key not configured
```
**Solution**: Ensure `.env` file exists with valid `PAGESPEED_API_KEY`

#### Rate Limiting
```bash
Error: PageSpeed API error: Rate limit exceeded
```
**Solution**: Wait and retry. App includes automatic retry logic.

#### Database Errors
```bash
Error: SQLITE_ERROR: database is locked
```
**Solution**: Ensure no other processes are accessing the database.

#### Network Timeouts
```bash
Error: Network error: timeout of 30000ms exceeded
```
**Solution**: Some pages may be slow or blocking automated requests.

### Debug Mode
Enable detailed logging:
```javascript
// In src/pagespeed.js, uncomment debug lines
console.log(`Available categories for ${url}:`, Object.keys(categories));
console.log(`Extracted scores for ${url}:`, result.scores);
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines
- Follow existing code style
- Add tests for new features
- Update documentation
- Ensure backward compatibility

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [Google PageSpeed Insights API](https://developers.google.com/speed/docs/insights/v5/get-started)
- [Lighthouse](https://github.com/GoogleChrome/lighthouse) for performance metrics
- [SQLite](https://www.sqlite.org/) for reliable data storage
- [Express.js](https://expressjs.com/) for the web framework

## 📞 Support

- 🐛 **Bug Reports**: [GitHub Issues](https://github.com/yourusername/pagespeed-crawler/issues)
- 💡 **Feature Requests**: [GitHub Discussions](https://github.com/yourusername/pagespeed-crawler/discussions)
- 📧 **Email**: your.email@example.com

---

**Made with ❤️ for web performance optimization**