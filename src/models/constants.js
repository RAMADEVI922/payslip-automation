/**
 * Constants and enums for the Payslip Automation System
 * 
 * This module defines all constants, error codes, and enumerations
 * used throughout the system for consistency and maintainability.
 */

/**
 * Error codes for different types of system errors
 */
const ERROR_CODES = {
  // File system errors
  EXCEL_FILE_NOT_FOUND: 'EXCEL_FILE_NOT_FOUND',
  REQUIRED_SHEET_NOT_FOUND: 'REQUIRED_SHEET_NOT_FOUND',
  FILE_ACCESS_ERROR: 'FILE_ACCESS_ERROR',
  
  // Validation errors
  INVALID_EMAIL_FORMAT: 'INVALID_EMAIL_FORMAT',
  MISSING_REQUIRED_FIELDS: 'MISSING_REQUIRED_FIELDS',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  
  // Data processing errors
  EMPLOYEE_NOT_FOUND: 'EMPLOYEE_NOT_FOUND',
  PAYSLIP_DATA_NOT_FOUND: 'PAYSLIP_DATA_NOT_FOUND',
  DATA_PARSING_ERROR: 'DATA_PARSING_ERROR',
  
  // Email service errors
  EMAIL_SENDING_FAILED: 'EMAIL_SENDING_FAILED',
  EMAIL_SENDING_ERROR: 'EMAIL_SENDING_ERROR',
  SMTP_CONNECTION_ERROR: 'SMTP_CONNECTION_ERROR',
  EMAIL_AUTH_ERROR: 'EMAIL_AUTH_ERROR',
  
  // General system errors
  INITIALIZATION_ERROR: 'INITIALIZATION_ERROR',
  CONFIGURATION_ERROR: 'CONFIGURATION_ERROR',
  UNKNOWN_ERROR: 'UNKNOWN_ERROR'
};

/**
 * Standard error messages corresponding to error codes
 */
const ERROR_MESSAGES = {
  [ERROR_CODES.EXCEL_FILE_NOT_FOUND]: 'Excel file not found',
  [ERROR_CODES.REQUIRED_SHEET_NOT_FOUND]: 'Required sheet not found',
  [ERROR_CODES.FILE_ACCESS_ERROR]: 'Unable to access Excel file',
  
  [ERROR_CODES.INVALID_EMAIL_FORMAT]: 'Invalid email format',
  [ERROR_CODES.MISSING_REQUIRED_FIELDS]: 'Required fields are missing',
  [ERROR_CODES.INVALID_CREDENTIALS]: 'Invalid Name or Email ID',
  
  [ERROR_CODES.EMPLOYEE_NOT_FOUND]: 'Employee not found in directory',
  [ERROR_CODES.PAYSLIP_DATA_NOT_FOUND]: 'Employee payslip data not found',
  [ERROR_CODES.DATA_PARSING_ERROR]: 'Error parsing Excel data',
  
  [ERROR_CODES.EMAIL_SENDING_FAILED]: 'Email sending failed',
  [ERROR_CODES.EMAIL_SENDING_ERROR]: 'Email sending failed',
  [ERROR_CODES.SMTP_CONNECTION_ERROR]: 'Failed to connect to email server',
  [ERROR_CODES.EMAIL_AUTH_ERROR]: 'Email authentication failed',
  
  [ERROR_CODES.INITIALIZATION_ERROR]: 'System initialization failed',
  [ERROR_CODES.CONFIGURATION_ERROR]: 'Configuration error',
  [ERROR_CODES.UNKNOWN_ERROR]: 'An unknown error occurred'
};

/**
 * Success messages for different operations
 */
const SUCCESS_MESSAGES = {
  EMAIL_SENT: 'Email sent successfully',
  VALIDATION_PASSED: 'Validation completed successfully',
  DATA_LOADED: 'Data loaded successfully',
  SYSTEM_INITIALIZED: 'System initialized successfully'
};

/**
 * Excel sheet names used in the system
 */
const SHEET_NAMES = {
  EMPLOYEE_DIRECTORY: 'Sheet1',
  WAGE_SHEET: 'Wage Sheet'
};

/**
 * Column mappings for Excel sheets
 */
const COLUMN_MAPPINGS = {
  EMPLOYEE_DIRECTORY: {
    ID: 'A',
    NAME: 'B', 
    EMAIL: 'C'
  },
  WAGE_SHEET: {
    EMPLOYEE_ID: 'A',
    EMPLOYEE_NAME: 'B',
    LOCATION: 'C',
    DESIGNATION: 'D',
    BASIC_SALARY: 'E',
    ALLOWANCES: 'F',
    OVERTIME: 'G',
    GROSS_SALARY: 'H',
    TAX: 'I',
    INSURANCE: 'J',
    PROVIDENT_FUND: 'K',
    TOTAL_DEDUCTIONS: 'L',
    NET_PAY: 'M'
  }
};

/**
 * Email configuration constants
 */
const EMAIL_CONFIG = {
  SENDER_ADDRESS: 'rsunkara03@gmail.com',
  SUBJECT_LINE: 'Employee Payslip Details - February 2026',
  DEFAULT_SMTP_PORT: 587,
  DEFAULT_SMTP_SECURE: false
};

/**
 * Validation constants
 */
const VALIDATION = {
  EMAIL_REGEX: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  MIN_NAME_LENGTH: 2,
  MAX_NAME_LENGTH: 100,
  MAX_EMAIL_LENGTH: 254
};

/**
 * System configuration defaults
 */
const DEFAULTS = {
  EXCEL_FILE_PATH: './data/employee_data.xlsx',
  LOG_LEVEL: 'info',
  TIMEOUT_MS: 30000
};

module.exports = {
  ERROR_CODES,
  ERROR_MESSAGES,
  SUCCESS_MESSAGES,
  SHEET_NAMES,
  COLUMN_MAPPINGS,
  EMAIL_CONFIG,
  VALIDATION,
  DEFAULTS
};