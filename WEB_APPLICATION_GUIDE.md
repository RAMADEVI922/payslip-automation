# Payslip Automation Web Application

## 🌐 Overview

A modern, user-friendly web application for managing payslips and employee records. Built with Express.js backend and a professional HTML/CSS/JavaScript frontend.

**Key Features:**
- 📧 Send payslips to multiple employees with one click
- 👥 Add, edit, and manage employee records
- 📊 Real-time batch processing status
- 📱 Responsive design (desktop, tablet, mobile)
- 🔒 Professional error handling
- ⚡ Fast and efficient API endpoints

---

## 🚀 Getting Started

### Prerequisites
- Node.js v14+
- npm (comes with Node.js)
- Excel file: `babai_excel_sheet.xlsx`

### Installation

1. **Install dependencies** (if not already done):
```bash
npm install
```

2. **Configure SMTP** (optional, for real email sending):
```bash
# Create or update .env file
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your.email@gmail.com
SMTP_PASS=app_specific_password
```

### Start the Application

```bash
npm start
```

The application will be available at: **http://localhost:3000**

### Alternative: Start CLI Version

If you prefer the command-line interface:
```bash
npm run cli
```

---

## 📱 Web UI Features

### Tab 1: Send Payslips

**Purpose:** Generate and send PDF payslips to all employees in one batch operation.

