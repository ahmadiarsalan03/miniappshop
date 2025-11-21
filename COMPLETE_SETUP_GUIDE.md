# راهنمای کامل راه‌اندازی و انتشار مینی‌اپ تلگرام

این راهنما به صورت مرحله‌به‌مرحله شما را برای راه‌اندازی و انتشار مینی‌اپ فروشگاه راهنمایی می‌کند.

---

## 📋 پیش‌نیازها

- Node.js نسخه 16 یا بالاتر
- یک سرور با دسترسی root (Ubuntu/Debian توصیه می‌شود)
- یک دامنه (Domain) یا Subdomain
- دسترسی به DNS برای تنظیم رکوردها

---

## مرحله 1: آماده‌سازی پروژه

### 1.1. نصب وابستگی‌ها

```bash
# اطمینان حاصل کنید که Node.js نصب است
node --version
npm --version

# وارد پوشه پروژه شوید
cd /path/to/miniappshop

# نصب وابستگی‌ها
npm install
```

### 1.2. ایجاد فایل `.env`

فایل `.env` را در ریشه پروژه ایجاد کنید:

```bash
nano .env
```

محتوای زیر را در آن قرار دهید:

```env
# Server Configuration
PORT=3000
NODE_ENV=production

# JWT Secret (یک رشته تصادفی و امن)
JWT_SECRET=your-very-secure-random-secret-key-change-this-123456789

# Telegram Bot Token (از @BotFather دریافت می‌کنید)
TELEGRAM_BOT_TOKEN=1234567890:ABCdefGHIjklMNOpqrsTUVwxyz

# Database
DB_PATH=./database.sqlite

# Email Configuration (برای ارسال ایمیل - اختیاری)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password

# Zarinpal Payment Gateway
ZARINPAL_MERCHANT_ID=your-merchant-id
ZARINPAL_SANDBOX=false
ZARINPAL_CALLBACK_URL=https://your-domain.com/api/payment/callback
```

**نکات مهم:**
- `JWT_SECRET`: یک رشته تصادفی و امن انتخاب کنید (حداقل 32 کاراکتر)
- `TELEGRAM_BOT_TOKEN`: در مرحله بعد دریافت می‌کنید
- `ZARINPAL_MERCHANT_ID`: از پنل زرین‌پال دریافت می‌کنید

---

## مرحله 2: ایجاد ربات تلگرام

### 2.1. دریافت Bot Token

