/**
 * Unit tests for data model types and utilities
 */

const {
  ERROR_CODES,
  ERROR_MESSAGES,
  SUCCESS_MESSAGES,
  SHEET_NAMES,
  EMAIL_CONFIG,
  VALIDATION,
  createErrorResponse,
  createSuccessResponse,
  createValidationResult,
  createEmailValidationResult,
  createEmployeeValidationResult,
  createProcessResult,
  isSuccessResponse,
  isErrorResponse
} = require('./index');

describe('Data Models and Types', () => {
  describe('Constants', () => {
    test('should have all required error codes', () => {
      expect(ERROR_CODES.EXCEL_FILE_NOT_FOUND).toBe('EXCEL_FILE_NOT_FOUND');
      expect(ERROR_CODES.INVALID_EMAIL_FORMAT).toBe('INVALID_EMAIL_FORMAT');
      expect(ERROR_CODES.INVALID_CREDENTIALS).toBe('INVALID_CREDENTIALS');
      expect(ERROR_CODES.EMAIL_SENDING_FAILED).toBe('EMAIL_SENDING_FAILED');
    });

    test('should have corresponding error messages', () => {
      expect(ERROR_MESSAGES[ERROR_CODES.EXCEL_FILE_NOT_FOUND]).toBe('Excel file not found');
      expect(ERROR_MESSAGES[ERROR_CODES.INVALID_EMAIL_FORMAT]).toBe('Invalid email format');
      expect(ERROR_MESSAGES[ERROR_CODES.INVALID_CREDENTIALS]).toBe('Invalid Name or Email ID');
    });
  });

  describe('Response Utilities', () => {
    test('should create error response correctly', () => {
      const errorResponse = createErrorResponse(ERROR_CODES.INVALID_EMAIL_FORMAT);
      
      expect(errorResponse.success).toBe(false);
      expect(errorResponse.error).toBe('Invalid email format');
      expect(errorResponse.code).toBe('INVALID_EMAIL_FORMAT');
      expect(errorResponse.timestamp).toBeDefined();
    });

    test('should create success response correctly', () => {
      const successResponse = createSuccessResponse('Operation completed');
      
      expect(successResponse.success).toBe(true);
      expect(successResponse.message).toBe('Operation completed');
    });

    test('should identify success and error responses', () => {
      const successResponse = createSuccessResponse('Success');
      const errorResponse = createErrorResponse(ERROR_CODES.UNKNOWN_ERROR);
      
      expect(isSuccessResponse(successResponse)).toBe(true);
      expect(isErrorResponse(successResponse)).toBe(false);
      
      expect(isSuccessResponse(errorResponse)).toBe(false);
      expect(isErrorResponse(errorResponse)).toBe(true);
    });
  });
});
  