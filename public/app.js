/**
 * Payslip Automation Web Application - Frontend
 * Handles UI interactions and API calls
 */

// Global state
let existingMembers = [];
let isEditingMode = false;
let originalEmpId = null;

/**
 * Initialize the application
 */
document.addEventListener('DOMContentLoaded', function() {
    console.log('Application initialized');
    
    // Setup tab switching
    document.querySelectorAll('.tab-button').forEach(button => {
        button.addEventListener('click', function() {
            switchTab(this.dataset.tab);
        });
    });

    // Load members when application starts
    loadMembers();

    // Setup auto-refresh for batch status
    setInterval(checkBatchStatus, 1000);
});

/**
 * Switch between tabs
 */
function switchTab(tabName) {
    // Update tab buttons
    document.querySelectorAll('.tab-button').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

    // Update tab content
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    document.getElementById(tabName).classList.add('active');

    // Reload members when switching to manage-members tab
    if (tabName === 'manage-members') {
        loadMembers();
    }
}

/**
 * ===================================
 * SEND PAYSLIPS FUNCTIONALITY
 * ===================================
 */

async function sendPayslips() {
    const sendBtn = document.getElementById('send-btn');
    const statusBox = document.getElementById('status-box');
    const resultsBox = document.getElementById('results-box');
    const errorBox = document.getElementById('error-box');

    // Hide previous results
    resultsBox.style.display = 'none';
    errorBox.style.display = 'none';

    // Disable button and show status
    sendBtn.disabled = true;
    statusBox.style.display = 'block';

    try {
        // Call API to start batch process
        const response = await fetch('/api/send-payslips', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        const data = await response.json();

        if (!data.success) {
            showError(data.error);
            sendBtn.disabled = false;
            statusBox.style.display = 'none';
            return;
        }

        // Poll for status updates
        pollBatchStatus();

    } catch (error) {
        console.error('Error:', error);
        showError(`Failed to send payslips: ${error.message}`);
        sendBtn.disabled = false;
        statusBox.style.display = 'none';
    }
}

/**
 * Poll batch status
 */
async function pollBatchStatus() {
    try {
        const response = await fetch('/api/batch-status');
        const status = await response.json();

        updateStatusDisplay(status);

        // Continue polling if still processing
        if (status.isProcessing) {
            setTimeout(pollBatchStatus, 500);
        } else {
            // Show results
            if (status.error) {
                showError(status.error);
            } else if (status.results) {
                showResults(status.results);
            }
            
            // Re-enable button
            document.getElementById('send-btn').disabled = false;
            document.getElementById('status-box').style.display = 'none';
        }
    } catch (error) {
        console.error('Error polling status:', error);
    }
}

/**
 * Check batch status (for auto-refresh)
 */
async function checkBatchStatus() {
    try {
        const response = await fetch('/api/batch-status');
        const status = await response.json();

        if (status.isProcessing) {
            updateStatusDisplay(status);
        }
    } catch (error) {
        // Silent fail for polling
    }
}

/**
 * Update status display
 */
function updateStatusDisplay(status) {
    document.getElementById('current-emp').textContent = status.currentEmployee || '-';
    document.getElementById('progress-percent').textContent = status.progress || 0;
    document.getElementById('progress-fill').style.width = (status.progress || 0) + '%';
}

/**
 * Show results
 */
function showResults(results) {
    const resultsBox = document.getElementById('results-box');
    const successList = document.getElementById('success-list');
    const failedList = document.getElementById('failed-list');
    const successItems = document.getElementById('success-items');
    const failedItems = document.getElementById('failed-items');

    // Update summary
    document.getElementById('total-emp').textContent = results.summary.total;
    document.getElementById('sent-emp').textContent = results.summary.sent;
    document.getElementById('failed-emp').textContent = results.summary.failed;

    // Show success list
    if (results.success && results.success.length > 0) {
        successItems.innerHTML = '';
        results.success.forEach(item => {
            const li = document.createElement('li');
            li.textContent = `✓ ${item.name} (${item.employeeId}) → ${item.email}`;
            successItems.appendChild(li);
        });
        successList.style.display = 'block';
    } else {
        successList.style.display = 'none';
    }

    // Show failed list
    if (results.failed && results.failed.length > 0) {
        failedItems.innerHTML = '';
        results.failed.forEach(item => {
            const li = document.createElement('li');
            li.textContent = `✗ ${item.name} (${item.employeeId}): ${item.error}`;
            failedItems.appendChild(li);
        });
        failedList.style.display = 'block';
    } else {
        failedList.style.display = 'none';
    }

    resultsBox.style.display = 'block';
}

/**
 * Show error
 */
function showError(errorMessage) {
    const errorBox = document.getElementById('error-box');
    document.getElementById('error-message').textContent = errorMessage;
    errorBox.style.display = 'block';
}

/**
 * Reset payslip UI
 */
function resetPayslipUI() {
    document.getElementById('send-btn').disabled = false;
    document.getElementById('status-box').style.display = 'none';
    document.getElementById('results-box').style.display = 'none';
    document.getElementById('error-box').style.display = 'none';
}

/**
 * ===================================
 * MANAGE MEMBERS FUNCTIONALITY
 * ===================================
 */

/**
 * Load members from API
 */
async function loadMembers() {
    try {
        const response = await fetch('/api/members');
        const data = await response.json();

        if (!data.success) {
            console.error('Error loading members:', data.error);
            return;
        }

        existingMembers = data.members;
        displayMembers(data.members);

    } catch (error) {
        console.error('Error loading members:', error);
    }
}

/**
 * Display members in table
 */
function displayMembers(members) {
    const tbody = document.getElementById('members-tbody');
    
    if (members.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align: center; padding: 20px;">No members found</td></tr>';
        return;
    }

    tbody.innerHTML = '';
    members.forEach(member => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${member.empId}</td>
            <td>${member.name}</td>
            <td>${member.email}</td>
            <td>
                <div class="action-buttons">
                    <button class="action-btn" onclick="editMember('${member.empId}', '${member.name}', '${member.email}')">✏️ Edit</button>
                    <button class="action-btn delete" onclick="deleteMember('${member.empId}', '${member.name}')">🗑️ Delete</button>
                </div>
            </td>
        `;
        tbody.appendChild(row);
    });
}

/**
 * Toggle add form visibility
 */
function toggleAddForm() {
    const formContainer = document.getElementById('form-container');
    const form = document.getElementById('member-form');
    
    if (formContainer.style.display === 'none') {
        // Show form
        resetForm();
        formContainer.style.display = 'block';
        document.getElementById('empId').focus();
    } else {
        // Hide form
        formContainer.style.display = 'none';
        resetForm();
    }
}

/**
 * Edit member
 */
function editMember(empId, name, email) {
    isEditingMode = true;
    originalEmpId = empId;

    // Populate form
    document.getElementById('empId').value = empId;
    document.getElementById('empId').disabled = true;
    document.getElementById('name').value = name;
    document.getElementById('email').value = email;

    // Show form
    document.getElementById('form-container').style.display = 'block';
    document.getElementById('form-message').style.display = 'none';

    // Update header
    document.querySelector('.form-header h3').textContent = 'Edit Member';
    document.querySelector('.form-actions .btn-primary').textContent = 'Update Member';

    document.getElementById('name').focus();
}

/**
 * Reset form
 */
function resetForm() {
    document.getElementById('member-form').reset();
    document.getElementById('empId').disabled = false;
    document.getElementById('form-message').style.display = 'none';
    document.querySelector('.form-header h3').textContent = 'Add / Edit Member';
    document.querySelector('.form-actions .btn-primary').textContent = 'Save Member';
    isEditingMode = false;
    originalEmpId = null;
}

/**
 * Save member (add or edit)
 */
async function saveMember(event) {
    event.preventDefault();

    const empId = document.getElementById('empId').value.trim();
    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();

    // Validate
    if (!empId || !name || !email) {
        showFormMessage('Please fill in all fields', 'error');
        return;
    }

    try {
        let response;

        if (isEditingMode) {
            // Update existing member
            response = await fetch(`/api/members/${originalEmpId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ name, email })
            });
        } else {
            // Add new member
            response = await fetch('/api/members', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ empId, name, email })
            });
        }

        const data = await response.json();

        if (!data.success) {
            showFormMessage(data.error, 'error');
            return;
        }

        // Success
        showFormMessage(data.message, 'success');
        resetForm();
        
        // Reload members
        setTimeout(() => {
            loadMembers();
            document.getElementById('form-container').style.display = 'none';
        }, 1500);

    } catch (error) {
        console.error('Error:', error);
        showFormMessage(`Error: ${error.message}`, 'error');
    }
}

/**
 * Delete member
 */
async function deleteMember(empId, name) {
    if (!confirm(`Are you sure you want to delete ${name}?`)) {
        return;
    }

    try {
        const response = await fetch(`/api/members/${empId}`, {
            method: 'DELETE'
        });

        const data = await response.json();

        if (!data.success) {
            alert(`Error: ${data.error}`);
            return;
        }

        // Success - reload members
        alert(data.message);
        loadMembers();

    } catch (error) {
        console.error('Error:', error);
        alert(`Error deleting member: ${error.message}`);
    }
}

/**
 * Check if employee ID already exists
 */
async function checkEmployeeExists() {
    const empId = document.getElementById('empId').value.trim();
    const warningElement = document.getElementById('duplicate-warning');

    if (!empId || isEditingMode) {
        warningElement.style.display = 'none';
        return;
    }

    const exists = existingMembers.some(member => member.empId === empId);

    if (exists) {
        warningElement.style.display = 'block';
    } else {
        warningElement.style.display = 'none';
    }
}

/**
 * Show form message
 */
function showFormMessage(message, type) {
    const messageElement = document.getElementById('form-message');
    messageElement.textContent = message;
    messageElement.className = `form-message ${type}`;
    messageElement.style.display = 'block';
}
