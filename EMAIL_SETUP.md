# راهنمای تنظیم ارسال ایمیل

برای ارسال واقعی کدهای تأیید به ایمیل کاربران، باید تنظیمات SMTP را پیکربندی کنید.

## تنظیمات Gmail

### مرحله ۱: فعال‌سازی App Password

1. به حساب Google خود وارد شوید
2. به [حساب Google](https://myaccount.google.com/) بروید
3. در بخش "امنیت" (Security)، "احراز هویت دو مرحله‌ای" (2-Step Verification) را فعال کنید
4. سپس به "App passwords" بروید
5. یک App Password جدید برای "Mail" ایجاد کنید
6. رمز ۱۶ کاراکتری را کپی کنید

### مرحله ۲: تنظیم فایل .env

فایل `.env` را ایجاد یا ویرایش کنید:

```env
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=ahmdiarsln@gmail.com
EMAIL_PASS=csjk pbvs ttem sklz
```

**نکته مهم**: از App Password استفاده کنید، نه رمز عبور معمولی Gmail.

## تنظیمات سایر سرویس‌های ایمیل

### Outlook/Hotmail

```env
EMAIL_HOST=smtp-mail.outlook.com
EMAIL_PORT=587
EMAIL_USER=your-email@outlook.com
EMAIL_PASS=your-password
```

### Yahoo Mail

```env
EMAIL_HOST=smtp.mail.yahoo.com
EMAIL_PORT=587
EMAIL_USER=your-email@yahoo.com
EMAIL_PASS=your-app-password
```

### سرویس‌های دیگر

برای سرویس‌های دیگر، اطلاعات SMTP را از ارائه‌دهنده سرویس خود دریافت کنید.

## حالت توسعه (بدون ایمیل)

اگر تنظیمات ایمیل را انجام ندهید، کدهای تأیید در کنسول سرور نمایش داده می‌شوند:

```bash
npm start
```

سپس در خروجی کنسول خواهید دید:
```
=== EMAIL VERIFICATION CODE ===
To: user@example.com
Code: 123456
==============================
```

## تست ارسال ایمیل

پس از تنظیم، می‌توانید با ثبت‌نام یک کاربر جدید، ارسال ایمیل را تست کنید.

## عیب‌یابی

### خطای "Invalid login"
- مطمئن شوید از App Password استفاده می‌کنید (نه رمز عبور معمولی)
- برای Gmail، احراز هویت دو مرحله‌ای باید فعال باشد

### خطای "Connection timeout"
- بررسی کنید که پورت 587 باز باشد
- برخی شبکه‌ها ممکن است SMTP را مسدود کنند

### ایمیل در Spam قرار می‌گیرد
- این طبیعی است برای ایمیل‌های خودکار
- می‌توانید از سرویس‌های حرفه‌ای‌تر مانند SendGrid یا Mailgun استفاده کنید

## استفاده از سرویس‌های حرفه‌ای

برای استفاده در محیط production، توصیه می‌شود از سرویس‌های حرفه‌ای استفاده کنید:

### SendGrid
```env
EMAIL_HOST=smtp.sendgrid.net
EMAIL_PORT=587
EMAIL_USER=apikey
EMAIL_PASS=your-sendgrid-api-key
```

### Mailgun
```env
EMAIL_HOST=smtp.mailgun.org
EMAIL_PORT=587
EMAIL_USER=your-mailgun-username
EMAIL_PASS=your-mailgun-password
```

