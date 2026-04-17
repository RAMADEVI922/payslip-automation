// Load environment variables from .env file
const fs = require('fs');
const path = require('path');
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split('\n').forEach(line => {
    const trimmedLine = line.trim();
    if (trimmedLine && !trimmedLine.startsWith('#')) {
      const [key, value] = trimmedLine.split('=');
      if (key && value) {
        process.env[key.trim()] = value.trim();
      }
    }
  });
}

// Clear module cache to avoid jest mocks interfering
Object.keys(require.cache).forEach(key => {
  if (key.includes('nodemailer') || key.includes('EmailService') || key.includes('PayslipController')) {
    delete require.cache[key];
  }
});

const PayslipController = require('./src/controllers/PayslipController');
const config = require('./config/default');

console.log('Testing app initialization...\n');
console.log('Environment:', {
  NODE_ENV: process.env.NODE_ENV,
  SMTP_HOST: process.env.SMTP_HOST,
  SMTP_PORT: process.env.SMTP_PORT,
  SMTP_USER: process.env.SMTP_USER,
  SMTP_PASS: process.env.SMTP_PASS ? '***' : 'NOT SET'
});
console.log('');

async function testInit() {
  try {
    const controller = new PayslipController(null, null, null, config);
    console.log('✓ Controller created');
    
    await controller.initialize();
    console.log('✓ Controller initialized successfully');
    console.log('✓ Email service configured for DEV MODE');
    
    console.log('\n✓✓✓ ALL SYSTEMS READY! ✓✓✓');
    console.log('\nYou can now run:\n  npm start\n');
    process.exit(0);
  } catch (error) {
    console.error('✗ Error:', error.message);
    console.error('\nFull error:', error);
    process.exit(1);
  }
}

testInit();
