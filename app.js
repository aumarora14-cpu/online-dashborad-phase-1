// Configuration - MUCH SIMPLER SETUP!
// Just export your Google Sheet as CSV and upload to the repo
const CONFIG = {
    // Path to your CSV file in the repository
    CSV_FILE: 'orders.csv',
    // Auto-refresh interval in milliseconds (5 seconds)
    AUTO_REFRESH_INTERVAL: 5000
};

// Global variables
let allOrders = [];
let filteredOrders = [];
let autoRefreshEnabled = true;
let autoRefreshInterval = null;
let statusChart = null;
let timelineChart = null;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    initializeEventListeners();
    fetchAndUpdateData();
    startAutoRefresh();
});

// Event Listeners
function initializeEventListeners() {
    document.getElementById('refreshBtn').addEventListener('click', refreshData);
    document.getElementById('autoRefreshToggle').addEventListener('click', toggleAutoRefresh);
    document.getElementById('statusFilter').addEventListener('change', applyFilters);
    document.getElementById('dateFilter').addEventListener('change', applyFilters);
    document.getElementById('searchInput').addEventListener('input', applyFilters);
    document.getElementById('clearFilters').addEventListener('click', clearAllFilters);
}

// Fetch data from CSV file
async function fetchAndUpdateData() {
    try {
        updateRefreshStatus('Fetching data...', 'loading');
        
        const response = await fetch(CONFIG.CSV_FILE + '?t=' + Date.now());
        
        if (!response.ok) {
            throw new Error(`Failed to load CSV: ${response.status}`);
        }
        
        const csvText = await response.text();
        parseCSVData(csvText);
        updateMetrics();
        updateCharts();
        updateTable();
        updateRefreshStatus('Data updated successfully', 'success');
    } catch (error) {
        console.error('Error fetching data:', error);
        updateRefreshStatus(`Error: ${error.message}`, 'error');
        // Load sample data if CSV not found
        loadSampleData();
    }
}

// Parse CSV data
function parseCSVData(csvText) {
    const lines = csvText.trim().split('\n');
    
    if (lines.length < 2) {
        console.warn('No data found in CSV');
        return;
    }

    // Skip header row
    allOrders = [];
    
    for (let i = 1; i < lines.length; i++) {
        const values = parseCSVLine(lines[i]);
        
        if (values.length > 0 && values[0].trim()) {
            const order = {
                orderId: values[0] ? values[0].trim() : '',
                customerName: values[1] ? values[1].trim() : '',
                orderDate: values[2] ? values[2].trim() : '',
                status: values[3] ? values[3].trim() : 'Pending',
                amount: values[4] ? values[4].trim() : '0',
                completionDate: values[5] ? values[5].trim() : '',
                daysToComplete: values[6] ? values[6].trim() : '-'
            };
            allOrders.push(order);
        }
    }

    filteredOrders = [...allOrders];
    console.log(`Loaded ${allOrders.length} orders from CSV`);
}

// Parse CSV line (handles quotes and commas)
function parseCSVLine(line) {
    const result = [];
    let current = '';
    let insideQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
        const char = line[i];
        const nextChar = line[i + 1];
        
        if (char === '"') {
            if (insideQuotes && nextChar === '"') {
                current += '"';
                i++;
            } else {
                insideQuotes = !insideQuotes;
            }
        } else if (char === ',' && !insideQuotes) {
            result.push(current);
            current = '';
        } else {
            current += char;
        }
    }
    
    result.push(current);
    return result;
}

// Load sample data for demo
function loadSampleData() {
    const now = new Date();
    allOrders = [
        {
            orderId: 'ORD-001',
            customerName: 'John Doe',
            orderDate: formatDate(new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000)),
            status: 'Completed',
            amount: '$1,250',
            completionDate: formatDate(new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000)),
            daysToComplete: '5'
        },
        {
            orderId: 'ORD-002',
            customerName: 'Jane Smith',
            orderDate: formatDate(new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)),
            status: 'Completed',
            amount: '$2,100',
            completionDate: formatDate(new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000)),
            daysToComplete: '5'
        },
        {
            orderId: 'ORD-003',
            customerName: 'Bob Johnson',
            orderDate: formatDate(new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000)),
            status: 'Pending',
            amount: '$890',
            completionDate: '-',
            daysToComplete: '-'
        },
        {
            orderId: 'ORD-004',
            customerName: 'Alice Williams',
            orderDate: formatDate(new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000)),
            status: 'Failed',
            amount: '$3,450',
            completionDate: formatDate(new Date(now.getTime() - 8 * 24 * 60 * 60 * 1000)),
            daysToComplete: '-'
        },
        {
            orderId: 'ORD-005',
            customerName: 'Charlie Brown',
            orderDate: formatDate(new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000)),
            status: 'Pending',
            amount: '$1,750',
            completionDate: '-',
            daysToComplete: '-'
        },
        {
            orderId: 'ORD-006',
            customerName: 'Diana Prince',
            orderDate: formatDate(new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000)),
            status: 'Completed',
            amount: '$2,300',
            completionDate: formatDate(now),
            daysToComplete: '1'
        }
    ];
    filteredOrders = [...allOrders];
    console.log('Loaded sample data for demo');
}

