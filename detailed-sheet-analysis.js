#!/usr/bin/env node
/**
 * Detailed inspection of Sheet1 and Sheet2 cell locations
 */

const xlsx = require('xlsx');
const path = require('path');

const filePath = path.join(__dirname, 'babai_excel_sheet.xlsx');

try {
  const workbook = xlsx.readFile(filePath);
  
  // Sheet1 detailed inspection
  console.log('\n' + '='.repeat(70));
  console.log('SHEET1 - DETAILED CELL ANALYSIS');
  console.log('='.repeat(70) + '\n');
  
  const sheet1 = workbook.Sheets['Sheet1'];
  
  // Get all cells with values
  const sheet1Cells = [];
  for (const cell in sheet1) {
    if (cell.startsWith('!')) continue;
    const value = sheet1[cell].v;
    if (value) {
      sheet1Cells.push({ cell, value });
    }
  }
  
  console.log('All populated cells in Sheet1:');
  sheet1Cells.forEach(({ cell, value }) => {
    console.log(`${cell.padEnd(5)}: ${String(value).substring(0, 40)}`);
  });
  
  // Sheet2 detailed inspection
  console.log('\n' + '='.repeat(70));
  console.log('SHEET2 - DETAILED ANALYSIS');
  console.log('='.repeat(70) + '\n');
  
  const sheet2 = workbook.Sheets['Sheet2'];
  const sheet2Data = xlsx.utils.sheet_to_json(sheet2);
  
  console.log('Sheet2 Data (parsed):');
  console.log(JSON.stringify(sheet2Data, null, 2));
  
  // Wage Sheet - find specific employee records
  console.log('\n' + '='.repeat(70));
  console.log('WAGE SHEET - SAMPLE EMPLOYEE RECORDS');
  console.log('='.repeat(70) + '\n');
  
  const wageSheet = workbook.Sheets['Wage Sheet'];
  const wageData = xlsx.utils.sheet_to_json(wageSheet, { header: 1 });
  
  // Find header row (row with "Emp Code" or similar)
  let headerRowIndex = -1;
  for (let i = 0; i < Math.min(10, wageData.length); i++) {
    const row = wageData[i];
    if (row.some(cell => String(cell).toLowerCase().includes('emp'))) {
      headerRowIndex = i;
      break;
    }
  }
  
  console.log(`Header row found at index: ${headerRowIndex}`);
  if (headerRowIndex >= 0) {
    const headers = wageData[headerRowIndex];
    console.log('\nWage Sheet Headers:');
    headers.forEach((h, i) => {
      if (h) console.log(`  Col ${i}: ${h}`);
    });
    
    console.log('\nSample employee records:');
    for (let i = headerRowIndex + 1; i < Math.min(headerRowIndex + 4, wageData.length); i++) {
      const row = wageData[i];
      console.log(`Row ${i}:`);
      headers.forEach((h, j) => {
        if (h && row[j]) {
          console.log(`  ${h.substring(0, 30).padEnd(30)}: ${String(row[j]).substring(0, 30)}`);
        }
      });
      console.log('');
    }
  }
  
} catch (error) {
  console.error('Error reading Excel file:', error.message);
  process.exit(1);
}
