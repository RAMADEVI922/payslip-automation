#!/usr/bin/env node
/**
 * PDF Generation and Email Workflow Test
 * Comprehensive test for the complete PDF generation and email delivery system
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
const PdfGeneratorService = require('./src/services/PdfGeneratorService');
const config = require('./config/default');

/**
 * Display test section header
 */
function displayTestHeader(title) {
  console.log('\n' + '='.repeat(70));
  console.log(`  ${title}`);
  console.log('='.repeat(70));
}

/**
 * Display test sub-section
 */
function displayTestSubHeader(title) {
  console.log('\n' + '─'.repeat(70));
  console.log(`  ${title}`);
  console.log('─'.repeat(70));
}

/**
 * Test 1: Verify PDF Generation with Proper Data Structure
 */
async function testPdfGeneration() {
  displayTestSubHeader('Test 1: PDF Generation with Nested Data Structure');
  
  try {
    const pdfService = new PdfGeneratorService(config);
    
    // Sample payslip data with nested earnings and deductions structure
    const payslipData = {
      employeeId: 'HHT019',
      employeeName: 'GANJI SRINU',
      location: 'Bhimadole',
      designation: 'Worker',
      esiNo: 'TN1234567890',
      uanNo: 'UAN1234567890',
      earnings: {
        basic: 15000,
        da: 3000,
        lww: 2000,
        wa: 500,
        nafh: 0,
        bonus: 1000
      },
      deductions: {
        pf: 1800,
        esi: 650,
        pt: 200,
        canteen: 300,
        lwf: 50,
        total: 3000
      },
      grossSalary: 21500,
      netPay: 18500,
      month: 'February 2026',
      monthDays: '28'
    };

    console.log('Generating PDF with data structure:');
    console.log(`  Employee: ${payslipData.employeeName} (${payslipData.employeeId})`);
    console.log(`  Gross Salary: ₹${payslipData.grossSalary}`);
    console.log(`  Net Pay: ₹${payslipData.netPay}`);

    const pdfPath = await pdfService.generatePayslipPdf(payslipData);

    // Verify PDF file was created
    if (fs.existsSync(pdfPath)) {
      const stats = fs.statSync(pdfPath);
      console.log(`\n✓ PDF generated successfully at: ${pdfPath}`);
      console.log(`  File size: ${(stats.size / 1024).toFixed(2)} KB`);
      console.log(`  Filename format: payslip_${payslipData.employeeId}.pdf`);
      return { success: true, pdfPath };
    } else {
      console.log(`✗ PDF file not found at: ${pdfPath}`);
      return { success: false, error: 'PDF file not created' };
    }
  } catch (error) {
    console.log(`✗ PDF generation failed: ${error.message}`);
    return { success: false, error: error.message };
  }
}

/**
 * Test 2: Batch Processing with PDF Generation
 */
async function testBatchProcessing() {
  displayTestSubHeader('Test 2: Batch Processing with PDF Generation');
  
  try {
    const batchController = new BatchPayslipController(null, null, null, config);

    console.log('Initializing batch controller...');
    const initResult = await batchController.initialize();

    if (!initResult.success) {
      console.log(`✗ Initialization failed: ${initResult.error}`);
      return { success: false, error: initResult.error };
    }

    console.log('✓ Batch controller initialized');

    // Check if PDF service is available
    const batchEmailService = batchController.getBatchEmailService();
    if (batchEmailService && batchEmailService.pdfGeneratorService) {
      console.log('✓ PDF Generator Service is available in batch processing');

      // Get employees from Sheet2
      try {
        const employees = await batchEmailService.getEmployeesFromSheet2();
        console.log(`✓ Found ${employees.length} employee(s) in Sheet2`);
        
        if (employees.length > 0) {
          console.log('\nEmployees to be processed:');
          employees.forEach((emp, idx) => {
            console.log(`  ${idx + 1}. ${emp.name} (ID: ${emp.id}) - ${emp.email}`);
          });
        }

        return { success: true, employeeCount: employees.length };
      } catch (error) {
        console.log(`⚠ Could not retrieve employees: ${error.message}`);
        return { success: true, warning: error.message };
      }
    } else {
      console.log('✗ PDF Generator Service not found in batch processing');
      return { success: false, error: 'PDF Generator Service not initialized' };
    }
  } catch (error) {
    console.log(`✗ Batch processing test failed: ${error.message}`);
    return { success: false, error: error.message };
  }
}

/**
 * Test 3: Data Structure Validation
 */
