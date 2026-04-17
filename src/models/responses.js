/**
 * Response utility functions for creating standardized response objects
 * 
 * This module provides factory functions for creating consistent
 * ErrorResponse and SuccessResponse objects throughout the system.
 */

const { ERROR_CODES, ERROR_MESSAGES } = require('./constants');

/**
 * Creates a standardized error response object
 * 
 * @param {string} errorCode - Error code from ERROR_CODES
 * @param {string} [customMessage] - Custom error message (overrides default)
 * @param {*} [context] - Additional context for debugging
 * @returns {ErrorResponse} Standardized error response
 */
function createErrorResponse(errorCode, customMessage = null, context = null) {
  const error = customMessage || ERROR_MESSAGES[errorCode] || ERROR_MESSAGES[ERROR_CODES.UNKNOWN_ERROR];
  
  const response = {
    success: false,
    error,
    code: errorCode,
    timestamp: new Date().toISOString()
  };
  
  if (context) {
    response.context = context;
  }
  
  return response;
}

/**
 * Creates a standardized success response object
 * 
 * @param {string} message - Success message
 * @param {*} [data] - Optional data payload
 * @returns {SuccessResponse} Standardized success response
 */
function createSuccessResponse(message, data = null) {
  const response = {
    success: true,
    message
  };
  
  if (data !== null) {
    response.data = data;
  }
  
  return response;
}

/**
 * Creates a validation result object
 * 
 * @param {boolean} isValid - Whether validation passed
 * @param {string[]} errors - Array of validation error messages
 * @param {*} [data] - Optional validated data
 * @returns {ValidationResult} Validation result object
 */
function createValidationResult(isValid, errors = [], data = null) {
  const result = {
    isValid,
    errors
  };
  
  if (data !== null) {
    result.data = data;
  }
  
  return result;
}

/**
 * Creates an email validation result object
 * 
 * @param {boolean} isValid - Whether email format is valid
 * @param {string} [error] - Error message if validation failed
 * @returns {EmailValidationResult} Email validation result
 */
function createEmailValidationResult(isValid, error = null) {
  const result = { isValid };
  
  if (error) {
    result.error = error;
  }
  
  return result;
}

/**
 * Creates an employee validation result object
 * 
 * @param {boolean} isValid - Whether employee credentials are valid
 * @param {string} [employeeId] - Employee ID if validation succeeded
 * @param {string} [error] - Error message if validation failed
 * @returns {EmployeeValidationResult} Employee validation result
 */
function createEmployeeValidationResult(isValid, employeeId = null, error = null) {
  const result = { 
    isValid,
    employeeId: employeeId
  };
  
  if (error) {
    result.error = error;
  }
  
  return result;
}

/**
 * Creates a process result object for the main workflow
 * 
 * @param {boolean} success - Whether the process completed successfully
 * @param {string} message - Result message
 * @param {string} [error] - Error message if process failed
 * @param {string} [code] - Error code if process failed
 * @returns {ProcessResult} Process result object
 */
function createProcessResult(success, message, error = null, code = null) {
  const result = {
    success,
    message
  };
  
  if (error) {
    result.error = error;
  }
  
  if (code) {
    result.code = code;
  }
  
  return result;
}

/**
 * Checks if a response object indicates success
 * 
 * @param {ErrorResponse|SuccessResponse} response - Response object to check
 * @returns {boolean} True if response indicates success
 */
function isSuccessResponse(response) {
  return response && response.success === true;
}

/**
 * Checks if a response object indicates an error
 * 
 * @param {ErrorResponse|SuccessResponse} response - Response object to check
 * @returns {boolean} True if response indicates an error
 */
function isErrorResponse(response) {
  return response && response.success === false;
}

module.exports = {
  createErrorResponse,
  createSuccessResponse,
  createValidationResult,
  createEmailValidationResult,
  createEmployeeValidationResult,
  createProcessResult,
  isSuccessResponse,
  isErrorResponse
};