1. در تلگرام به [@BotFather](https://t.me/BotFather) بروید
2. دستور `/newbot` را ارسال کنید
3. نام ربات را وارد کنید (مثلاً: "فروشگاه آنلاین")
4. Username ربات را وارد کنید (باید به `bot` ختم شود، مثلاً: `myshop_bot`)
5. **Bot Token** را کپی کنید (مثلاً: `1234567890:ABCdefGHIjklMNOpqrsTUVwxyz`)
6. این Token را در فایل `.env` در قسمت `TELEGRAM_BOT_TOKEN` قرار دهید

### 2.2. تنظیمات ربات (اختیاری)

```bash
# تنظیم توضیحات ربات
/setdescription

# تنظیم عکس ربات
/setuserpic

# تنظیم دستورات
/setcommands
```

---

## مرحله 3: آماده‌سازی سرور

### 3.1. اتصال به سرور

```bash
ssh root@your-server-ip
```

### 3.2. نصب Node.js

```bash
# برای Ubuntu/Debian
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# بررسی نصب
node --version
npm --version
```

### 3.3. نصب PM2 (برای مدیریت پروسه)

```bash
npm install -g pm2
```

### 3.4. نصب Nginx

```bash
sudo apt update
sudo apt install nginx -y
sudo systemctl start nginx
sudo systemctl enable nginx
```

### 3.5. آپلود فایل‌های پروژه

**📖 برای راهنمای کامل روش‌های انتقال فایل، فایل [DEPLOYMENT_METHODS.md](./DEPLOYMENT_METHODS.md) را مطالعه کنید.**

روش 1: استفاده از Git (توصیه می‌شود)
```bash
cd /var/www
git clone your-repository-url miniappshop
cd miniappshop
npm install
```

روش 2: استفاده از اسکریپت Deploy خودکار
```bash
# در کامپیوتر محلی
# 1. فایل deploy.sh را ویرایش کنید (SERVER و REMOTE_PATH)
# 2. اجرا کنید:
./deploy.sh
```

روش 3: استفاده از SCP
```bash
# از کامپیوتر محلی
scp -r /path/to/miniappshop root@your-server-ip:/var/www/
```

روش 4: استفاده از rsync (برای به‌روزرسانی)
```bash
# از کامپیوتر محلی
rsync -avz --exclude 'node_modules' --exclude '.git' \
  /path/to/miniappshop/ root@your-server-ip:/var/www/miniappshop/
```

### 3.6. تنظیم فایل `.env` در سرور

```bash
cd /var/www/miniappshop
nano .env
```

مقادیر را مطابق با سرور تنظیم کنید (مخصوصاً `ZARINPAL_CALLBACK_URL`)

---

## مرحله 4: تنظیم DNS

### 4.1. تنظیم A Record

در پنل DNS دامنه خود (مثلاً Cloudflare یا cPanel):

1. یک **A Record** اضافه کنید:
   - **Name**: `shop` (یا هر نام دیگری)
   - **Type**: `A`
   - **Value**: IP سرور شما
   - **TTL**: `3600` (یا Auto)

2. نتیجه: `shop.yourdomain.com` به IP سرور شما اشاره می‌کند

---

## مرحله 5: تنظیم SSL (HTTPS)

### 5.1. نصب Certbot

```bash
sudo apt install certbot python3-certbot-nginx -y
```

### 5.2. دریافت گواهینامه SSL

```bash
sudo certbot --nginx -d shop.yourdomain.com
```

- ایمیل خود را وارد کنید
- شرایط را بپذیرید
- گواهینامه به صورت خودکار نصب می‌شود

### 5.3. تمدید خودکار SSL

```bash
sudo certbot renew --dry-run
```

---

## مرحله 6: تنظیم Nginx

### 6.1. ایجاد فایل تنظیمات

```bash
sudo nano /etc/nginx/sites-available/miniappshop
```

محتوای زیر را قرار دهید:

```nginx
server {
    listen 80;
    server_name shop.yourdomain.com;
    
    # Redirect HTTP to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name shop.yourdomain.com;

    # SSL Configuration
    ssl_certificate /etc/letsencrypt/live/shop.yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/shop.yourdomain.com/privkey.pem;
    
    # SSL Settings
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;

    # Security Headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;

    # Root directory
    root /var/www/miniappshop/public;
    index index.html;

    # Logs
    access_log /var/log/nginx/miniappshop-access.log;
    error_log /var/log/nginx/miniappshop-error.log;

    # Main location
    location / {
        try_files $uri $uri/ /index.html;
    }

    # API Proxy
    location /api {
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

    # Static files
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

**نکته:** `shop.yourdomain.com` را با دامنه خود جایگزین کنید.

### 6.2. فعال کردن سایت

```bash
sudo ln -s /etc/nginx/sites-available/miniappshop /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

---

## مرحله 7: راه‌اندازی برنامه با PM2

### 7.1. شروع برنامه

```bash
cd /var/www/miniappshop
pm2 start server.js --name miniappshop
```

### 7.2. تنظیمات PM2

```bash
# ذخیره تنظیمات
pm2 save

# تنظیم startup script
pm2 startup
# دستور نمایش داده شده را اجرا کنید

# مشاهده لاگ‌ها
pm2 logs miniappshop

# مشاهده وضعیت
pm2 status
```

### 7.3. دستورات مفید PM2

```bash
# راه‌اندازی مجدد
pm2 restart miniappshop

# توقف
pm2 stop miniappshop

# حذف
pm2 delete miniappshop

# مشاهده اطلاعات
pm2 info miniappshop
```

---

## مرحله 8: ایجاد مینی‌اپ در تلگرام

### 8.1. ایجاد مینی‌اپ

1. به [@BotFather](https://t.me/BotFather) بروید
2. دستور `/newapp` را ارسال کنید
3. ربات خود را انتخاب کنید
4. **Title**: نام مینی‌اپ (مثلاً: "فروشگاه آنلاین")
5. **Short name**: نام کوتاه (مثلاً: `myshop`)
6. **Description**: توضیحات کوتاه
7. **Photo**: عکس مینی‌اپ (اختیاری)
8. **Animation**: انیمیشن (اختیاری)
9. **Web App URL**: `https://shop.yourdomain.com`
10. **Short name**: همان نام کوتاه قبلی

### 8.2. دریافت لینک مینی‌اپ

بعد از ایجاد، لینک مینی‌اپ به این صورت خواهد بود:
```
https://t.me/yourbot/yourminiapp
```

یا می‌توانید از دکمه Menu ربات استفاده کنید.

---

## مرحله 9: تست و بررسی

### 9.1. تست API

```bash
# تست سلامت سرور
curl https://shop.yourdomain.com/api/health

# تست احراز هویت (باید از تلگرام انجام شود)
```

### 9.2. بررسی لاگ‌ها

```bash
# لاگ PM2
pm2 logs miniappshop

# لاگ Nginx
sudo tail -f /var/log/nginx/miniappshop-access.log
sudo tail -f /var/log/nginx/miniappshop-error.log
```

### 9.3. تست مینی‌اپ

1. لینک مینی‌اپ را در تلگرام باز کنید
2. باید به صورت خودکار احراز هویت شود
3. صفحه اصلی نمایش داده شود

---

## مرحله 10: تنظیمات امنیتی (توصیه می‌شود)

### 10.1. فایروال

```bash
# نصب UFW
sudo apt install ufw

# اجازه HTTP و HTTPS
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# اجازه SSH (مهم!)
sudo ufw allow 22/tcp

# فعال کردن فایروال
sudo ufw enable
```

### 10.2. به‌روزرسانی سیستم

```bash
sudo apt update
sudo apt upgrade -y
```

---

## مرحله 11: پشتیبان‌گیری

### 11.1. پشتیبان‌گیری از دیتابیس

```bash
# ایجاد اسکریپت پشتیبان‌گیری
nano /var/www/miniappshop/backup.sh
```

محتوای اسکریپت:

```bash
#!/bin/bash
BACKUP_DIR="/var/backups/miniappshop"
DATE=$(date +%Y%m%d_%H%M%S)
mkdir -p $BACKUP_DIR
cp /var/www/miniappshop/database.sqlite $BACKUP_DIR/database_$DATE.sqlite
# حذف پشتیبان‌های قدیمی‌تر از 7 روز
find $BACKUP_DIR -name "database_*.sqlite" -mtime +7 -delete
```

اجرای خودکار:

```bash
chmod +x /var/www/miniappshop/backup.sh
# اضافه کردن به crontab (هر روز ساعت 2 صبح)
crontab -e
# اضافه کردن این خط:
0 2 * * * /var/www/miniappshop/backup.sh
```

---

## 🔧 عیب‌یابی

### مشکل: مینی‌اپ باز نمی‌شود

1. بررسی کنید که HTTPS فعال است
2. بررسی کنید که URL درست است
3. لاگ‌های Nginx و PM2 را بررسی کنید

### مشکل: احراز هویت کار نمی‌کند

1. بررسی کنید که `TELEGRAM_BOT_TOKEN` درست است
2. بررسی کنید که initData از تلگرام ارسال می‌شود
3. لاگ‌های سرور را بررسی کنید

### مشکل: پرداخت کار نمی‌کند

1. بررسی کنید که `ZARINPAL_MERCHANT_ID` درست است
2. بررسی کنید که `ZARINPAL_CALLBACK_URL` درست است
3. بررسی کنید که در پنل زرین‌پال callback URL ثبت شده است

---

## 📞 پشتیبانی

اگر مشکلی پیش آمد:

1. لاگ‌ها را بررسی کنید
2. تنظیمات را دوباره بررسی کنید
3. مستندات Telegram Web App را مطالعه کنید

---

## ✅ چک‌لیست نهایی

- [ ] Node.js نصب شده است
- [ ] فایل `.env` تنظیم شده است
- [ ] Bot Token دریافت شده است
- [ ] سرور آماده است
- [ ] DNS تنظیم شده است
- [ ] SSL نصب شده است
- [ ] Nginx تنظیم شده است
- [ ] برنامه با PM2 اجرا می‌شود
- [ ] مینی‌اپ در تلگرام ایجاد شده است
- [ ] مینی‌اپ در تلگرام کار می‌کند

---

**موفق باشید! 🚀**

