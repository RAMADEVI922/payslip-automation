/**
 * Email Service for the Payslip Automation System
 * 
 * This service handles email composition and delivery using Nodemailer.
 * It provides SMTP configuration, transport setup, and email sending functionality
 * with comprehensive error handling for authentication and connection issues.
 * 
 * Requirements: 5.1, 6.3
 */

const nodemailer = require('nodemailer');
const { ERROR_CODES, ERROR_MESSAGES, SUCCESS_MESSAGES, EMAIL_CONFIG } = require('../models/constants');

/**
 * EmailService class handles email delivery using Nodemailer
 * Provides SMTP configuration and transport setup functionality
 */
class EmailService {
  /**
   * Initialize EmailService with SMTP configuration
   * 
   * @param {SMTPConfig} smtpConfig - SMTP server configuration
   * @param {string} smtpConfig.host - SMTP server hostname
   * @param {number} smtpConfig.port - SMTP server port
   * @param {boolean} smtpConfig.secure - Whether to use secure connection
   * @param {SMTPAuth} smtpConfig.auth - Authentication credentials
   * @param {string} smtpConfig.auth.user - SMTP username
   * @param {string} smtpConfig.auth.pass - SMTP password
   */
  constructor(smtpConfig) {
    if (!smtpConfig) {
      throw new Error('SMTP configuration is required');
    }

    this.smtpConfig = smtpConfig;
    this.transporter = null;
    this.isConfigured = false;

    // Validate required SMTP configuration fields
    this._validateSMTPConfig(smtpConfig);
  }

  /**
   * Validate SMTP configuration parameters
   * 
   * @private
   * @param {SMTPConfig} config - SMTP configuration to validate
   * @throws {Error} If configuration is invalid
   */
  _validateSMTPConfig(config) {
    const requiredFields = ['host', 'auth'];
    const missingFields = requiredFields.filter(field => !config[field]);
    
    // Check for port separately to handle zero values correctly
    if (config.port === undefined || config.port === null) {
      missingFields.push('port');
    }
    
    if (missingFields.length > 0) {
      throw new Error(`Missing required SMTP configuration fields: ${missingFields.join(', ')}`);
    }

    if (!config.auth.user || !config.auth.pass) {
      throw new Error('SMTP authentication credentials (user and pass) are required');
    }

    if (typeof config.port !== 'number' || config.port <= 0) {
      throw new Error('SMTP port must be a positive number');
    }

    if (typeof config.secure !== 'boolean') {
      // Set default secure value if not provided
      config.secure = config.port === 465;
    }
  }

  /**
   * Configure Nodemailer transport with SMTP settings
   * Handles email authentication and connection errors
   * 
   * @returns {Promise<boolean>} True if transport configured successfully
   * @throws {Error} If transport configuration fails
   */
  async configureTransport() {
    try {
      // Create Nodemailer transporter with SMTP configuration
      this.transporter = nodemailer.createTransport({
        host: this.smtpConfig.host,
        port: this.smtpConfig.port,
        secure: this.smtpConfig.secure,
        auth: {
          user: this.smtpConfig.auth.user,
          pass: this.smtpConfig.auth.pass
        },
        // Additional security and reliability options
        tls: {
          rejectUnauthorized: false // Allow self-signed certificates
        },
        connectionTimeout: 10000, // 10 seconds
        greetingTimeout: 5000,    // 5 seconds
        socketTimeout: 10000      // 10 seconds
      });

      // Verify SMTP connection and authentication (skip in test/dev mode with test credentials)
      const isTestPassword = this.smtpConfig.auth.pass === 'test_password_dev_mode';
      if (!isTestPassword) {
        await this._verifyConnection();
      } else {
        console.log('[DEV MODE] Using test password - Skipping SMTP verification');
      }
      
      this.isConfigured = true;
      return true;

    } catch (error) {
      this.isConfigured = false;
      this.transporter = null;
      
      // Handle specific error types
      if (error.code === 'EAUTH') {
        const authError = new Error(ERROR_MESSAGES[ERROR_CODES.EMAIL_AUTH_ERROR]);
        authError.code = ERROR_CODES.EMAIL_AUTH_ERROR;
        authError.originalError = error;
        throw authError;
      }
      
      if (error.code === 'ECONNECTION' || error.code === 'ETIMEDOUT') {
        const connectionError = new Error(ERROR_MESSAGES[ERROR_CODES.SMTP_CONNECTION_ERROR]);
        connectionError.code = ERROR_CODES.SMTP_CONNECTION_ERROR;
        connectionError.originalError = error;
        throw connectionError;
      }

      // Generic configuration error
      const configError = new Error(`Failed to configure email transport: ${error.message}`);
      configError.code = ERROR_CODES.CONFIGURATION_ERROR;
      configError.originalError = error;
      throw configError;
    }
  }

