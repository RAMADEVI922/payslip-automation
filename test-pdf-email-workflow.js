/**
 * Test script to verify PDF generation and email attachment workflow
 */

// Load environment variables from .env file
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
        process.env[key] = value;
      }
    }
  });
}

const config = require('./config/default');
const BatchPayslipController = require('./src/controllers/BatchPayslipController');

async function testPdfEmailWorkflow() {
  console.log('\n================================================================================');
  console.log('  PDF GENERATION AND EMAIL ATTACHMENT WORKFLOW TEST');
  console.log('================================================================================\n');

  try {
    // Initialize batch controller
    console.log('Initializing Batch Payslip Controller...');
    const batchController = new BatchPayslipController(null, null, null, config);
    const initResult = await batchController.initialize();

    if (!initResult.success) {
      throw new Error(`Failed to initialize: ${initResult.error}`);
    }
    console.log('✓ Controller initialized successfully\n');

    // Show configuration
    console.log('Configuration:');
    const controlConfig = batchController.getConfig();
    console.log(`  Excel File: ${controlConfig.excelFile}`);
    console.log(`  SMTP Host: ${controlConfig.smtpHost}`);
    console.log(`  SMTP Port: ${controlConfig.smtpPort}`);
    console.log(`  Sender Email: ${controlConfig.senderEmail}`);
    console.log(`  Ready: ${controlConfig.isReady}\n`);

    // Send payslips to all employees with PDF generation
    console.log('Starting batch payslip processing with PDF generation...');
    console.log('─'.repeat(80));
    const results = await batchController.sendPayslipsToAllEmployees();

    if (!results.success) {
      throw new Error(`Batch processing failed: ${results.error}`);
    }

    // Display results summary
    console.log('\n' + '─'.repeat(80));
    console.log('\nBATCH PROCESSING RESULTS');
    console.log('═'.repeat(80));
    
    const batchResults = results.results;
    console.log(`\nTotal Employees: ${batchResults.summary.total}`);
    console.log(`Successfully Processed: ${batchResults.summary.sent}`);
    console.log(`Failed: ${batchResults.summary.failed}`);

    if (batchResults.success.length > 0) {
      console.log('\n✓ SUCCESSFUL PROCESSING:');
      batchResults.success.forEach((item, index) => {
        console.log(`  ${index + 1}. ${item.name} (${item.employeeId})`);
        console.log(`     Email: ${item.email}`);
        console.log(`     Status: ${item.message}`);
      });
    }

    if (batchResults.failed.length > 0) {
      console.log('\n✗ FAILED PROCESSING:');
      batchResults.failed.forEach((item, index) => {
        console.log(`  ${index + 1}. ${item.name} (${item.employeeId})`);
        console.log(`     Email: ${item.email}`);
        console.log(`     Error: ${item.error}`);
      });
    }

    // Check generated PDFs
    console.log('\n' + '─'.repeat(80));
    console.log('\nPDF FILES GENERATED:');
    const fs = require('fs');
    const path = require('path');
    const payslipsDir = path.join(__dirname, 'payslips');
    
    if (fs.existsSync(payslipsDir)) {
      const pdfFiles = fs.readdirSync(payslipsDir).filter(f => f.endsWith('.pdf'));
      if (pdfFiles.length > 0) {
        pdfFiles.forEach((file, index) => {
          const filePath = path.join(payslipsDir, file);
          const stats = fs.statSync(filePath);
          const sizeKB = (stats.size / 1024).toFixed(2);
          console.log(`  ${index + 1}. ${file} (${sizeKB} KB)`);
        });
      } else {
        console.log('  No PDF files found');
      }
    } else {
      console.log('  Payslips directory not found');
    }

    console.log('\n' + '═'.repeat(80));
    console.log('✓ TEST COMPLETED SUCCESSFULLY');
    console.log('═'.repeat(80) + '\n');

  } catch (error) {
    console.error('\n✗ TEST FAILED');
    console.error('─'.repeat(80));
    console.error(error.message);
    console.error('─'.repeat(80) + '\n');
    process.exit(1);
  }
}

// Run the test
testPdfEmailWorkflow();
