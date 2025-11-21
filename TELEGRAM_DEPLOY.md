# راهنمای انتشار مینی‌اپ در تلگرام

## پیش‌نیازها

1. یک ربات تلگرام (از طریق [@BotFather](https://t.me/BotFather))
2. یک سرور با آدرس HTTPS
3. دامنه یا subdomain برای مینی‌اپ

## مراحل راه‌اندازی

### ۱. ایجاد ربات تلگرام

1. در تلگرام، به [@BotFather](https://t.me/BotFather) پیام دهید
2. دستور `/newbot` را ارسال کنید
3. نام ربات را وارد کنید
4. Username ربات را وارد کنید (باید به `bot` ختم شود)
5. Token ربات را دریافت و ذخیره کنید

### ۲. ایجاد مینی‌اپ

1. به [@BotFather](https://t.me/BotFather) پیام دهید
2. دستور `/newapp` را ارسال کنید
3. ربات خود را انتخاب کنید
4. عنوان مینی‌اپ را وارد کنید
5. توضیحات کوتاه را وارد کنید
6. عکس (اختیاری) را آپلود کنید
7. **URL مینی‌اپ** را وارد کنید: `https://your-domain.com`
8. Short name را وارد کنید (برای لینک `t.me/yourbot/yourminiapp`)

### ۳. آماده‌سازی سرور

#### نصب وابستگی‌ها:

```bash
npm install
```

#### تنظیم متغیرهای محیطی:

فایل `.env` را ایجاد کنید:

```env
PORT=3000
NODE_ENV=production
JWT_SECRET=your-very-secure-secret-key
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
ZARINPAL_MERCHANT_ID=your-merchant-id
ZARINPAL_SANDBOX=false
DB_PATH=./database.sqlite
```

#### اجرای سرور:

```bash
npm start
```

یا برای استفاده از PM2 (توصیه می‌شود):

```bash
npm install -g pm2
pm2 start server.js --name miniappshop
pm2 save
pm2 startup
```

### ۴. تنظیم HTTPS

تلگرام فقط از HTTPS پشتیبانی می‌کند. برای تولید:

#### استفاده از Let's Encrypt (رایگان):

```bash
sudo apt-get update
sudo apt-get install certbot python3-certbot-nginx

# برای Nginx
sudo certbot --nginx -d your-domain.com

# یا برای Apache
sudo certbot --apache -d your-domain.com
```

#### استفاده از Cloudflare (رایگان):

1. دامنه خود را به Cloudflare اضافه کنید
2. DNS را تنظیم کنید
3. SSL/TLS را روی "Full" یا "Full (strict)" قرار دهید

### ۵. تنظیم Nginx (اختیاری اما توصیه می‌شود)

فایل تنظیمات Nginx:

```nginx
server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### ۶. تست مینی‌اپ

1. در تلگرام، به ربات خود پیام دهید
2. منوی ربات را باز کنید
3. روی "Mini App" یا نام مینی‌اپ کلیک کنید
4. مینی‌اپ باید در تلگرام باز شود

## تنظیمات اضافی

### Web App Manifest

برای بهبود تجربه کاربری، می‌توانید یک فایل `manifest.json` اضافه کنید:

```json
{
  "name": "فروشگاه آنلاین",
  "short_name": "فروشگاه",
  "description": "فروشگاه آنلاین با پشتیبانی از پرداخت",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#4CAF50",
  "theme_color": "#4CAF50",
  "orientation": "portrait"
}
```

### تنظیم Telegram Web App

در فایل `public/index.html`، کد زیر را اضافه کنید:

```html
<script src="https://telegram.org/js/telegram-web-app.js"></script>
<script>
  const tg = window.Telegram.WebApp;
  tg.ready();
  tg.expand();
  
  // تنظیم رنگ‌های تم
  tg.setHeaderColor('#4CAF50');
  tg.setBackgroundColor('#f5f7fa');
</script>
```

## عیب‌یابی

### مینی‌اپ باز نمی‌شود
- بررسی کنید که URL با HTTPS شروع می‌شود
- بررسی کنید که SSL معتبر است
- بررسی کنید که سرور در دسترس است

### خطای CORS
- مطمئن شوید که CORS در سرور فعال است
- بررسی کنید که headerهای درست ارسال می‌شوند

### خطای "Invalid domain"
- در پنل BotFather، URL مینی‌اپ را بررسی کنید
- مطمئن شوید که دامنه درست است

## نکات امنیتی

1. **هرگز Token ربات را در کد frontend قرار ندهید**
2. از HTTPS استفاده کنید
3. JWT_SECRET را قوی انتخاب کنید
4. به‌روزرسانی‌های امنیتی را نصب کنید
5. از فایروال استفاده کنید

## به‌روزرسانی مینی‌اپ

برای به‌روزرسانی:

1. تغییرات را در سرور اعمال کنید
2. سرور را restart کنید:
   ```bash
   pm2 restart miniappshop
   ```
3. در BotFather، می‌توانید URL را تغییر دهید (اختیاری)

## پشتیبانی

برای مشکلات بیشتر:
- [مستندات Telegram Mini Apps](https://core.telegram.org/bots/webapps)
- [مستندات BotFather](https://core.telegram.org/bots/api)

