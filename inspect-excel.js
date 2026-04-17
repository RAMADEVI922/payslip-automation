// Script to inspect the Excel file structure
const XLSX = require('xlsx');
const path = require('path');

const filePath = path.join(__dirname, 'babai_excel_sheet.xlsx');

try {
  console.log('Reading Excel file: babai_excel_sheet.xlsx\n');
  
  const workbook = XLSX.readFile(filePath);
  
  console.log('Sheet names in the file:');
  console.log('========================');
  workbook.SheetNames.forEach((sheetName, index) => {
    console.log(`${index + 1}. "${sheetName}"`);
  });
  
  console.log('\n\nSheet Details:');
  console.log('==============\n');
  
  workbook.SheetNames.forEach(sheetName => {
    console.log(`\n--- Sheet: "${sheetName}" ---`);
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet);
    
    if (data.length === 0) {
      console.log('(Empty sheet or unable to parse as JSON)');
      // Try raw data
      const rawData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
      console.log('Raw data (first 5 rows):');
      rawData.slice(0, 5).forEach((row, idx) => {
        console.log(`  Row ${idx + 1}: ${JSON.stringify(row)}`);
      });
    } else {
      console.log(`Found ${data.length} records`);
      console.log('\nColumns:', Object.keys(data[0]));
      console.log('\nFirst record:');
      console.log(JSON.stringify(data[0], null, 2));
    }
  });
  
  process.exit(0);
} catch (error) {
  console.error('Error reading Excel file:', error.message);
  process.exit(1);
}
