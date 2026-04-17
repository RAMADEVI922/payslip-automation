#!/bin/bash
# Test scenario for the payslip application

# The test inputs
# We'll use employees from the Excel file

(
  sleep 1
  echo "John Doe"
  sleep 1  
  echo "john.doe@company.com"
  sleep 1
  echo "no"
) | npm start
