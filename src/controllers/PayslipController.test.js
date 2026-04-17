const PayslipController = require('./PayslipController');
const ExcelReaderService = require('../services/ExcelReaderService');
const ValidationService = require('../services/ValidationService');
const EmailService = require('../services/EmailService');

// Mock the services
jest.mock('../services/ExcelReaderService');
jest.mock('../services/ValidationService');
jest.mock('../services/EmailService');

describe('PayslipController', () => {
  let controller;
  let mockExcelReader;
  let mockValidator;
  let mockEmailService;
  let mockConfig;

  beforeEach(() => {
    // Reset all mocks
    jest.clearAllMocks();

    // Create mock instances
    mockExcelReader = {
      validateFile: jest.fn().mockResolvedValue(true)
    };
    mockValidator = {};
    mockEmailService = {
      configureTransport: jest.fn().mockResolvedValue(true)
    };

    // Mock config
    mockConfig = {
      excel: {
        filePath: './test.xlsx'
      },
      email: {
        smtp: {
          host: 'smtp.test.com',
          port: 587,
          auth: { user: 'test@test.com', pass: 'password' }
        }
      }
    };

    // Mock constructors
    ExcelReaderService.mockImplementation(() => mockExcelReader);
    ValidationService.mockImplementation(() => mockValidator);
    EmailService.mockImplementation(() => mockEmailService);
  });

  describe('Constructor', () => {
    test('should create controller with dependency injection', () => {
      const customExcelReader = { validateFile: jest.fn() };
      const customValidator = {};
      const customEmailService = { configureTransport: jest.fn() };

      controller = new PayslipController(
        customExcelReader,
        customValidator,
        customEmailService,
        mockConfig
      );

      expect(controller.excelReaderService).toBe(customExcelReader);
      expect(controller.validationService).toBe(customValidator);
      expect(controller.emailService).toBe(customEmailService);
      expect(controller.config).toBe(mockConfig);
      expect(controller.isInitialized).toBe(false);
    });

    test('should create controller with default services (null injection)', () => {
      controller = new PayslipController(null, null, null, mockConfig);

      expect(controller.excelReaderService).toBeNull();
      expect(controller.validationService).toBeNull();
      expect(controller.emailService).toBeNull();
      expect(controller.config).toBe(mockConfig);
      expect(controller.isInitialized).toBe(false);
    });

    test('should use default config when none provided', () => {
      controller = new PayslipController();

      expect(controller.config).toBeDefined();
      expect(controller.config.excel).toBeDefined();
      expect(controller.config.email).toBeDefined();
    });
  });

  describe('initialize', () => {
    beforeEach(() => {
      controller = new PayslipController(null, null, null, mockConfig);
    });

    test('should successfully initialize all services', async () => {
      await controller.initialize();

      expect(ExcelReaderService).toHaveBeenCalledWith('./test.xlsx');
      expect(ValidationService).toHaveBeenCalledWith(mockExcelReader);
      expect(EmailService).toHaveBeenCalledWith(mockConfig.email.smtp);
      expect(mockExcelReader.validateFile).toHaveBeenCalled();
      expect(mockEmailService.configureTransport).toHaveBeenCalled();
      expect(controller.isInitialized).toBe(true);
    });

    test('should not recreate services if already injected', async () => {
      const customExcelReader = { validateFile: jest.fn().mockResolvedValue(true) };
      const customValidator = {};
      const customEmailService = { configureTransport: jest.fn().mockResolvedValue(true) };

      controller = new PayslipController(
        customExcelReader,
        customValidator,
        customEmailService,
        mockConfig
      );

      await controller.initialize();

      expect(ExcelReaderService).not.toHaveBeenCalled();
      expect(ValidationService).not.toHaveBeenCalled();
      expect(EmailService).not.toHaveBeenCalled();
      expect(customExcelReader.validateFile).toHaveBeenCalled();
      expect(customEmailService.configureTransport).toHaveBeenCalled();
      expect(controller.isInitialized).toBe(true);
    });

    test('should throw error when Excel file validation fails', async () => {
      mockExcelReader.validateFile.mockRejectedValue(new Error('Excel file not found'));

      await expect(controller.initialize()).rejects.toThrow('Service initialization failed: Excel file not found');
      expect(controller.isInitialized).toBe(false);
    });

    test('should throw error when email service configuration fails', async () => {
      mockEmailService.configureTransport.mockRejectedValue(new Error('SMTP connection failed'));

      await expect(controller.initialize()).rejects.toThrow('Service initialization failed: SMTP connection failed');
      expect(controller.isInitialized).toBe(false);
    });
  });

  describe('Utility methods', () => {
    beforeEach(() => {
      controller = new PayslipController(mockExcelReader, mockValidator, mockEmailService, mockConfig);
    });

    test('getInitializationStatus should return correct status', () => {
      expect(controller.getInitializationStatus()).toBe(false);
      
      controller.isInitialized = true;
      expect(controller.getInitializationStatus()).toBe(true);
    });

    test('getServices should return all service instances', () => {
      const services = controller.getServices();

      expect(services.excelReaderService).toBe(mockExcelReader);
      expect(services.validationService).toBe(mockValidator);
      expect(services.emailService).toBe(mockEmailService);
    });

    test('getConfig should return configuration object', () => {
      expect(controller.getConfig()).toBe(mockConfig);
    });

    test('isReady should return true when initialized and all services present', () => {
      expect(controller.isReady()).toBe(false);

      controller.isInitialized = true;
      expect(controller.isReady()).toBe(true);
    });

    test('isReady should return false when not initialized', () => {
      controller.isInitialized = false;
      expect(controller.isReady()).toBe(false);
    });

    test('isReady should return false when services are missing', () => {
      // Create a controller with null services
      const incompleteController = new PayslipController(null, null, null, mockConfig);
      incompleteController.isInitialized = true;
      expect(incompleteController.isReady()).toBe(false);
    });
  });

  describe('Integration scenarios', () => {
    test('should handle complete initialization workflow', async () => {
      controller = new PayslipController(null, null, null, mockConfig);

      expect(controller.isReady()).toBe(false);

      await controller.initialize();

      expect(controller.isReady()).toBe(true);
      expect(controller.getInitializationStatus()).toBe(true);

      const services = controller.getServices();
      expect(services.excelReaderService).toBeDefined();
      expect(services.validationService).toBeDefined();
      expect(services.emailService).toBeDefined();
    });
  });

  describe('processPayslip', () => {
    beforeEach(() => {
      controller = new PayslipController(mockExcelReader, mockValidator, mockEmailService, mockConfig);
      controller.isInitialized = true;
      
      // Set up default mock implementations
      mockExcelReader.getPayslipData = jest.fn();
      mockValidator.validateEmployee = jest.fn();
      mockEmailService.sendPayslipEmail = jest.fn();
    });

    test('should process payslip successfully for valid employee', async () => {
      const payslipData = {
        employeeId: 'EMP001',
        employeeName: 'John Doe',
        location: 'Office',
        designation: 'Developer',
        earnings: { basic: 20000, allowances: 5000, overtime: 1000, total: 26000 },
        deductions: { tax: 1000, insurance: 500, providentFund: 2000, total: 3500 },
        grossSalary: 26000,
        totalDeductions: 3500,
        netPay: 22500
      };

      mockValidator.validateEmployee.mockResolvedValue({
        isValid: true,
        employeeId: 'EMP001'
      });

      mockExcelReader.getPayslipData.mockResolvedValue(payslipData);
      mockEmailService.sendPayslipEmail.mockResolvedValue(true);

      const result = await controller.processPayslip('John Doe', 'john@example.com');

      expect(result.success).toBe(true);
      expect(result.message).toBe('Email sent successfully');
      expect(mockValidator.validateEmployee).toHaveBeenCalledWith('John Doe', 'john@example.com');
      expect(mockExcelReader.getPayslipData).toHaveBeenCalledWith('EMP001');
      expect(mockEmailService.sendPayslipEmail).toHaveBeenCalledWith('john@example.com', payslipData);
    });

    test('should return error for invalid employee credentials', async () => {
      mockValidator.validateEmployee.mockResolvedValue({
        isValid: false,
        error: 'Invalid Name or Email ID'
      });

      mockExcelReader.getPayslipData.mockResolvedValue(null);
      mockEmailService.sendPayslipEmail.mockResolvedValue(null);

      const result = await controller.processPayslip('Invalid Name', 'invalid@example.com');

      expect(result.success).toBe(false);
      expect(result.error).toBe('Invalid Name or Email ID');
      expect(result.code).toBe('INVALID_CREDENTIALS');
      expect(mockExcelReader.getPayslipData).not.toHaveBeenCalled();
      expect(mockEmailService.sendPayslipEmail).not.toHaveBeenCalled();
    });

    test('should throw error when controller not initialized', async () => {
      controller.isInitialized = false;

      const result = await controller.processPayslip('John Doe', 'john@example.com');

      expect(result.success).toBe(false);
    });

    test('should handle payslip data retrieval failure', async () => {
      mockValidator.validateEmployee.mockResolvedValue({
        isValid: true,
        employeeId: 'EMP001'
      });

      mockExcelReader.getPayslipData.mockResolvedValue(null);
      mockEmailService.sendPayslipEmail.mockResolvedValue(null);

      const result = await controller.processPayslip('John Doe', 'john@example.com');

      expect(result.success).toBe(false);
      expect(result.code).toBe('PAYSLIP_DATA_NOT_FOUND');
      expect(mockEmailService.sendPayslipEmail).not.toHaveBeenCalled();
    });

    test('should handle email sending errors gracefully', async () => {
      const payslipData = {
        employeeId: 'EMP001',
        employeeName: 'John Doe',
        location: 'Office',
        designation: 'Developer',
        earnings: { basic: 20000, allowances: 5000, overtime: 1000, total: 26000 },
        deductions: { tax: 1000, insurance: 500, providentFund: 2000, total: 3500 },
        grossSalary: 26000,
        totalDeductions: 3500,
        netPay: 22500
      };

      mockValidator.validateEmployee.mockResolvedValue({
        isValid: true,
        employeeId: 'EMP001'
      });

      mockExcelReader.getPayslipData.mockResolvedValue(payslipData);
      mockEmailService.sendPayslipEmail.mockRejectedValue(new Error('SMTP Error'));

      const result = await controller.processPayslip('John Doe', 'john@example.com');

      expect(result.success).toBe(false);
      expect(result.error).toContain('SMTP Error');
    });
  });
});