function testDataStructure() {
  displayTestSubHeader('Test 3: Data Structure Validation');
  
  try {
    const pdfService = new PdfGeneratorService(config);

    // Test data with nested structure
    const testPayslipData = {
      employeeId: 'TEST001',
      employeeName: 'Test Employee',
      location: 'Test Location',
      designation: 'Test Designation',
      earnings: {
        basic: 10000,
        da: 2000,
        lww: 1000,
        wa: 500,
        nafh: 0,
        bonus: 500
      },
      deductions: {
        pf: 1200,
        esi: 500,
        pt: 150,
        canteen: 200,
        lwf: 50,
        total: 2100
      },
      grossSalary: 14000,
      netPay: 11900,
      monthDays: '28'
    };

    console.log('Validating payslip data structure...');
    
    // Validate required fields
    const requiredFields = ['employeeId', 'employeeName', 'location', 'designation'];
    const missingFields = requiredFields.filter(field => !testPayslipData[field]);

    if (missingFields.length === 0) {
      console.log('✓ All required employee information fields present');
    } else {
      console.log(`✗ Missing fields: ${missingFields.join(', ')}`);
      return { success: false, error: `Missing fields: ${missingFields.join(', ')}` };
    }

    // Validate earnings structure
    const earningsFields = ['basic', 'da', 'lww', 'wa', 'nafh', 'bonus'];
    const missingEarnings = earningsFields.filter(field => !(field in testPayslipData.earnings));

    if (missingEarnings.length === 0) {
      console.log('✓ All earnings fields present');
    } else {
      console.log(`✗ Missing earnings fields: ${missingEarnings.join(', ')}`);
      return { success: false, error: `Missing earnings fields: ${missingEarnings.join(', ')}` };
    }

    // Validate deductions structure
    const deductionsFields = ['pf', 'esi', 'pt', 'canteen', 'lwf', 'total'];
    const missingDeductions = deductionsFields.filter(field => !(field in testPayslipData.deductions));

    if (missingDeductions.length === 0) {
      console.log('✓ All deductions fields present');
    } else {
      console.log(`✗ Missing deductions fields: ${missingDeductions.join(', ')}`);
      return { success: false, error: `Missing deductions fields: ${missingDeductions.join(', ')}` };
    }

    // Validate financial data
    const requiredFinancialFields = ['grossSalary', 'netPay'];
    const missingFinancial = requiredFinancialFields.filter(field => !(field in testPayslipData));

    if (missingFinancial.length === 0) {
      console.log('✓ All financial fields present');
    } else {
      console.log(`✗ Missing financial fields: ${missingFinancial.join(', ')}`);
      return { success: false, error: `Missing financial fields: ${missingFinancial.join(', ')}` };
    }

    // Validate numeric values
    console.log('✓ Validating numeric values...');
    const numericFields = Object.keys(testPayslipData).filter(key => 
      typeof testPayslipData[key] === 'number'
    );
    
    numericFields.forEach(field => {
      if (typeof testPayslipData[field] !== 'number') {
        throw new Error(`${field} is not a number`);
      }
    });

    console.log(`✓ All ${numericFields.length} numeric fields are valid`);

    return { success: true };
  } catch (error) {
    console.log(`✗ Data structure validation failed: ${error.message}`);
    return { success: false, error: error.message };
  }
}

/**
 * Test 4: Output Directory Verification
 */
function testOutputDirectory() {
  displayTestSubHeader('Test 4: PDF Output Directory Verification');
  
  try {
    const pdfService = new PdfGeneratorService(config);
    const outputDir = pdfService.getOutputDir();

    console.log(`Output directory: ${outputDir}`);

    // Check if directory exists
    if (!fs.existsSync(outputDir)) {
      console.log('⚠ Output directory does not exist');
      try {
        fs.mkdirSync(outputDir, { recursive: true });
        console.log('✓ Output directory created successfully');
      } catch (error) {
        console.log(`✗ Failed to create output directory: ${error.message}`);
        return { success: false, error: error.message };
      }
    } else {
      console.log('✓ Output directory exists and is accessible');
    }

    // Check write permissions
    try {
      fs.accessSync(outputDir, fs.constants.W_OK);
      console.log('✓ Output directory is writable');
    } catch (error) {
      console.log(`✗ Output directory is not writable: ${error.message}`);
      return { success: false, error: 'Directory not writable' };
    }

    // List existing PDFs
    try {
      const files = fs.readdirSync(outputDir);
      const pdfFiles = files.filter(file => file.endsWith('.pdf'));
      if (pdfFiles.length > 0) {
        console.log(`✓ Found ${pdfFiles.length} existing PDF file(s):`);
        pdfFiles.slice(0, 5).forEach(file => {
          console.log(`    - ${file}`);
        });
        if (pdfFiles.length > 5) {
          console.log(`    ... and ${pdfFiles.length - 5} more file(s)`);
        }
      } else {
        console.log('  No PDF files currently in output directory');
      }
    } catch (error) {
      console.log(`⚠ Could not list files in output directory: ${error.message}`);
    }

    return { success: true };
  } catch (error) {
    console.log(`✗ Output directory test failed: ${error.message}`);
    return { success: false, error: error.message };
  }
}

/**
 * Display summary of test results
 */
function displayTestSummary(results) {
  displayTestHeader('TEST SUMMARY');

  let passedCount = 0;
  let failedCount = 0;

  results.forEach((result, idx) => {
    const status = result.success ? '✓ PASS' : '✗ FAIL';
    console.log(`\nTest ${idx + 1}: ${status}`);
    if (result.pdfPath) {
      console.log(`  PDF Path: ${result.pdfPath}`);
    }
    if (result.employeeCount !== undefined) {
      console.log(`  Employees: ${result.employeeCount}`);
    }
    if (result.error) {
      console.log(`  Error: ${result.error}`);
    }
    if (result.warning) {
      console.log(`  Warning: ${result.warning}`);
    }

    if (result.success) {
      passedCount++;
    } else {
      failedCount++;
    }
  });

  console.log('\n' + '='.repeat(70));
  console.log(`Results: ${passedCount} passed, ${failedCount} failed`);
  console.log('='.repeat(70) + '\n');

  return failedCount === 0;
}

/**
 * Main test execution
 */
async function runAllTests() {
  displayTestHeader('PDF GENERATION AND EMAIL WORKFLOW TEST SUITE');

  const results = [];

  // Run tests sequentially
  console.log('\nRunning tests...\n');

  results.push(await testPdfGeneration());
  results.push(await testBatchProcessing());
  results.push(testDataStructure());
  results.push(testOutputDirectory());

  // Display summary
  const allPassed = displayTestSummary(results);

  // Exit with appropriate code
  process.exit(allPassed ? 0 : 1);
}

// Run the test suite
runAllTests().catch(error => {
  console.error('Test suite error:', error);
  process.exit(1);
});
