/**
 * Unit tests for EmailService
 * 
 * Tests SMTP configuration, transport setup, error handling,
 * and connection verification functionality.
 */

const EmailService = require('./EmailService');
const nodemailer = require('nodemailer');
const { ERROR_CODES, ERROR_MESSAGES } = require('../models/constants');

// Mock nodemailer
jest.mock('nodemailer');

describe('EmailService', () => {
  let mockTransporter;
  let validSMTPConfig;

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();
    
    // Mock transporter
    mockTransporter = {
      verify: jest.fn(),
      sendMail: jest.fn()
    };
    
    nodemailer.createTransport = jest.fn().mockReturnValue(mockTransporter);
    
    // Valid SMTP configuration for testing
    validSMTPConfig = {
      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
      auth: {
        user: 'test@gmail.com',
        pass: 'testpassword'
      }
    };
  });

  describe('Constructor', () => {
    test('should create EmailService with valid SMTP config', () => {
      const emailService = new EmailService(validSMTPConfig);
      
      expect(emailService.smtpConfig).toEqual(validSMTPConfig);
      expect(emailService.transporter).toBeNull();
      expect(emailService.isConfigured).toBe(false);
    });

    test('should throw error when SMTP config is missing', () => {
      expect(() => {
        new EmailService();
      }).toThrow('SMTP configuration is required');
    });

    test('should throw error when required SMTP fields are missing', () => {
      const invalidConfig = {
        host: 'smtp.gmail.com'
        // Missing port and auth
      };

      expect(() => {
        new EmailService(invalidConfig);
      }).toThrow('Missing required SMTP configuration fields: auth, port');
    });

    test('should throw error when auth credentials are missing', () => {
      const invalidConfig = {
        host: 'smtp.gmail.com',
        port: 587,
        auth: {
          user: 'test@gmail.com'
          // Missing pass
        }
      };

      expect(() => {
        new EmailService(invalidConfig);
      }).toThrow('SMTP authentication credentials (user and pass) are required');
    });

    test('should throw error when port is invalid', () => {
      const invalidConfig = {
        ...validSMTPConfig,
        port: 'invalid'
      };

      expect(() => {
        new EmailService(invalidConfig);
      }).toThrow('SMTP port must be a positive number');
    });

    test('should set default secure value based on port', () => {
      const configPort465 = {
        host: 'smtp.gmail.com',
        port: 465,
        auth: {
          user: 'test@gmail.com',
          pass: 'testpassword'
        }
        // secure not specified
      };

      const emailService = new EmailService(configPort465);
      expect(emailService.smtpConfig.secure).toBe(true);
    });
  });

  describe('configureTransport', () => {
    test('should configure transport successfully with valid config', async () => {
      mockTransporter.verify.mockResolvedValue(true);
      
      const emailService = new EmailService(validSMTPConfig);
      const result = await emailService.configureTransport();
      
      expect(result).toBe(true);
      expect(emailService.isConfigured).toBe(true);
      expect(emailService.transporter).toBe(mockTransporter);
      expect(nodemailer.createTransport).toHaveBeenCalledWith({
        host: validSMTPConfig.host,
        port: validSMTPConfig.port,
        secure: validSMTPConfig.secure,
        auth: validSMTPConfig.auth,
        tls: {
          rejectUnauthorized: false
        },
        connectionTimeout: 10000,
        greetingTimeout: 5000,
        socketTimeout: 10000
      });
    });

    test('should handle authentication errors', async () => {
      const authError = new Error('Authentication failed');
      authError.code = 'EAUTH';
      mockTransporter.verify.mockRejectedValue(authError);
      
      const emailService = new EmailService(validSMTPConfig);
      
      await expect(emailService.configureTransport()).rejects.toThrow(
        ERROR_MESSAGES[ERROR_CODES.EMAIL_AUTH_ERROR]
      );
      
      expect(emailService.isConfigured).toBe(false);
      expect(emailService.transporter).toBeNull();
    });

    test('should handle connection errors', async () => {
      const connectionError = new Error('Connection refused');
      connectionError.code = 'ECONNECTION';
      mockTransporter.verify.mockRejectedValue(connectionError);
      
      const emailService = new EmailService(validSMTPConfig);
      
      await expect(emailService.configureTransport()).rejects.toThrow(
        ERROR_MESSAGES[ERROR_CODES.SMTP_CONNECTION_ERROR]
      );
      
      expect(emailService.isConfigured).toBe(false);
      expect(emailService.transporter).toBeNull();
    });

    test('should handle timeout errors', async () => {
      const timeoutError = new Error('Connection timeout');
      timeoutError.code = 'ETIMEDOUT';
      mockTransporter.verify.mockRejectedValue(timeoutError);
      
      const emailService = new EmailService(validSMTPConfig);
      
      await expect(emailService.configureTransport()).rejects.toThrow(
        ERROR_MESSAGES[ERROR_CODES.SMTP_CONNECTION_ERROR]
      );
    });

    test('should handle generic configuration errors', async () => {
      const genericError = new Error('Unknown error');
      mockTransporter.verify.mockRejectedValue(genericError);
      
      const emailService = new EmailService(validSMTPConfig);
      
      await expect(emailService.configureTransport()).rejects.toThrow(
        'Failed to configure email transport: Unknown error'
      );
    });
  });

  describe('_verifyConnection', () => {
    test('should handle specific authentication error (responseCode 535)', async () => {
      const authError = new Error('Authentication failed');
      authError.responseCode = 535;
      mockTransporter.verify.mockRejectedValue(authError);
      
      const emailService = new EmailService(validSMTPConfig);
      emailService.transporter = mockTransporter;
      
      await expect(emailService._verifyConnection()).rejects.toThrow(
        'SMTP authentication failed - invalid credentials'
      );
    });

    test('should handle connection refused error', async () => {
      const connectionError = new Error('Connection refused');
      connectionError.code = 'ECONNREFUSED';
      mockTransporter.verify.mockRejectedValue(connectionError);
      
      const emailService = new EmailService(validSMTPConfig);
      emailService.transporter = mockTransporter;
      
      await expect(emailService._verifyConnection()).rejects.toThrow(
        `Cannot connect to SMTP server ${validSMTPConfig.host}:${validSMTPConfig.port}`
      );
    });

    test('should handle host not found error', async () => {
      const hostError = new Error('Host not found');
      hostError.code = 'ENOTFOUND';
      mockTransporter.verify.mockRejectedValue(hostError);
      
      const emailService = new EmailService(validSMTPConfig);
      emailService.transporter = mockTransporter;
      
      await expect(emailService._verifyConnection()).rejects.toThrow(
        `Cannot connect to SMTP server ${validSMTPConfig.host}:${validSMTPConfig.port}`
      );
    });

    test('should throw error when transporter not initialized', async () => {
      const emailService = new EmailService(validSMTPConfig);
      
      await expect(emailService._verifyConnection()).rejects.toThrow(
        'Transporter not initialized'
      );
    });
  });

  describe('Utility methods', () => {
    test('isReady should return false when not configured', () => {
      const emailService = new EmailService(validSMTPConfig);
      expect(emailService.isReady()).toBe(false);
    });

    test('isReady should return true when configured', async () => {
      mockTransporter.verify.mockResolvedValue(true);
      
      const emailService = new EmailService(validSMTPConfig);
      await emailService.configureTransport();
      
      expect(emailService.isReady()).toBe(true);
    });

    test('getConfig should return configuration without password', () => {
      const emailService = new EmailService(validSMTPConfig);
      const config = emailService.getConfig();
      
      expect(config).toEqual({
        host: validSMTPConfig.host,
        port: validSMTPConfig.port,
        secure: validSMTPConfig.secure,
        user: validSMTPConfig.auth.user,
        configured: false
      });
      expect(config.pass).toBeUndefined();
    });

    test('reconfigure should update configuration and reconfigure transport', async () => {
      mockTransporter.verify.mockResolvedValue(true);
      
      const emailService = new EmailService(validSMTPConfig);
      
      const newConfig = {
        ...validSMTPConfig,
        host: 'smtp.outlook.com',
        port: 587
      };
      
      const result = await emailService.reconfigure(newConfig);
      
      expect(result).toBe(true);
      expect(emailService.smtpConfig).toEqual(newConfig);
      expect(emailService.isConfigured).toBe(true);
    });

    test('reconfigure should validate new configuration', async () => {
      const emailService = new EmailService(validSMTPConfig);
      
      const invalidConfig = {
        host: 'smtp.outlook.com'
        // Missing required fields
      };
      
      await expect(emailService.reconfigure(invalidConfig)).rejects.toThrow(
        'Missing required SMTP configuration fields'
      );
    });
  });

  describe('formatPayslipContent', () => {
    let validPayslipData;

    beforeEach(() => {
      validPayslipData = {
        employeeId: 'EMP001',
        employeeName: 'John Doe',
        location: 'Mumbai',
        designation: 'Software Engineer',
        earnings: {
          basic: 50000,
          allowances: 10000,
          overtime: 5000,
          total: 65000
        },
        deductions: {
          tax: 8000,
          insurance: 2000,
          providentFund: 3000,
          total: 13000
        },
        grossSalary: 65000,
        totalDeductions: 13000,
        netPay: 52000
      };
    });

    test('should format complete payslip data correctly', () => {
      const emailService = new EmailService(validSMTPConfig);
      const result = emailService.formatPayslipContent(validPayslipData);

      expect(result).toContain('Dear John Doe,');
      expect(result).toContain('Employee ID: EMP001');
      expect(result).toContain('Name: John Doe');
      expect(result).toContain('Location: Mumbai');
      expect(result).toContain('Designation: Software Engineer');
      expect(result).toContain('Basic Salary: ₹50000.00');
      expect(result).toContain('Allowances: ₹10000.00');
      expect(result).toContain('Overtime Pay: ₹5000.00');
      expect(result).toContain('Total Earnings: ₹65000.00');
      expect(result).toContain('Income Tax: ₹8000.00');
      expect(result).toContain('Insurance Premium: ₹2000.00');
      expect(result).toContain('Provident Fund: ₹3000.00');
      expect(result).toContain('Total Deductions: ₹13000.00');
      expect(result).toContain('Gross Salary: ₹65000.00');
      expect(result).toContain('Net Pay: ₹52000.00');
      expect(result).toContain('February 2026');
    });

    test('should handle decimal values correctly', () => {
      const payslipWithDecimals = {
        ...validPayslipData,
        earnings: {
          basic: 50000.75,
          allowances: 10000.25,
          overtime: 5000.50,
          total: 65001.50
        },
        netPay: 52001.50
      };

      const emailService = new EmailService(validSMTPConfig);
      const result = emailService.formatPayslipContent(payslipWithDecimals);

      expect(result).toContain('Basic Salary: ₹50000.75');
      expect(result).toContain('Allowances: ₹10000.25');
      expect(result).toContain('Overtime Pay: ₹5000.50');
      expect(result).toContain('Net Pay: ₹52001.50');
    });

    test('should handle zero values correctly', () => {
      const payslipWithZeros = {
        ...validPayslipData,
        earnings: {
          basic: 50000,
          allowances: 0,
          overtime: 0,
          total: 50000
        }
      };

      const emailService = new EmailService(validSMTPConfig);
      const result = emailService.formatPayslipContent(payslipWithZeros);

      expect(result).toContain('Allowances: ₹0.00');
      expect(result).toContain('Overtime Pay: ₹0.00');
    });

    test('should throw error when payslip data is null', () => {
      const emailService = new EmailService(validSMTPConfig);

      expect(() => {
        emailService.formatPayslipContent(null);
      }).toThrow('Payslip data is required');
    });

    test('should throw error when payslip data is undefined', () => {
      const emailService = new EmailService(validSMTPConfig);

      expect(() => {
        emailService.formatPayslipContent(undefined);
      }).toThrow('Payslip data is required');
    });

    test('should throw error when required employee fields are missing', () => {
      const incompleteData = {
        ...validPayslipData,
        employeeName: undefined,
        location: undefined
      };

      const emailService = new EmailService(validSMTPConfig);

      expect(() => {
        emailService.formatPayslipContent(incompleteData);
      }).toThrow('Missing required employee information: employeeName, location');
    });

    test('should throw error when earnings data is missing', () => {
      const dataWithoutEarnings = {
        ...validPayslipData,
        earnings: undefined
      };

      const emailService = new EmailService(validSMTPConfig);

      expect(() => {
        emailService.formatPayslipContent(dataWithoutEarnings);
      }).toThrow('Earnings and deductions data are required');
    });

    test('should throw error when deductions data is missing', () => {
      const dataWithoutDeductions = {
        ...validPayslipData,
        deductions: undefined
      };

      const emailService = new EmailService(validSMTPConfig);

      expect(() => {
        emailService.formatPayslipContent(dataWithoutDeductions);
      }).toThrow('Earnings and deductions data are required');
    });

    test('should throw error when financial fields are missing', () => {
      const dataWithoutFinancials = {
        ...validPayslipData,
        grossSalary: undefined,
        netPay: null
      };

      const emailService = new EmailService(validSMTPConfig);

      expect(() => {
        emailService.formatPayslipContent(dataWithoutFinancials);
      }).toThrow('Missing required financial data: grossSalary, netPay');
    });

    test('should handle non-numeric values in currency formatting', () => {
      const dataWithInvalidNumbers = {
        ...validPayslipData,
        earnings: {
          basic: 'invalid',
          allowances: null,
          overtime: undefined,
          total: 65000
        }
      };

      const emailService = new EmailService(validSMTPConfig);
      const result = emailService.formatPayslipContent(dataWithInvalidNumbers);

      expect(result).toContain('Basic Salary: ₹0.00');
      expect(result).toContain('Allowances: ₹0.00');
      expect(result).toContain('Overtime Pay: ₹0.00');
    });

    test('should include proper email structure and formatting', () => {
      const emailService = new EmailService(validSMTPConfig);
      const result = emailService.formatPayslipContent(validPayslipData);

      expect(result).toContain('EMPLOYEE INFORMATION');
      expect(result).toContain('====================');
      expect(result).toContain('EARNINGS BREAKDOWN');
      expect(result).toContain('DEDUCTIONS BREAKDOWN');
      expect(result).toContain('SALARY SUMMARY');
      expect(result).toContain('==============');
      expect(result).toContain('This is an automated email');
      expect(result).toContain('Best regards,');
      expect(result).toContain('Payroll Department');
    });
  });

  describe('sendPayslipEmail', () => {
    let emailService;
    let validPayslipData;

    beforeEach(async () => {
      mockTransporter.verify.mockResolvedValue(true);
      mockTransporter.sendMail.mockResolvedValue({ messageId: 'test-message-id' });
      
      emailService = new EmailService(validSMTPConfig);
      await emailService.configureTransport();

      validPayslipData = {
        employeeId: 'EMP001',
        employeeName: 'John Doe',
        location: 'Mumbai',
        designation: 'Software Engineer',
        earnings: {
          basic: 50000,
          allowances: 10000,
          overtime: 5000,
          total: 65000
        },
        deductions: {
          tax: 8000,
          insurance: 2000,
          providentFund: 3000,
          total: 13000
        },
        grossSalary: 65000,
        totalDeductions: 13000,
        netPay: 52000
      };
    });

    test('should send email successfully with valid data', async () => {
      const recipientEmail = 'john.doe@company.com';
      
      const result = await emailService.sendPayslipEmail(recipientEmail, validPayslipData);
      
      expect(result).toBe(true);
      expect(mockTransporter.sendMail).toHaveBeenCalledWith({
        from: 'rsunkara03@gmail.com',
        to: recipientEmail,
        subject: 'Employee Payslip Details - February 2026',
        text: expect.stringContaining('Dear John Doe,'),
        headers: {
          'X-Priority': '3',
          'X-MSMail-Priority': 'Normal',
          'X-Mailer': 'Payslip Automation System'
        }
      });
    });

    test('should throw error when service is not configured', async () => {
      const unconfiguredService = new EmailService(validSMTPConfig);
      
      await expect(unconfiguredService.sendPayslipEmail('test@example.com', validPayslipData))
        .rejects.toThrow('Email service is not configured. Call configureTransport() first.');
    });

    test('should throw error when recipient email is missing', async () => {
      await expect(emailService.sendPayslipEmail('', validPayslipData))
        .rejects.toThrow('Recipient email address is required');
      
      await expect(emailService.sendPayslipEmail(null, validPayslipData))
        .rejects.toThrow('Recipient email address is required');
    });

    test('should throw error when payslip data is missing', async () => {
      await expect(emailService.sendPayslipEmail('test@example.com', null))
        .rejects.toThrow('Payslip data is required');
      
      await expect(emailService.sendPayslipEmail('test@example.com', undefined))
        .rejects.toThrow('Payslip data is required');
    });

    test('should throw error when recipient email format is invalid', async () => {
      await expect(emailService.sendPayslipEmail('invalid-email', validPayslipData))
        .rejects.toThrow('Invalid recipient email format');
      
      await expect(emailService.sendPayslipEmail('test@', validPayslipData))
        .rejects.toThrow('Invalid recipient email format');
      
      await expect(emailService.sendPayslipEmail('@example.com', validPayslipData))
        .rejects.toThrow('Invalid recipient email format');
    });

    test('should handle envelope errors', async () => {
      const envelopeError = new Error('Invalid envelope');
      envelopeError.code = 'EENVELOPE';
      mockTransporter.sendMail.mockRejectedValue(envelopeError);
      
      await expect(emailService.sendPayslipEmail('test@example.com', validPayslipData))
        .rejects.toThrow('Invalid email addresses in sender or recipient');
    });

    test('should handle message format errors', async () => {
      const messageError = new Error('Invalid message');
      messageError.code = 'EMESSAGE';
      mockTransporter.sendMail.mockRejectedValue(messageError);
      
      await expect(emailService.sendPayslipEmail('test@example.com', validPayslipData))
        .rejects.toThrow('Invalid email message format');
    });

    test('should handle client errors (4xx)', async () => {
      const clientError = new Error('Client error');
      clientError.responseCode = 421;
      clientError.response = 'Service not available';
      mockTransporter.sendMail.mockRejectedValue(clientError);
      
      await expect(emailService.sendPayslipEmail('test@example.com', validPayslipData))
        .rejects.toThrow('Email sending failed: Service not available');
    });

    test('should handle server errors (5xx)', async () => {
      const serverError = new Error('Server error');
      serverError.responseCode = 550;
      serverError.response = 'Mailbox unavailable';
      mockTransporter.sendMail.mockRejectedValue(serverError);
      
      await expect(emailService.sendPayslipEmail('test@example.com', validPayslipData))
        .rejects.toThrow('SMTP server error: Mailbox unavailable');
    });

    test('should handle network connection errors', async () => {
      const networkError = new Error('Connection failed');
      networkError.code = 'ECONNECTION';
      mockTransporter.sendMail.mockRejectedValue(networkError);
      
      await expect(emailService.sendPayslipEmail('test@example.com', validPayslipData))
        .rejects.toThrow('Email sending failed');
    });

    test('should handle timeout errors', async () => {
      const timeoutError = new Error('Timeout');
      timeoutError.code = 'ETIMEDOUT';
      mockTransporter.sendMail.mockRejectedValue(timeoutError);
      
      await expect(emailService.sendPayslipEmail('test@example.com', validPayslipData))
        .rejects.toThrow('Email sending failed');
    });

    test('should handle host not found errors', async () => {
      const hostError = new Error('Host not found');
      hostError.code = 'ENOTFOUND';
      mockTransporter.sendMail.mockRejectedValue(hostError);
      
      await expect(emailService.sendPayslipEmail('test@example.com', validPayslipData))
        .rejects.toThrow('Email sending failed');
    });

    test('should handle generic sending errors', async () => {
      const genericError = new Error('Unknown sending error');
      mockTransporter.sendMail.mockRejectedValue(genericError);
      
      await expect(emailService.sendPayslipEmail('test@example.com', validPayslipData))
        .rejects.toThrow('Email sending failed: Unknown sending error');
    });

    test('should include formatted payslip content in email', async () => {
      const recipientEmail = 'test@example.com';
      
      await emailService.sendPayslipEmail(recipientEmail, validPayslipData);
      
      const sentEmail = mockTransporter.sendMail.mock.calls[0][0];
      expect(sentEmail.text).toContain('Dear John Doe,');
      expect(sentEmail.text).toContain('Employee ID: EMP001');
      expect(sentEmail.text).toContain('Basic Salary: ₹50000.00');
      expect(sentEmail.text).toContain('Net Pay: ₹52000.00');
    });

    test('should use correct sender address and subject', async () => {
      const recipientEmail = 'test@example.com';
      
      await emailService.sendPayslipEmail(recipientEmail, validPayslipData);
      
      const sentEmail = mockTransporter.sendMail.mock.calls[0][0];
      expect(sentEmail.from).toBe('rsunkara03@gmail.com');
      expect(sentEmail.subject).toBe('Employee Payslip Details - February 2026');
    });

    test('should include proper email headers', async () => {
      const recipientEmail = 'test@example.com';
      
      await emailService.sendPayslipEmail(recipientEmail, validPayslipData);
      
      const sentEmail = mockTransporter.sendMail.mock.calls[0][0];
      expect(sentEmail.headers).toEqual({
        'X-Priority': '3',
        'X-MSMail-Priority': 'Normal',
        'X-Mailer': 'Payslip Automation System'
      });
    });

    test('should log successful email sending', async () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
      const recipientEmail = 'test@example.com';
      
      await emailService.sendPayslipEmail(recipientEmail, validPayslipData);
      
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining(`Email sent successfully to ${recipientEmail}`)
      );
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('Message ID: test-message-id')
      );
      
      consoleSpy.mockRestore();
    });

    test('should handle payslip data formatting errors', async () => {
      const invalidPayslipData = {
        // Missing required fields
        employeeId: 'EMP001'
      };
      
      await expect(emailService.sendPayslipEmail('test@example.com', invalidPayslipData))
        .rejects.toThrow('Missing required employee information');
    });
  });

  describe('Edge cases', () => {
    test('should handle null SMTP config', () => {
      expect(() => {
        new EmailService(null);
      }).toThrow('SMTP configuration is required');
    });

    test('should handle empty auth object', () => {
      const invalidConfig = {
        host: 'smtp.gmail.com',
        port: 587,
        auth: {}
      };

      expect(() => {
        new EmailService(invalidConfig);
      }).toThrow('SMTP authentication credentials (user and pass) are required');
    });

    test('should handle zero port', () => {
      const invalidConfig = {
        ...validSMTPConfig,
        port: 0
      };

      expect(() => {
        new EmailService(invalidConfig);
      }).toThrow('SMTP port must be a positive number');
    });

    test('should handle negative port', () => {
      const invalidConfig = {
        ...validSMTPConfig,
        port: -1
      };

      expect(() => {
        new EmailService(invalidConfig);
      }).toThrow('SMTP port must be a positive number');
    });
  });
});