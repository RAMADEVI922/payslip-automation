// Default configuration for the Payslip Automation System
module.exports = {
  // Excel file configuration
  excel: {
    filePath: './babai_excel_sheet.xlsx',
    employeeDirectorySheet: 'Sheet1',
    wageSheet: 'Wage Sheet'
  },

  // Email configuration
  email: {
    smtp: {
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: false, // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER || 'rsunkara03@gmail.com',
        pass: process.env.SMTP_PASS || (process.env.NODE_ENV === 'development' ? 'test_password_dev_mode' : '')
      }
    },
    template: {
      subject: 'Employee Payslip Details - February 2026',
      senderEmail: 'rsunkara03@gmail.com'
    }
  },

  // Application settings
  app: {
    logLevel: process.env.LOG_LEVEL || 'info',
    environment: process.env.NODE_ENV || 'development',
    // Allow test mode to skip SMTP validation
    testMode: process.env.TEST_MODE !== 'false'
  }
};