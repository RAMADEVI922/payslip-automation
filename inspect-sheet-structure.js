#!/usr/bin/env node
/**
 * Detailed inspection of all sheets and their structure
 */

const xlsx = require('xlsx');
const path = require('path');

const filePath = path.join(__dirname, 'babai_excel_sheet.xlsx');

try {
  const workbook = xlsx.readFile(filePath);
  
  console.log('\n' + '='.repeat(70));
  console.log('EXCEL FILE STRUCTURE ANALYSIS');
  console.log('='.repeat(70) + '\n');
  
  console.log(`File: ${filePath}`);
  console.log(`Total Sheets: ${workbook.SheetNames.length}\n`);
  
  // List all sheets
  console.log('Available Sheets:');
  console.log('-'.repeat(70));
  workbook.SheetNames.forEach((sheetName, index) => {
    const sheet = workbook.Sheets[sheetName];
    const range = xlsx.utils.decode_range(sheet['!ref'] || 'A1');
    const rows = range.e.r + 1;
    const cols = range.e.c + 1;
    console.log(`${index + 1}. "${sheetName}" - ${rows} rows × ${cols} columns`);
  });
  
  console.log('\n' + '='.repeat(70));
  
  // Detailed analysis of each sheet
  workbook.SheetNames.forEach(sheetName => {
    console.log(`\nSHEET: "${sheetName}"`);
    console.log('-'.repeat(70));
    
    const sheet = workbook.Sheets[sheetName];
    const data = xlsx.utils.sheet_to_json(sheet, { header: 1 });
    
    if (data.length === 0) {
      console.log('(Empty sheet)');
      return;
    }
    
    // Show headers
    const headers = data[0];
    console.log('\nHeaders (Row 1):');
    headers.forEach((header, index) => {
      console.log(`  Column ${String.fromCharCode(65 + index)}: "${header || '(empty)'}"`);
    });
    
    // Show data rows
    console.log(`\nData Rows: ${data.length - 1}`);
    console.log('');
    
    // Table format
    const maxRows = Math.min(15, data.length);
    data.slice(0, maxRows).forEach((row, rowIndex) => {
      if (rowIndex === 0) {
        // Header row
        console.log(row.map((cell, i) => {
          const header = String(cell || '').substring(0, 20).padEnd(20);
          return header;
        }).join(' | '));
        console.log('─'.repeat(70));
      } else {
        // Data row
        console.log(row.map((cell, i) => {
          const value = String(cell || '').substring(0, 20).padEnd(20);
          return value;
        }).join(' | '));
      }
    });
    
    if (data.length > maxRows) {
      console.log(`... (${data.length - maxRows} more rows)`);
    }
  });
  
  console.log('\n' + '='.repeat(70) + '\n');
  
} catch (error) {
  console.error('Error reading Excel file:', error.message);
  process.exit(1);
}
