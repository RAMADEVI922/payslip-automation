# PowerShell script to test the payslip application
# This provides test inputs to the application

Write-Host "Starting Payslip Application in Test Mode..." -ForegroundColor Green
Write-Host ""

# Create the input string
$testInput = @"
John Doe
john.doe@company.com
no
"@

# Run the app with the test input
$testInput | npm start
