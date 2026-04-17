# 🌐 Web Application - Quick Start Guide

## ⚡ Start in 30 Seconds

### 1. Install Dependencies (First Time Only)
```bash
npm install
```

### 2. Start Web Server
```bash
npm start
```

### 3. Open in Browser
Go to: **http://localhost:3000**

That's it! You're ready to go.

---

## 📋 What You Can Do

### Send Payslips
1. Click "📧 Send Payslips" tab
2. Click "🚀 Send Payslips Now"
3. Watch real-time progress
4. View results with success/failure details

### Manage Employees
1. Click "👥 Add / Edit Member" tab
2. View all current employees in table
3. Click "+ Add New Member" to add employee
4. Click "✏️ Edit" to modify employee
5. Click "🗑️ Delete" to remove employee

---

## 🔧 Configuration (Optional)

### For Real Email Sending

Create `.env` file in project root:
```
SMTP_USER=your.email@gmail.com
SMTP_PASS=your_app_password
```

Otherwise, emails are previewed in console (dev mode).

---

## 📱 Responsive Design

Works on:
- ✓ Desktop computers
- ✓ Tablets
- ✓ Mobile phones

---

## 🆘 Common Issues

| Issue | Solution |
|-------|----------|
| Port 3000 already in use | Kill process or use different port: `PORT=3001 npm start` |
| Excel file not found | Ensure `babai_excel_sheet.xlsx` exists in project root |
| Members not showing | Close Excel file if open |
| Emails not sending | Check SMTP configuration in `.env` |

---

## 🔗 Useful Links

- **Main App**: http://localhost:3000
- **API Docs**: See WEB_APPLICATION_GUIDE.md
- **Full Guide**: WEB_APPLICATION_GUIDE.md
- **PDF Details**: PDF_PAYSLIP_SYSTEM.md

---

## 💡 Tips

- ✓ Use + Add New Member before sending payslips
- ✓ Test with one member first
- ✓ Monitor console for detailed logs
- ✓ Create backup of Excel file before batch operations
- ✓ Check browser console (F12) if something seems off

---

**Ready to use? Open http://localhost:3000 now!** 🚀