**How to Use:**
1. Click the "📧 Send Payslips" tab (or it's selected by default)
2. Review the information box showing what the system will do
3. Click "🚀 Send Payslips Now" button
4. Monitor the real-time progress:
   - Current employee being processed
   - Progress percentage
   - Visual progress bar
5. View detailed results:
   - Number of employees processed
   - Successfully sent count
   - Failed count
   - Detailed list of each result

**What Happens Behind the Scenes:**
1. Reads all employees from Sheet2 in Excel file
2. For each employee:
   - Fetches their payslip data from Sheet1
   - Generates a professional PDF payslip
   - Creates a personalized email
   - Attaches the PDF to the email
   - Sends the email via SMTP
3. Compiles and displays results

**Error Handling:**
- If PDF generation fails: Email is still sent with text content
- If email sending fails: Recorded in failed list, batch continues
- Detailed error messages for each failure

---

### Tab 2: Add / Edit Member

**Purpose:** Manage employee records in the Excel file.

**Features:**

#### View Members
- Table showing all current employees
- Displays: Employee ID, Name, Email
- Easy-to-read format

#### Add New Member
1. Click "+ Add New Member" button
2. Enter details:
   - **Employee ID** (required, unique)
   - **Name** (required)
   - **Email** (required, valid format)
3. System validates:
   - Checks if Employee ID already exists
   - Validates email format
   - Ensures all fields are filled
4. Click "Save Member"
5. Success message confirms addition
6. Table updates automatically

#### Edit Existing Member
1. Click "✏️ Edit" button next to member
2. Employee ID field becomes read-only
3. Update Name and/or Email
4. Click "Update Member"
5. Success message confirms update
6. Table updates automatically

#### Delete Member
1. Click "🗑️ Delete" button next to member
2. Confirmation dialog appears
3. Click "OK" to confirm deletion
4. Member is removed from Excel file
5. Table updates automatically

---

## 🔌 API Endpoints

All API endpoints return JSON responses.

### Get All Members
```
GET /api/members

Response:
{
  "success": true,
  "members": [
    {
      "rowIndex": 2,
      "empId": "HHT019",
      "name": "GANJI SRINU",
      "email": "babuji.448@gmail.com"
    }
  ],
  "totalMembers": 2
}
```

### Add New Member
```
POST /api/members

Request Body:
{
  "empId": "HHT023",
  "name": "John Doe",
  "email": "john@example.com"
}

Response:
{
  "success": true,
  "message": "Member \"John Doe\" (HHT023) added successfully"
}
```

### Update Member
```
PUT /api/members/:empId

Request Body:
{
  "name": "Updated Name",
  "email": "updated@example.com"
}

Response:
{
  "success": true,
  "message": "Member \"Updated Name\" (HHT023) updated successfully"
}
```

### Delete Member
```
DELETE /api/members/:empId

Response:
{
  "success": true,
  "message": "Member with ID \"HHT023\" deleted successfully"
}
```

### Send Payslips (Start Batch)
```
POST /api/send-payslips

Response:
{
  "success": true,
  "message": "Batch processing started. Check status with /api/batch-status"
}
```

### Get Batch Status
```
GET /api/batch-status

Response:
{
  "isProcessing": true,
  "progress": 50,
  "currentEmployee": "GANJI SRINU (HHT019)",
  "results": null,
  "error": null
}

When completed:
{
  "isProcessing": false,
  "progress": 100,
  "currentEmployee": "Completed",
  "results": {
    "success": [...],
    "failed": [...],
    "summary": {
      "total": 2,
      "sent": 2,
      "failed": 0
    }
  },
  "error": null
}
```

---

## 📁 File Structure

```
payslip-automation/
├── web-server.js                 # Express.js server
├── public/                        # Frontend files
│   ├── index.html               # Main HTML page
│   ├── styles.css               # CSS styling
│   └── app.js                   # Frontend JavaScript
├── src/
│   ├── app.js                   # CLI application (legacy)
│   ├── controllers/
│   │   ├── BatchPayslipController.js
│   │   └── PayslipController.js
│   ├── services/
│   │   ├── PdfGeneratorService.js
│   │   ├── EmailService.js
│   │   ├── BatchEmailService.js
│   │   └── ...
│   └── models/
├── payslips/                     # Generated PDF files
├── config/
│   └── default.js               # Configuration file
├── package.json
└── babai_excel_sheet.xlsx        # Excel data file
```

---

## ⚙️ Configuration

### Default Configuration (`config/default.js`)

```javascript
{
  excel: {
    filePath: './babai_excel_sheet.xlsx',
    employeeDirectorySheet: 'Sheet1',
    wageSheet: 'Wage Sheet'
  },
  
  email: {
    smtp: {
      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
      auth: {
        user: 'rsunkara03@gmail.com',
        pass: 'test_password_dev_mode'  // Override with .env
      }
    }
  }
}
```

### Environment Variables (`.env`)

```
# SMTP Configuration for real email sending
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your.email@gmail.com
SMTP_PASS=your_app_specific_password

# Optional
NODE_ENV=production
PORT=3000
```

---

## 📊 Excel File Structure

### Sheet2 (Employee Directory)

| emp idd | name | mail id |
|---------|------|---------|
| HHT019 | GANJI SRINU | babuji.448@gmail.com |
| HHT022 | KATRAGADDA PARDHASARADHI | mohanadhityaram@gmail.com |

**Column Names (supports variations):**
- Employee ID: `emp idd`, `emp id`, `empid`, `Emp ID`
- Name: `name`, `Name`
- Email: `mail id`, `email`, `Email`, `mail`

### Sheet1 (Wage Sheet)

Contains payslip data with columns:
- Employee ID
- Name
- Location
- Designation
- ESI No
- UAN No
- Basic Salary, DA, LWW, Washing Allowance, NAFH, Bonus
- PF, ESI, PT, Canteen, LWF deductions
- Gross, Net Pay, etc.

---

## 🔒 Error Handling

### Common Errors & Solutions

**Error: "Excel file not found"**
- Solution: Ensure `babai_excel_sheet.xlsx` exists in project root

**Error: "Sheet2 not found"**
- Solution: Create Sheet2 in Excel file with employee list

**Error: "Invalid email format"**
- Solution: Verify email addresses are in format: example@domain.com

**Error: "Employee ID already exists"**
- Solution: Use unique Employee ID when adding new member

**Error: "SMTP authentication failed"**
- Solution: Verify SMTP credentials in `.env` file

---

## 🎨 UI Components

### Buttons
- **Primary Button** (Blue): Main actions (Send Payslips, Save)
- **Secondary Button** (Gray): Cancel, Back, Try Again
- **Action Buttons** (Small): Edit, Delete

### Status Indicators
- **Processing**: Yellow badge with spinner
- **Success**: Green badge with checkmark
- **Error**: Red badge with X

### Tables
- Sortable columns (by click)
- Responsive design
- Inline action buttons

### Forms
- Validation on submit
- Real-time feedback
- Success/error messages
- Duplicate checking

---

## 📈 Batch Processing

### How It Works

1. **Initialization**: Services are initialized
2. **Member Reading**: All employees from Sheet2 are read
3. **Sequential Processing**: For each employee:
   - Update Sheet1 with their data
   - Generate PDF payslip
   - Create personalized email
   - Send email with PDF attachment
4. **Status Tracking**: Progress is tracked and displayed
5. **Result Compilation**: Success/failure results are compiled
6. **Display Results**: Detailed results shown in UI

### Status Updates

Status is updated approximately every 500-1000ms with:
- Current employee name
- Progress percentage (0-100%)
- Overall message

---

## 🧪 Testing

### Using the Web UI

1. Open http://localhost:3000
2. Click "Add / Edit Member" to add test employees
3. Click "Send Payslips" to generate PDFs and send emails
4. Monitor progress in real-time
5. View results with success/failure details

### Using API Directly

```bash
# Get members
curl http://localhost:3000/api/members

# Add member
curl -X POST http://localhost:3000/api/members \
  -H "Content-Type: application/json" \
  -d '{"empId":"TEST001","name":"Test","email":"test@example.com"}'

# Send payslips
curl -X POST http://localhost:3000/api/send-payslips

# Check status
curl http://localhost:3000/api/batch-status
```

---

## 📧 Email Configuration

### Using Gmail

1. Enable 2-Factor Authentication on Gmail account
2. Generate App Password:
   - Go to https://myaccount.google.com/apppasswords
   - Select "Mail" and "Windows Computer"
   - Copy the generated password
3. Update `.env`:
   ```
   SMTP_USER=your.gmail@gmail.com
   SMTP_PASS=<generated_app_password>
   ```
4. Restart server

### Using Other SMTP Services

Update `.env` with your provider's SMTP settings:
```
SMTP_HOST=smtp.provider.com
SMTP_PORT=587
SMTP_USER=your.email@provider.com
SMTP_PASS=your.password
```

### Development Mode

By default, emails are not sent (logged to console) when using:
```
SMTP_PASS=test_password_dev_mode
```

This allows testing without real email sending.

---

## 🚀 Production Deployment

### Checklist

- [ ] Configure real SMTP credentials in `.env`
- [ ] Test email sending with real addresses
- [ ] Backup Excel file before batch operations
- [ ] Set `NODE_ENV=production`
- [ ] Use process manager (PM2, systemd) for auto-restart
- [ ] Enable HTTPS/SSL if deploying to internet
- [ ] Set up database for email logs (optional)

### Deployment Steps

1. Clone/copy project to server
2. Install dependencies: `npm install`
3. Configure `.env` with production settings
4. Start with process manager:
   ```bash
   pm2 start web-server.js --name "payslip-web"
   pm2 save
   ```
5. Access at configured domain/IP

---

## 📝 Troubleshooting

### Server won't start
- Check if port 3000 is available
- Check Node.js version: `node --version` (needs v14+)
- Check for syntax errors: `node web-server.js`

### Members table is empty
- Verify Excel file exists and has Sheet2
- Check Sheet2 has correct column names
- Ensure data is in rows below header

### Payslips not sending
- Check SMTP credentials
- Verify email addresses are valid
- Check internet connection
- Look at console for detailed error messages

### PDF generation issues
- Ensure `payslips/` directory exists (auto-created)
- Check disk space available
- Verify pdfkit package is installed

### Database/Excel locked errors
- Close Excel file if open
- Restart server
- Check file permissions

---

## 🔐 Security Notes

1. **Never commit `.env` file** to version control
2. **Use environment variables** for sensitive data
3. **Validate all input** before processing
4. **Sanitize file paths** to prevent directory traversal
5. **Use HTTPS** in production
6. **Implement rate limiting** for APIs
7. **Log all transactions** for audit trail
8. **Encrypt sensitive data** in transit and at rest

---

## 🤝 Support

For issues or questions:

1. Check the **Troubleshooting** section above
2. Review error messages in browser console (F12)
3. Check server console for detailed logs
4. Check `config/default.js` settings
5. Verify Excel file structure

---

## 📚 Related Documentation

- [PDF_PAYSLIP_SYSTEM.md](PDF_PAYSLIP_SYSTEM.md) - PDF generation details
- [README.md](README.md) - Project overview
- [FEATURES.md](FEATURES.md) - Feature documentation

---

## 📄 License

MIT License - Free for personal and commercial use

---

**Version:** 2.1.0  
**Last Updated:** April 17, 2026  
**Status:** Production Ready ✓
