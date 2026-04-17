/**
 * Excel Reader Service for Payslip Automation System
 * 
 * This service handles all Excel file operations including reading employee directory
 * and wage sheet data. It provides methods to validate file existence, read employee
 * records, and retrieve payslip data.
 * 
 * Requirements: 1.1, 1.4, 1.5, 6.2
 */

const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

/**
 * Service class for reading Excel files and extracting employee data
 * Handles file validation, employee directory reading, and payslip data retrieval
 */
class ExcelReaderService {
  /**
   * Initialize the Excel Reader Service with file path
   * 
   * @param {string} filePath - Path to the Excel file containing employee data
   */
  constructor(filePath) {
    if (!filePath) {
      throw new Error('File path is required');
    }
    
    this.filePath = filePath;
    this.workbook = null;
    this.requiredSheets = ['Sheet2', 'Wage Sheet']; // Updated to use Sheet2 for employee directory
  }

  /**
   * Validate that the Excel file exists and contains required sheets
   * 
   * @returns {Promise<boolean>} True if file and sheets are valid
   * @throws {Error} If file is missing or required sheets are not found
   */
  async validateFile() {
    try {
      // Check if file exists
      if (!fs.existsSync(this.filePath)) {
        throw new Error('Excel file not found');
      }

      // Check if file is readable
      try {
        fs.accessSync(this.filePath, fs.constants.R_OK);
      } catch (accessError) {
        throw new Error(`Cannot read Excel file: ${accessError.message}`);
      }

      // Load workbook to validate sheets
      try {
        this.workbook = XLSX.readFile(this.filePath);
      } catch (readError) {
        throw new Error(`Failed to read Excel file: ${readError.message}`);
      }

      // Validate required sheets exist
      const sheetNames = this.workbook.SheetNames;
      
      for (const requiredSheet of this.requiredSheets) {
        if (!sheetNames.includes(requiredSheet)) {
          throw new Error('Required sheet not found');
        }
      }

      return true;
    } catch (error) {
      // Re-throw with consistent error handling
      throw error;
    }
  }

  /**
   * Get the workbook instance, loading it if necessary
   * 
   * @returns {Promise<Object>} XLSX workbook object
   * @private
   */
  async _getWorkbook() {
    if (!this.workbook) {
      await this.validateFile();
    }
    return this.workbook;
  }

  /**
   * Get file path for debugging and logging purposes
   * 
   * @returns {string} The current file path
   */
  getFilePath() {
    return this.filePath;
  }

  /**
   * Get list of available sheet names in the workbook
   * 
   * @returns {Promise<string[]>} Array of sheet names
   */
  async getSheetNames() {
    const workbook = await this._getWorkbook();
    return workbook.SheetNames;
  }

  /**
   * Check if a specific sheet exists in the workbook
   * 
   * @param {string} sheetName - Name of the sheet to check
   * @returns {Promise<boolean>} True if sheet exists
   */
  async hasSheet(sheetName) {
    const sheetNames = await this.getSheetNames();
    return sheetNames.includes(sheetName);
  }

