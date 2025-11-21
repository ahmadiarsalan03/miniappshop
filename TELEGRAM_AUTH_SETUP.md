# راهنمای تنظیم احراز هویت تلگرام

## تغییرات اعمال شده

سیستم احراز هویت از ایمیل/رمز عبور به **Telegram Web App API** تغییر یافته است.

## تنظیمات مورد نیاز

### 1. دریافت Bot Token

1. به [@BotFather](https://t.me/BotFather) در تلگرام بروید
2. دستور `/newbot` را ارسال کنید
3. نام و username ربات را وارد کنید
4. **Bot Token** را دریافت و کپی کنید

### 2. تنظیم متغیر محیطی

در فایل `.env` خود، متغیر زیر را اضافه کنید:

```env
TELEGRAM_BOT_TOKEN=your-bot-token-here
```

**مثال:**
```env
TELEGRAM_BOT_TOKEN=1234567890:ABCdefGHIjklMNOpqrsTUVwxyz
```

### 3. نحوه کار

1. کاربر از طریق تلگرام به مینی‌اپ دسترسی پیدا می‌کند
2. Telegram Web App API به صورت خودکار اطلاعات کاربر را ارسال می‌کند
3. سیستم این اطلاعات را verify می‌کند
4. اگر کاربر جدید باشد، به صورت خودکار ایجاد می‌شود
5. اگر کاربر موجود باشد، اطلاعات به‌روزرسانی می‌شود
6. JWT token برای احراز هویت برگردانده می‌شود

### 4. اطلاعات کاربر از تلگرام

سیستم به صورت خودکار این اطلاعات را از تلگرام دریافت می‌کند:
- **User ID** (شناسه عددی کاربر)
- **First Name** (نام)
- **Last Name** (نام خانوادگی)
- **Username** (نام کاربری - اختیاری)
- **Language Code** (کد زبان)

### 5. تغییرات دیتابیس

- `telegram_user_id` به عنوان شناسه اصلی کاربر استفاده می‌شود
- `email` و `password` اختیاری شده‌اند (برای کاربران قدیمی)
- `telegram_user_id` unique است

### 6. Endpoint جدید

**POST** `/api/auth/telegram`

**Request Body:**
```json
{
  "initData": "telegram-init-data-string"
}
```

**Response:**
```json
{
  "token": "jwt-token",
  "user": {
    "id": 1,
    "full_name": "نام کاربر",
    "phone": "username",
    "address": "",
    "balance": 0,
    "telegram_user_id": "123456789"
  }
}
```

## نکات مهم

1. **Bot Token را محرمانه نگه دارید** - هرگز آن را در کد frontend قرار ندهید
2. **HTTPS الزامی است** - Telegram فقط از HTTPS پشتیبانی می‌کند
3. **initData verification** - سیستم به صورت خودکار initData را verify می‌کند
4. **Fallback** - اگر Telegram Web App در دسترس نباشد، سیستم از token موجود استفاده می‌کند

## تست

برای تست در محیط توسعه:

1. Bot Token را در `.env` تنظیم کنید
2. سرور را راه‌اندازی کنید
3. مینی‌اپ را در تلگرام باز کنید
4. احراز هویت به صورت خودکار انجام می‌شود

## مشکلات احتمالی

### initData در دسترس نیست
- مطمئن شوید که مینی‌اپ از طریق تلگرام باز شده است
- در محیط توسعه (localhost)، initData ممکن است در دسترس نباشد

### Verification failed
- Bot Token را بررسی کنید
- مطمئن شوید که initData به درستی ارسال می‌شود

