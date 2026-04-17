/**
 * ValidationService - Handles input validation and employee credential verification
 * 
 * This service provides validation functionality for:
 * - Email format validation using regex patterns
 * - Input field validation for required fields
 * - Employee credential validation against directory data
 * 
 * Requirements: 2.3, 2.4, 3.1, 3.2, 3.4, 3.5, 6.1, 6.4
 */

const { ERROR_CODES } = require('../models/constants');
const { 
  createErrorResponse, 
  createEmailValidationResult,
  createEmployeeValidationResult,
  createValidationResult 
} = require('../models/responses');

class ValidationService {
  /**
   * Initialize ValidationService with ExcelReaderService dependency
   * @param {ExcelReaderService} excelReaderService - Service for reading employee directory
   */
  constructor(excelReaderService = null) {
    this.excelReaderService = excelReaderService;
    
    // Email validation regex pattern
    // Matches standard email format: local@domain.extension
    this.emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  }

  /**
   * Validate email format using regex pattern
   * @param {string} email - Email address to validate
   * @returns {boolean} True if email format is valid, false otherwise
   * 
   * Requirements: 2.3 - Email format validation
   * Error message: "Invalid email format" for invalid emails
   */
  validateEmailFormat(email) {
    if (!email || typeof email !== 'string') {
      return false;
    }
    
    return this.emailRegex.test(email.trim());
  }

  /**
   * Validate email format and return detailed result
   * @param {string} email - Email address to validate
   * @returns {Object} EmailValidationResult with validation status and error
   */
  validateEmailFormatDetailed(email) {
    const isValid = this.validateEmailFormat(email);
    
    if (!isValid) {
      return createEmailValidationResult(false, ERROR_CODES.INVALID_EMAIL_FORMAT);
    }
    
    return createEmailValidationResult(true);
  }

  /**
   * Validate required input fields (name and email)
   * @param {string} name - Employee name to validate
   * @param {string} email - Email address to validate
   * @returns {Object} ValidationResult with validation status and errors
   * 
   * Requirements: 2.4, 6.4 - Validate that both name and email inputs are provided
   */
  validateInputs(name, email) {
    const errors = [];
    
    // Check if name is provided and not empty
    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      errors.push('Employee name is required');
    }
    
    // Check if email is provided and not empty
    if (!email || typeof email !== 'string' || email.trim().length === 0) {
      errors.push('Email address is required');
    } else {
      // If email is provided, validate its format
      if (!this.validateEmailFormat(email)) {
        errors.push('Invalid email format');
      }
    }
    
    const isValid = errors.length === 0;
    
    if (!isValid) {
      return createValidationResult(false, errors);
    }
    
    return createValidationResult(true, []);
  }

  /**
   * Validate employee credentials against the employee directory
   * @param {string} name - Employee name to validate
   * @param {string} email - Email address to validate
   * @returns {Promise<Object>} EmployeeValidationResult with validation status and employee ID or error
   * 
   * Requirements: 3.1, 3.2, 3.3, 3.4, 3.5 - Employee credential validation with case-insensitive name matching and exact email matching
   */
  async validateEmployee(name, email) {
    try {
      // First validate inputs
      const inputValidation = this.validateInputs(name, email);
      if (!inputValidation.isValid) {
        return createEmployeeValidationResult(false, null, inputValidation.errors.join(', '));
      }

      // Check if ExcelReaderService is available
      if (!this.excelReaderService) {
        return createEmployeeValidationResult(false, null, 'Excel reader service not available');
      }

      // Get employee directory from Excel
      const employeeDirectory = await this.excelReaderService.getEmployeeDirectory();
      
      if (!employeeDirectory || employeeDirectory.length === 0) {
        return createEmployeeValidationResult(false, null, ERROR_CODES.INVALID_CREDENTIALS);
      }

      // Normalize input for comparison
      const normalizedInputName = name.trim().toLowerCase();
      const normalizedInputEmail = email.trim(); // Email matching is exact (case-sensitive)

      // Search for matching employee
      const matchingEmployee = employeeDirectory.find(employee => {
        // Case-insensitive name matching (Requirement 3.4)
        const normalizedEmployeeName = employee.name.toLowerCase();
        
        // Exact email matching (Requirement 3.5)
        const exactEmailMatch = employee.email === normalizedInputEmail;
        
        return normalizedEmployeeName === normalizedInputName && exactEmailMatch;
      });

      if (matchingEmployee) {
        // Valid credentials found - return employee ID (Requirements 3.1, 3.2)
        return createEmployeeValidationResult(true, matchingEmployee.id);
      } else {
        // Invalid credentials - return error message (Requirement 3.3)
        return createEmployeeValidationResult(false, null, ERROR_CODES.INVALID_CREDENTIALS);
      }

    } catch (error) {
      // Handle any errors during validation process
      return createEmployeeValidationResult(false, null, `Validation error: ${error.message}`);
    }
  }
}

module.exports = ValidationService;