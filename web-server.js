#!/usr/bin/env node

/**
 * Payslip Automation Web Application
 * 
 * Express.js web server providing:
 * - Web UI with Send Payslips button
 * - Web UI with Add/Edit Member functionality
 * - RESTful API endpoints for backend operations
 */

// Load environment variables from .env file
require('dotenv').config();

const express = require('express');
const path = require('path');
const fs = require('fs');
const XLSX = require('xlsx');

// Import existing services
const BatchPayslipController = require('./src/controllers/BatchPayslipController');
const ExcelReaderService = require('./src/services/ExcelReaderService');
const config = require('./config/default');

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Store batch status globally (in production, use a proper queue system)
let batchStatus = {
  isProcessing: false,
  progress: 0,
  currentEmployee: '',
  results: null,
  error: null
};

/**
 * ROUTES
 */

// Home page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

/**
 * API Endpoint: Get all members from Sheet2
 * GET /api/members
 */
app.get('/api/members', async (req, res) => {
  try {
    const excelReader = new ExcelReaderService(config.excel.filePath);
    
    // Read Excel file
    const workbook = XLSX.readFile(config.excel.filePath);
    const sheet2 = workbook.Sheets['Sheet2'];

    if (!sheet2) {
      return res.status(400).json({
        success: false,
        error: 'Sheet2 not found in Excel file'
      });
    }

    // Get all data from Sheet2
    const data = XLSX.utils.sheet_to_json(sheet2);

    // Normalize column names
    const members = data.map((row, index) => {
      return {
        rowIndex: index + 2, // Excel row number (accounting for header)
        empId: row['emp idd'] || row['emp id'] || row['empid'] || row['Emp ID'] || '',
        name: row['name'] || row['Name'] || '',
        email: row['mail id'] || row['email'] || row['Email'] || row['mail'] || ''
      };
    });

    res.json({
      success: true,
      members: members,
      totalMembers: members.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: `Failed to fetch members: ${error.message}`
    });
  }
});

/**
 * API Endpoint: Add new member to Sheet2
 * POST /api/members
 */
app.post('/api/members', async (req, res) => {
  try {
    const { empId, name, email } = req.body;

    // Validate input
    if (!empId || !name || !email) {
      return res.status(400).json({
        success: false,
        error: 'Employee ID, Name, and Email are required'
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid email format'
      });
    }

    // Read Excel file
    const workbook = XLSX.readFile(config.excel.filePath);
    const sheet2 = workbook.Sheets['Sheet2'];

    if (!sheet2) {
      return res.status(400).json({
        success: false,
        error: 'Sheet2 not found in Excel file'
      });
    }

    // Get existing data
    const data = XLSX.utils.sheet_to_json(sheet2);

    // Check if employee already exists
    const exists = data.some(row => {
      const rowEmpId = row['emp idd'] || row['emp id'] || row['empid'] || row['Emp ID'] || '';
      return rowEmpId === empId;
    });

    if (exists) {
      return res.status(400).json({
        success: false,
        error: `Employee ID "${empId}" already exists`
      });
    }

    // Add new member (using the actual column names from the sheet)
    const newMember = {
      'emp idd': empId,
      'name': name,
      'mail id': email
    };

    data.push(newMember);

    // Convert back to worksheet
    const newSheet = XLSX.utils.json_to_sheet(data);
    workbook.Sheets['Sheet2'] = newSheet;

    // Write to file
    XLSX.writeFile(workbook, config.excel.filePath);

    res.json({
      success: true,
      message: `Member "${name}" (${empId}) added successfully`
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: `Failed to add member: ${error.message}`
    });
  }
});

/**
 * API Endpoint: Update existing member in Sheet2
 * PUT /api/members/:empId
 */
app.put('/api/members/:empId', async (req, res) => {
  try {
    const { empId } = req.params;
    const { name, email } = req.body;

    // Validate input
    if (!name || !email) {
      return res.status(400).json({
        success: false,
        error: 'Name and Email are required'
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid email format'
      });
    }

    // Read Excel file
    const workbook = XLSX.readFile(config.excel.filePath);
    const sheet2 = workbook.Sheets['Sheet2'];

    if (!sheet2) {
      return res.status(400).json({
        success: false,
        error: 'Sheet2 not found in Excel file'
      });
    }

    // Get existing data
    const data = XLSX.utils.sheet_to_json(sheet2);

    // Find and update member
    let found = false;
    const updatedData = data.map(row => {
      const rowEmpId = row['emp idd'] || row['emp id'] || row['empid'] || row['Emp ID'] || '';
      if (rowEmpId === empId) {
        found = true;
        return {
          ...row,
          'name': name,
          'mail id': email
        };
      }
      return row;
    });

    if (!found) {
      return res.status(404).json({
        success: false,
        error: `Employee ID "${empId}" not found`
      });
    }

    // Convert back to worksheet
    const newSheet = XLSX.utils.json_to_sheet(updatedData);
    workbook.Sheets['Sheet2'] = newSheet;

    // Write to file
    XLSX.writeFile(workbook, config.excel.filePath);

    res.json({
      success: true,
      message: `Member "${name}" (${empId}) updated successfully`
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: `Failed to update member: ${error.message}`
    });
  }
});

