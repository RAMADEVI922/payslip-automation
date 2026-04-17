/**
 * BatchEmailService
 * Processes all employees from Sheet2 and sends them personalized payslips
 */

const xlsx = require('xlsx');
const path = require('path');

class BatchEmailService {
  constructor(sheet1UpdateService, emailService, validationService, config, pdfGeneratorService) {
    this.sheet1UpdateService = sheet1UpdateService;
    this.emailService = emailService;
    this.validationService = validationService;
    this.config = config;
    this.pdfGeneratorService = pdfGeneratorService;
    this.excelFilePath = config.excel.filePath;
  }

  /**
   * Gets all employees from Sheet2
   */
  async getEmployeesFromSheet2() {
    try {
      const workbook = xlsx.readFile(this.excelFilePath);
      const sheet2 = workbook.Sheets['Sheet2'];

      if (!sheet2) {
        throw new Error('Sheet2 not found in Excel file');
      }

      const data = xlsx.utils.sheet_to_json(sheet2);

      // Normalize column names (they might have different cases)
      const employees = data.map((row) => {
        return {
          id: row['emp idd'] || row['emp id'] || row['empid'] || row['Emp ID'] || '',
          name: row['name'] || row['Name'] || '',
          email: row['mail id'] || row['email'] || row['Email'] || row['mail'] || '',
        };
      });

      return employees.filter((emp) => emp.id && emp.email);
    } catch (error) {
      throw new Error(`Failed to get employees from Sheet2: ${error.message}`);
    }
  }

