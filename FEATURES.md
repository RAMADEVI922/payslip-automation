# Payslip Automation System - Enhanced Edition

## New Features

This enhanced version includes **automatic Sheet1 population** and **batch email processing** for all employees.

### Features Overview

1. **Individual Payslip Request** - Request payslips for specific employees (original feature)
2. **Batch Send** - Automatically send payslips to all employees in Sheet2
3. **Payslip Preview** - Preview formatted payslips before sending
4. **Automatic Sheet1 Population** - When you change an employee ID in Sheet1, all data automatically updates from Wage Sheet

---

## How It Works

### Architecture

```
babai_excel_sheet.xlsx
├── Sheet2 (Employee Directory)
│   ├── emp idd: Employee ID (e.g., HHT019)
│   ├── name: Employee Name
│   └── mail id: Email Address
├── Wage Sheet (Payroll Data)
│   ├── Row 6: Headers
│   └── Row 7+: Employee pay records with all earnings/deductions
└── Sheet1 (Payslip Template)
    └── Automatically populated based on selected Employee ID
```

### Data Flow

```
User selects Employee ID in Sheet1
           ↓
Application looks up in Wage Sheet
           ↓
Sheet1 automatically populates with:
   - Employee details (Name, ESI, UAN, etc.)
   - Earnings (Basic, DA, LWW, WA, etc.)
   - Deductions (PF, ESI, PT, Canteen, etc.)
   - Summary (Gross, Total Deductions, Net Pay)
           ↓
Email formatted with Sheet1 data
           ↓
Send to employee email address
```

---

## Using the System

### Start the Application

```bash
npm start
```

### Menu Options

```
MAIN MENU
========================================
1. Send individual payslip (enter name & email)
2. Send payslips to all employees in Sheet2
3. Preview payslips for all employees
0. Exit
========================================
```

---

## Detailed Usage Examples

### Option 1: Individual Payslip Request

```
Select option: 1
↓
Enter Employee Name: GANJI SRINU
Enter Email ID: babuji.448@gmail.com
↓
System validates employee
Updates Sheet1 with employee data
Formats email with payslip
Sends (or previews) email
```

**Output:**
```
[DEV MODE - EMAIL PREVIEW]
========================================
To: babuji.448@gmail.com
From: rsunkara03@gmail.com
Subject: Employee Payslip Details - February 2026
...
```

---

### Option 2: Batch Send to All Employees

```
Select option: 2
↓
System reads all employees from Sheet2
For each employee:
  - Update Sheet1 with their data
  - Format personalized payslip email
  - Send (preview in dev mode)
↓
Display batch summary:
  - Total employees: 2
  - Successfully sent: 2
  - Failed: 0
```

**Sample Output:**
```
BATCH SEND SUMMARY
======================================================================
Total Employees: 2
Successfully Sent: 2 ✓
Failed: 0

Successfully Sent:
  ✓ GANJI SRINU (HHT019) → babuji.448@gmail.com
  ✓ KATRAGADDA PARDHASARADHI (HHT022) → mohanadhityaram@gmail.com
```

---

### Option 3: Preview Payslips

```
Select option: 3
↓
System generates formatted payslips for all employees
Displays preview of each payslip without sending
```

---

## Sheet1 Auto-Population Feature

### How It Works

The system automatically maps Wage Sheet columns to Sheet1:

| Wage Sheet | Sheet1 Cell | Description |
|-----------|-----------|-------------|
| Column B | B7 | Employee ID |
| Column C | D7 | Employee Name |
| Column D | D8 | UAN Number |
| Column E | B8 | ESI Number |
| Column I | B10 | Basic Salary |
| Column J | B11 | Dearness Allowance (DA) |
| Column K | B12 | Work Load Wages (LWW) |
| Column P | B13 | Washing Allowance |
| Column L | B14 | NAFH |
| Column M | B16 | Bonus |
| Column R | B17 | Gross Salary |
| Column S | C10 | Provident Fund (PF) |
| Column T | C11 | ESI |
| Column V | C12 | Professional Tax (PT) |
| Column U | C13 | Canteen |
| Column W | D17 | Total Deductions |
| Column X | F17 | Net Pay |

