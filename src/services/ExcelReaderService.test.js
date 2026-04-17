/**
 * Unit tests for ExcelReaderService
 * 
 * Tests file loading, validation, and error handling functionality
 */

const ExcelReaderService = require('./ExcelReaderService');
const fs = require('fs');
const XLSX = require('xlsx');

// Mock fs and XLSX modules
jest.mock('fs');
jest.mock('xlsx', () => ({
  readFile: jest.fn(),
  utils: {
    sheet_to_json: jest.fn()
  }
}));

describe('ExcelReaderService', () => {
  let excelReader;
  const testFilePath = 'test-file.xlsx';

  beforeEach(() => {
    // Reset all mocks
    jest.clearAllMocks();
    
    // Create service instance
    excelReader = new ExcelReaderService(testFilePath);
  });

  describe('constructor', () => {
    test('should initialize with file path', () => {
      expect(excelReader.getFilePath()).toBe(testFilePath);
    });

    test('should throw error when file path is not provided', () => {
      expect(() => new ExcelReaderService()).toThrow('File path is required');
      expect(() => new ExcelReaderService('')).toThrow('File path is required');
      expect(() => new ExcelReaderService(null)).toThrow('File path is required');
    });
  });

  describe('validateFile', () => {
    test('should validate file exists and has required sheets', async () => {
      // Mock file exists
      fs.existsSync.mockReturnValue(true);
      fs.accessSync.mockReturnValue(undefined);
      
      // Mock XLSX reading with required sheets
      const mockWorkbook = {
        SheetNames: ['Sheet2', 'Wage Sheet', 'Other Sheet']
      };
      XLSX.readFile.mockReturnValue(mockWorkbook);

      const result = await excelReader.validateFile();
      
      expect(result).toBe(true);
      expect(fs.existsSync).toHaveBeenCalledWith(testFilePath);
      expect(fs.accessSync).toHaveBeenCalledWith(testFilePath, fs.constants.R_OK);
      expect(XLSX.readFile).toHaveBeenCalledWith(testFilePath);
    });

    test('should throw error when file does not exist', async () => {
      fs.existsSync.mockReturnValue(false);

      await expect(excelReader.validateFile()).rejects.toThrow('Excel file not found');
      expect(fs.existsSync).toHaveBeenCalledWith(testFilePath);
    });

    test('should throw error when file is not readable', async () => {
      fs.existsSync.mockReturnValue(true);
      fs.accessSync.mockImplementation(() => {
        throw new Error('Permission denied');
      });

      await expect(excelReader.validateFile()).rejects.toThrow('Cannot read Excel file: Permission denied');
    });

    test('should throw error when Excel file cannot be read', async () => {
      fs.existsSync.mockReturnValue(true);
      fs.accessSync.mockReturnValue(undefined);
      XLSX.readFile.mockImplementation(() => {
        throw new Error('Invalid Excel format');
      });

      await expect(excelReader.validateFile()).rejects.toThrow('Failed to read Excel file: Invalid Excel format');
    });

    test('should throw error when Sheet2 is missing', async () => {
      fs.existsSync.mockReturnValue(true);
      fs.accessSync.mockReturnValue(undefined);
      
      const mockWorkbook = {
        SheetNames: ['Wage Sheet', 'Other Sheet'] // Missing Sheet2
      };
      XLSX.readFile.mockReturnValue(mockWorkbook);

      await expect(excelReader.validateFile()).rejects.toThrow('Required sheet not found');
    });

    test('should throw error when Wage Sheet is missing', async () => {
      fs.existsSync.mockReturnValue(true);
      fs.accessSync.mockReturnValue(undefined);
      
      const mockWorkbook = {
        SheetNames: ['Sheet2', 'Other Sheet'] // Missing Wage Sheet
      };
      XLSX.readFile.mockReturnValue(mockWorkbook);

      await expect(excelReader.validateFile()).rejects.toThrow('Required sheet not found');
    });

    test('should throw error when both required sheets are missing', async () => {
      fs.existsSync.mockReturnValue(true);
      fs.accessSync.mockReturnValue(undefined);
      
      const mockWorkbook = {
        SheetNames: ['Other Sheet', 'Another Sheet'] // Missing both required sheets
      };
      XLSX.readFile.mockReturnValue(mockWorkbook);

      await expect(excelReader.validateFile()).rejects.toThrow('Required sheet not found');
    });
  });

  describe('getSheetNames', () => {
    test('should return sheet names from workbook', async () => {
      fs.existsSync.mockReturnValue(true);
      fs.accessSync.mockReturnValue(undefined);
      
      const mockWorkbook = {
        SheetNames: ['Sheet2', 'Wage Sheet', 'Summary']
      };
      XLSX.readFile.mockReturnValue(mockWorkbook);

      const sheetNames = await excelReader.getSheetNames();
      
      expect(sheetNames).toEqual(['Sheet2', 'Wage Sheet', 'Summary']);
    });

    test('should load workbook if not already loaded', async () => {
      fs.existsSync.mockReturnValue(true);
      fs.accessSync.mockReturnValue(undefined);
      
      const mockWorkbook = {
        SheetNames: ['Sheet2', 'Wage Sheet']
      };
      XLSX.readFile.mockReturnValue(mockWorkbook);

      await excelReader.getSheetNames();
      
      expect(XLSX.readFile).toHaveBeenCalledWith(testFilePath);
    });
  });

  describe('hasSheet', () => {
    beforeEach(async () => {
      fs.existsSync.mockReturnValue(true);
      fs.accessSync.mockReturnValue(undefined);
      
      const mockWorkbook = {
        SheetNames: ['Sheet2', 'Wage Sheet', 'Summary']
      };
      XLSX.readFile.mockReturnValue(mockWorkbook);
    });

    test('should return true for existing sheet', async () => {
      const hasSheet2 = await excelReader.hasSheet('Sheet2');
      const hasWageSheet = await excelReader.hasSheet('Wage Sheet');
      
      expect(hasSheet2).toBe(true);
      expect(hasWageSheet).toBe(true);
    });

    test('should return false for non-existing sheet', async () => {
      const hasNonExisting = await excelReader.hasSheet('Non Existing Sheet');
      
      expect(hasNonExisting).toBe(false);
    });

    test('should be case sensitive', async () => {
      const hasLowerCase = await excelReader.hasSheet('sheet2');
      const hasWrongCase = await excelReader.hasSheet('wage sheet');
      
      expect(hasLowerCase).toBe(false);
      expect(hasWrongCase).toBe(false);
    });
  });

  describe('getEmployeeDirectory', () => {
    beforeEach(() => {
      fs.existsSync.mockReturnValue(true);
      fs.accessSync.mockReturnValue(undefined);
    });

    test('should read employee directory from Sheet2 with headers', async () => {
      const mockWorkbook = {
        SheetNames: ['Sheet2', 'Wage Sheet'],
        Sheets: {
          'Sheet2': {}
        }
      };
      XLSX.readFile.mockReturnValue(mockWorkbook);
      
      // Mock sheet data with headers
      const mockSheetData = [
        ['Employee ID', 'Employee Name', 'Email Address'],
        ['EMP001', 'John Doe', 'john.doe@company.com'],
        ['EMP002', 'Jane Smith', 'jane.smith@company.com'],
        ['EMP003', 'Bob Johnson', 'bob.johnson@company.com']
      ];
      XLSX.utils.sheet_to_json.mockReturnValue(mockSheetData);

      const employees = await excelReader.getEmployeeDirectory();

      expect(employees).toHaveLength(3);
      expect(employees[0]).toEqual({
        id: 'EMP001',
        name: 'John Doe',
        email: 'john.doe@company.com'
      });
      expect(employees[1]).toEqual({
        id: 'EMP002',
        name: 'Jane Smith',
        email: 'jane.smith@company.com'
      });
      expect(employees[2]).toEqual({
        id: 'EMP003',
        name: 'Bob Johnson',
        email: 'bob.johnson@company.com'
      });
    });

    test('should read employee directory without headers (default column positions)', async () => {
      const mockWorkbook = {
        SheetNames: ['Sheet2', 'Wage Sheet'],
        Sheets: {
          'Sheet2': {}
        }
      };
      XLSX.readFile.mockReturnValue(mockWorkbook);
      
      // Mock sheet data without clear headers
      const mockSheetData = [
        ['EMP001', 'John Doe', 'john.doe@company.com'],
        ['EMP002', 'Jane Smith', 'jane.smith@company.com']
      ];
      XLSX.utils.sheet_to_json.mockReturnValue(mockSheetData);

      const employees = await excelReader.getEmployeeDirectory();

      expect(employees).toHaveLength(1); // First row treated as header
      expect(employees[0]).toEqual({
        id: 'EMP002',
        name: 'Jane Smith',
        email: 'jane.smith@company.com'
      });
    });

    test('should handle case-insensitive header matching', async () => {
      const mockWorkbook = {
        SheetNames: ['Sheet2', 'Wage Sheet'],
        Sheets: {
          'Sheet2': {}
        }
      };
      XLSX.readFile.mockReturnValue(mockWorkbook);
      
      // Mock sheet data with different case headers
      const mockSheetData = [
        ['emp_id', 'EMPLOYEE NAME', 'Email'],
        ['EMP001', 'John Doe', 'john.doe@company.com'],
        ['EMP002', 'Jane Smith', 'jane.smith@company.com']
      ];
      XLSX.utils.sheet_to_json.mockReturnValue(mockSheetData);

      const employees = await excelReader.getEmployeeDirectory();

      expect(employees).toHaveLength(2);
      expect(employees[0]).toEqual({
        id: 'EMP001',
        name: 'John Doe',
        email: 'john.doe@company.com'
      });
    });

    test('should skip rows with missing required data', async () => {
      const mockWorkbook = {
        SheetNames: ['Sheet2', 'Wage Sheet'],
        Sheets: {
          'Sheet2': {}
        }
      };
      XLSX.readFile.mockReturnValue(mockWorkbook);
      
      // Mock sheet data with some incomplete rows
      const mockSheetData = [
        ['Employee ID', 'Employee Name', 'Email Address'],
        ['EMP001', 'John Doe', 'john.doe@company.com'],
        ['EMP002', '', 'jane.smith@company.com'], // Missing name
        ['', 'Bob Johnson', 'bob.johnson@company.com'], // Missing ID
        ['EMP004', 'Alice Brown', ''], // Missing email
        ['EMP005', 'Charlie Wilson', 'charlie.wilson@company.com']
      ];
      XLSX.utils.sheet_to_json.mockReturnValue(mockSheetData);

      const employees = await excelReader.getEmployeeDirectory();

      expect(employees).toHaveLength(2); // Only complete records
      expect(employees[0]).toEqual({
        id: 'EMP001',
        name: 'John Doe',
        email: 'john.doe@company.com'
      });
      expect(employees[1]).toEqual({
        id: 'EMP005',
        name: 'Charlie Wilson',
        email: 'charlie.wilson@company.com'
      });
    });

    test('should return empty array for empty sheet', async () => {
      const mockWorkbook = {
        SheetNames: ['Sheet2', 'Wage Sheet'],
        Sheets: {
          'Sheet2': {}
        }
      };
      XLSX.readFile.mockReturnValue(mockWorkbook);
      
      XLSX.utils.sheet_to_json.mockReturnValue([]);

      const employees = await excelReader.getEmployeeDirectory();

      expect(employees).toEqual([]);
    });

    test('should throw error when Sheet2 is missing', async () => {
      const mockWorkbook = {
        SheetNames: ['Wage Sheet'], // Missing Sheet2
        Sheets: {
          'Wage Sheet': {}
        }
      };
      XLSX.readFile.mockReturnValue(mockWorkbook);

      await expect(excelReader.getEmployeeDirectory()).rejects.toThrow('Required sheet not found');
    });

    test('should trim whitespace from employee data', async () => {
      const mockWorkbook = {
        SheetNames: ['Sheet2', 'Wage Sheet'],
        Sheets: {
          'Sheet2': {}
        }
      };
      XLSX.readFile.mockReturnValue(mockWorkbook);
      
      // Mock sheet data with whitespace
      const mockSheetData = [
        ['Employee ID', 'Employee Name', 'Email Address'],
        ['  EMP001  ', '  John Doe  ', '  john.doe@company.com  ']
      ];
      XLSX.utils.sheet_to_json.mockReturnValue(mockSheetData);

      const employees = await excelReader.getEmployeeDirectory();

      expect(employees).toHaveLength(1);
      expect(employees[0]).toEqual({
        id: 'EMP001',
        name: 'John Doe',
        email: 'john.doe@company.com'
      });
    });
  });

  describe('getPayslipData', () => {
    beforeEach(() => {
      fs.existsSync.mockReturnValue(true);
      fs.accessSync.mockReturnValue(undefined);
    });

    test('should retrieve complete payslip data for valid employee ID', async () => {
      const mockWorkbook = {
        SheetNames: ['Sheet2', 'Wage Sheet'],
        Sheets: {
          'Wage Sheet': {}
        }
      };
      XLSX.readFile.mockReturnValue(mockWorkbook);
      
      // Mock wage sheet data with header and employee data
      const mockWageSheetData = [
        ['FORM XVII REGISTER OF WAGES'],
        ['Pay sheet for the Month of February - 2026'],
        [], // empty rows
        [],
        [],
        ['', '', '', '', '', '', '', '', 'Earnings', '', '', '', '', '', '', '', '', '', 'Deductions'],
        ['S.NO', 'Emp Code', 'Emp Name', 'UAN Number', 'ESIC Number', 'Month Days', 'LOP', 'PD', 'Basic', 'DA', 'LWW', 'NAFH', 'BONUS', 'OT HRS', 'OT Rate', 'WA', 'OT AMOUNT', 'GROSS', 'EPF', 'ESI', 'Canteen', 'PT', 'Total Deduction', 'Net pay', 'Remarks'],
        [1, 'HHT019', 'GANJI SRINU', 101404456578, 6209025364, 28, 0, 28, 5200, 9440, 610, 407, 1220, 0, 136, 1800, 0, 18677, 1756.8, 126.5775, 410, 150, 2443.3775, 16233.6225],
        [2, 'HHT022', 'KATRAGADDA PARDHASARADHI', 101142575730, 6209259009, 28, 0, 28, 5200, 9440, 610, 407, 1220, 12, 136, 1800, 1632, 20309, 1756.8, 138.8175, 128, 200, 2223.6175, 18085.3825]
      ];
      XLSX.utils.sheet_to_json.mockReturnValue(mockWageSheetData);

      const payslipData = await excelReader.getPayslipData('HHT019');

      expect(payslipData).toEqual({
        employeeId: 'HHT019',
        employeeName: 'GANJI SRINU',
        location: 'Bhimadole Village',
        designation: 'Contract Employee',
        earnings: {
          basic: 5200,
          allowances: 10457, // DA + LWW + NAFH = 9440 + 610 + 407
          overtime: 0,
          total: 16877 // basic + allowances + overtime + bonus
        },
        deductions: {
          tax: 150, // PT
          insurance: 126.5775, // ESI
          providentFund: 1756.8, // EPF
          total: 2443.3775 // EPF + ESI + Canteen + PT
        },
        grossSalary: 18677,
        totalDeductions: 2443.3775,
        netPay: 16233.6225
      });
    });

    test('should retrieve payslip data for different employee', async () => {
      const mockWorkbook = {
        SheetNames: ['Sheet2', 'Wage Sheet'],
        Sheets: {
          'Wage Sheet': {}
        }
      };
      XLSX.readFile.mockReturnValue(mockWorkbook);
      
      const mockWageSheetData = [
        ['FORM XVII REGISTER OF WAGES'],
        ['Pay sheet for the Month of February - 2026'],
        [], [], [],
        ['', '', '', '', '', '', '', '', 'Earnings', '', '', '', '', '', '', '', '', '', 'Deductions'],
        ['S.NO', 'Emp Code', 'Emp Name', 'UAN Number', 'ESIC Number', 'Month Days', 'LOP', 'PD', 'Basic', 'DA', 'LWW', 'NAFH', 'BONUS', 'OT HRS', 'OT Rate', 'WA', 'OT AMOUNT', 'GROSS', 'EPF', 'ESI', 'Canteen', 'PT', 'Total Deduction', 'Net pay', 'Remarks'],
        [1, 'HHT019', 'GANJI SRINU', 101404456578, 6209025364, 28, 0, 28, 5200, 9440, 610, 407, 1220, 0, 136, 1800, 0, 18677, 1756.8, 126.5775, 410, 150, 2443.3775, 16233.6225],
        [2, 'HHT022', 'KATRAGADDA PARDHASARADHI', 101142575730, 6209259009, 28, 0, 28, 5200, 9440, 610, 407, 1220, 12, 136, 1800, 1632, 20309, 1756.8, 138.8175, 128, 200, 2223.6175, 18085.3825]
      ];
      XLSX.utils.sheet_to_json.mockReturnValue(mockWageSheetData);

      const payslipData = await excelReader.getPayslipData('HHT022');

      expect(payslipData.employeeId).toBe('HHT022');
      expect(payslipData.employeeName).toBe('KATRAGADDA PARDHASARADHI');
      expect(payslipData.earnings.overtime).toBe(1632);
      expect(payslipData.grossSalary).toBe(20309);
      expect(payslipData.netPay).toBe(18085.3825);
    });

    test('should throw error when employee ID is not found', async () => {
      const mockWorkbook = {
        SheetNames: ['Sheet2', 'Wage Sheet'],
        Sheets: {
          'Wage Sheet': {}
        }
      };
      XLSX.readFile.mockReturnValue(mockWorkbook);
      
      const mockWageSheetData = [
        ['FORM XVII REGISTER OF WAGES'],
        ['Pay sheet for the Month of February - 2026'],
        [], [], [],
        ['', '', '', '', '', '', '', '', 'Earnings', '', '', '', '', '', '', '', '', '', 'Deductions'],
        ['S.NO', 'Emp Code', 'Emp Name', 'UAN Number', 'ESIC Number', 'Month Days', 'LOP', 'PD', 'Basic', 'DA', 'LWW', 'NAFH', 'BONUS', 'OT HRS', 'OT Rate', 'WA', 'OT AMOUNT', 'GROSS', 'EPF', 'ESI', 'Canteen', 'PT', 'Total Deduction', 'Net pay', 'Remarks'],
        [1, 'HHT019', 'GANJI SRINU', 101404456578, 6209025364, 28, 0, 28, 5200, 9440, 610, 407, 1220, 0, 136, 1800, 0, 18677, 1756.8, 126.5775, 410, 150, 2443.3775, 16233.6225]
      ];
      XLSX.utils.sheet_to_json.mockReturnValue(mockWageSheetData);

      await expect(excelReader.getPayslipData('NONEXISTENT')).rejects.toThrow('Employee payslip data not found');
    });

    test('should throw error when Wage Sheet is missing', async () => {
      const mockWorkbook = {
        SheetNames: ['Sheet2'], // Missing Wage Sheet
        Sheets: {
          'Sheet2': {}
        }
      };
      XLSX.readFile.mockReturnValue(mockWorkbook);

      await expect(excelReader.getPayslipData('HHT019')).rejects.toThrow('Required sheet not found');
    });

    test('should throw error when wage sheet is empty', async () => {
      const mockWorkbook = {
        SheetNames: ['Sheet2', 'Wage Sheet'],
        Sheets: {
          'Wage Sheet': {}
        }
      };
      XLSX.readFile.mockReturnValue(mockWorkbook);
      
      XLSX.utils.sheet_to_json.mockReturnValue([]);

      await expect(excelReader.getPayslipData('HHT019')).rejects.toThrow('Employee payslip data not found');
    });

    test('should throw error when header row is not found', async () => {
      const mockWorkbook = {
        SheetNames: ['Sheet2', 'Wage Sheet'],
        Sheets: {
          'Wage Sheet': {}
        }
      };
      XLSX.readFile.mockReturnValue(mockWorkbook);
      
      // Mock data without proper headers
      const mockWageSheetData = [
        ['Some random data'],
        ['More random data'],
        ['No headers here']
      ];
      XLSX.utils.sheet_to_json.mockReturnValue(mockWageSheetData);

      await expect(excelReader.getPayslipData('HHT019')).rejects.toThrow('Employee payslip data not found');
    });

    test('should handle missing financial data gracefully', async () => {
      const mockWorkbook = {
        SheetNames: ['Sheet2', 'Wage Sheet'],
        Sheets: {
          'Wage Sheet': {}
        }
      };
      XLSX.readFile.mockReturnValue(mockWorkbook);
      
      const mockWageSheetData = [
        ['FORM XVII REGISTER OF WAGES'],
        ['Pay sheet for the Month of February - 2026'],
        [], [], [],
        ['', '', '', '', '', '', '', '', 'Earnings', '', '', '', '', '', '', '', '', '', 'Deductions'],
        ['S.NO', 'Emp Code', 'Emp Name', 'UAN Number', 'ESIC Number', 'Month Days', 'LOP', 'PD', 'Basic', 'DA', 'LWW', 'NAFH', 'BONUS', 'OT HRS', 'OT Rate', 'WA', 'OT AMOUNT', 'GROSS', 'EPF', 'ESI', 'Canteen', 'PT', 'Total Deduction', 'Net pay', 'Remarks'],
        [1, 'HHT019', 'GANJI SRINU', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', ''] // Empty financial data
      ];
      XLSX.utils.sheet_to_json.mockReturnValue(mockWageSheetData);

      const payslipData = await excelReader.getPayslipData('HHT019');

      expect(payslipData.employeeId).toBe('HHT019');
      expect(payslipData.employeeName).toBe('GANJI SRINU');
      expect(payslipData.earnings.basic).toBe(0);
      expect(payslipData.earnings.allowances).toBe(0);
      expect(payslipData.earnings.overtime).toBe(0);
      expect(payslipData.earnings.total).toBe(0);
      expect(payslipData.deductions.tax).toBe(0);
      expect(payslipData.deductions.insurance).toBe(0);
      expect(payslipData.deductions.providentFund).toBe(0);
      expect(payslipData.deductions.total).toBe(0);
      expect(payslipData.grossSalary).toBe(0);
      expect(payslipData.totalDeductions).toBe(0);
      expect(payslipData.netPay).toBe(0);
    });

    test('should trim whitespace from employee name', async () => {
      const mockWorkbook = {
        SheetNames: ['Sheet2', 'Wage Sheet'],
        Sheets: {
          'Wage Sheet': {}
        }
      };
      XLSX.readFile.mockReturnValue(mockWorkbook);
      
      const mockWageSheetData = [
        ['FORM XVII REGISTER OF WAGES'],
        ['Pay sheet for the Month of February - 2026'],
        [], [], [],
        ['', '', '', '', '', '', '', '', 'Earnings', '', '', '', '', '', '', '', '', '', 'Deductions'],
        ['S.NO', 'Emp Code', 'Emp Name', 'UAN Number', 'ESIC Number', 'Month Days', 'LOP', 'PD', 'Basic', 'DA', 'LWW', 'NAFH', 'BONUS', 'OT HRS', 'OT Rate', 'WA', 'OT AMOUNT', 'GROSS', 'EPF', 'ESI', 'Canteen', 'PT', 'Total Deduction', 'Net pay', 'Remarks'],
        [1, 'HHT019', '  GANJI SRINU  ', 101404456578, 6209025364, 28, 0, 28, 5200, 9440, 610, 407, 1220, 0, 136, 1800, 0, 18677, 1756.8, 126.5775, 410, 150, 2443.3775, 16233.6225]
      ];
      XLSX.utils.sheet_to_json.mockReturnValue(mockWageSheetData);

      const payslipData = await excelReader.getPayslipData('HHT019');

      expect(payslipData.employeeName).toBe('GANJI SRINU');
    });
  });
});