  /**
   * Get payslip data for a specific employee ID from Wage Sheet
   * Parses all required payslip fields including employee details and financial data
   * 
   * @param {string} employeeId - Employee ID to retrieve payslip data for
   * @returns {Promise<PayslipData>} Complete payslip data object
   * @throws {Error} If Wage Sheet is missing, employee not found, or data cannot be parsed
   */
  async getPayslipData(employeeId) {
    try {
      const workbook = await this._getWorkbook();
      
      // Check if Wage Sheet exists
      if (!workbook.SheetNames.includes('Wage Sheet')) {
        throw new Error('Required sheet not found');
      }

      const worksheet = workbook.Sheets['Wage Sheet'];
      
      // Convert sheet to JSON array
      const rawData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
      
      if (!rawData || rawData.length === 0) {
        throw new Error('Employee payslip data not found');
      }

      // Find header row (should be around row 6 based on the structure)
      let headerRowIndex = -1;
      let dataStartIndex = -1;

      for (let i = 0; i < rawData.length; i++) {
        const row = rawData[i];
        if (!row) continue;

        // Look for the header row containing column names
        if (Array.isArray(row) && row.some(cell => 
          String(cell || '').toLowerCase().includes('emp code') ||
          String(cell || '').toLowerCase().includes('emp name')
        )) {
          headerRowIndex = i;
          dataStartIndex = i + 1;
          break;
        }
      }

      if (headerRowIndex === -1) {
        throw new Error('Employee payslip data not found');
      }

      const headerRow = rawData[headerRowIndex];
      
      // Map column indices
      const columnMap = {};
      headerRow.forEach((header, index) => {
        const headerStr = String(header || '').toLowerCase().trim();
        if (headerStr.includes('emp code')) columnMap.empCode = index;
        else if (headerStr.includes('emp name')) columnMap.empName = index;
        else if (headerStr === 'basic') columnMap.basic = index;
        else if (headerStr === 'da') columnMap.da = index;
        else if (headerStr === 'lww') columnMap.lww = index;
        else if (headerStr === 'nafh') columnMap.nafh = index;
        else if (headerStr === 'bonus') columnMap.bonus = index;
        else if (headerStr.includes('ot amount')) columnMap.otAmount = index;
        else if (headerStr === 'gross') columnMap.gross = index;
        else if (headerStr === 'epf') columnMap.epf = index;
        else if (headerStr === 'esi') columnMap.esi = index;
        else if (headerStr === 'canteen') columnMap.canteen = index;
        else if (headerStr === 'pt') columnMap.pt = index;
        else if (headerStr.includes('total deduction')) columnMap.totalDeductions = index;
        else if (headerStr.includes('net pay')) columnMap.netPay = index;
      });

      // Find employee row
      let employeeRow = null;
      for (let i = dataStartIndex; i < rawData.length; i++) {
        const row = rawData[i];
        if (!row) continue;

        const empCode = String(row[columnMap.empCode] || '').trim();
        if (empCode === employeeId) {
          employeeRow = row;
          break;
        }
      }

      if (!employeeRow) {
        throw new Error('Employee payslip data not found');
      }

      // Extract and calculate financial data
      const basic = Number(employeeRow[columnMap.basic] || 0);
      const da = Number(employeeRow[columnMap.da] || 0);
      const lww = Number(employeeRow[columnMap.lww] || 0);
      const nafh = Number(employeeRow[columnMap.nafh] || 0);
      const bonus = Number(employeeRow[columnMap.bonus] || 0);
      const otAmount = Number(employeeRow[columnMap.otAmount] || 0);
      
      const epf = Number(employeeRow[columnMap.epf] || 0);
      const esi = Number(employeeRow[columnMap.esi] || 0);
      const canteen = Number(employeeRow[columnMap.canteen] || 0);
      const pt = Number(employeeRow[columnMap.pt] || 0);

      const grossSalary = Number(employeeRow[columnMap.gross] || 0);
      const totalDeductions = Number(employeeRow[columnMap.totalDeductions] || 0);
      const netPay = Number(employeeRow[columnMap.netPay] || 0);

      // Calculate totals
      const totalEarnings = basic + da + lww + nafh + bonus + otAmount;
      const calculatedDeductions = epf + esi + canteen + pt;

      return {
        employeeId: employeeId,
        employeeName: String(employeeRow[columnMap.empName] || '').trim(),
        location: 'Bhimadole Village', // From the sheet header
        designation: 'Contract Employee', // Default designation for contract employees
        earnings: {
          basic: basic,
          allowances: da + lww + nafh, // DA, LWW, NAFH are allowances
          overtime: otAmount,
          total: totalEarnings
        },
        deductions: {
          tax: pt, // Professional Tax
          insurance: esi, // ESI is insurance
          providentFund: epf, // EPF is provident fund
          total: calculatedDeductions
        },
        grossSalary: grossSalary,
        totalDeductions: totalDeductions,
        netPay: netPay
      };
    } catch (error) {
      // Re-throw with consistent error handling
      throw error;
    }
  }

  /**
   * Read employee directory from Sheet2
   * Parses employee ID, name, and email columns and returns array of EmployeeRecord objects
   * Columns: 'emp idd', 'name', 'mail id'
   * 
   * @returns {Promise<EmployeeRecord[]>} Array of employee records
   * @throws {Error} If Sheet2 is missing or data cannot be parsed
   */
  async getEmployeeDirectory() {
    try {
      const workbook = await this._getWorkbook();
      
      // Check if Sheet2 exists
      if (!workbook.SheetNames.includes('Sheet2')) {
        throw new Error('Required sheet not found');
      }

      const worksheet = workbook.Sheets['Sheet2'];
      
      // Convert sheet to JSON array
      const rawData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
      
      if (!rawData || rawData.length < 2) {
        return [];
      }

      // Headers are in first row: 'emp idd', 'name', 'mail id'
      const headerRow = rawData[0];
      let idColumnIndex = -1;
      let nameColumnIndex = -1;
      let emailColumnIndex = -1;

      // Find column indices by header name (case-insensitive)
      for (let j = 0; j < headerRow.length; j++) {
        const headerStr = String(headerRow[j] || '').toLowerCase().trim();
        
        if (headerStr.includes('emp') && headerStr.includes('id')) {
          idColumnIndex = j;
        } else if (headerStr === 'name') {
          nameColumnIndex = j;
        } else if (headerStr.includes('mail') || headerStr.includes('email')) {
          emailColumnIndex = j;
        }
      }

      // If columns not found by header, use default positions (0=id, 1=name, 2=email)
      if (idColumnIndex === -1) idColumnIndex = 0;
      if (nameColumnIndex === -1) nameColumnIndex = 1;
      if (emailColumnIndex === -1) emailColumnIndex = 2;

      const employees = [];
      
      // Process data rows (skip header row, start from row 1)
      for (let i = 1; i < rawData.length; i++) {
        const row = rawData[i];
        if (!row || row.length === 0) continue;

        const id = row[idColumnIndex];
        const name = row[nameColumnIndex];
        const email = row[emailColumnIndex];

        // Skip rows with missing required data
        if (!id || !name || !email) {
          continue;
        }

        employees.push({
          id: String(id).trim(),
          name: String(name).trim(),
          email: String(email).trim()
        });
      }

      return employees;
    } catch (error) {
      // Re-throw with consistent error handling
      throw error;
    }
  }
}

module.exports = ExcelReaderService;