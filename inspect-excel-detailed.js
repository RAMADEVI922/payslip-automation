// Script to get detailed Excel structure
const XLSX = require('xlsx');
const path = require('path');

const filePath = path.join(__dirname, 'babai_excel_sheet.xlsx');

try {
  const workbook = XLSX.readFile(filePath);
  
  workbook.SheetNames.forEach(sheetName => {
    console.log(`\n\n========== Sheet: "${sheetName}" ==========`);
    const worksheet = workbook.Sheets[sheetName];
    
    // Get raw data with all rows
    const rawData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
    
    console.log(`Total rows: ${rawData.length}`);
    console.log('\nAll rows (first 20):');
    
    rawData.slice(0, 20).forEach((row, idx) => {
      if (row && row.length > 0) {
        console.log(`Row ${idx + 1}: ${JSON.stringify(row)}`);
      }
    });
  });
  
  process.exit(0);
} catch (error) {
  console.error('Error:', error.message);
  process.exit(1);
}
