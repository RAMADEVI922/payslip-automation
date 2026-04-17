# Design Document: Payslip Automation System

## Overview

The Payslip Automation System is a Node.js application designed to automate the processing and distribution of employee payslips from Excel data. The system provides a streamlined workflow for validating employee credentials, retrieving payslip information from Excel sheets, and delivering formatted payslip details via email.

### Core Functionality

The system processes employee payslip requests through a three-stage pipeline:

1. **Input Collection & Validation**: Accepts employee name and email, validates format and credentials against employee directory
2. **Data Retrieval**: Fetches complete payslip details from Excel wage sheets using validated employee ID
3. **Email Delivery**: Sends formatted payslip information via email using Nodemailer

### Key Benefits

- **Automated Processing**: Eliminates manual payslip distribution tasks
- **Secure Validation**: Ensures only authorized employees receive payslip data
- **Reliable Delivery**: Uses established email infrastructure for consistent delivery
- **Extensible Design**: Modular architecture supports future enhancements like CLI, web interface, and PDF generation

## Architecture

The system follows a modular, service-oriented architecture with clear separation of concerns:

```mermaid
graph TD
    A[User Input] --> B[Input Validator]
    B --> C[Employee Directory Lookup]
    C --> D[Excel Reader Service]
    D --> E[Payslip Data Processor]
    E --> F[Email Service]
    F --> G[Email Delivery]
    
    H[Excel File] --> D
    I[Configuration] --> F
    
    subgraph "Core Services"
        B
        C
        D
        E
        F
    end
    
    subgraph "External Dependencies"
        H
        I
        J[SMTP Server]
    end
    
    F --> J
```

### Architectural Principles

- **Single Responsibility**: Each module handles one specific concern
- **Dependency Injection**: Services receive dependencies rather than creating them
- **Error Boundaries**: Each layer handles its own error scenarios
- **Configuration-Driven**: External configuration for email settings and file paths

## Components and Interfaces

### 1. Excel Reader Service

**Purpose**: Handles all Excel file operations including reading employee directory and wage sheet data.

**Interface**:
```javascript
class ExcelReaderService {
  constructor(filePath)
  
  // Read employee directory from Sheet1
  getEmployeeDirectory(): Promise<EmployeeRecord[]>
  
  // Get payslip data for specific employee ID
  getPayslipData(employeeId: string): Promise<PayslipData>
  
  // Validate file and sheet existence
  validateFile(): Promise<boolean>
}
```

**Dependencies**: 
- `xlsx` or `ExcelJS` library for Excel processing
- File system access for reading Excel files

### 2. Validation Service

**Purpose**: Validates user input and employee credentials against the employee directory.

**Interface**:
```javascript
class ValidationService {
  constructor(excelReaderService)
  
  // Validate email format
  validateEmailFormat(email: string): boolean
  
  // Validate employee credentials and return employee ID
  validateEmployee(name: string, email: string): Promise<string>
  
  // Validate required input fields
  validateInputs(name: string, email: string): ValidationResult
}
```

**Dependencies**:
- ExcelReaderService for employee directory access
- Email validation utilities

### 3. Email Service

**Purpose**: Handles email composition and delivery using Nodemailer.

**Interface**:
```javascript
class EmailService {
  constructor(smtpConfig)
  
  // Send payslip email to employee
  sendPayslipEmail(employeeEmail: string, payslipData: PayslipData): Promise<boolean>
  
  // Format payslip data for email body
  formatPayslipContent(payslipData: PayslipData): string
  
  // Configure SMTP transport
  configureTransport(config: SMTPConfig): void
}
```

**Dependencies**:
- Nodemailer for email delivery
- SMTP server configuration

### 4. Main Application Controller

**Purpose**: Orchestrates the entire payslip processing workflow.

**Interface**:
```javascript
class PayslipController {
  constructor(excelReader, validator, emailService)
  
  // Main processing workflow
  processPayslipRequest(name: string, email: string): Promise<ProcessResult>
  
  // Initialize all services
  initialize(): Promise<void>
  
  // Handle errors and logging
  handleError(error: Error): ErrorResponse
}
```

## Data Models

### Employee Record
```javascript
interface EmployeeRecord {
  id: string;           // Employee ID from directory
  name: string;         // Employee full name
  email: string;        // Employee email address
}
```

