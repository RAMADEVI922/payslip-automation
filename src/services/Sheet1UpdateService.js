/**
 * Sheet1UpdateService
 * Handles automatic population of Sheet1 when Employee ID changes
 * Maps data from Wage Sheet to Sheet1 payslip template
 */

const xlsx = require('xlsx');
const path = require('path');
const fs = require('fs');

class Sheet1UpdateService {
  constructor(config) {
    this.config = config;
    this.excelFilePath = config.excel.filePath;
  }

  /**
   * Gets all employee data from Wage Sheet indexed by Employee Code
   */
  async loadWageSheetData() {
    try {
      const workbook = xlsx.readFile(this.excelFilePath);
      const wageSheet = workbook.Sheets['Wage Sheet'];
      const wageData = xlsx.utils.sheet_to_json(wageSheet, { header: 1 });

      // Find header row (row 6, 0-indexed as row 6)
      const headerRowIndex = 6;
      const headers = wageData[headerRowIndex];

      // Create employee map
      const employeeMap = {};
      for (let i = headerRowIndex + 1; i < wageData.length; i++) {
        const row = wageData[i];
        if (!row || !row[1]) continue; // Column B has Emp Code

        const empCode = String(row[1]).trim(); // Column B: Emp Code
        if (!empCode || empCode.toLowerCase() === 'emp code') continue;

        employeeMap[empCode] = {
          sno: row[0], // A
          empCode: row[1], // B
          empName: row[2], // C
          uanNumber: row[3], // D
          esicNumber: row[4], // E
          monthDays: row[5], // F
          lop: row[6], // G
          pd: row[7], // H
          basic: row[8], // I
          da: row[9], // J
          lww: row[10], // K
          nafh: row[11], // L
          bonus: row[12], // M
          otHrs: row[13], // N
          otRate: row[14], // O
          wa: row[15], // P
          otAmount: row[16], // Q
          gross: row[17], // R
          epf: row[18], // S
          esi: row[19], // T
          canteen: row[20], // U
          pt: row[21], // V
          totalDeduction: row[22], // W
          netPay: row[23], // X
          remarks: row[24], // Y
        };
      }

      return employeeMap;
    } catch (error) {
      throw new Error(`Failed to load Wage Sheet data: ${error.message}`);
    }
  }

  /**
   * Updates Sheet1 with employee data for the given Employee ID
   */
  async updateSheet1(employeeId) {
    try {
      // Load employee data
      const employeeMap = await this.loadWageSheetData();

      if (!employeeMap[employeeId]) {
        throw new Error(`Employee ID ${employeeId} not found in Wage Sheet`);
      }

      const empData = employeeMap[employeeId];

      // Load workbook
      const workbook = xlsx.readFile(this.excelFilePath);
      const sheet1 = workbook.Sheets['Sheet1'];

      // Update cells in Sheet1
      const updates = {
        B7: empData.empCode, // Emp ID
        D7: empData.empName, // Employee Name
        B8: empData.esicNumber, // ESI NO
        D8: empData.uanNumber, // UAN NO
        F8: empData.empName, // Designation (using name for now)

        // Earnings
        B10: empData.basic, // BASIC
        B11: empData.da, // DA
        B12: empData.lww, // LWW
        B13: empData.wa, // Washing Allowance
        B14: empData.nafh, // NAFH
        B15: empData.otHrs, // OT Hours (in column A, but value in B)
        B16: empData.bonus, // Bonus

        // Deductions
        C10: empData.epf, // PF
        C11: empData.esi, // ESI
        C12: empData.pt, // PT
        C13: empData.canteen, // Canteen
        C14: 0, // LWF (not in wage sheet)
        C15: 0, // Recovery
        C16: 0, // Others

        // Summary
        B17: empData.gross, // Gross
        D17: empData.totalDeduction, // Total Deductions
        F17: empData.netPay, // Net pay
      };

      // Apply updates
      for (const [cell, value] of Object.entries(updates)) {
        if (!sheet1[cell]) {
          sheet1[cell] = {};
        }
        sheet1[cell].v = value;
        sheet1[cell].t = typeof value === 'number' ? 'n' : 's';
      }

      // Save workbook
      xlsx.writeFile(workbook, this.excelFilePath);

      return {
        success: true,
        message: `Sheet1 updated with data for ${empData.empName} (${employeeId})`,
        data: empData,
      };
    } catch (error) {
      throw new Error(`Failed to update Sheet1: ${error.message}`);
    }
  }

  /**
   * Gets Sheet1 data as formatted content for email
   */
  async getSheet1Content() {
    try {
      const workbook = xlsx.readFile(this.excelFilePath);
      const sheet1 = workbook.Sheets['Sheet1'];

      // Extract key values
      const values = {
        contractorName: sheet1.D4?.v || '',
        workLocation: sheet1.D5?.v || '',
        month: sheet1.A6?.v || '',
        empId: sheet1.B7?.v || '',
        empName: sheet1.D7?.v || '',
        location: sheet1.F7?.v || '',
        esiNo: sheet1.B8?.v || '',
        uanNo: sheet1.D8?.v || '',
        designation: sheet1.F8?.v || '',
        monthDays: sheet1.F9?.v || '',

        // Earnings
        basic: sheet1.B10?.v || 0,
        da: sheet1.B11?.v || 0,
        lww: sheet1.B12?.v || 0,
        wa: sheet1.B13?.v || 0,
        nafh: sheet1.B14?.v || 0,
        bonus: sheet1.B16?.v || 0,

        // Deductions
        pf: sheet1.D10?.v || 0,
        esi: sheet1.D11?.v || 0,
        pt: sheet1.D12?.v || 0,
        canteen: sheet1.D13?.v || 0,
        lwf: sheet1.D14?.v || 0,

        // Summary
        gross: sheet1.B17?.v || 0,
        totalDeductions: sheet1.D17?.v || 0,
        netPay: sheet1.F17?.v || 0,
      };

      return values;
    } catch (error) {
      throw new Error(`Failed to get Sheet1 content: ${error.message}`);
    }
  }
}

module.exports = Sheet1UpdateService;
