let currentCrawlId = null;
let statusInterval = null;

// Load history on page load
document.addEventListener('DOMContentLoaded', function() {
    loadHistory();
});

function showStatus(message, type = 'info') {
    const statusEl = document.getElementById('status');
    statusEl.textContent = message;
    statusEl.className = `status ${type}`;
    statusEl.style.display = 'block';
}

function hideStatus() {
    document.getElementById('status').style.display = 'none';
}

function showProgress() {
    document.getElementById('progress').style.display = 'block';
}

function hideProgress() {
    document.getElementById('progress').style.display = 'none';
}

function updateProgress(completed, total) {
    const percentage = total > 0 ? (completed / total) * 100 : 0;
    document.getElementById('progressBar').style.width = `${percentage}%`;
}

async function startAnalysis() {
    const urlInput = document.getElementById('urlInput');
    const analyzeBtn = document.getElementById('analyzeBtn');
    const url = urlInput.value.trim();
    
    if (!url) {
        showStatus('Please enter a valid URL', 'error');
        return;
    }
    
    try {
        analyzeBtn.disabled = true;
        showStatus('Starting analysis...', 'info');
        hideProgress();
        document.getElementById('results').style.display = 'none';
        document.getElementById('history').style.display = 'none';
        document.getElementById('pageSelection').style.display = 'none';
        
        const response = await fetch('/api/crawl', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ url })
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || 'Analysis failed');
        }
        
        currentCrawlId = data.crawlId;
        showStatus('Crawling website for pages...', 'info');
        showProgress();
        
        // Start polling for status updates
        statusInterval = setInterval(checkStatus, 2000);
        
    } catch (error) {
        showStatus(`Error: ${error.message}`, 'error');
        analyzeBtn.disabled = false;
    }
}

async function checkStatus() {
    if (!currentCrawlId) return;
    
    try {
        const response = await fetch(`/api/status/${currentCrawlId}`);
        const status = await response.json();
        
        if (!status) {
            showStatus('Analysis not found', 'error');
            stopPolling();
            return;
        }
        
        switch (status.status) {
            case 'crawling':
                showStatus('Discovering pages on the website...', 'info');
                break;
                
            case 'pages_ready':
                showStatus('Pages discovered! Select which ones to analyze.', 'success');
                hideProgress();
                stopPolling();
                await showPageSelection(currentCrawlId);
                break;
                
            case 'analyzing':
                showStatus(`Analyzing pages: ${status.completed_pages}/${status.total_pages}`, 'info');
                updateProgress(status.completed_pages, status.total_pages);
                break;
                
            case 'completed':
                showStatus('Analysis completed successfully!', 'success');
                hideProgress();
                stopPolling();
                await loadResults();
                // Refresh history to show the new analysis
                loadHistory();
                break;
                
            case 'error':
                showStatus(`Analysis failed: ${status.error_message}`, 'error');
                hideProgress();
                stopPolling();
                break;
        }
        
    } catch (error) {
        showStatus(`Error checking status: ${error.message}`, 'error');
        stopPolling();
    }
}

function stopPolling() {
    if (statusInterval) {
        clearInterval(statusInterval);
        statusInterval = null;
    }
    document.getElementById('analyzeBtn').disabled = false;
}

async function loadResults() {
    if (!currentCrawlId) return;
    
    try {
        const response = await fetch(`/api/results/${currentCrawlId}`);
        const results = await response.json();
        
        displayResults(results);
        
    } catch (error) {
        showStatus(`Error loading results: ${error.message}`, 'error');
    }
}

function displayResults(results) {
    const resultsEl = document.getElementById('results');
    const resultsCountEl = document.getElementById('resultsCount');
    const resultsContentEl = document.getElementById('resultsContent');
    
    const successCount = results.filter(r => !r.error_message).length;
    const errorCount = results.filter(r => r.error_message).length;
    
    resultsCountEl.innerHTML = `
        ${results.length} pages analyzed 
        <span style="color: #4caf50;">(${successCount} successful</span>, 
        <span style="color: #f44336;">${errorCount} failed)</span>
    `;
    resultsContentEl.innerHTML = '';
    
    results.forEach(result => {
        const resultEl = document.createElement('div');
        resultEl.className = 'result-item';
        
        if (result.error_message) {
            resultEl.innerHTML = `
                <div class="result-url">${result.url}</div>
                <div class="error-message">
                    <strong>Analysis Failed:</strong> ${result.error_message}
                    <br><small>This page may have restrictions or the PageSpeed API encountered an issue.</small>
                </div>
            `;
        } else {
            resultEl.innerHTML = `
                <div class="result-url">${result.url}</div>
                <div class="scores">
                    <div class="score ${getScoreClass(result.performance_score)}" data-tooltip="Overall Performance Score (0-100)">
                        Performance<br>${result.performance_score || 'N/A'}
                    </div>
                    <div class="score ${getFCPClass(parseFloat(result.first_contentful_paint))}" data-tooltip="First Contentful Paint - Good: ≤1.8s, Poor: >3.0s">
                        FCP<br>${result.first_contentful_paint || 'N/A'}
                    </div>
                    <div class="score ${getLCPClass(parseFloat(result.largest_contentful_paint))}" data-tooltip="Largest Contentful Paint - Good: ≤2.5s, Poor: >4.0s">
                        LCP<br>${result.largest_contentful_paint || 'N/A'}
                    </div>
                    <div class="score ${getCLSClass(parseFloat(result.cumulative_layout_shift))}" data-tooltip="Cumulative Layout Shift - Good: ≤0.1, Poor: >0.25">
                        CLS<br>${result.cumulative_layout_shift || 'N/A'}
                    </div>
                </div>
                <div class="metrics">
                    <div>First Contentful Paint: ${result.first_contentful_paint || 'N/A'}</div>
                    <div>Largest Contentful Paint: ${result.largest_contentful_paint || 'N/A'}</div>
                    <div>Cumulative Layout Shift: ${result.cumulative_layout_shift || 'N/A'}</div>
                    <div>Total Blocking Time: ${result.total_blocking_time || 'N/A'}</div>
                    <div>Speed Index: ${result.speed_index || 'N/A'}</div>
                    <div>Time to Interactive: ${result.time_to_interactive || 'N/A'}</div>
                    <div>First Meaningful Paint: ${result.first_meaningful_paint || 'N/A'}</div>
                </div>
            `;
        }
        
        resultsContentEl.appendChild(resultEl);
    });
    
    resultsEl.style.display = 'block';
    document.getElementById('resultsTitle').textContent = 'Analysis Results';
}

