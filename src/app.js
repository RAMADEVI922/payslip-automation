#!/usr/bin/env node

/**
 * Payslip Automation System - Main Application
 * 
 * This is the entry point for the payslip automation application.
 * It provides a command-line interface for users to submit employee payslip requests.
 * 
 * Usage:
 *   node src/app.js
 *   npm start
 * 
 * Features:
 * - ValidateExcel file and employee directory
 * - Accept user input (employee name and email)
 * - Validate credentials against employee directory
 * - Retrieve payslip data from Wage Sheet
 * - Send formatted email with payslip details
 * - Comprehensive error handling and logging
 */

// Load environment variables from .env file
const fs = require('fs');
const path = require('path');
const envPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split('\n').forEach(line => {
    const trimmedLine = line.trim();
    if (trimmedLine && !trimmedLine.startsWith('#')) {
      const [key, value] = trimmedLine.split('=');
      if (key && value) {
        process.env[key.trim()] = value.trim();
      }
    }
  });
}

const readline = require('readline');
const PayslipController = require('./controllers/PayslipController');
const BatchPayslipController = require('./controllers/BatchPayslipController');
const config = require('../config/default');
const { createProcessResult } = require('./models/responses');

/**
 * Create readline interface for CLI input
 * @returns {Object} Readline interface instance
 */
function createReadlineInterface() {
  return readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });
}

/**
 * Prompt user for input with question
 * 
 * @param {Object} rl - Readline interface
 * @param {string} question - Question to display to user
 * @returns {Promise<string>} User's input
 */
function prompt(rl, question) {
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      resolve(answer);
    });
  });
}

/**
 * Display formatted success message
 * 
 * @param {string} message - Success message to display
 */
function displaySuccess(message) {
  console.log('\n✓ SUCCESS: ' + message);
  console.log('----------------------------------------\n');
}

/**
 * Display formatted error message
 * 
 * @param {string} message - Error message to display
 */
function displayError(message) {
  console.log('\n✗ ERROR: ' + message);
  console.log('----------------------------------------\n');
}

/**
 * Display application header and instructions
 */
function displayHeader() {
  console.log('========================================');
  console.log('  Payslip Automation System');
  console.log('  Employee Payslip Processing');
  console.log('========================================\n');
  console.log('Please provide your employee details to receive your payslip.\n');
}

/**
 * Display main menu options
 */
function displayMainMenu() {
  console.log('\n========================================');
  console.log('  MAIN MENU');
  console.log('========================================');
  console.log('1. Send individual payslip (enter name & email)');
  console.log('2. Send payslips to all employees in Sheet2');
  console.log('3. Preview payslips for all employees');
  console.log('0. Exit');
  console.log('========================================\n');
}

/**
 * Handle batch email processing
 * Sends payslips to all employees in Sheet2
 */
async function handleBatchSend(rl) {
  try {
    console.log('\n========================================');
    console.log('  BATCH PAYSLIP SEND');
    console.log('========================================\n');

    const batchController = new BatchPayslipController(null, null, null, config);

    console.log('Initializing batch processor...');
    const initResult = await batchController.initialize();

    if (!initResult.success) {
      displayError(initResult.error);
      return;
    }

    console.log('✓ Batch processor initialized\n');

    // Confirm before sending
    const confirm = await prompt(rl, 'This will send payslips to all employees in Sheet2. Continue? (yes/no): ');
    if (confirm.toLowerCase() !== 'yes' && confirm.toLowerCase() !== 'y') {
      console.log('Batch send cancelled.\n');
      return;
    }

    console.log('\nSending payslips to all employees...\n');

    const result = await batchController.sendPayslipsToAllEmployees();

    if (result.success) {
      const { results } = result;
      console.log('\n' + '='.repeat(60));
      console.log('BATCH SEND SUMMARY');
      console.log('='.repeat(60));
      console.log(`Total Employees: ${results.summary.total}`);
      console.log(`Successfully Sent: ${results.summary.sent} ✓`);
      console.log(`Failed: ${results.summary.failed}`);

      if (results.success.length > 0) {
        console.log('\nSuccessfully Sent:');
        results.success.forEach(item => {
          console.log(`  ✓ ${item.name} (${item.employeeId}) → ${item.email}`);
        });
      }

      if (results.failed.length > 0) {
        console.log('\nFailed:');
        results.failed.forEach(item => {
          console.log(`  ✗ ${item.name} (${item.employeeId}): ${item.error}`);
        });
      }

      console.log('='.repeat(60) + '\n');
      displaySuccess('Batch send completed');
    } else {
      displayError(result.error);
    }
  } catch (error) {
    displayError(`Batch send error: ${error.message}`);
  }
}

/**
 * Handle payslip preview for all employees
 */
