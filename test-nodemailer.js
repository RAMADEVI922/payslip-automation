// Simple test to check if nodemailer works
const nodemailer = require('nodemailer');

console.log('Testing nodemailer...');
console.log('nodemailer type:', typeof nodemailer);
console.log('nodemailer.createTransporter type:', typeof nodemailer.createTransporter);
console.log('Keys in nodemailer:', Object.keys(nodemailer));

if (typeof nodemailer.createTransporter === 'function') {
  console.log('✓ nodemailer.createTransporter is a function');
} else {
  console.log('✗ nodemailer.createTransporter is NOT a function');
  console.log('nodemailer:', nodemailer);
}