function getScoreClass(score) {
    if (!score) return '';
    if (score >= 90) return 'good';
    if (score >= 50) return 'needs-improvement';
    return 'poor';
}

// Core Web Vitals scoring functions based on Google's thresholds
function getFCPClass(fcp) {
    if (!fcp) return '';
    if (fcp <= 1.8) return 'good';
    if (fcp <= 3.0) return 'needs-improvement';
    return 'poor';
}

function getLCPClass(lcp) {
    if (!lcp) return '';
    if (lcp <= 2.5) return 'good';
    if (lcp <= 4.0) return 'needs-improvement';
    return 'poor';
}

function getCLSClass(cls) {
    if (cls === null || cls === undefined) return '';
    if (cls <= 0.1) return 'good';
    if (cls <= 0.25) return 'needs-improvement';
    return 'poor';
}

async function loadHistory() {
    try {
        const response = await fetch('/api/history');
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const history = await response.json();
        
        // Ensure history is an array
        if (!Array.isArray(history)) {
            console.error('History response is not an array:', history);
            throw new Error('Invalid history data format');
        }
        
        displayHistory(history);
        
    } catch (error) {
        console.error('Error loading history:', error);
        document.getElementById('historyContent').innerHTML = 
            `<div class="error-message">Error loading history: ${error.message}</div>`;
    }
}

function displayHistory(history) {
    const historyContentEl = document.getElementById('historyContent');
    
    // Double-check that history is an array
    if (!Array.isArray(history)) {
        console.error('displayHistory called with non-array:', history);
        historyContentEl.innerHTML = `<div class="error-message">Invalid history data</div>`;
        return;
    }
    
    if (history.length === 0) {
        historyContentEl.innerHTML = `
            <div style="text-align: center; padding: 40px; color: #666;">
                <h3>No analyses yet</h3>
                <p>Start by analyzing your first website above!</p>
            </div>
        `;
        return;
    }
    
    historyContentEl.innerHTML = '';
    
    history.forEach(item => {
        const historyEl = document.createElement('div');
        historyEl.className = 'history-item';
        historyEl.onclick = () => loadAnalysis(item.crawl_id, item.sample_url);
        
        const statusClass = `status-${item.status}`;
        const successRate = item.total_analyzed > 0 ? 
            Math.round((item.successful_analyzed / item.total_analyzed) * 100) : 0;
        
        historyEl.innerHTML = `
            <div class="history-header">
                <div class="history-url">${item.sample_url || 'Unknown URL'}</div>
                <div class="history-date">
                    <span class="status-badge ${statusClass}">${item.status}</span>
                    ${new Date(item.created_at).toLocaleDateString()} ${new Date(item.created_at).toLocaleTimeString()}
                </div>
            </div>
            <div class="history-stats">
                <div class="history-stat">
                    <div class="history-stat-value">${item.total_pages || 0}</div>
                    <div class="history-stat-label">Pages Found</div>
                </div>
                <div class="history-stat">
                    <div class="history-stat-value">${item.total_analyzed || 0}</div>
                    <div class="history-stat-label">Analyzed</div>
                </div>
                <div class="history-stat">
                    <div class="history-stat-value">${successRate}%</div>
                    <div class="history-stat-label">Success Rate</div>
                </div>
                <div class="history-stat">
                    <div class="history-stat-value">${item.avg_performance || 'N/A'}</div>
                    <div class="history-stat-label">Avg Performance</div>
                </div>
            </div>
        `;
        
        historyContentEl.appendChild(historyEl);
    });
}

