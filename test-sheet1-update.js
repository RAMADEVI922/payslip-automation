#!/usr/bin/env node
/**
 * Test Sheet1UpdateService - Updates Sheet1 with employee data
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

const Sheet1UpdateService = require('./src/services/Sheet1UpdateService');
const config = require('./config/default');

async function testSheet1Update() {
  try {
    console.log('\n' + '='.repeat(60));
    console.log('  SHEET1 UPDATE SERVICE TEST');
    console.log('='.repeat(60) + '\n');
    
    const sheet1Service = new Sheet1UpdateService(config);
    
    // Load employee data from Wage Sheet
    console.log('Loading employee data from Wage Sheet...');
    const employees = await sheet1Service.loadWageSheetData();
    console.log(`✓ Loaded ${Object.keys(employees).length} employees\n`);
    
    // List available employees
    console.log('Available employees:');
    Object.keys(employees).slice(0, 5).forEach(empId => {
      const emp = employees[empId];
      console.log(`  - ${empId}: ${emp.empName}`);
    });
    console.log('');
    
    // Test UpdateSheet1 with first employee
    console.log('-'.repeat(60));
    console.log('Test 1: Update Sheet1 with HHT019 (GANJI SRINU)');
    console.log('-'.repeat(60));
    const result1 = await sheet1Service.updateSheet1('HHT019');
    console.log(`✓ ${result1.message}\n`);
    
    // Get Sheet1 content
    console.log('Sheet1 Content after update:');
    const content1 = await sheet1Service.getSheet1Content();
    console.log(`  Employee ID: ${content1.empId}`);
    console.log(`  Name: ${content1.empName}`);
    console.log(`  Basic: ${content1.basic}`);
    console.log(`  Gross: ${content1.gross}`);
    console.log(`  NetPay: ${content1.netPay}\n`);
    
    // Test with another employee
    console.log('-'.repeat(60));
    console.log('Test 2: Update Sheet1 with HHT022 (KATRAGADDA PARDHASARADHI)');
    console.log('-'.repeat(60));
    const result2 = await sheet1Service.updateSheet1('HHT022');
    console.log(`✓ ${result2.message}\n`);
    
    const content2 = await sheet1Service.getSheet1Content();
    console.log(`  Employee ID: ${content2.empId}`);
    console.log(`  Name: ${content2.empName}`);
    console.log(`  Basic: ${content2.basic}`);
    console.log(`  Gross: ${content2.gross}`);
    console.log(`  NetPay: ${content2.netPay}\n`);
    
    // Test with invalid employee
    console.log('-'.repeat(60));
    console.log('Test 3: Invalid employee ID (error handling)');
    console.log('-'.repeat(60));
    try {
      await sheet1Service.updateSheet1('INVALID');
      console.log('✗ Should have thrown error');
    } catch (error) {
      console.log(`✓ Correctly caught error: ${error.message}\n`);
    }
    
    console.log('='.repeat(60));
    console.log('  ALL TESTS COMPLETED');
    console.log('='.repeat(60) + '\n');
    
  } catch (error) {
    console.error('✗ Test failed:', error.message);
    console.error(error);
    process.exit(1);
  }
}

testSheet1Update();