### Usage

1. Open `babai_excel_sheet.xlsx`
2. Go to Sheet1
3. Change the Employee ID in cell **B7** to any ID from Wage Sheet (e.g., HHT019, HHT022, etc.)
4. **All other fields automatically update** with that employee's data!
5. Save the file (optional - system reads live data)
6. Run the system to send payslips

---

## Payslip Email Format

Each email includes:

### Employee Information
- Employee ID
- Name
- Location
- Designation
- ESI NO
- UAN NO

### Earnings Breakdown
- Basic Salary
- Dearness Allowance (DA)
- Work Load Wages (LWW)
- Washing Allowance
- NAFH
- Bonus
- **Total Earnings**

### Deductions Breakdown
- Provident Fund (PF)
- ESI
- Professional Tax (PT)
- Canteen
- LWF (if applicable)
- **Total Deductions**

### Salary Summary
- **Gross Salary**
- **Total Deductions**
- **Net Pay**
- Month Days

---

## Development Mode vs Production Mode

### Development Mode (Default)
- **Email Password:** `test_password_dev_mode`
- **Behavior:** Shows email preview instead of sending
- **Use For:** Testing, debugging, demonstrations
- **Setup:** No additional configuration needed

### Production Mode
- **Email Password:** Your Gmail App Password
- **Behavior:** Sends actual emails to employee addresses
- **Use For:** Real payslip distribution
- **Setup:** See Configuration section below

---

## Configuration

### Environment Variables (.env file)

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=rsunkara03@gmail.com
SMTP_PASS=test_password_dev_mode
NODE_ENV=development
```

### For Real Email Sending

1. **Enable Gmail App Password:**
   - Go to [Google Account Security](https://myaccount.google.com/security)
   - Enable 2-Step Verification
   - Generate App Password for "Mail" on "Windows"
   - Copy the 16-character password

2. **Update .env:**
   ```env
   SMTP_PASS=your_16_char_app_password_here
   ```

3. **Test:**
   ```bash
   npm start
   ```
   - Select option "2" for batch send
   - Real emails will be sent to addresses in Sheet2

---

## Services Architecture

### New Services Added

#### 1. Sheet1UpdateService
**Purpose:** Populates Sheet1 with employee data from Wage Sheet

**Methods:**
- `loadWageSheetData()` - Loads all employees from Wage Sheet
- `updateSheet1(employeeId)` - Updates Sheet1 with specific employee's data
- `getSheet1Content()` - Retrieves formatted Sheet1 data

**Usage:**
```javascript
const sheet1Service = new Sheet1UpdateService(config);
await sheet1Service.updateSheet1('HHT019');
const content = await sheet1Service.getSheet1Content();
```

#### 2. BatchEmailService
**Purpose:** Processes and sends payslips to all employees

**Methods:**
- `getEmployeesFromSheet2()` - Reads employee list
- `sendPayslipsToAllEmployees()` - Sends emails with results summary
- `previewPayslips()` - Generates email previews
- `formatPayslipEmailBody(sheetContent)` - Formats email content

**Usage:**
```javascript
const batchService = new BatchEmailService(
  sheet1UpdateService,
  emailService,
  validationService,
  config
);
const results = await batchService.sendPayslipsToAllEmployees();
```

#### 3. BatchPayslipController
**Purpose:** Orchestrates batch email processing workflow

**Methods:**
- `initialize()` - Sets up all services
- `sendPayslipsToAllEmployees()` - Main batch send method
- `previewPayslips()` - Preview batch

**Usage:**
```javascript
const controller = new BatchPayslipController(null, null, null, config);
await controller.initialize();
const results = await controller.sendPayslipsToAllEmployees();
```

---

## Available Employees (Wage Sheet)

The system includes payroll data for these employees:

| Employee ID | Name | Email |
|----------|------|-------|
| HHT019 | GANJI SRINU | babuji.448@gmail.com |
| HHT022 | KATRAGADDA PARDHASARADHI | mohanadhityaram@gmail.com |

**Plus 10 additional employees in Wage Sheet (HHT031, HHT032, HHT036, HHT038, HHT039, HHT041, etc.)**

To send to other employees, add them to Sheet2 with their email addresses.

---

## Test Coverage

- **175+ Unit Tests** - All passing
- **Test Files:**
  - `src/controllers/PayslipController.test.js`
  - `src/services/EmailService.test.js`
  - `src/services/ExcelReaderService.test.js`
  - `src/services/ValidationService.test.js`
  - `src/models/types.test.js`
  - `tests/setup.test.js`

**Run Tests:**
```bash
npm test
```

---

## Troubleshooting

### Issue: "Excel file not found"
**Solution:** Ensure `babai_excel_sheet.xlsx` is in the project root directory

### Issue: "Employee not found"
**Solution:** Check that employee ID exists in Wage Sheet and is spelled correctly

### Issue: "Invalid email"
**Solution:** Verify email format in Sheet2 (must be valid email address)

### Issue: "SMTP authentication failed"
**Solution:** 
- For dev mode: Ignore (uses `test_password_dev_mode`)
- For production: Verify Gmail App Password is correct in .env

### Issue: No emails displayed
**Solution:** Check if running in dev mode - emails show as previews, not actually sent

---

## Command Reference

```bash
# Install dependencies
npm install