### Payslip Data
```javascript
interface PayslipData {
  employeeId: string;
  employeeName: string;
  location: string;
  designation: string;
  earnings: {
    basic: number;
    allowances: number;
    overtime: number;
    total: number;
  };
  deductions: {
    tax: number;
    insurance: number;
    providentFund: number;
    total: number;
  };
  grossSalary: number;
  totalDeductions: number;
  netPay: number;
}
```

### Configuration Models
```javascript
interface SMTPConfig {
  host: string;
  port: number;
  secure: boolean;
  auth: {
    user: string;
    pass: string;
  };
}

interface AppConfig {
  excelFilePath: string;
  smtp: SMTPConfig;
  emailTemplate: {
    subject: string;
    senderEmail: string;
  };
}
```

### Error Response Models
```javascript
interface ErrorResponse {
  success: false;
  error: string;
  code: string;
}

interface SuccessResponse {
  success: true;
  message: string;
  data?: any;
}
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Excel File Processing

*For any* valid Excel file with required sheets (Sheet1 and Wage Sheet), the Excel Reader should successfully load the file and read data from both sheets without errors.

**Validates: Requirements 1.1, 1.2, 1.3**

### Property 2: Input Validation

*For any* user input consisting of name and email fields, the system should accept valid inputs and reject invalid inputs with appropriate error messages.

**Validates: Requirements 2.1, 2.2, 2.4**

### Property 3: Email Format Validation

*For any* email string, the validator should correctly identify valid email formats and reject invalid formats with the error message "Invalid email format".

**Validates: Requirements 2.3**

### Property 4: Employee Credential Validation

*For any* name and email combination, when both match an employee record in the directory, the validator should return the corresponding employee ID.

**Validates: Requirements 3.1, 3.2**

### Property 5: Case-Insensitive Name Matching

*For any* employee name in different cases (upper, lower, mixed), the validator should successfully match the name against the employee directory regardless of case.

**Validates: Requirements 3.4**

### Property 6: Exact Email Matching

*For any* email address, the validator should perform exact, case-sensitive matching against the employee directory.

**Validates: Requirements 3.5**

### Property 7: Complete Payslip Data Retrieval

*For any* valid employee ID, the Excel Reader should retrieve all required payslip fields including employee details (name, ID, location, designation) and financial data (earnings, deductions, gross salary, total deductions, net pay).

**Validates: Requirements 4.1, 4.2, 4.3**

### Property 8: Email Delivery Configuration

*For any* email sent by the system, it should use the configured sender address "rsunkara03@gmail.com" and the correct subject line "Employee Payslip Details - February 2026".

**Validates: Requirements 5.1, 5.3**

### Property 9: Email Recipient Accuracy

*For any* validated employee, the email should be sent to their exact email address as stored in the employee directory.

**Validates: Requirements 5.2**

### Property 10: Email Content Completeness

*For any* payslip email, the email body should contain all required employee information (name, ID, location, designation) and all financial data (earnings, deductions, gross salary, total deductions, net pay).

**Validates: Requirements 5.4, 5.5**

### Property 11: Success Message Display

*For any* successful email delivery, the system should display the message "Email sent successfully".

**Validates: Requirements 5.7**

### Property 12: Error Handling Resilience

*For any* file system error or network error during processing, the system should handle the error gracefully and provide appropriate error messages.

**Validates: Requirements 6.2, 6.3**

### Property 13: Input Validation Priority

*For any* user request, input validation should complete successfully before any data processing begins.

**Validates: Requirements 6.4**

### Property 14: Error Logging

*For any* error that occurs during system operation, the error should be logged with sufficient detail for debugging purposes.

**Validates: Requirements 6.5**

### Property 15: CLI Input Processing (Optional Enhancement)

*For any* CLI implementation, the system should accept employee name and email as command-line arguments and process them correctly.

**Validates: Requirements 8.1**

### Property 16: Web Form Input Processing (Optional Enhancement)

*For any* web interface implementation, the HTML form should accept employee name and email inputs and submit them for processing.

**Validates: Requirements 8.2**

### Property 17: HTML Email Formatting (Optional Enhancement)

*For any* payslip email when HTML formatting is enabled, the email body should be formatted as valid HTML containing all payslip information.

**Validates: Requirements 8.3**

### Property 18: PDF Attachment Generation (Optional Enhancement)

*For any* payslip email when PDF generation is enabled, a properly formatted PDF file containing all payslip information should be attached to the email.

**Validates: Requirements 8.4, 8.5**

## Error Handling

The system implements comprehensive error handling across all components:

### Error Categories

1. **File System Errors**
   - Missing Excel files: "Excel file not found"
   - Missing required sheets: "Required sheet not found"
   - File access permissions issues

2. **Validation Errors**
   - Invalid email format: "Invalid email format"
   - Missing required inputs: Field-specific validation messages
   - Invalid credentials: "Invalid Name or Email ID"

3. **Data Processing Errors**
   - Employee not found in wage sheet: "Employee payslip data not found"
   - Corrupted or malformed Excel data

4. **Network and Email Errors**
   - SMTP connection failures: "Email sending failed"
   - Authentication errors with email service
   - Network timeout issues

### Error Handling Strategy

- **Graceful Degradation**: System continues operation where possible
- **Descriptive Messages**: All errors include clear, actionable messages
- **Logging**: All errors are logged with context for debugging
- **User-Friendly**: Error messages are appropriate for end users
- **Recovery**: System provides guidance on how to resolve issues

### Error Response Format

```javascript
interface ErrorResponse {
  success: false;
  error: string;        // User-friendly error message
  code: string;         // Error code for programmatic handling
  timestamp: string;    // When the error occurred
  context?: any;        // Additional context for debugging
}
```

## Testing Strategy

The testing approach combines unit testing and property-based testing to ensure comprehensive coverage and correctness validation.

### Property-Based Testing

**Library**: Use `fast-check` for JavaScript property-based testing
**Configuration**: Minimum 100 iterations per property test
**Coverage**: Each correctness property implemented as a single property-based test

**Property Test Examples**:

```javascript
// Property 3: Email Format Validation
// Feature: payslip-automation, Property 3: Email format validation
test('email validation property', () => {
  fc.assert(fc.property(
    fc.emailAddress(),
    fc.string().filter(s => !isValidEmail(s)),
    (validEmail, invalidEmail) => {
      expect(validator.validateEmailFormat(validEmail)).toBe(true);
      expect(validator.validateEmailFormat(invalidEmail)).toBe(false);
    }
  ), { numRuns: 100 });
});

