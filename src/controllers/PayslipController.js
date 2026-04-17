const ExcelReaderService = require('../services/ExcelReaderService');
const ValidationService = require('../services/ValidationService');
const EmailService = require('../services/EmailService');
const config = require('../../config/default');

/**
 * PayslipController - Main application controller that orchestrates the entire payslip processing workflow
 * 
 * This controller integrates ExcelReaderService, ValidationService, and EmailService to provide
 * a complete payslip automation solution. It handles dependency injection, service initialization,
 * and coordinates the workflow from input validation to email delivery.
 * 
 * Requirements: 7.1, 7.2
 */
class PayslipController {
  /**
   * Constructor with dependency injection for all services
   * 
   * @param {ExcelReaderService} excelReaderService - Service for reading Excel files
   * @param {ValidationService} validationService - Service for input and credential validation
   * @param {EmailService} emailService - Service for email delivery
   * @param {Object} appConfig - Application configuration object
   */
  constructor(excelReaderService = null, validationService = null, emailService = null, appConfig = null) {
    // Store configuration
    this.config = appConfig || config;
    
    // Initialize services with dependency injection
    this.excelReaderService = excelReaderService;
    this.validationService = validationService;
    this.emailService = emailService;
    
    // Track initialization state
    this.isInitialized = false;
  }

  /**
   * Initialize method for service setup
   * 
   * Creates service instances with proper configuration if not provided via dependency injection.
   * This method ensures all services are properly configured and ready for use.
   * 
   * @returns {Promise<void>}
   * @throws {Error} If service initialization fails
   */
  async initialize() {
    try {
      // Create ExcelReaderService instance if not injected
      if (!this.excelReaderService) {
        this.excelReaderService = new ExcelReaderService(this.config.excel.filePath);
      }

      // Create ValidationService instance if not injected
      if (!this.validationService) {
        this.validationService = new ValidationService(this.excelReaderService);
      }

      // Create EmailService instance if not injected
      if (!this.emailService) {
        this.emailService = new EmailService(this.config.email.smtp);
      }

      // Validate Excel file exists and is accessible
      await this.excelReaderService.validateFile();

      // Configure email transport
      await this.emailService.configureTransport();

      // Mark as initialized
      this.isInitialized = true;

      console.log('PayslipController initialized successfully');
    } catch (error) {
      console.error('Failed to initialize PayslipController:', error.message);
      throw new Error(`Service initialization failed: ${error.message}`);
    }
  }

  /**
   * Get the current initialization status
   * 
   * @returns {boolean} True if controller is initialized, false otherwise
   */
  getInitializationStatus() {
    return this.isInitialized;
  }

  /**
   * Get service instances (useful for testing and debugging)
   * 
   * @returns {Object} Object containing all service instances
   */
  getServices() {
    return {
      excelReaderService: this.excelReaderService,
      validationService: this.validationService,
      emailService: this.emailService
    };
  }

  /**
   * Get current configuration
   * 
   * @returns {Object} Current configuration object
   */
  getConfig() {
    return this.config;
  }

  /**
   * Check if controller is ready for processing requests
   * 
   * @returns {boolean} True if ready, false otherwise
   */
  isReady() {
    return !!(this.isInitialized && 
             this.excelReaderService && 
             this.validationService && 
             this.emailService);
  }

  /**
   * Main workflow method to process employee payslip and send email
   * 
   * Orchestrates the entire workflow:
   * 1. Validates employee credentials (name and email)
   * 2. Retrieves payslip data from Excel
   * 3. Sends formatted email with payslip details
   * 
   * Requirements: 2.1, 3.1, 4.1, 5.1, 7.1, 7.2, 8.1
   * 
   * @param {string} employeeName - Employee name from user input
   * @param {string} employeeEmail - Employee email from user input
   * @returns {Promise<ProcessResult>} Result object with success status and message
   * @throws {Error} If controller is not initialized
   */
  async processPayslip(employeeName, employeeEmail) {
    try {
      // Verify controller is initialized
      if (!this.isReady()) {
        throw new Error('PayslipController is not initialized. Call initialize() first.');
      }

      // Step 1: Validate employee credentials
      const employeeValidation = await this.validationService.validateEmployee(employeeName, employeeEmail);
      
      if (!employeeValidation.isValid) {
        // Return validation error response
        const { createProcessResult } = require('../models/responses');
        return createProcessResult(
          false,
          employeeValidation.error || 'Employee validation failed',
          employeeValidation.error || 'Invalid Name or Email ID',
          'INVALID_CREDENTIALS'
        );
      }

      const employeeId = employeeValidation.employeeId;

      // Step 2: Retrieve payslip data from Excel
      const payslipData = await this.excelReaderService.getPayslipData(employeeId);

      if (!payslipData) {
        const { createProcessResult } = require('../models/responses');
        return createProcessResult(
          false,
          'Failed to retrieve payslip data',
          'Employee payslip data not found',
          'PAYSLIP_DATA_NOT_FOUND'
        );
      }

      // Step 3: Send email with payslip details
      await this.emailService.sendPayslipEmail(employeeEmail, payslipData);

      // Return success response
      const { createProcessResult } = require('../models/responses');
      return createProcessResult(
        true,
        'Email sent successfully'
      );

    } catch (error) {
      // Handle unexpected errors during workflow
      const { createProcessResult } = require('../models/responses');
      const errorMessage = error.message || 'An unexpected error occurred';
      const errorCode = error.code || 'UNKNOWN_ERROR';

      console.error(`Payslip processing failed: ${errorMessage}`, error);

      return createProcessResult(
        false,
        errorMessage,
        errorMessage,
        errorCode
      );
    }
  }
}

module.exports = PayslipController;