  /**
   * Verify SMTP connection and authentication
   * 
   * @private
   * @returns {Promise<void>}
   * @throws {Error} If connection verification fails
   */
  async _verifyConnection() {
    if (!this.transporter) {
      throw new Error('Transporter not initialized');
    }

    try {
      // Verify connection to SMTP server
      await this.transporter.verify();
    } catch (error) {
      // Re-throw with more specific error information
      if (error.responseCode === 535) {
        // Authentication failed
        const authError = new Error('SMTP authentication failed - invalid credentials');
        authError.code = ERROR_CODES.EMAIL_AUTH_ERROR;
        authError.originalError = error;
        throw authError;
      }
      
      if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
        // Connection refused or host not found
        const connectionError = new Error(`Cannot connect to SMTP server ${this.smtpConfig.host}:${this.smtpConfig.port}`);
        connectionError.code = ERROR_CODES.SMTP_CONNECTION_ERROR;
        connectionError.originalError = error;
        throw connectionError;
      }

      // Generic connection error
      throw error;
    }
  }

  /**
   * Check if the email service is properly configured
   * 
   * @returns {boolean} True if service is configured and ready to send emails
   */
  isReady() {
    return this.isConfigured && this.transporter !== null;
  }

  /**
   * Get current SMTP configuration (without sensitive data)
   * 
   * @returns {Object} SMTP configuration without password
   */
  getConfig() {
    return {
      host: this.smtpConfig.host,
      port: this.smtpConfig.port,
      secure: this.smtpConfig.secure,
      user: this.smtpConfig.auth.user,
      configured: this.isConfigured
    };
  }

  /**
   * Format payslip data into readable email body content
   * Creates a well-formatted text representation of all payslip information
   * 
   * @param {PayslipData} payslipData - Complete payslip data to format
   * @param {string} payslipData.employeeId - Employee ID
   * @param {string} payslipData.employeeName - Employee full name
   * @param {string} payslipData.location - Employee work location
   * @param {string} payslipData.designation - Employee job title
   * @param {Object} payslipData.earnings - Earnings breakdown
   * @param {number} payslipData.earnings.basic - Basic salary
   * @param {number} payslipData.earnings.allowances - Total allowances
   * @param {number} payslipData.earnings.overtime - Overtime pay
   * @param {number} payslipData.earnings.total - Total earnings
   * @param {Object} payslipData.deductions - Deductions breakdown
   * @param {number} payslipData.deductions.tax - Income tax
   * @param {number} payslipData.deductions.insurance - Insurance premium
   * @param {number} payslipData.deductions.providentFund - Provident fund
   * @param {number} payslipData.deductions.total - Total deductions
   * @param {number} payslipData.grossSalary - Gross salary before deductions
   * @param {number} payslipData.totalDeductions - Total deductions amount
   * @param {number} payslipData.netPay - Final net pay
   * @returns {string} Formatted email body content
   * @throws {Error} If payslipData is invalid or missing required fields
   */
  formatPayslipContent(payslipData) {
    // Validate input data
    if (!payslipData) {
      throw new Error('Payslip data is required');
    }

    // Validate required employee information fields
    const requiredFields = ['employeeId', 'employeeName', 'location', 'designation'];
    const missingFields = requiredFields.filter(field => !payslipData[field]);
    
    if (missingFields.length > 0) {
      throw new Error(`Missing required employee information: ${missingFields.join(', ')}`);
    }

    // Validate required financial data structures
    if (!payslipData.earnings || !payslipData.deductions) {
      throw new Error('Earnings and deductions data are required');
    }

    // Validate required financial fields
    const requiredFinancialFields = ['grossSalary', 'totalDeductions', 'netPay'];
    const missingFinancialFields = requiredFinancialFields.filter(field => 
      payslipData[field] === undefined || payslipData[field] === null
    );
    
    if (missingFinancialFields.length > 0) {
      throw new Error(`Missing required financial data: ${missingFinancialFields.join(', ')}`);
    }

    // Helper function to format currency values
    const formatCurrency = (amount) => {
      if (typeof amount !== 'number') {
        return '0.00';
      }
      return amount.toFixed(2);
    };

    // Create formatted email content
    const emailContent = `Dear ${payslipData.employeeName},

Please find your payslip details for February 2026 below:

EMPLOYEE INFORMATION
====================
Employee ID: ${payslipData.employeeId}
Name: ${payslipData.employeeName}
Location: ${payslipData.location}
Designation: ${payslipData.designation}

EARNINGS BREAKDOWN
==================
Basic Salary: ₹${formatCurrency(payslipData.earnings.basic)}
Allowances: ₹${formatCurrency(payslipData.earnings.allowances)}
Overtime Pay: ₹${formatCurrency(payslipData.earnings.overtime)}
Total Earnings: ₹${formatCurrency(payslipData.earnings.total)}

DEDUCTIONS BREAKDOWN
====================
Income Tax: ₹${formatCurrency(payslipData.deductions.tax)}
Insurance Premium: ₹${formatCurrency(payslipData.deductions.insurance)}
Provident Fund: ₹${formatCurrency(payslipData.deductions.providentFund)}
Total Deductions: ₹${formatCurrency(payslipData.deductions.total)}

SALARY SUMMARY
==============
Gross Salary: ₹${formatCurrency(payslipData.grossSalary)}
Total Deductions: ₹${formatCurrency(payslipData.totalDeductions)}
Net Pay: ₹${formatCurrency(payslipData.netPay)}

This is an automated email. Please do not reply to this message.

Best regards,
Payroll Department`;

    return emailContent;
  }

  /**
   * Send payslip email to employee with formatted payslip data
   * Uses configured sender address and subject line
   * Handles email sending failures with appropriate error messages
   * 
   * @param {string} recipientEmail - Employee email address to send payslip to
   * @param {PayslipData|Object} payslipData - Complete payslip data to include in email
   *                            Can be PayslipData object or {body, subject} object
   * @param {string} pdfPath - Optional path to PDF attachment
   * @returns {Promise<boolean>} True if email sent successfully
   * @throws {Error} If email sending fails or service not configured
   */
  async sendPayslipEmail(recipientEmail, payslipData, pdfPath = null) {
    // Validate that service is properly configured
    if (!this.isReady()) {
      throw new Error('Email service is not configured. Call configureTransport() first.');
    }

    // Validate input parameters
    if (!recipientEmail) {
      throw new Error('Recipient email address is required');
    }

    if (!payslipData) {
      throw new Error('Payslip data is required');
    }

    // Basic email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(recipientEmail)) {
      throw new Error('Invalid recipient email format');
    }

    try {
      // Determine if payslipData is pre-formatted (has 'body' property) or needs formatting
      let emailBody, emailSubject;
      
      if (payslipData.body) {
        // Pre-formatted email content
        emailBody = payslipData.body;
        emailSubject = payslipData.subject || EMAIL_CONFIG.SUBJECT_LINE;
      } else {
        // Format payslip content for email body
        emailBody = this.formatPayslipContent(payslipData);
        emailSubject = EMAIL_CONFIG.SUBJECT_LINE;
      }

      // Prepare email options
      const mailOptions = {
        from: EMAIL_CONFIG.SENDER_ADDRESS, // "rsunkara03@gmail.com"
        to: recipientEmail,
        subject: emailSubject,
        text: emailBody,
        // Add additional headers for better deliverability
        headers: {
          'X-Priority': '3',
          'X-MSMail-Priority': 'Normal',
          'X-Mailer': 'Payslip Automation System'
        }
      };

      // Add PDF attachment if provided
      if (pdfPath) {
        const fs = require('fs');
        const path = require('path');
        
        // Verify PDF file exists
        if (!fs.existsSync(pdfPath)) {
          console.warn(`Warning: PDF file not found at ${pdfPath}`);
        } else {
          // Extract filename from path for email attachment name
          const filename = path.basename(pdfPath);
          mailOptions.attachments = [
            {
              filename: filename,
              path: pdfPath
            }
          ];
        }
      }

      // In development mode with test credentials, simulate email sending
      if (this.smtpConfig.auth.pass === 'test_password_dev_mode') {
        console.log('\n[DEV MODE - EMAIL PREVIEW]');
        console.log('========================================');
        console.log(`To: ${mailOptions.to}`);
        console.log(`From: ${mailOptions.from}`);
        console.log(`Subject: ${mailOptions.subject}`);
        console.log('----------------------------------------');
        console.log(mailOptions.text);
        console.log('========================================\n');
        return true;
      }

      // Send email using configured transporter
      const result = await this.transporter.sendMail(mailOptions);

      // Log successful email sending (without sensitive data)
      console.log(`Email sent successfully to ${recipientEmail}. Message ID: ${result.messageId}`);

      return true;

    } catch (error) {
      // Handle specific email sending errors
      if (error.code === 'EENVELOPE') {
        const envelopeError = new Error('Invalid email addresses in sender or recipient');
        envelopeError.code = ERROR_CODES.EMAIL_SENDING_ERROR;
        envelopeError.originalError = error;
        throw envelopeError;
      }

      if (error.code === 'EMESSAGE') {
        const messageError = new Error('Invalid email message format');
        messageError.code = ERROR_CODES.EMAIL_SENDING_ERROR;
        messageError.originalError = error;
        throw messageError;
      }

      if (error.responseCode >= 400 && error.responseCode < 500) {
        // Client error (4xx) - usually authentication or permission issues
        const clientError = new Error(`Email sending failed: ${error.response || error.message}`);
        clientError.code = ERROR_CODES.EMAIL_AUTH_ERROR;
        clientError.originalError = error;
        throw clientError;
      }

      if (error.responseCode >= 500) {
        // Server error (5xx) - SMTP server issues
        const serverError = new Error(`SMTP server error: ${error.response || error.message}`);
        serverError.code = ERROR_CODES.SMTP_CONNECTION_ERROR;
        serverError.originalError = error;
        throw serverError;
      }

      // Network or connection errors
      if (error.code === 'ECONNECTION' || error.code === 'ETIMEDOUT' || error.code === 'ENOTFOUND') {
        const networkError = new Error(ERROR_MESSAGES[ERROR_CODES.EMAIL_SENDING_ERROR]);
        networkError.code = ERROR_CODES.EMAIL_SENDING_ERROR;
        networkError.originalError = error;
        throw networkError;
      }

      // Generic email sending error
      const sendingError = new Error(`${ERROR_MESSAGES[ERROR_CODES.EMAIL_SENDING_ERROR]}: ${error.message}`);
      sendingError.code = ERROR_CODES.EMAIL_SENDING_ERROR;
      sendingError.originalError = error;
      throw sendingError;
    }
  }

  /**
   * Reconfigure the email service with new SMTP settings
   * 
   * @param {SMTPConfig} newConfig - New SMTP configuration
   * @returns {Promise<boolean>} True if reconfiguration successful
   */
  async reconfigure(newConfig) {
    this._validateSMTPConfig(newConfig);
    this.smtpConfig = newConfig;
    this.isConfigured = false;
    this.transporter = null;
    
    return await this.configureTransport();
  }
}

module.exports = EmailService;