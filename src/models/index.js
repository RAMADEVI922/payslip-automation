/**
 * Models module entry point
 * 
 * This module exports all data models, types, constants, and utility functions
 * for use throughout the Payslip Automation System.
 */

// Import all modules
const constants = require('./constants');
const responses = require('./responses');

// Re-export everything for convenient access
module.exports = {
  // Constants and enums
  ...constants,
  
  // Response utility functions
  ...responses,
  
  // Direct module access for specific imports
  constants,
  responses
};