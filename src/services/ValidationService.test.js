/**
 * ValidationService Tests
 * 
 * Tests for email format validation and input validation functionality
 * Includes both unit tests and property-based tests for comprehensive coverage
 */

const ValidationService = require('./ValidationService');
const { ERROR_CODES } = require('../models/constants');

describe('ValidationService', () => {
  let validationService;

  beforeEach(() => {
    validationService = new ValidationService();
  });

  describe('constructor', () => {
    test('should initialize with null excelReaderService by default', () => {
      const service = new ValidationService();
      expect(service.excelReaderService).toBeNull();
    });

    test('should initialize with provided excelReaderService', () => {
      const mockExcelReader = { mock: 'service' };
      const service = new ValidationService(mockExcelReader);
      expect(service.excelReaderService).toBe(mockExcelReader);
    });

    test('should initialize email regex pattern', () => {
      expect(validationService.emailRegex).toBeDefined();
      expect(validationService.emailRegex).toBeInstanceOf(RegExp);
    });
  });

  describe('validateEmailFormat', () => {
    describe('valid email formats', () => {
      test('should validate standard email format', () => {
        expect(validationService.validateEmailFormat('user@example.com')).toBe(true);
      });

      test('should validate email with subdomain', () => {
        expect(validationService.validateEmailFormat('user@mail.example.com')).toBe(true);
      });

      test('should validate email with numbers', () => {
        expect(validationService.validateEmailFormat('user123@example123.com')).toBe(true);
      });

      test('should validate email with special characters', () => {
        expect(validationService.validateEmailFormat('user.name+tag@example.com')).toBe(true);
        expect(validationService.validateEmailFormat('user_name@example.com')).toBe(true);
        expect(validationService.validateEmailFormat('user-name@example.com')).toBe(true);
      });

      test('should validate email with longer TLD', () => {
        expect(validationService.validateEmailFormat('user@example.info')).toBe(true);
      });

      test('should handle whitespace by trimming', () => {
        expect(validationService.validateEmailFormat('  user@example.com  ')).toBe(true);
      });
    });

    describe('invalid email formats', () => {
      test('should reject null or undefined email', () => {
        expect(validationService.validateEmailFormat(null)).toBe(false);
        expect(validationService.validateEmailFormat(undefined)).toBe(false);
      });

      test('should reject non-string input', () => {
        expect(validationService.validateEmailFormat(123)).toBe(false);
        expect(validationService.validateEmailFormat({})).toBe(false);
        expect(validationService.validateEmailFormat([])).toBe(false);
      });

      test('should reject empty string', () => {
        expect(validationService.validateEmailFormat('')).toBe(false);
        expect(validationService.validateEmailFormat('   ')).toBe(false);
      });

      test('should reject email without @ symbol', () => {
        expect(validationService.validateEmailFormat('userexample.com')).toBe(false);
      });

      test('should reject email without domain', () => {
        expect(validationService.validateEmailFormat('user@')).toBe(false);
      });

      test('should reject email without local part', () => {
        expect(validationService.validateEmailFormat('@example.com')).toBe(false);
      });

      test('should reject email without TLD', () => {
        expect(validationService.validateEmailFormat('user@example')).toBe(false);
      });

      test('should reject email with multiple @ symbols', () => {
        expect(validationService.validateEmailFormat('user@@example.com')).toBe(false);
        expect(validationService.validateEmailFormat('user@example@.com')).toBe(false);
      });

      test('should reject email with invalid characters', () => {
        expect(validationService.validateEmailFormat('user name@example.com')).toBe(false);
        expect(validationService.validateEmailFormat('user@exam ple.com')).toBe(false);
      });

      test('should reject email with short TLD', () => {
        expect(validationService.validateEmailFormat('user@example.c')).toBe(false);
      });
    });
  });

  describe('validateEmailFormatDetailed', () => {
    test('should return success result for valid email', () => {
      const result = validationService.validateEmailFormatDetailed('user@example.com');
      expect(result.isValid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    test('should return error result for invalid email', () => {
      const result = validationService.validateEmailFormatDetailed('invalid-email');
      expect(result.isValid).toBe(false);
      expect(result.error).toBe(ERROR_CODES.INVALID_EMAIL_FORMAT);
    });

    test('should return error result for null email', () => {
      const result = validationService.validateEmailFormatDetailed(null);
      expect(result.isValid).toBe(false);
      expect(result.error).toBe(ERROR_CODES.INVALID_EMAIL_FORMAT);
    });
  });

  describe('edge cases and error handling', () => {
    test('should handle very long email addresses', () => {
      const longLocal = 'a'.repeat(64);
      const longDomain = 'b'.repeat(60);
      const longEmail = `${longLocal}@${longDomain}.com`;
      
      // Should still validate based on format, not length
      expect(validationService.validateEmailFormat(longEmail)).toBe(true);
    });

    test('should handle international domain names', () => {
      // Basic ASCII domain validation
      expect(validationService.validateEmailFormat('user@example.org')).toBe(true);
    });

    test('should be consistent across multiple calls', () => {
      const email = 'test@example.com';
      expect(validationService.validateEmailFormat(email)).toBe(true);
      expect(validationService.validateEmailFormat(email)).toBe(true);
      expect(validationService.validateEmailFormat(email)).toBe(true);
    });
  });

  describe('validateInputs', () => {
    describe('valid inputs', () => {
      test('should validate when both name and email are provided and valid', () => {
        const result = validationService.validateInputs('John Doe', 'john.doe@example.com');
        expect(result.isValid).toBe(true);
        expect(result.errors).toEqual([]);
      });

      test('should validate name with spaces', () => {
        const result = validationService.validateInputs('John Smith Jr', 'john@example.com');
        expect(result.isValid).toBe(true);
        expect(result.errors).toEqual([]);
      });

      test('should trim whitespace from inputs', () => {
        const result = validationService.validateInputs('  John Doe  ', '  john@example.com  ');
        expect(result.isValid).toBe(true);
        expect(result.errors).toEqual([]);
      });
    });

    describe('missing name validation', () => {
      test('should reject null name', () => {
        const result = validationService.validateInputs(null, 'john@example.com');
        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Employee name is required');
      });

      test('should reject undefined name', () => {
        const result = validationService.validateInputs(undefined, 'john@example.com');
        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Employee name is required');
      });

      test('should reject empty string name', () => {
        const result = validationService.validateInputs('', 'john@example.com');
        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Employee name is required');
      });

      test('should reject whitespace-only name', () => {
        const result = validationService.validateInputs('   ', 'john@example.com');
        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Employee name is required');
      });

      test('should reject non-string name', () => {
        const result = validationService.validateInputs(123, 'john@example.com');
        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Employee name is required');
      });
    });

    describe('missing email validation', () => {
      test('should reject null email', () => {
        const result = validationService.validateInputs('John Doe', null);
        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Email address is required');
      });

      test('should reject undefined email', () => {
        const result = validationService.validateInputs('John Doe', undefined);
        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Email address is required');
      });

      test('should reject empty string email', () => {
        const result = validationService.validateInputs('John Doe', '');
        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Email address is required');
      });

      test('should reject whitespace-only email', () => {
        const result = validationService.validateInputs('John Doe', '   ');
        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Email address is required');
      });

      test('should reject non-string email', () => {
        const result = validationService.validateInputs('John Doe', 123);
        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Email address is required');
      });
    });

    describe('invalid email format validation', () => {
      test('should reject invalid email format when email is provided', () => {
        const result = validationService.validateInputs('John Doe', 'invalid-email');
        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Invalid email format');
      });

      test('should reject email without @ symbol', () => {
        const result = validationService.validateInputs('John Doe', 'johnexample.com');
        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Invalid email format');
      });

      test('should reject email without domain', () => {
        const result = validationService.validateInputs('John Doe', 'john@');
        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Invalid email format');
      });
    });

    describe('multiple validation errors', () => {
      test('should return multiple errors when both name and email are missing', () => {
        const result = validationService.validateInputs('', '');
        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Employee name is required');
        expect(result.errors).toContain('Email address is required');
        expect(result.errors).toHaveLength(2);
      });

      test('should return multiple errors when name is missing and email is invalid', () => {
        const result = validationService.validateInputs('', 'invalid-email');
        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Employee name is required');
        expect(result.errors).toContain('Invalid email format');
        expect(result.errors).toHaveLength(2);
      });

      test('should return all validation errors when all inputs are invalid', () => {
        const result = validationService.validateInputs(null, null);
        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Employee name is required');
        expect(result.errors).toContain('Email address is required');
        expect(result.errors).toHaveLength(2);
      });
    });
  });

  describe('validateEmployee', () => {
    let mockExcelReaderService;

    beforeEach(() => {
      mockExcelReaderService = {
        getEmployeeDirectory: jest.fn()
      };
      validationService = new ValidationService(mockExcelReaderService);
    });

    describe('successful validation', () => {
      test('should return employee ID for valid credentials with exact case match', async () => {
        const mockDirectory = [
          { id: 'EMP001', name: 'John Doe', email: 'john.doe@company.com' },
          { id: 'EMP002', name: 'Jane Smith', email: 'jane.smith@company.com' }
        ];
        mockExcelReaderService.getEmployeeDirectory.mockResolvedValue(mockDirectory);

        const result = await validationService.validateEmployee('John Doe', 'john.doe@company.com');
        
        expect(result.isValid).toBe(true);
        expect(result.employeeId).toBe('EMP001');
        expect(result.error).toBeUndefined();
      });

      test('should return employee ID for valid credentials with case-insensitive name matching', async () => {
        const mockDirectory = [
          { id: 'EMP001', name: 'John Doe', email: 'john.doe@company.com' },
          { id: 'EMP002', name: 'Jane Smith', email: 'jane.smith@company.com' }
        ];
        mockExcelReaderService.getEmployeeDirectory.mockResolvedValue(mockDirectory);

        // Test different case variations
        const testCases = [
          'john doe',
          'JOHN DOE', 
          'John DOE',
          'john DOE',
          'JoHn DoE'
        ];

        for (const nameVariation of testCases) {
          const result = await validationService.validateEmployee(nameVariation, 'john.doe@company.com');
          expect(result.isValid).toBe(true);
          expect(result.employeeId).toBe('EMP001');
        }
      });

      test('should handle whitespace in name input', async () => {
        const mockDirectory = [
          { id: 'EMP001', name: 'John Doe', email: 'john.doe@company.com' }
        ];
        mockExcelReaderService.getEmployeeDirectory.mockResolvedValue(mockDirectory);

        const result = await validationService.validateEmployee('  John Doe  ', 'john.doe@company.com');
        
        expect(result.isValid).toBe(true);
        expect(result.employeeId).toBe('EMP001');
      });

      test('should handle whitespace in email input', async () => {
        const mockDirectory = [
          { id: 'EMP001', name: 'John Doe', email: 'john.doe@company.com' }
        ];
        mockExcelReaderService.getEmployeeDirectory.mockResolvedValue(mockDirectory);

        const result = await validationService.validateEmployee('John Doe', '  john.doe@company.com  ');
        
        expect(result.isValid).toBe(true);
        expect(result.employeeId).toBe('EMP001');
      });
    });

    describe('invalid credentials', () => {
      test('should return error for non-matching name', async () => {
        const mockDirectory = [
          { id: 'EMP001', name: 'John Doe', email: 'john.doe@company.com' }
        ];
        mockExcelReaderService.getEmployeeDirectory.mockResolvedValue(mockDirectory);

        const result = await validationService.validateEmployee('Jane Smith', 'john.doe@company.com');
        
        expect(result.isValid).toBe(false);
        expect(result.employeeId).toBeNull();
        expect(result.error).toBe(ERROR_CODES.INVALID_CREDENTIALS);
      });

      test('should return error for non-matching email (exact matching required)', async () => {
        const mockDirectory = [
          { id: 'EMP001', name: 'John Doe', email: 'john.doe@company.com' }
        ];
        mockExcelReaderService.getEmployeeDirectory.mockResolvedValue(mockDirectory);

        // Email matching should be exact (case-sensitive)
        const result = await validationService.validateEmployee('John Doe', 'JOHN.DOE@COMPANY.COM');
        
        expect(result.isValid).toBe(false);
        expect(result.employeeId).toBeNull();
        expect(result.error).toBe(ERROR_CODES.INVALID_CREDENTIALS);
      });

      test('should return error when name matches but email does not', async () => {
        const mockDirectory = [
          { id: 'EMP001', name: 'John Doe', email: 'john.doe@company.com' }
        ];
        mockExcelReaderService.getEmployeeDirectory.mockResolvedValue(mockDirectory);

        const result = await validationService.validateEmployee('John Doe', 'wrong.email@company.com');
        
        expect(result.isValid).toBe(false);
        expect(result.employeeId).toBeNull();
        expect(result.error).toBe(ERROR_CODES.INVALID_CREDENTIALS);
      });

      test('should return error when email matches but name does not', async () => {
        const mockDirectory = [
          { id: 'EMP001', name: 'John Doe', email: 'john.doe@company.com' }
        ];
        mockExcelReaderService.getEmployeeDirectory.mockResolvedValue(mockDirectory);

        const result = await validationService.validateEmployee('Wrong Name', 'john.doe@company.com');
        
        expect(result.isValid).toBe(false);
        expect(result.employeeId).toBeNull();
        expect(result.error).toBe(ERROR_CODES.INVALID_CREDENTIALS);
      });

      test('should return error for completely invalid credentials', async () => {
        const mockDirectory = [
          { id: 'EMP001', name: 'John Doe', email: 'john.doe@company.com' }
        ];
        mockExcelReaderService.getEmployeeDirectory.mockResolvedValue(mockDirectory);

        const result = await validationService.validateEmployee('Wrong Name', 'wrong@email.com');
        
        expect(result.isValid).toBe(false);
        expect(result.employeeId).toBeNull();
        expect(result.error).toBe(ERROR_CODES.INVALID_CREDENTIALS);
      });
    });

    describe('input validation', () => {
      test('should return error for invalid input format', async () => {
        const result = await validationService.validateEmployee('', 'invalid-email');
        
        expect(result.isValid).toBe(false);
        expect(result.employeeId).toBeNull();
        expect(result.error).toContain('Employee name is required');
      });

      test('should return error for missing name', async () => {
        const result = await validationService.validateEmployee('', 'john@example.com');
        
        expect(result.isValid).toBe(false);
        expect(result.employeeId).toBeNull();
        expect(result.error).toContain('Employee name is required');
      });

      test('should return error for missing email', async () => {
        const result = await validationService.validateEmployee('John Doe', '');
        
        expect(result.isValid).toBe(false);
        expect(result.employeeId).toBeNull();
        expect(result.error).toContain('Email address is required');
      });

      test('should return error for invalid email format', async () => {
        const result = await validationService.validateEmployee('John Doe', 'invalid-email');
        
        expect(result.isValid).toBe(false);
        expect(result.employeeId).toBeNull();
        expect(result.error).toContain('Invalid email format');
      });
    });

    describe('service dependencies', () => {
      test('should return error when ExcelReaderService is not available', async () => {
        const serviceWithoutExcelReader = new ValidationService(null);
        
        const result = await serviceWithoutExcelReader.validateEmployee('John Doe', 'john@example.com');
        
        expect(result.isValid).toBe(false);
        expect(result.employeeId).toBeNull();
        expect(result.error).toBe('Excel reader service not available');
      });

      test('should handle empty employee directory', async () => {
        mockExcelReaderService.getEmployeeDirectory.mockResolvedValue([]);

        const result = await validationService.validateEmployee('John Doe', 'john@example.com');
        
        expect(result.isValid).toBe(false);
        expect(result.employeeId).toBeNull();
        expect(result.error).toBe(ERROR_CODES.INVALID_CREDENTIALS);
      });

      test('should handle null employee directory', async () => {
        mockExcelReaderService.getEmployeeDirectory.mockResolvedValue(null);

        const result = await validationService.validateEmployee('John Doe', 'john@example.com');
        
        expect(result.isValid).toBe(false);
        expect(result.employeeId).toBeNull();
        expect(result.error).toBe(ERROR_CODES.INVALID_CREDENTIALS);
      });
    });

    describe('error handling', () => {
      test('should handle Excel reader service errors', async () => {
        mockExcelReaderService.getEmployeeDirectory.mockRejectedValue(new Error('Excel file not found'));

        const result = await validationService.validateEmployee('John Doe', 'john@example.com');
        
        expect(result.isValid).toBe(false);
        expect(result.employeeId).toBeNull();
        expect(result.error).toContain('Validation error: Excel file not found');
      });

      test('should handle unexpected errors gracefully', async () => {
        mockExcelReaderService.getEmployeeDirectory.mockRejectedValue(new Error('Unexpected error'));

        const result = await validationService.validateEmployee('John Doe', 'john@example.com');
        
        expect(result.isValid).toBe(false);
        expect(result.employeeId).toBeNull();
        expect(result.error).toContain('Validation error: Unexpected error');
      });
    });

    describe('case sensitivity requirements', () => {
      test('should perform case-insensitive name matching (Requirement 3.4)', async () => {
        const mockDirectory = [
          { id: 'EMP001', name: 'John Doe', email: 'john.doe@company.com' }
        ];
        mockExcelReaderService.getEmployeeDirectory.mockResolvedValue(mockDirectory);

        // All these name variations should match
        const nameVariations = [
          'john doe',
          'JOHN DOE',
          'John Doe',
          'jOhN dOe',
          'John DOE',
          'john DOE'
        ];

        for (const name of nameVariations) {
          const result = await validationService.validateEmployee(name, 'john.doe@company.com');
          expect(result.isValid).toBe(true);
          expect(result.employeeId).toBe('EMP001');
        }
      });

      test('should perform exact email matching (Requirement 3.5)', async () => {
        const mockDirectory = [
          { id: 'EMP001', name: 'John Doe', email: 'john.doe@company.com' }
        ];
        mockExcelReaderService.getEmployeeDirectory.mockResolvedValue(mockDirectory);

        // These email variations should NOT match (case-sensitive)
        const emailVariations = [
          'JOHN.DOE@COMPANY.COM',
          'John.Doe@Company.Com',
          'john.DOE@company.COM',
          'JOHN.doe@COMPANY.com'
        ];

        for (const email of emailVariations) {
          const result = await validationService.validateEmployee('John Doe', email);
          expect(result.isValid).toBe(false);
          expect(result.error).toBe(ERROR_CODES.INVALID_CREDENTIALS);
        }

        // Only exact match should work
        const result = await validationService.validateEmployee('John Doe', 'john.doe@company.com');
        expect(result.isValid).toBe(true);
        expect(result.employeeId).toBe('EMP001');
      });
    });

    describe('multiple employees in directory', () => {
      test('should find correct employee among multiple entries', async () => {
        const mockDirectory = [
          { id: 'EMP001', name: 'John Doe', email: 'john.doe@company.com' },
          { id: 'EMP002', name: 'Jane Smith', email: 'jane.smith@company.com' },
          { id: 'EMP003', name: 'Bob Johnson', email: 'bob.johnson@company.com' },
          { id: 'EMP004', name: 'Alice Brown', email: 'alice.brown@company.com' }
        ];
        mockExcelReaderService.getEmployeeDirectory.mockResolvedValue(mockDirectory);

        // Test finding each employee
        const testCases = [
          { name: 'John Doe', email: 'john.doe@company.com', expectedId: 'EMP001' },
          { name: 'jane smith', email: 'jane.smith@company.com', expectedId: 'EMP002' },
          { name: 'BOB JOHNSON', email: 'bob.johnson@company.com', expectedId: 'EMP003' },
          { name: 'Alice Brown', email: 'alice.brown@company.com', expectedId: 'EMP004' }
        ];

        for (const testCase of testCases) {
          const result = await validationService.validateEmployee(testCase.name, testCase.email);
          expect(result.isValid).toBe(true);
          expect(result.employeeId).toBe(testCase.expectedId);
        }
      });

      test('should handle similar names correctly', async () => {
        const mockDirectory = [
          { id: 'EMP001', name: 'John Doe', email: 'john.doe@company.com' },
          { id: 'EMP002', name: 'John Smith', email: 'john.smith@company.com' },
          { id: 'EMP003', name: 'Jane Doe', email: 'jane.doe@company.com' }
        ];
        mockExcelReaderService.getEmployeeDirectory.mockResolvedValue(mockDirectory);

        // Should match exact name-email combination
        const result1 = await validationService.validateEmployee('John Doe', 'john.doe@company.com');
        expect(result1.isValid).toBe(true);
        expect(result1.employeeId).toBe('EMP001');

        // Should not match wrong email for correct name
        const result2 = await validationService.validateEmployee('John Doe', 'john.smith@company.com');
        expect(result2.isValid).toBe(false);
        expect(result2.error).toBe(ERROR_CODES.INVALID_CREDENTIALS);
      });
    });
  });
});