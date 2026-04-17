# Payslip Automation System

A Node.js application that automates the processing and distribution of employee payslips from Excel data using a command-line interface.

## Features

- **Excel File Processing**: Reads employee data and payslip information from Excel files with multiple sheets
- **Employee Validation**: Validates employee credentials (name and email) against employee directory
- **Payslip Retrieval**: Fetches detailed payslip data from Wage Sheet including earnings and deductions
- **Email Delivery**: Sends formatted payslip details via email using Nodemailer with SMTP
- **CLI Interface**: Interactive command-line interface for user input
- **Error Handling**: Comprehensive error handling with descriptive messages for all failure scenarios
- **Modular Architecture**: Clean separation of concerns with service-oriented design
- **Extensible Design**: Dependency injection enables easy testing and service swapping

## Project Structure

```
payslip-automation/
├── src/
│   ├── controllers/       # PayslipController orchestrating the workflow
│   ├── services/          # Business logic services
│   │   ├── ExcelReaderService.js      # Excel file operations
│   │   ├── ValidationService.js       # Employee credential validation
│   │   └── EmailService.js            # Email composition and delivery
│   ├── models/            # Data models and response utilities
│   │   ├── constants.js               # Error codes and constants
│   │   ├── responses.js               # Response object factories
│   │   └── types.js                   # Type definitions
│   └── app.js            # Main CLI application entry point
├── tests/                 # Unit and integration tests
├── config/               # Configuration files
├── .env.example          # Environment variables template
├── jest.config.js        # Jest testing configuration
├── package.json          # Project dependencies and scripts
└── README.md            # This file
```

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd payslip-automation
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   # Copy the example file
   cp .env.example .env
   
   # Edit .env and add your SMTP credentials
   # For Gmail: use App Password if 2FA is enabled
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=your_email@gmail.com
   SMTP_PASS=your_app_password
   ```

4. **Prepare Excel file**
   - Place your Excel file with employee data in the project root or configured path
   - Required sheets:
     - **Sheet1** or **Sheet2**: Employee directory with columns: Employee ID, Name, Email
     - **Wage Sheet**: Payslip data with columns for earnings and deductions

## Usage

### Running the Application

Start the interactive CLI application:
```bash
npm start
```

The application will:
1. Initialize and validate the Excel file
2. Configure the email service
3. Prompt for employee name and email address
4. Validate credentials against the employee directory
5. Retrieve payslip data from the Wage Sheet
6. Send formatted payslip email
7. Allow processing additional payslips or exit

### Example Interaction

```
========================================
  Payslip Automation System
  Employee Payslip Processing
========================================

Please provide your employee details to receive your payslip.

System initialized successfully.

Enter Employee Name: John Doe
Enter Email ID: john.doe@example.com

Processing payslip request...

✓ SUCCESS: Email sent successfully
----------------------------------------

Do you want to process another payslip? (yes/no): no

