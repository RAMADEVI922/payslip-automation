#!/usr/bin/env node
/**
 * Demonstration of Sheet1 Automatic Data Population (VLOOKUP-style)
 * Shows how changing the Employee ID in Sheet1 automatically updates all employee data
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
const xlsx = require('xlsx');

async function demonstrateVLookupFunctionality() {
  try {
    console.log('\n');
    console.log('='.repeat(80));
    console.log('  SHEET1 AUTOMATIC DATA POPULATION DEMO');
    console.log('  (VLOOKUP-Style Functionality)');
    console.log('='.repeat(80));
    console.log('');
    console.log('This demo shows how changing Employee ID in Sheet1 automatically');
    console.log('updates all employee-related data from the Wage Sheet.\n');

    const sheet1Service = new Sheet1UpdateService(config);

    // Load all available employees
    console.log('Loading employee database from Wage Sheet...');
    const employees = await sheet1Service.loadWageSheetData();
    const employeeIds = Object.keys(employees);
    console.log(`✓ Loaded ${employeeIds.length} employees\n`);

    // Show available employees
    console.log('Available Employees:');
    console.log('-'.repeat(80));
    employeeIds.slice(0, 8).forEach((id, index) => {
      const emp = employees[id];
      console.log(`  ${index + 1}. ${id.padEnd(10)} | ${emp.empName.padEnd(40)} | ₹${emp.basic}`);
    });
    console.log('  ...\n');

    // Scenario 1: Update to HHT019
    console.log('='.repeat(80));
    console.log('SCENARIO 1: Update Sheet1 to Employee HHT019 (GANJI SRINU)');
    console.log('='.repeat(80) + '\n');

    console.log('Action: Changing Employee ID in Sheet1 (Cell B7) to "HHT019"\n');
    console.log('Behind the scenes:');
    console.log('  1. System searches Wage Sheet for HHT019');
    console.log('  2. Finds matching row');
    console.log('  3. Updates Sheet1 cells:\n');

    const result1 = await sheet1Service.updateSheet1('HHT019');
    const data1 = await sheet1Service.getSheet1Content();

    const updates1 = [
      ['D7 (Name)', data1.empName],
      ['B8 (ESI No)', data1.esiNo],
      ['D8 (UAN No)', data1.uanNo],
      ['B10 (Basic)', `₹${data1.basic}`],
      ['B11 (DA)', `₹${data1.da}`],
      ['B17 (Gross)', `₹${data1.gross}`],
      ['D17 (Deductions)', `₹${data1.totalDeductions}`],
      ['F17 (Net Pay)', `₹${data1.netPay}`],
    ];

    updates1.forEach(([cell, value]) => {
      console.log(`     ${cell.padEnd(25)} ← ${value}`);
    });

    console.log('\n✓ Sheet1 now shows:');
    console.log(`  Employee Name: ${data1.empName}`);
    console.log(`  Gross Salary: ₹${data1.gross}`);
    console.log(`  Total Deductions: ₹${data1.totalDeductions}`);
    console.log(`  Net Pay: ₹${data1.netPay}\n`);

    // Scenario 2: Update to different employee
    console.log('='.repeat(80));
    console.log('SCENARIO 2: Instantly Update to Different Employee HHT022');
    console.log('='.repeat(80) + '\n');

    console.log('Action: Changing Employee ID in Sheet1 (Cell B7) to "HHT022"\n');
    console.log('All data updates automatically...\n');

    const result2 = await sheet1Service.updateSheet1('HHT022');
    const data2 = await sheet1Service.getSheet1Content();

    const updates2 = [
      ['D7 (Name)', data2.empName],
      ['B10 (Basic)', `₹${data2.basic}`],
      ['B17 (Gross)', `₹${data2.gross}`],
      ['D17 (Deductions)', `₹${data2.totalDeductions}`],
      ['F17 (Net Pay)', `₹${data2.netPay}`],
    ];

    updates2.forEach(([cell, value]) => {
      console.log(`     ${cell.padEnd(25)} ← ${value}`);
    });

    console.log('\n✓ Sheet1 now shows:');
    console.log(`  Employee Name: ${data2.empName}`);
    console.log(`  Gross Salary: ₹${data2.gross}`);
    console.log(`  Total Deductions: ₹${data2.totalDeductions}`);
    console.log(`  Net Pay: ₹${data2.netPay}\n`);

    // Side-by-side comparison
    console.log('='.repeat(80));
    console.log('SIDE-BY-SIDE COMPARISON');
    console.log('='.repeat(80) + '\n');

    console.log(`${'Field'.padEnd(25)} | ${'HHT019'.padEnd(35)} | ${'HHT022'.padEnd(35)}`);
    console.log('-'.repeat(80));

    const fields = [
      ['Employee Name', data1.empName, data2.empName],
      ['Basic Salary', `₹${data1.basic}`, `₹${data2.basic}`],
      ['DA', `₹${data1.da}`, `₹${data2.da}`],
      ['Total Earnings', `₹${(data1.basic + data1.da + data1.lww + data1.wa + data1.nafh + data1.bonus).toFixed(2)}`, 
                          `₹${(data2.basic + data2.da + data2.lww + data2.wa + data2.nafh + data2.bonus).toFixed(2)}`],
      ['PF', `₹${data1.pf}`, `₹${data2.pf}`],
      ['ESI', `₹${data1.esi}`, `₹${data2.esi}`],
      ['Gross Salary', `₹${data1.gross}`, `₹${data2.gross}`],
      ['Total Deductions', `₹${data1.totalDeductions}`, `₹${data2.totalDeductions}`],
      ['Net Pay', `₹${data1.netPay}`, `₹${data2.netPay}`],
    ];

    fields.forEach(([field, val1, val2]) => {
      console.log(`${field.padEnd(25)} | ${String(val1).padEnd(35)} | ${String(val2).padEnd(35)}`);
    });

    console.log('\n' + '='.repeat(80));
    console.log('HOW IT WORKS');
    console.log('='.repeat(80) + '\n');

    console.log('1. USER ACTION:');
    console.log('   Opens Excel → Goes to Sheet1 → Changes Cell B7 (Employee ID)');
    console.log('   From: HHT019  To: HHT022\n');

    console.log('2. SYSTEM PROCESSES:');
    console.log('   a) Reads the new Employee ID from Sheet1 → B7 = "HHT022"');
    console.log('   b) Searches Wage Sheet for matching Employee ID');
    console.log('   c) Finds row for HHT022 with all their data');
    console.log('   d) Maps Wage Sheet columns to Sheet1 cells:\n');

    const mappings = [
      ['Wage Col B (Emp Code)', '→', 'Sheet1 B7'],
      ['Wage Col C (Emp Name)', '→', 'Sheet1 D7'],
      ['Wage Col E (ESI Number)', '→', 'Sheet1 B8'],
      ['Wage Col D (UAN Number)', '→', 'Sheet1 D8'],
      ['Wage Col I (Basic)', '→', 'Sheet1 B10'],
      ['Wage Col J (DA)', '→', 'Sheet1 B11'],
      ['Wage Col R (Gross)', '→', 'Sheet1 B17'],
      ['Wage Col W (Total Deductions)', '→', 'Sheet1 D17'],
      ['Wage Col X (Net Pay)', '→', 'Sheet1 F17'],
    ];

    mappings.forEach(([from, arrow, to]) => {
      console.log(`      ${from.padEnd(35)} ${arrow} ${to}`);
    });

    console.log('\n   e) Updates all cells in Sheet1 with new employee data\n');

    console.log('3. RESULT:');
    console.log('   All payslip details now reflect the new employee\'s information');
    console.log('   Ready to send personalized email with their data\n');

    // Benefits
    console.log('='.repeat(80));
    console.log('BENEFITS');
    console.log('='.repeat(80) + '\n');

    console.log('✓ No Manual Data Entry: Change one cell, everything else updates');
    console.log('✓ Error Prevention: No typos or mismatches between cells');
    console.log('✓ Time Saving: Process multiple employees quickly');
    console.log('✓ Consistency: Same mapping for all employees');
    console.log('✓ Automated Emails: Personalized payslips sent automatically\n');

    // Example use case
    console.log('='.repeat(80));
    console.log('TYPICAL WORKFLOW');
    console.log('='.repeat(80) + '\n');

    console.log('Step 1: Open babai_excel_sheet.xlsx');
    console.log('Step 2: Go to Sheet1');
    console.log('Step 3: Change Cell B7 to "HHT019"');
    console.log('        ↓ (Data auto-updates)');
    console.log('Step 4: Run: npm start');
    console.log('Step 5: Select Option 1 (Individual payslip)');
    console.log('Step 6: Enter name and email');
    console.log('        ↓ (System uses Sheet1 data)');
    console.log('Step 7: Email sent with payslip\n');

    console.log('OR for batch:\n');
    
    console.log('Step 1: Open babai_excel_sheet.xlsx');
    console.log('Step 2: Sheet2 already has employee list (2 employees configured)');
    console.log('Step 3: Run: npm start');
    console.log('Step 4: Select Option 2 (Send batch)');
    console.log('        ↓ (System processes each employee)');
    console.log('Step 5: Updates Sheet1 for each employee');
    console.log('        ↓ (Gets all their data from Wage Sheet)');
    console.log('Step 6: Sends personalized emails to each\n');

    console.log('='.repeat(80));
    console.log('DEMO COMPLETE');
    console.log('='.repeat(80) + '\n');

    console.log('This automatic data population is built-in to all operations:');
    console.log('  • Individual payslip requests');
    console.log('  • Batch sends to all employees');
    console.log('  • Payslip previews\n');

    console.log('Key Insight:');
    console.log('The system works offline too - change Cell B7, save Excel, and run');
    console.log('the app separately. It reads the file each time and updates Sheet1.\n');

  } catch (error) {
    console.error('✗ Demo failed:', error.message);
    console.error(error);
    process.exit(1);
  }
}

demonstrateVLookupFunctionality();
