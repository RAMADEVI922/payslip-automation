#!/usr/bin/env node
/**
 * Better inspection of Wage Sheet structure
 */

const xlsx = require('xlsx');
const path = require('path');

const filePath = path.join(__dirname, 'babai_excel_sheet.xlsx');

try {
  const workbook = xlsx.readFile(filePath);
  const wageSheet = workbook.Sheets['Wage Sheet'];
  const wageData = xlsx.utils.sheet_to_json(wageSheet, { header: 1, defval: '' });
  
  console.log('\n' + '='.repeat(80));
  console.log('WAGE SHEET - RAW ROW STRUCTURE');
  console.log('='.repeat(80) + '\n');
  
  // Show first 15 rows
  wageData.slice(0, 15).forEach((row, index) => {
    console.log(`Row ${index}:`);
    
    // Find non-empty cells
    const nonEmpty = [];
    row.forEach((cell, colIndex) => {
      if (cell && String(cell).trim()) {
        nonEmpty.push({col: colIndex, val: String(cell).substring(0, 40)});
      }
    });
    
    if (nonEmpty.length > 0) {
      nonEmpty.forEach(({col, val}) => {
        const colLetter = String.fromCharCode(65 + col);
        console.log(`  ${colLetter}: ${val}`);
      });
    } else {
      console.log('  (empty row)');
    }
    console.log('');
  });
  
  // Now look for the actual data row with employee IDs
  console.log('='.repeat(80));
  console.log('LOOKING FOR EMPLOYEE DATA ROWS');
  console.log('='.repeat(80) + '\n');
  
  for (let i = 0; i < wageData.length; i++) {
    const row = wageData[i];
    // Look for rows that contain employee codes like HHT019, HHT022
    const rowStr = String(row).toLowerCase();
    if (rowStr.includes('hht')) {
      console.log(`Found employee data at row ${i}:`);
      row.forEach((cell, colIndex) => {
        if (String(cell).trim()) {
          const colLetter = String.fromCharCode(65 + colIndex);
          console.log(`  ${colLetter}: ${String(cell).substring(0, 50)}`);
        }
      });
      console.log('');
      
      // Show next employee too
      if (i < wageData.length - 1) {
        const nextRow = wageData[i + 1];
        if (String(nextRow).toLowerCase().includes('hht')) {
          console.log(`Next employee at row ${i + 1}:`);
          nextRow.forEach((cell, colIndex) => {
            if (String(cell).trim()) {
              const colLetter = String.fromCharCode(65 + colIndex);
              console.log(`  ${colLetter}: ${String(cell).substring(0, 50)}`);
            }
          });
          console.log('');
        }
      }
      break;
    }
  }
  
} catch (error) {
  console.error('Error:', error.message);
  console.error(error);
}
