// Configuration
const CONFIG = {
    // Replace with your Google Sheets ID
    SHEET_ID: '1CEK3GgERLq1-zKY5KHT5Bc19JJ45459z0kOKk8hSz-w',
    // Replace with your actual API key (create one in Google Cloud Console)
    API_KEY: 'YOUR_GOOGLE_API_KEY_HERE',
    // Auto-refresh interval in milliseconds (5 seconds)
    AUTO_REFRESH_INTERVAL: 5000,
    // Sheet name to fetch data from
    SHEET_NAME: 'Orders'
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

// Fetch data from Google Sheets
async function fetchAndUpdateData() {
    try {
        updateRefreshStatus('Fetching data...', 'loading');
        
        // Using Google Sheets API v4
        const url = `https://sheets.googleapis.com/v4/spreadsheets/${CONFIG.SHEET_ID}/values/${CONFIG.SHEET_NAME}?key=${CONFIG.API_KEY}`;
        
        const response = await fetch(url);
        
        if (!response.ok) {
            if (response.status === 401 || response.status === 403) {
                throw new Error('API Key Error: Please configure your Google API key in app.js');
            }
            throw new Error(`API Error: ${response.status}`);
        }
        
        const data = await response.json();
        parseSheetData(data.values);
        updateMetrics();
        updateCharts();
        updateTable();
        updateRefreshStatus('Data updated successfully', 'success');
    } catch (error) {
        console.error('Error fetching data:', error);
        updateRefreshStatus(`Error: ${error.message}`, 'error');
        // For demo purposes, load sample data
        loadSampleData();
    }
}

// Parse Google Sheets data
function parseSheetData(values) {
    if (!values || values.length < 2) {
        console.warn('No data found in sheet');
        return;
    }

    const headers = values[0];
    allOrders = [];

    for (let i = 1; i < values.length; i++) {
        const row = values[i];
        if (row.length > 0) {
            const order = {
                orderId: row[0] || '',
                customerName: row[1] || '',
                orderDate: row[2] || '',
                status: row[3] || 'Pending',
                amount: row[4] || 0,
                completionDate: row[5] || '',
                daysToComplete: row[6] || '-'
            };
            allOrders.push(order);
        }
    }

    filteredOrders = [...allOrders];
    console.log(`Loaded ${allOrders.length} orders from Google Sheets`);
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
            daysToComplete: 5
        },
        {
            orderId: 'ORD-002',
            customerName: 'Jane Smith',
            orderDate: formatDate(new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)),
            status: 'Completed',
            amount: '$2,100',
            completionDate: formatDate(new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000)),
            daysToComplete: 5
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
            daysToComplete: 1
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