async function loadAnalysis(crawlId, url) {
    try {
        showStatus('Loading analysis results...', 'info');
        
        const response = await fetch(`/api/results/${crawlId}`);
        const results = await response.json();
        
        // Hide history and show results
        document.getElementById('history').style.display = 'none';
        document.getElementById('results').style.display = 'block';
        document.getElementById('resultsTitle').textContent = `Analysis Results - ${url}`;
        
        displayResults(results);
        hideStatus();
        
    } catch (error) {
        showStatus(`Error loading analysis: ${error.message}`, 'error');
    }
}

async function showPageSelection(crawlId) {
    try {
        const response = await fetch(`/api/pages/${crawlId}`);
        const pages = await response.json();
        
        displayPageSelection(pages, crawlId);
        
        // Hide other sections and show page selection
        document.getElementById('history').style.display = 'none';
        document.getElementById('results').style.display = 'none';
        document.getElementById('pageSelection').style.display = 'block';
        
    } catch (error) {
        showStatus(`Error loading pages: ${error.message}`, 'error');
    }
}

function displayPageSelection(pages, crawlId) {
    const pageSelectionEl = document.getElementById('pageSelection');
    const pageSelectionCountEl = document.getElementById('pageSelectionCount');
    const pageSelectionContentEl = document.getElementById('pageSelectionContent');
    
    pageSelectionCountEl.textContent = `${pages.length} pages discovered`;
    
    // Store crawlId for later use
    pageSelectionEl.dataset.crawlId = crawlId;
    
    pageSelectionContentEl.innerHTML = `
        <div class="selection-summary">
            <strong>Select the pages you want to analyze with PageSpeed Insights.</strong><br>
            <small>Tip: Analyzing fewer pages saves API quota and completes faster.</small>
        </div>
    `;
    
    pages.forEach((page, index) => {
        const pageEl = document.createElement('div');
        pageEl.className = 'page-item';
        
        pageEl.innerHTML = `
            <input type="checkbox" class="page-checkbox" id="page-${index}" value="${page}" checked>
            <label for="page-${index}" class="page-url">${page}</label>
        `;
        
        pageSelectionContentEl.appendChild(pageEl);
    });
    
    updateSelectionCount();
}

function selectAllPages() {
    const checkboxes = document.querySelectorAll('.page-checkbox');
    const allChecked = Array.from(checkboxes).every(cb => cb.checked);
    
    checkboxes.forEach(cb => {
        cb.checked = !allChecked;
    });
    
    updateSelectionCount();
    
    const btn = document.getElementById('selectAllBtn');
    btn.textContent = allChecked ? 'Select All' : 'Deselect All';
}

function updateSelectionCount() {
    const checkboxes = document.querySelectorAll('.page-checkbox');
    const selectedCount = Array.from(checkboxes).filter(cb => cb.checked).length;
    const totalCount = checkboxes.length;
    
    document.getElementById('pageSelectionCount').textContent = 
        `${selectedCount} of ${totalCount} pages selected`;
    
    // Update button states
    const analyzeBtn = document.getElementById('analyzeSelectedBtn');
    analyzeBtn.disabled = selectedCount === 0;
    analyzeBtn.textContent = selectedCount === 0 ? 'Select Pages First' : `Analyze ${selectedCount} Pages`;
}

async function analyzeSelectedPages() {
    const crawlId = document.getElementById('pageSelection').dataset.crawlId;
    const checkboxes = document.querySelectorAll('.page-checkbox:checked');
    const selectedUrls = Array.from(checkboxes).map(cb => cb.value);
    
    if (selectedUrls.length === 0) {
        showStatus('Please select at least one page to analyze', 'error');
        return;
    }
    
    try {
        showStatus(`Starting analysis of ${selectedUrls.length} pages...`, 'info');
        showProgress();
        
        // Hide page selection and start analysis
        document.getElementById('pageSelection').style.display = 'none';
        
        const response = await fetch('/api/analyze', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ crawlId, selectedUrls })
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || 'Analysis failed');
        }
        
        // Start polling for analysis progress
        currentCrawlId = crawlId;
        statusInterval = setInterval(checkStatus, 2000);
        
    } catch (error) {
        showStatus(`Error: ${error.message}`, 'error');
        document.getElementById('pageSelection').style.display = 'block';
    }
}

function showHistory() {
    document.getElementById('results').style.display = 'none';
    document.getElementById('pageSelection').style.display = 'none';
    document.getElementById('history').style.display = 'block';
    hideStatus();
    loadHistory(); // Refresh the history
}

// Add event listeners for checkbox changes
document.addEventListener('change', function(e) {
    if (e.target.classList.contains('page-checkbox')) {
        updateSelectionCount();
        
        // Update select all button text
        const checkboxes = document.querySelectorAll('.page-checkbox');
        const allChecked = Array.from(checkboxes).every(cb => cb.checked);
        document.getElementById('selectAllBtn').textContent = allChecked ? 'Deselect All' : 'Select All';
    }
});

// Allow Enter key to trigger analysis
document.getElementById('urlInput').addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        startAnalysis();
    }
});