// Update metrics
function updateMetrics() {
    const total = allOrders.length;
    const completed = allOrders.filter(o => o.status === 'Completed').length;
    const pending = allOrders.filter(o => o.status === 'Pending').length;
    const failed = allOrders.filter(o => o.status === 'Failed').length;
    const completionRate = total > 0 ? ((completed / total) * 100).toFixed(1) : 0;

    document.getElementById('totalOrders').textContent = total;
    document.getElementById('completedOrders').textContent = completed;
    document.getElementById('pendingOrders').textContent = pending;
    document.getElementById('failedOrders').textContent = failed;
    document.getElementById('completionRate').textContent = completionRate + '%';
}

// Update charts
function updateCharts() {
    updateStatusChart();
    updateTimelineChart();
}

function updateStatusChart() {
    const completed = allOrders.filter(o => o.status === 'Completed').length;
    const pending = allOrders.filter(o => o.status === 'Pending').length;
    const failed = allOrders.filter(o => o.status === 'Failed').length;

    const ctx = document.getElementById('statusChart').getContext('2d');
    
    if (statusChart) {
        statusChart.destroy();
    }

    statusChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Completed', 'Pending', 'Failed'],
            datasets: [{
                data: [completed, pending, failed],
                backgroundColor: ['#28a745', '#ffc107', '#dc3545'],
                borderColor: '#fff',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });
}

function updateTimelineChart() {
    // Group orders by date
    const dateGroups = {};
    
    allOrders.forEach(order => {
        const date = order.orderDate;
        if (!dateGroups[date]) {
            dateGroups[date] = { total: 0, completed: 0 };
        }
        dateGroups[date].total++;
        if (order.status === 'Completed') {
            dateGroups[date].completed++;
        }
    });

    const dates = Object.keys(dateGroups).sort();
    const totals = dates.map(date => dateGroups[date].total);
    const completed = dates.map(date => dateGroups[date].completed);

    const ctx = document.getElementById('timelineChart').getContext('2d');
    
    if (timelineChart) {
        timelineChart.destroy();
    }

    timelineChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: dates,
            datasets: [
                {
                    label: 'Total Orders',
                    data: totals,
                    borderColor: '#667eea',
                    backgroundColor: 'rgba(102, 126, 234, 0.1)',
                    borderWidth: 2,
                    tension: 0.4
                },
                {
                    label: 'Completed',
                    data: completed,
                    borderColor: '#28a745',
                    backgroundColor: 'rgba(40, 167, 69, 0.1)',
                    borderWidth: 2,
                    tension: 0.4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            },
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}

// Update table
function updateTable() {
    const tbody = document.getElementById('tableBody');
    tbody.innerHTML = '';

    if (filteredOrders.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="loading">No orders found</td></tr>';
        return;
    }

    filteredOrders.forEach(order => {
        const row = document.createElement('tr');
        const statusClass = order.status.toLowerCase();
        row.innerHTML = `
            <td>${order.orderId}</td>
            <td>${order.customerName}</td>
            <td>${order.orderDate}</td>
            <td><span class="status-badge ${statusClass}">${order.status}</span></td>
            <td>${order.amount}</td>
            <td>${order.completionDate}</td>
            <td>${order.daysToComplete}</td>
        `;
        tbody.appendChild(row);
    });
}

// Apply filters
function applyFilters() {
    const statusFilter = document.getElementById('statusFilter').value;
    const dateFilter = document.getElementById('dateFilter').value;
    const searchInput = document.getElementById('searchInput').value.toLowerCase();

    filteredOrders = allOrders.filter(order => {
        const statusMatch = statusFilter === 'all' || order.status === statusFilter;
        const dateMatch = !dateFilter || order.orderDate === dateFilter;
        const searchMatch = !searchInput || order.orderId.toLowerCase().includes(searchInput);
        return statusMatch && dateMatch && searchMatch;
    });

    updateTable();
}

// Clear filters
function clearAllFilters() {
    document.getElementById('statusFilter').value = 'all';
    document.getElementById('dateFilter').value = '';
    document.getElementById('searchInput').value = '';
    filteredOrders = [...allOrders];
    updateTable();
}

// Refresh data
function refreshData() {
    fetchAndUpdateData();
}

// Toggle auto-refresh
function toggleAutoRefresh() {
    autoRefreshEnabled = !autoRefreshEnabled;
    const btn = document.getElementById('autoRefreshToggle');
    
    if (autoRefreshEnabled) {
        btn.classList.add('active');
        btn.textContent = 'Auto Refresh: ON';
        startAutoRefresh();
    } else {
        btn.classList.remove('active');
        btn.textContent = 'Auto Refresh: OFF';
        clearInterval(autoRefreshInterval);
    }
}

// Start auto-refresh
function startAutoRefresh() {
    if (autoRefreshInterval) {
        clearInterval(autoRefreshInterval);
    }
    if (autoRefreshEnabled) {
        autoRefreshInterval = setInterval(fetchAndUpdateData, CONFIG.AUTO_REFRESH_INTERVAL);
    }
}

// Update refresh status
function updateRefreshStatus(message, status) {
    const badge = document.getElementById('refreshStatus');
    badge.textContent = message;
    badge.className = 'status-badge ' + status;
    document.getElementById('lastUpdate').textContent = new Date().toLocaleTimeString();
}

// Utility functions
function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// Handle visibility change to refresh when tab becomes active
document.addEventListener('visibilitychange', () => {
    if (!document.hidden && autoRefreshEnabled) {
        fetchAndUpdateData();
    }
});