async function handleBatchPreview(rl) {
  try {
    console.log('\n========================================');
    console.log('  PAYSLIP PREVIEW FOR ALL EMPLOYEES');
    console.log('========================================\n');

    const batchController = new BatchPayslipController(null, null, null, config);

    console.log('Initializing batch processor...');
    const initResult = await batchController.initialize();

    if (!initResult.success) {
      displayError(initResult.error);
      return;
    }

    console.log('✓ Batch processor initialized\n');

    console.log('Generating payslip previews...\n');

    const result = await batchController.previewPayslips();

    if (result.success) {
      result.previews.forEach((preview, index) => {
        if (preview.error) {
          console.log(`\n[${index + 1}] ✗ Error for ${preview.name} (${preview.employeeId})`);
          console.log(`    Error: ${preview.error}`);
        } else {
          console.log(`\n${'='.repeat(70)}`);
          console.log(`[${index + 1}] PREVIEW: ${preview.name} (${preview.employeeId})`);
          console.log(`${'='.repeat(70)}`);
          console.log(preview.content);
        }
      });

      console.log('\n' + '='.repeat(70));
      console.log(`Total previews generated: ${result.previews.length}`);
      console.log('='.repeat(70) + '\n');
    } else {
      displayError(result.error);
    }
  } catch (error) {
    displayError(`Preview error: ${error.message}`);
  }
}

/**
 * Validate user inputs before processing
 * 
 * @param {string} employeeName - Employee name from input
 * @param {string} employeeEmail - Employee email from input
 * @returns {Object} Validation result with isValid flag and error message
 */
function validateInputs(employeeName, employeeEmail) {
  const errors = [];

  if (!employeeName || employeeName.trim().length === 0) {
    errors.push('Employee name cannot be empty');
  }

  if (!employeeEmail || employeeEmail.trim().length === 0) {
    errors.push('Email address cannot be empty');
  } else {
    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(employeeEmail.trim())) {
      errors.push('Invalid email format');
    }
  }

  return {
    isValid: errors.length === 0,
    errors: errors
  };
}

/**
 * Process payslip request and send email
 * 
 * @param {PayslipController} controller - Initialized controller instance
 * @param {string} employeeName - Employee name from user input
 * @param {string} employeeEmail - Employee email from user input
 * @returns {Promise<ProcessResult>} Result of processing
 */
async function processRequest(controller, employeeName, employeeEmail) {
  try {
    console.log('\nProcessing payslip request...\n');

    // Call the main workflow method
    const result = await controller.processPayslip(employeeName, employeeEmail);

    return result;
  } catch (error) {
    console.error('Processing error:', error.message);
    return createProcessResult(
      false,
      error.message || 'Failed to process payslip',
      error.message || 'An unexpected error occurred',
      error.code || 'UNKNOWN_ERROR'
    );
  }
}

/**
 * Main application flow
 * Initializes the system and handles user interaction
 */
async function main() {
  let controller = null;
  let rl = null;

  try {
    // Display application header
    displayHeader();

    // Initialize controller
    controller = new PayslipController(null, null, null, config);

    console.log('Initializing payslip system...\n');

    // Initialize services
    await controller.initialize();

    console.log('System initialized successfully.\n');

    // Create readline interface for user input
    rl = createReadlineInterface();

    // Main menu loop
    let continueApp = true;

    while (continueApp) {
      displayMainMenu();

      const choice = await prompt(rl, 'Select an option (0-3): ');

      switch (choice.trim()) {
        case '1':
          // Individual payslip processing
          await handleIndividualPayslip(rl, controller);
          break;

        case '2':
          // Batch send to all employees
          await handleBatchSend(rl);
          break;

        case '3':
          // Preview payslips for all employees
          await handleBatchPreview(rl);
          break;

        case '0':
          // Exit application
          continueApp = false;
          break;

        default:
          displayError('Invalid option. Please select 0-3.');
      }
    }

    // Display exit message
    console.log('\n========================================');
    console.log('Thank you for using Payslip Automation');
    console.log('========================================\n');

  } catch (error) {
    // Display initialization error
    displayError(`System initialization failed: ${error.message}`);
    process.exit(1);

  } finally {
    // Close readline interface
    if (rl) {
      rl.close();
    }
  }
}

/**
 * Handle individual payslip processing
 */
async function handleIndividualPayslip(rl, controller) {
  console.log('\n========================================');
  console.log('  INDIVIDUAL PAYSLIP REQUEST');
  console.log('========================================\n');
  console.log('Please provide your employee details to receive your payslip.\n');

  let continueProcessing = true;

  while (continueProcessing) {
    try {
      // Get employee name from user
      const employeeName = await prompt(rl, 'Enter Employee Name: ');

      // Get employee email from user
      const employeeEmail = await prompt(rl, 'Enter Email ID: ');

      // Validate inputs
      const inputValidation = validateInputs(employeeName, employeeEmail);
      if (!inputValidation.isValid) {
        inputValidation.errors.forEach(error => {
          displayError(error);
        });
        continue;
      }

      // Process the payslip request
      const result = await processRequest(controller, employeeName, employeeEmail);

      if (result.success) {
        displaySuccess(result.message);
      } else {
        displayError(result.error || result.message);
      }

      // Ask if user wants to process another payslip
      const another = await prompt(rl, 'Do you want to process another payslip? (yes/no): ');

      if (another.toLowerCase() !== 'yes' && another.toLowerCase() !== 'y') {
        continueProcessing = false;
      }

      console.log('');
    } catch (error) {
      displayError(`Processing error: ${error.message}`);

      // Ask if user wants to try again
      const retry = await prompt(rl, 'Do you want to try again? (yes/no): ');
      if (retry.toLowerCase() !== 'yes' && retry.toLowerCase() !== 'y') {
        continueProcessing = false;
      }
    }
  }
}

// Run the application
if (require.main === module) {
  main().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}

module.exports = { processRequest, validateInputs };