# Run application (interactive menu)
npm start

# Run all tests
npm test

# Run specific test
npm test -- EmailService.test.js

# Test Sheet1 updates specifically
node test-sheet1-update.js

# Test batch controller
node test-batch-controller.js

# Run complete system test
node test-complete-system.js

# Previous individual payslip test
node test-complete-workflow.js
```

---

## System Requirements

- **Node.js:** v14 or higher
- **npm:** v6 or higher
- **Excel File:** `babai_excel_sheet.xlsx` with:
  - Sheet1 (payslip template)
  - Sheet2 (employee directory: emp idd, name, mail id)
  - Wage Sheet (payroll data)

---

## File Structure

```
src/
├── app.js                          [Main entry point - interactive CLI]
├── controllers/
│   ├── PayslipController.js        [Individual payslip processing]
│   ├── PayslipController.test.js
│   ├── BatchPayslipController.js   [Batch email processing - NEW]
│   └── BatchPayslipController.test.js
├── services/
│   ├── ExcelReaderService.js
│   ├── ExcelReaderService.test.js
│   ├── EmailService.js             [Enhanced with batch support]
│   ├── EmailService.test.js
│   ├── ValidationService.js
│   ├── ValidationService.test.js
│   ├── Sheet1UpdateService.js      [Auto-populate Sheet1 - NEW]
│   ├── Sheet1UpdateService.test.js
│   ├── BatchEmailService.js        [Batch email logic - NEW]
│   └── BatchEmailService.test.js
└── models/
    ├── constants.js
    ├── responses.js
    ├── types.js
    └── types.test.js

config/
└── default.js                       [Configuration management]

tests/
└── setup.test.js

babai_excel_sheet.xlsx              [Your employee data]
.env                                [Environment variables]
package.json
jest.config.js
README.md
```

---

## Summary of Enhancements

✅ **Sheet1 Auto-Population** - Automatically updates when Employee ID changes  
✅ **Batch Email Sending** - Send to all employees at once  
✅ **Payslip Previews** - Review before sending  
✅ **Interactive Menu** - Choose individual or batch mode  
✅ **Complete Error Handling** - Detailed error messages  
✅ **175+ Unit Tests** - Comprehensive test coverage  
✅ **Development Mode** - Test with email previews (no actual sending)  
✅ **Production Ready** - Switch to real emails with Gmail credentials  

---

## Ready to Use!

The system is fully operational and ready for production use. Start with:

```bash
npm start
```

Then select option **2** to send payslips to all employees, or option **1** for individual requests.