========================================
Thank you for using Payslip Automation
========================================
```

## Testing

### Run all tests
```bash
npm test
```

### Run tests in watch mode
```bash
npm run test:watch
```

### Generate coverage report
```bash
npm run test:coverage
```

Test files are located in:
- `src/controllers/PayslipController.test.js` - Controller tests
- `src/services/EmailService.test.js` - Email service tests
- `src/services/ExcelReaderService.test.js` - Excel service tests
- `src/services/ValidationService.test.js` - Validation service tests
- `src/models/types.test.js` - Type validation tests
- `tests/setup.test.js` - System integration tests

## Configuration

### Default Configuration (config/default.js)

```javascript
{
  excel: {
    filePath: './babai_excel_sheet.xlsx',
    employeeDirectorySheet: 'Sheet1',
    wageSheet: 'Wage Sheet'
  },
  email: {
    smtp: {
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: process.env.SMTP_PORT || 587,
      secure: false,
      auth: {
        user: process.env.SMTP_USER || 'rsunkara03@gmail.com',
        pass: process.env.SMTP_PASS || ''
      }
    },
    template: {
      subject: 'Employee Payslip Details - February 2026',
      senderEmail: 'rsunkara03@gmail.com'
    }
  }
}
```

### Environment Variables (.env)

| Variable | Description | Default |
|----------|-------------|---------|
| `SMTP_HOST` | SMTP server hostname | `smtp.gmail.com` |
| `SMTP_PORT` | SMTP server port | `587` |
| `SMTP_USER` | SMTP authentication username | - |
| `SMTP_PASS` | SMTP authentication password/app-password | - |
| `NODE_ENV` | Application environment | `development` |
| `LOG_LEVEL` | Logging level | `info` |
| `EXCEL_FILE_PATH` | Path to Excel file | `./babai_excel_sheet.xlsx` |

## Excel File Format

### Sheet1 (Employee Directory)
| Employee ID | Name | Email |
|------------|------|-------|
| EMP001 | John Doe | john@example.com |
| EMP002 | Jane Smith | jane@example.com |

### Wage Sheet (Payslip Data)
| Emp Code | Emp Name | Basic | DA | LWW | NAFH | Bonus | OT Amount | Gross | EPF | ESI | Canteen | PT | Total Deduction | Net Pay |
|----------|----------|-------|----|----|------|-------|-----------|-------|-----|-----|---------|----|-----------------|---------| 
| EMP001 | John Doe | 20000 | 5000 | 2000 | 500 | 0 | 1000 | 28500 | 1800 | 500 | 200 | 0 | 2500 | 26000 |

## Core Components

### PayslipController
Orchestrates the entire payslip processing workflow:
- Initializes all services
- Validates employee credentials
- Retrieves payslip data
- Sends email with payslip

**Main Method**: `processPayslip(employeeName, employeeEmail)`

### ExcelReaderService
Handles Excel file operations:
- Validates file existence and structure
- Reads employee directory
- Retrieves payslip data by Employee ID
- Extracts financial information

**Key Methods**:
- `validateFile()` - Verify Excel file and required sheets
- `getEmployeeDirectory()` - Get list of all employees
- `getPayslipData(employeeId)` - Get payslip for specific employee

### ValidationService
Validates user inputs and employee credentials:
- Email format validation
- Required field validation
- Employee credential verification
- Case-insensitive name matching
- Exact email address matching

**Key Methods**:
- `validateInputs(name, email)` - Validate user inputs
- `validateEmployee(name, email)` - Verify against employee directory
- `validateEmailFormat(email)` - Check email format

### EmailService
Handles email composition and delivery:
- SMTP transport configuration
- Email template formatting
- Payslip data formatting
- Email sending with error handling

**Key Methods**:
- `configureTransport()` - Set up email service
- `formatPayslipContent(payslipData)` - Format payslip data for email
- `sendPayslipEmail(recipientEmail, payslipData)` - Send email

## Error Handling

The system handles various error scenarios:

| Error | Message | Handling |
|-------|---------|----------|
| Invalid credentials | "Invalid Name or Email ID" | Return user-friendly error |
| Invalid email format | "Invalid email format" | Validate before processing |
| File not found | "Excel file not found" | Check file path and existence |
| Missing sheet | "Required sheet not found" | Verify Excel structure |
| Employee not found | "Employee not found in directory" | Check employee directory |
| SMTP error | "Email authentication failed" | Verify SMTP credentials |
| Email sending fail | "Email sending failed" | Check network connectivity |

## Dependencies

### Production
- **xlsx** (v0.18.5) - Read and parse Excel files
- **nodemailer** (v8.0.5) - Send emails via SMTP

### Development
- **jest** (v29.7.0) - Testing framework
- **fast-check** (v3.15.0) - Property-based testing
- **@types/jest** (v29.5.8) - Jest type definitions
- **@types/nodemailer** (v6.4.14) - Nodemailer type definitions

## Requirements

- **Node.js**: 14.0.0 or higher
- **npm**: 6.0.0 or higher
- **Excel File**: With employee directory and wage sheet data
- **SMTP Configuration**: Valid SMTP server credentials for email delivery

### Gmail SMTP Setup

For Gmail accounts:
1. Enable "Less secure app access" in Account settings
   - OR use an App Password (recommended if 2FA is enabled)
2. Add credentials to `.env`:
   ```
   SMTP_USER=your_email@gmail.com
   SMTP_PASS=your_app_password
   ```

## Performance Considerations

- Excel file is loaded once during initialization
- Services use dependency injection for efficient testing
- No memory leaks with proper resource cleanup
- Email sending is handled asynchronously
- Timeout configuration (default: 30 seconds)

## Security

- Password and sensitive data stored in environment variables
- No hardcoded credentials in source code
- SMTP credentials not logged or displayed
- Email addresses validated before sending

## Future Enhancements

- [ ] PDF attachment generation for payslips
- [ ] HTML email template support
- [ ] Multiple SMTP provider support
- [ ] Batch processing mode for multiple employees
- [ ] Database integration for employee data
- [ ] Web UI for payslip requests
- [ ] Multi-month payslip support
- [ ] Payslip history tracking
- [ ] Admin dashboard
- [ ] Detailed audit logs

## Contributing

1. Create a feature branch
2. Make your changes
3. Run tests: `npm test`
4. Commit with descriptive messages
5. Create a pull request

## License

MIT

## Support

For issues or questions:
1. Check the error message in the console
2. Verify Excel file structure and path
3. Confirm SMTP credentials are correct
4. Check network connectivity
5. Review the logs for detailed error information

## Version

1.0.0 - Initial release with basic payslip automation functionality

---

**Last Updated**: February 2026