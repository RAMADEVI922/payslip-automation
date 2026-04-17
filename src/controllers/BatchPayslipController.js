/**
 * BatchPayslipController
 * Handles batch processing of payslips for all employees
 * Updates Sheet1 data and sends personalized emails to all employees in Sheet2
 */

const BatchEmailService = require('../services/BatchEmailService');
const Sheet1UpdateService = require('../services/Sheet1UpdateService');
const ExcelReaderService = require('../services/ExcelReaderService');
const EmailService = require('../services/EmailService');
const ValidationService = require('../services/ValidationService');
const PdfGeneratorService = require('../services/PdfGeneratorService');

class BatchPayslipController {
  constructor(excelReader, emailService, validationService, config) {
    this.excelReader = excelReader;
    this.emailService = emailService;
    this.validationService = validationService;
    this.config = config;
    this.batchEmailService = null;
    this.sheet1UpdateService = null;
    this.pdfGeneratorService = null;
  }

  /**
   * Initialize the batch controller with all required services
   */
  async initialize() {
    try {
      // Validate Excel file
      if (!this.excelReader) {
        this.excelReader = new ExcelReaderService(this.config.excel.filePath);
      }

      await this.excelReader.validateFile();

      // Initialize email service
      if (!this.emailService) {
        const smtpConfig = this.config.email?.smtp || this.config.smtp;
        this.emailService = new EmailService(smtpConfig);
      }
      await this.emailService.configureTransport();

      // Initialize validation service
      if (!this.validationService) {
        this.validationService = new ValidationService(this.excelReader);
      }

      // Initialize Sheet1 update service
      this.sheet1UpdateService = new Sheet1UpdateService(this.config);

      // Initialize PDF generator service
      this.pdfGeneratorService = new PdfGeneratorService(this.config);

      // Initialize batch email service with PDF generator
      this.batchEmailService = new BatchEmailService(
        this.sheet1UpdateService,
        this.emailService,
        this.validationService,
        this.config,
        this.pdfGeneratorService
      );

      return {
        success: true,
        message: 'Batch controller initialized successfully',
      };
    } catch (error) {
      return {
        success: false,
        error: error.message || 'Failed to initialize batch controller',
      };
    }
  }

  /**
   * Send payslips to all employees in Sheet2
   * Returns detailed results with success and failure counts
   */
  async sendPayslipsToAllEmployees() {
    try {
      if (!this.batchEmailService) {
        throw new Error('Batch controller not initialized');
      }

      const results = await this.batchEmailService.sendPayslipsToAllEmployees();

      return {
        success: true,
        results: results,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message || 'Failed to send payslips',
      };
    }
  }

  /**
   * Preview payslips for all employees without sending emails
   */
  async previewPayslips() {
    try {
      if (!this.batchEmailService) {
        throw new Error('Batch controller not initialized');
      }

      const previews = await this.batchEmailService.previewPayslips();

      return {
        success: true,
        previews: previews,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message || 'Failed to preview payslips',
      };
    }
  }

  /**
   * Get batch email service instance for custom operations
   */
  getBatchEmailService() {
    return this.batchEmailService;
  }

  /**
   * Check if controller is ready
   */
  get isReady() {
    return (
      this.excelReader &&
      this.emailService &&
      this.validationService &&
      this.batchEmailService
    );
  }

  /**
   * Get controller configuration
   */
  getConfig() {
    const smtpConfig = this.config.email?.smtp || this.config.smtp;
    return {
      excelFile: this.config.excel.filePath,
      smtpHost: smtpConfig.host,
      smtpPort: smtpConfig.port,
      senderEmail: smtpConfig.auth.user,
      isReady: this.isReady,
    };
  }
}

module.exports = BatchPayslipController;
