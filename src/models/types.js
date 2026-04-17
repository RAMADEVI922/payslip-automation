/**
 * Core data model interfaces and types for the Payslip Automation System
 * 
 * This module defines all the TypeScript-style interfaces and data models
 * used throughout the payslip automation system, including employee records,
 * payslip data structures, configuration models, and response types.
 */

/**
 * Employee record from the employee directory (Sheet1)
 * Contains basic employee identification information
 * 
 * @typedef {Object} EmployeeRecord
 * @property {string} id - Employee ID from directory
 * @property {string} name - Employee full name
 * @property {string} email - Employee email address
 */

/**
 * Complete payslip data structure containing all employee and financial information
 * Retrieved from the Wage Sheet for a specific employee
 * 
 * @typedef {Object} PayslipData
 * @property {string} employeeId - Employee ID
 * @property {string} employeeName - Employee full name
 * @property {string} location - Employee work location
 * @property {string} designation - Employee job title/designation
 * @property {EarningsData} earnings - Breakdown of employee earnings
 * @property {DeductionsData} deductions - Breakdown of employee deductions
 * @property {number} grossSalary - Total gross salary before deductions
 * @property {number} totalDeductions - Sum of all deductions
 * @property {number} netPay - Final net pay after deductions
 */

/**
 * Employee earnings breakdown
 * 
 * @typedef {Object} EarningsData
 * @property {number} basic - Basic salary component
 * @property {number} allowances - Total allowances
 * @property {number} overtime - Overtime pay
 * @property {number} total - Total earnings
 */

/**
 * Employee deductions breakdown
 * 
 * @typedef {Object} DeductionsData
 * @property {number} tax - Income tax deduction
 * @property {number} insurance - Insurance premium deduction
 * @property {number} providentFund - Provident fund contribution
 * @property {number} total - Total deductions
 */

/**
 * SMTP server configuration for email delivery
 * 
 * @typedef {Object} SMTPConfig
 * @property {string} host - SMTP server hostname
 * @property {number} port - SMTP server port
 * @property {boolean} secure - Whether to use secure connection (TLS/SSL)
 * @property {SMTPAuth} auth - Authentication credentials
 */

/**
 * SMTP authentication credentials
 * 
 * @typedef {Object} SMTPAuth
 * @property {string} user - SMTP username
 * @property {string} pass - SMTP password
 */

/**
 * Application configuration containing all system settings
 * 
 * @typedef {Object} AppConfig
 * @property {string} excelFilePath - Path to the Excel file containing employee data
 * @property {SMTPConfig} smtp - SMTP server configuration
 * @property {EmailTemplate} emailTemplate - Email template settings
 */

/**
 * Email template configuration
 * 
 * @typedef {Object} EmailTemplate
 * @property {string} subject - Email subject line template
 * @property {string} senderEmail - Sender email address
 */

/**
 * Error response model for failed operations
 * 
 * @typedef {Object} ErrorResponse
 * @property {false} success - Always false for error responses
 * @property {string} error - User-friendly error message
 * @property {string} code - Error code for programmatic handling
 * @property {string} [timestamp] - When the error occurred (ISO string)
 * @property {*} [context] - Additional context for debugging
 */

/**
 * Success response model for successful operations
 * 
 * @typedef {Object} SuccessResponse
 * @property {true} success - Always true for success responses
 * @property {string} message - Success message
 * @property {*} [data] - Optional data payload
 */

/**
 * Validation result for input validation operations
 * 
 * @typedef {Object} ValidationResult
 * @property {boolean} isValid - Whether the validation passed
 * @property {string[]} errors - Array of validation error messages
 * @property {*} [data] - Optional validated data
 */

/**
 * Email validation result
 * 
 * @typedef {Object} EmailValidationResult
 * @property {boolean} isValid - Whether the email format is valid
 * @property {string} [error] - Error message if validation failed
 */

/**
 * Employee validation result
 * 
 * @typedef {Object} EmployeeValidationResult
 * @property {boolean} isValid - Whether the employee credentials are valid
 * @property {string} [employeeId] - Employee ID if validation succeeded
 * @property {string} [error] - Error message if validation failed
 */

/**
 * Process result for the main payslip processing workflow
 * 
 * @typedef {Object} ProcessResult
 * @property {boolean} success - Whether the process completed successfully
 * @property {string} message - Result message
 * @property {string} [error] - Error message if process failed
 * @property {string} [code] - Error code if process failed
 */

// Export all types for use in other modules
module.exports = {
  // Type definitions are available through JSDoc comments
  // No runtime exports needed for type definitions
};