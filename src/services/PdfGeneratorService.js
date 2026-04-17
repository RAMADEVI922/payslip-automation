/**
 * PDF Generator Service
 * Generates professional payslip PDFs from employee data
 * Creates properly formatted PDF documents with all salary information
 */

const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

class PdfGeneratorService {
  constructor(config) {
    this.config = config;
    this.outputDir = path.join(__dirname, '../../payslips');
    
    // Create payslips directory if it doesn't exist
    if (!fs.existsSync(this.outputDir)) {
      fs.mkdirSync(this.outputDir, { recursive: true });
    }
  }

  /**
   * Formats currency values for PDF display
   */
  formatCurrency(value) {
    if (typeof value !== 'number') {
      return '₹0.00';
    }
    return '₹' + value.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  /**
   * Generates a professional payslip PDF
   * @param {Object} payslipData - Employee payslip data
   * @param {String} payslipData.employeeId - Employee ID
   * @param {String} payslipData.employeeName - Employee name
   * @param {String} payslipData.location - Work location
   * @param {String} payslipData.designation - Job title
   * @returns {Promise<String>} Path to generated PDF file
   */
  async generatePayslipPdf(payslipData) {
    return new Promise((resolve, reject) => {
      try {
        if (!payslipData || !payslipData.employeeId) {
          throw new Error('Employee ID is required');
        }

        const filename = `payslip_${payslipData.employeeId}.pdf`;
        const filepath = path.join(this.outputDir, filename);

        // Create PDF document
        const doc = new PDFDocument({
          size: 'A4',
          margin: 40
        });

        // Pipe to file
        const stream = fs.createWriteStream(filepath);
        doc.pipe(stream);

        // Header
        this._addHeader(doc, payslipData);

        // Employee Information
        this._addEmployeeInfo(doc, payslipData);

        // Earnings Section
        this._addEarningsSection(doc, payslipData);

        // Deductions Section
        this._addDeductionsSection(doc, payslipData);

        // Summary Section
        this._addSummarySection(doc, payslipData);

        // Footer
        this._addFooter(doc);

        // Finalize PDF
        doc.end();

        // Handle stream completion
        stream.on('finish', () => {
          resolve(filepath);
        });

        stream.on('error', (error) => {
          reject(new Error(`Failed to write PDF file: ${error.message}`));
        });

      } catch (error) {
        reject(new Error(`Failed to generate PDF: ${error.message}`));
      }
    });
  }

  /**
   * Add document header
   */
  _addHeader(doc, data) {
    // Company name and title
    doc.fontSize(16).font('Helvetica-Bold').text('PAYSLIP', { align: 'center' });
    doc.fontSize(10).font('Helvetica').text('Month of February 2026', { align: 'center' });
    
    doc.moveTo(50, doc.y).lineTo(555, doc.y).stroke();
    doc.moveDown(0.5);

    // Company info box
    doc.fontSize(9).font('Helvetica-Bold').text('Lixil India Sanitaryware Pvt. Ltd');
    doc.fontSize(8).font('Helvetica').text('Sy.No:406/1, Amberpet Village, Bhimadole');
    doc.text('Hyderabad - 534425');
    
    doc.moveDown(0.5);
  }

  /**
   * Add employee information section
   */
  _addEmployeeInfo(doc, data) {
    doc.fontSize(10).font('Helvetica-Bold').text('EMPLOYEE INFORMATION', { underline: true });
    doc.moveDown(0.4);

    const infoData = [
      ['Employee ID:', data.employeeId || ''],
      ['Name:', data.employeeName || ''],
      ['Location:', data.location || ''],
      ['Designation:', data.designation || ''],
      ['ESI NO:', data.esiNo || ''],
      ['UAN NO:', data.uanNo || '']
    ];

    doc.fontSize(8).font('Helvetica');
    infoData.forEach(([label, value]) => {
      const currentY = doc.y;
      doc.text(`${label}`, 60, currentY, { width: 90 });
      doc.text(`${value}`, 150, currentY, { width: 350 });
      doc.moveDown(0.4);
    });

    doc.moveDown(0.3);
  }

  /**
   * Add earnings section
   */
  _addEarningsSection(doc, data) {
    doc.fontSize(10).font('Helvetica-Bold').text('EARNINGS', { underline: true });
    doc.moveDown(0.4);

    const earnings = [
      ['Basic Salary', data.earnings?.basic || 0],
      ['Dearness Allowance (DA)', data.earnings?.da || 0],
      ['Work Load Wages (LWW)', data.earnings?.lww || 0],
      ['Washing Allowance', data.earnings?.wa || 0],
      ['NAFH', data.earnings?.nafh || 0],
      ['Bonus', data.earnings?.bonus || 0]
    ];

    doc.fontSize(8).font('Helvetica');
    earnings.forEach(([label, amount]) => {
      const currentY = doc.y;
      doc.text(label, 60, currentY, { width: 280 });
      doc.text(this.formatCurrency(amount), 350, currentY, { width: 130, align: 'right' });
      doc.moveDown(0.35);
    });

    // Total Earnings
    const totalEarnings = (data.earnings?.basic || 0) + 
                         (data.earnings?.da || 0) +
                         (data.earnings?.lww || 0) +
                         (data.earnings?.wa || 0) +
                         (data.earnings?.nafh || 0) +
                         (data.earnings?.bonus || 0);
    
    doc.moveDown(0.2);
    doc.moveTo(60, doc.y).lineTo(500, doc.y).stroke();
    doc.moveDown(0.25);
    doc.font('Helvetica-Bold').fontSize(9);
    const currentY = doc.y;
    doc.text('Total Earnings', 60, currentY, { width: 280 });
    doc.text(this.formatCurrency(totalEarnings), 350, currentY, { width: 130, align: 'right' });
    
    doc.moveDown(0.5);
  }

  /**
   * Add deductions section
   */
  _addDeductionsSection(doc, data) {
    doc.fontSize(10).font('Helvetica-Bold').text('DEDUCTIONS', { underline: true });
    doc.moveDown(0.4);

    const deductions = [
      ['Provident Fund (PF)', data.deductions?.pf || 0],
      ['ESI', data.deductions?.esi || 0],
      ['Professional Tax (PT)', data.deductions?.pt || 0],
      ['Canteen', data.deductions?.canteen || 0],
      ['LWF', data.deductions?.lwf || 0]
    ];

    doc.fontSize(8).font('Helvetica');
    deductions.forEach(([label, amount]) => {
      const currentY = doc.y;
      doc.text(label, 60, currentY, { width: 280 });
      doc.text(this.formatCurrency(amount), 350, currentY, { width: 130, align: 'right' });
      doc.moveDown(0.35);
    });

    // Calculate total deductions if not provided
    const totalDeductions = data.deductions?.total !== undefined ? 
      data.deductions.total :
      (data.deductions?.pf || 0) +
      (data.deductions?.esi || 0) +
      (data.deductions?.pt || 0) +
      (data.deductions?.canteen || 0) +
      (data.deductions?.lwf || 0);

    // Total Deductions
    doc.moveDown(0.2);
    doc.moveTo(60, doc.y).lineTo(500, doc.y).stroke();
    doc.moveDown(0.25);
    doc.font('Helvetica-Bold').fontSize(9);
    const currentY = doc.y;
    doc.text('Total Deductions', 60, currentY, { width: 280 });
    doc.text(this.formatCurrency(totalDeductions), 350, currentY, { width: 130, align: 'right' });
    
    doc.moveDown(0.5);
  }

  /**
   * Add salary summary section
   */
  _addSummarySection(doc, data) {
    // Summary box
    doc.moveTo(50, doc.y).lineTo(555, doc.y).stroke();
    doc.moveDown(0.4);

    doc.fontSize(10).font('Helvetica-Bold').text('SALARY SUMMARY', { underline: true });
    doc.moveDown(0.4);

    // Calculate total deductions for consistency
    const totalDeductions = data.deductions?.total !== undefined ? 
      data.deductions.total :
      (data.deductions?.pf || 0) +
      (data.deductions?.esi || 0) +
      (data.deductions?.pt || 0) +
      (data.deductions?.canteen || 0) +
      (data.deductions?.lwf || 0);

    const summary = [
      ['Gross Salary', data.grossSalary || 0, false],
      ['Total Deductions', totalDeductions, false],
      ['NET PAY', data.netPay || 0, true]
    ];

    doc.fontSize(9);
    summary.forEach(([label, amount, isBold]) => {
      if (isBold) {
        doc.font('Helvetica-Bold').fontSize(10);
      } else {
        doc.font('Helvetica').fontSize(9);
      }
      
      const currentY = doc.y;
      doc.text(label, 60, currentY, { width: 280 });
      doc.text(this.formatCurrency(amount), 350, currentY, { width: 130, align: 'right' });
      doc.moveDown(0.4);
    });

    doc.moveDown(0.3);

    // Month days (if available)
    if (data.monthDays) {
      doc.fontSize(8).font('Helvetica');
      doc.text(`Month Days: ${data.monthDays}`, 60);
      doc.moveDown(0.3);
    }
  }

  /**
   * Add document footer
   */
  _addFooter(doc) {
    doc.moveDown(1);
    doc.moveTo(50, doc.page.height - 80).lineTo(555, doc.page.height - 80).stroke();
    
    doc.fontSize(7).font('Helvetica');
    doc.text('This is an automated payslip. Please do not reply to this document.', 60, doc.page.height - 70, {
      align: 'center',
      width: 495
    });
    
    doc.text('For queries, please contact HR Department', 60, doc.page.height - 55, {
      align: 'center',
      width: 495
    });
  }

  /**
   * Delete PDF file
   */
  async deletePdf(employeeId) {
    try {
      const filename = `payslip_${employeeId}.pdf`;
      const filepath = path.join(this.outputDir, filename);
      
      if (fs.existsSync(filepath)) {
        fs.unlinkSync(filepath);
        return true;
      }
      return false;
    } catch (error) {
      throw new Error(`Failed to delete PDF: ${error.message}`);
    }
  }

  /**
   * Clean up old PDF files (optional)
   */
  async cleanupOldFiles(maxAgeHours = 24) {
    try {
      const files = fs.readdirSync(this.outputDir);
      const now = Date.now();
      const maxAge = maxAgeHours * 60 * 60 * 1000;

      files.forEach(file => {
        const filepath = path.join(this.outputDir, file);
        const stats = fs.statSync(filepath);
        
        if (now - stats.mtime.getTime() > maxAge) {
          fs.unlinkSync(filepath);
        }
      });
    } catch (error) {
      // Silently fail for cleanup operations
    }
  }

  /**
   * Get output directory path
   */
  getOutputDir() {
    return this.outputDir;
  }
}

module.exports = PdfGeneratorService;
