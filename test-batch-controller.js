#!/usr/bin/env node
/**
 * Test BatchPayslipController - Sends payslips to all employees in Sheet2
 */

// Load environment variables
const fs = require('fs');
const path = require('path');
const envPath = path.join(__dirname, '.env');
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

const BatchPayslipController = require('./src/controllers/BatchPayslipController');
const config = require('./config/default');

async function testBatchController() {
  try {
    console.log('\n');
    console.log('='.repeat(70));
    console.log('  BATCH PAYSLIP CONTROLLER TEST');
    console.log('='.repeat(70));
    console.log('');
    
    const controller = new BatchPayslipController(null, null, null, config);
    
    // Initialize controller
    console.log('Initializing batch controller...');
    const initResult = await controller.initialize();
    
    if (!initResult.success) {
      console.error('✗ Initialization failed:', initResult.error);
      process.exit(1);
    }
    console.log('✓ Batch controller initialized\n');
    
    // Send payslips to all employees
    console.log('-'.repeat(70));
    console.log('SENDING PAYSLIPS TO ALL EMPLOYEES FROM SHEET2');
    console.log('-'.repeat(70) + '\n');
    
    const sendResult = await controller.sendPayslipsToAllEmployees();
    
    if (sendResult.success) {
      const { results } = sendResult;
      
      console.log('\n' + '='.repeat(70));
      console.log('BATCH SEND SUMMARY');
      console.log('='.repeat(70));
      console.log(`Total Employees: ${results.summary.total}`);
      console.log(`Successfully Sent: ${results.summary.sent}`);
      console.log(`Failed: ${results.summary.failed}\n`);
      
      if (results.success.length > 0) {
        console.log('Successfully Sent:');
        results.success.forEach(item => {
          console.log(`  ✓ ${item.name} (${item.employeeId}) → ${item.email}`);
        });
      }
      
      if (results.failed.length > 0) {
        console.log('\nFailed:');
        results.failed.forEach(item => {
          console.log(`  ✗ ${item.name} (${item.employeeId})`);
          console.log(`     Error: ${item.error}`);
        });
      }
    } else {
      console.error('✗ Send failed:', sendResult.error);
    }
    
    console.log('\n' + '='.repeat(70));
    console.log('TEST COMPLETED');
    console.log('='.repeat(70) + '\n');
    
    process.exit(0);
    
  } catch (error) {
    console.error('✗ Test failed:', error.message);
    console.error(error);
    process.exit(1);
  }
}

testBatchController();