  /**
   * Formats Sheet1 content as email body
   */
  formatPayslipEmailBody(sheetContent) {
    const formatCurrency = (value) => {
      return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 2,
      }).format(value || 0);
    };

    return `Dear ${sheetContent.empName},

Please find your payslip details for ${sheetContent.month} below:

EMPLOYEE INFORMATION
====================
Employee ID: ${sheetContent.empId}
Name: ${sheetContent.empName}
Location: ${sheetContent.location}
Designation: ${sheetContent.designation}
ESI NO: ${sheetContent.esiNo}
UAN NO: ${sheetContent.uanNo}

EARNINGS BREAKDOWN
==================
Basic Salary: ${formatCurrency(sheetContent.basic)}
Dearness Allowance (DA): ${formatCurrency(sheetContent.da)}
Work Load Wages (LWW): ${formatCurrency(sheetContent.lww)}
Washing Allowance: ${formatCurrency(sheetContent.wa)}
NAFH: ${formatCurrency(sheetContent.nafh)}
Bonus: ${formatCurrency(sheetContent.bonus)}
Total Earnings: ${formatCurrency(
      (sheetContent.basic || 0) +
        (sheetContent.da || 0) +
        (sheetContent.lww || 0) +
        (sheetContent.wa || 0) +
        (sheetContent.nafh || 0) +
        (sheetContent.bonus || 0)
    )}

DEDUCTIONS BREAKDOWN
====================
Provident Fund (PF): ${formatCurrency(sheetContent.pf)}
ESI: ${formatCurrency(sheetContent.esi)}
Professional Tax (PT): ${formatCurrency(sheetContent.pt)}
Canteen: ${formatCurrency(sheetContent.canteen)}
LWF: ${formatCurrency(sheetContent.lwf)}
Total Deductions: ${formatCurrency(sheetContent.totalDeductions)}

SALARY SUMMARY
==============
Gross Salary: ${formatCurrency(sheetContent.gross)}
Total Deductions: ${formatCurrency(sheetContent.totalDeductions)}
Net Pay: ${formatCurrency(sheetContent.netPay)}
Month Days: ${sheetContent.monthDays}

This is an automated email. Please do not reply to this message.

Best regards,
Payroll Department`;
  }

  /**
   * Sends payslips to all employees in Sheet2
   */
  async sendPayslipsToAllEmployees() {
    const results = {
      success: [],
      failed: [],
      summary: {
        total: 0,
        sent: 0,
        failed: 0,
      },
    };

    try {
      // Initialize email service
      await this.emailService.configureTransport();

      // Get all employees
      const employees = await this.getEmployeesFromSheet2();
      results.summary.total = employees.length;

      console.log(
        `\nProcessing ${employees.length} employee(s) for payslip sending...\n`
      );

      // Process each employee
      for (const employee of employees) {
        let pdfPath = null;
        try {
          console.log(`Processing: ${employee.name} (${employee.id})...`);

          // Update Sheet1 with employee data
          await this.sheet1UpdateService.updateSheet1(employee.id);

          // Get updated Sheet1 content
          const sheetContent = await this.sheet1UpdateService.getSheet1Content();

          // Generate PDF if PDF service is available
          if (this.pdfGeneratorService) {
            try {
              console.log(`  Generating PDF for ${employee.id}...`);
              // Create payslip data object for PDF generation with nested earnings and deductions structure
              const payslipData = {
                employeeId: sheetContent.empId || employee.id,
                employeeName: sheetContent.empName || employee.name,
                location: sheetContent.location || '',
                designation: sheetContent.designation || '',
                esiNo: sheetContent.esiNo || '',
                uanNo: sheetContent.uanNo || '',
                // Nested earnings structure for PDF generation
                earnings: {
                  basic: parseFloat(sheetContent.basic) || 0,
                  da: parseFloat(sheetContent.da) || 0,
                  lww: parseFloat(sheetContent.lww) || 0,
                  wa: parseFloat(sheetContent.wa) || 0,
                  nafh: parseFloat(sheetContent.nafh) || 0,
                  bonus: parseFloat(sheetContent.bonus) || 0
                },
                // Nested deductions structure for PDF generation
                deductions: {
                  pf: parseFloat(sheetContent.pf) || 0,
                  esi: parseFloat(sheetContent.esi) || 0,
                  pt: parseFloat(sheetContent.pt) || 0,
                  canteen: parseFloat(sheetContent.canteen) || 0,
                  lwf: parseFloat(sheetContent.lwf) || 0,
                  total: parseFloat(sheetContent.totalDeductions) || 0
                },
                grossSalary: parseFloat(sheetContent.gross) || 0,
                netPay: parseFloat(sheetContent.netPay) || 0,
                month: sheetContent.month || 'February 2026',
                monthDays: sheetContent.monthDays || '28'
              };
              pdfPath = await this.pdfGeneratorService.generatePayslipPdf(payslipData);
              console.log(`  ✓ PDF generated: ${pdfPath}`);
            } catch (pdfError) {
              console.warn(`  ⚠ PDF generation failed: ${pdfError.message}. Continuing with email...`);
              pdfPath = null;
            }
          }

          // Format email body
          const emailBody = this.formatPayslipEmailBody(sheetContent);

          // Send email with PDF attachment if available
          const emailResult = await this.emailService.sendPayslipEmail(
            employee.email,
            { body: emailBody, subject: `Payslip - ${sheetContent.month}` },
            pdfPath
          );

          results.success.push({
            employeeId: employee.id,
            name: employee.name,
            email: employee.email,
            message: 'Payslip sent successfully',
          });
          results.summary.sent++;

          console.log(`  ✓ Sent to ${employee.email}`);
        } catch (error) {
          results.failed.push({
            employeeId: employee.id,
            name: employee.name,
            email: employee.email,
            error: error.message,
          });
          results.summary.failed++;

          console.log(`  ✗ Error: ${error.message}`);
        }
      }

      return results;
    } catch (error) {
      throw new Error(`Failed to send payslips: ${error.message}`);
    }
  }

  /**
   * Preview payslips for all employees without sending
   */
  async previewPayslips() {
    const previews = [];

    try {
      const employees = await this.getEmployeesFromSheet2();

      for (const employee of employees) {
        try {
          // Update Sheet1
          await this.sheet1UpdateService.updateSheet1(employee.id);

          // Get content
          const sheetContent =
            await this.sheet1UpdateService.getSheet1Content();

          // Format content
          const emailBody = this.formatPayslipEmailBody(sheetContent);

          previews.push({
            employeeId: employee.id,
            name: employee.name,
            email: employee.email,
            content: emailBody,
          });
        } catch (error) {
          previews.push({
            employeeId: employee.id,
            name: employee.name,
            email: employee.email,
            error: error.message,
          });
        }
      }

      return previews;
    } catch (error) {
      throw new Error(`Failed to preview payslips: ${error.message}`);
    }
  }
}

module.exports = BatchEmailService;