// Property 7: Complete Payslip Data Retrieval  
// Feature: payslip-automation, Property 7: Complete payslip data retrieval
test('payslip data completeness property', () => {
  fc.assert(fc.property(
    fc.string(), // employee ID
    (employeeId) => {
      const payslipData = excelReader.getPayslipData(employeeId);
      expect(payslipData).toHaveProperty('employeeName');
      expect(payslipData).toHaveProperty('employeeId');
      expect(payslipData).toHaveProperty('location');
      expect(payslipData).toHaveProperty('designation');
      expect(payslipData).toHaveProperty('earnings');
      expect(payslipData).toHaveProperty('deductions');
      expect(payslipData).toHaveProperty('grossSalary');
      expect(payslipData).toHaveProperty('totalDeductions');
      expect(payslipData).toHaveProperty('netPay');
    }
  ), { numRuns: 100 });
});
```

### Unit Testing

**Focus Areas**:
- Specific examples demonstrating correct behavior
- Edge cases and error conditions
- Integration points between components
- Mock external dependencies (file system, SMTP)

**Unit Test Examples**:

```javascript
// Edge case: Missing Excel file
test('should return error when Excel file is missing', async () => {
  const result = await payslipController.processPayslipRequest('John Doe', 'john@example.com');
  expect(result.success).toBe(false);
  expect(result.error).toBe('Excel file not found');
});

// Edge case: Invalid credentials
test('should return error for invalid employee credentials', async () => {
  const result = await validator.validateEmployee('Invalid Name', 'invalid@email.com');
  expect(result.success).toBe(false);
  expect(result.error).toBe('Invalid Name or Email ID');
});

// Integration test: Complete workflow
test('should successfully process valid payslip request', async () => {
  const result = await payslipController.processPayslipRequest('John Doe', 'john.doe@company.com');
  expect(result.success).toBe(true);
  expect(result.message).toBe('Email sent successfully');
});
```

### Testing Configuration

- **Test Framework**: Jest for both unit and property-based tests
- **Mocking**: Mock file system operations and SMTP for isolated testing
- **Coverage**: Aim for 90%+ code coverage across all modules
- **CI/CD**: Automated testing on all commits and pull requests

### Test Data Management

- **Sample Excel Files**: Create test fixtures with various employee data scenarios
- **Mock SMTP**: Use nodemailer test accounts for email testing
- **Property Generators**: Custom generators for employee records and payslip data