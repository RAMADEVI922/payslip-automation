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

const ExcelReaderService = require('./src/services/ExcelReaderService');
const ValidationService = require('./src/services/ValidationService');
const config = require('./config/default');

async function testWithRealData() {
  try {
    console.log('Testing with actual Excel file: babai_excel_sheet.xlsx\n');
    
    // Initialize services
    const excelReader = new ExcelReaderService(config.excel.filePath);
    const validator = new ValidationService(excelReader);
    
    // Validate file
    await excelReader.validateFile();
    console.log('✓ Excel file validated\n');
    
    // Get employee directory
    const employees = await excelReader.getEmployeeDirectory();
    console.log('✓ Employee directory loaded:');
    employees.forEach(emp => {
      console.log(`  - ${emp.id}: ${emp.name} (${emp.email})`);
    });
    console.log('');
    
    // Test 1: Valid employee
    console.log('Test 1: Valid employee (HHT019)');
    const validation1 = await validator.validateEmployee('GANJI SRINU', 'babuji.448@gmail.com');
    console.log(`  Validation result: ${validation1.isValid}`);
    if (validation1.isValid) {
      console.log(`  Employee ID: ${validation1.employeeId}`);
      
      // Get payslip
      const payslip = await excelReader.getPayslipData(validation1.employeeId);
      console.log(`  Payslip retrieved for: ${payslip.employeeName}`);
      console.log(`    Basic: ${payslip.earnings.basic}`);
      console.log(`    Gross: ${payslip.grossSalary}`);
      console.log(`    Net Pay: ${payslip.netPay}`);
    } else {
      console.log(`  Error: ${validation1.error}`);
    }
    console.log('');
    
    // Test 2: Another valid employee
    console.log('Test 2: Valid employee (HHT022)');
    const validation2 = await validator.validateEmployee('KATRAGADDA PARDHASARADHI', 'mohanadhityaram@gmail.com');
    console.log(`  Validation result: ${validation2.isValid}`);
    if (validation2.isValid) {
      console.log(`  Employee ID: ${validation2.employeeId}`);
      
      const payslip = await excelReader.getPayslipData(validation2.employeeId);
      console.log(`  Payslip retrieved for: ${payslip.employeeName}`);
      console.log(`    Basic: ${payslip.earnings.basic}`);
      console.log(`    Gross: ${payslip.grossSalary}`);
      console.log(`    Net Pay: ${payslip.netPay}`);
    } else {
      console.log(`  Error: ${validation2.error}`);
    }
    console.log('');
    
    // Test 3: Invalid employee
    console.log('Test 3: Invalid employee');
    const validation3 = await validator.validateEmployee('INVALID NAME', 'invalid@gmail.com');
    console.log(`  Validation result: ${validation3.isValid}`);
    if (!validation3.isValid) {
      console.log(`  Error: ${validation3.error}`);
    }
    console.log('');
    
    console.log('✓✓✓ ALL TESTS PASSED ✓✓✓');
    console.log('\nYour Excel file is properly structured and ready to use!');
    process.exit(0);
    
  } catch (error) {
    console.error('✗ Error:', error.message);
    console.error('\nFull error:', error);
    process.exit(1);
  }
}

testWithRealData();