/**
 * API Endpoint: Delete member from Sheet2
 * DELETE /api/members/:empId
 */
app.delete('/api/members/:empId', async (req, res) => {
  try {
    const { empId } = req.params;

    // Read Excel file
    const workbook = XLSX.readFile(config.excel.filePath);
    const sheet2 = workbook.Sheets['Sheet2'];

    if (!sheet2) {
      return res.status(400).json({
        success: false,
        error: 'Sheet2 not found in Excel file'
      });
    }

    // Get existing data
    const data = XLSX.utils.sheet_to_json(sheet2);

    // Find and remove member
    const updatedData = data.filter(row => {
      const rowEmpId = row['emp idd'] || row['emp id'] || row['empid'] || row['Emp ID'] || '';
      return rowEmpId !== empId;
    });

    if (updatedData.length === data.length) {
      return res.status(404).json({
        success: false,
        error: `Employee ID "${empId}" not found`
      });
    }

    // Convert back to worksheet
    const newSheet = XLSX.utils.json_to_sheet(updatedData);
    workbook.Sheets['Sheet2'] = newSheet;

    // Write to file
    XLSX.writeFile(workbook, config.excel.filePath);

    res.json({
      success: true,
      message: `Member with ID "${empId}" deleted successfully`
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: `Failed to delete member: ${error.message}`
    });
  }
});

/**
 * API Endpoint: Get batch status and results
 * GET /api/batch-status
 */
app.get('/api/batch-status', (req, res) => {
  res.json(batchStatus);
});

/**
 * API Endpoint: Send payslips to all employees
 * POST /api/send-payslips
 */
app.post('/api/send-payslips', async (req, res) => {
  try {
    // Check if already processing
    if (batchStatus.isProcessing) {
      return res.status(409).json({
        success: false,
        error: 'A batch process is already running. Please wait.'
      });
    }

    // Start batch processing
    batchStatus = {
      isProcessing: true,
      progress: 0,
      currentEmployee: 'Initializing...',
      results: null,
      error: null
    };

    // Initialize batch controller
    const batchController = new BatchPayslipController(null, null, null, config);
    
    const initResult = await batchController.initialize();

    if (!initResult.success) {
      batchStatus.isProcessing = false;
      batchStatus.error = initResult.error;
      return res.status(500).json({
        success: false,
        error: initResult.error
      });
    }

    batchStatus.currentEmployee = 'Starting batch processing...';

    // Send payslips (this runs in background)
    batchController.sendPayslipsToAllEmployees()
      .then(result => {
        batchStatus.isProcessing = false;
        batchStatus.results = result.results;
        batchStatus.progress = 100;
        batchStatus.currentEmployee = 'Completed';
        batchStatus.error = null;
      })
      .catch(error => {
        batchStatus.isProcessing = false;
        batchStatus.error = error.message;
      });

    // Return immediate response
    res.json({
      success: true,
      message: 'Batch processing started. Check status with /api/batch-status'
    });

  } catch (error) {
    batchStatus.isProcessing = false;
    batchStatus.error = error.message;
    res.status(500).json({
      success: false,
      error: `Failed to start batch process: ${error.message}`
    });
  }
});

/**
 * ERROR HANDLING
 */

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'API endpoint not found'
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

/**
 * START SERVER
 */

app.listen(PORT, () => {
  console.log('\n' + '='.repeat(60));
  console.log('  Payslip Automation Web Application');
  console.log('='.repeat(60));
  console.log(`\n✓ Server running on http://localhost:${PORT}`);
  console.log('\nAvailable:');
  console.log(`  • Main UI: http://localhost:${PORT}`);
  console.log(`  • API Members: GET http://localhost:${PORT}/api/members`);
  console.log(`  • API Send: POST http://localhost:${PORT}/api/send-payslips`);
  console.log(`  • Batch Status: GET http://localhost:${PORT}/api/batch-status`);
  console.log('\n' + '='.repeat(60) + '\n');
});

module.exports = app;
