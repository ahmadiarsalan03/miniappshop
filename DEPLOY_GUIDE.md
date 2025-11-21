# راهنمای کامل Deploy روی سرور واقعی

این راهنما به شما کمک می‌کند تا برنامه را روی یک سرور واقعی deploy کنید و پرداخت را تست کنید.

## پیش‌نیازها

1. یک سرور VPS (مثلاً از DigitalOcean، Linode، Vultr، یا Hetzner)
2. یک دامنه (domain) - می‌توانید از Cloudflare رایگان استفاده کنید
3. دسترسی root یا sudo به سرور
4. Merchant ID واقعی از زرین‌پال

## مرحله ۱: آماده‌سازی سرور

### اتصال به سرور

```bash
ssh root@your-server-ip
```

### به‌روزرسانی سیستم

```bash
# برای Ubuntu/Debian
apt update && apt upgrade -y

# برای CentOS/RHEL
yum update -y
```

### نصب Node.js

```bash
# نصب Node.js 18.x (LTS)
curl -fsSL https://deb.nodesource.com/setup_18.x | bash -
apt-get install -y nodejs

# بررسی نسخه
node --version
npm --version
```

### نصب PM2 (برای مدیریت پروسه)

```bash
npm install -g pm2
```

### نصب Nginx

```bash
apt install nginx -y
systemctl start nginx
systemctl enable nginx
```

### نصب Certbot (برای SSL رایگان)

```bash
apt install certbot python3-certbot-nginx -y
```

## مرحله ۲: انتقال فایل‌ها به سرور

### روش ۱: استفاده از Git (توصیه می‌شود)

```bash
# نصب Git
apt install git -y

# کلون کردن پروژه
cd /var/www
git clone https://github.com/your-username/miniappshop.git
cd miniappshop

# نصب dependencies
npm install --production
```

### روش ۲: استفاده از SCP

از کامپیوتر محلی خود:

```bash
# فشرده‌سازی پروژه (بدون node_modules)
tar -czf miniappshop.tar.gz --exclude='node_modules' --exclude='.git' miniappshop/

# انتقال به سرور
scp miniappshop.tar.gz root@your-server-ip:/var/www/

# در سرور
cd /var/www
tar -xzf miniappshop.tar.gz
cd miniappshop
npm install --production
```

## مرحله ۳: تنظیمات محیطی

### ایجاد فایل `.env`

```bash
cd /var/www/miniappshop
nano .env
```

محتوای فایل `.env`:

```env
# Server
PORT=3000
NODE_ENV=production

# JWT Secret (تغییر دهید!)
JWT_SECRET=your-very-secure-random-secret-key-here

# Database
DB_PATH=/var/www/miniappshop/database.sqlite

# Email Configuration
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password

# Zarinpal Payment (Production)
ZARINPAL_MERCHANT_ID=your-real-merchant-id
ZARINPAL_SANDBOX=false
```

**نکته مهم**: 
- `JWT_SECRET` را به یک رشته تصادفی قوی تغییر دهید
- `ZARINPAL_MERCHANT_ID` را از پنل زرین‌پال دریافت کنید
- `ZARINPAL_SANDBOX=false` برای استفاده از درگاه واقعی

### تنظیم مجوزها

```bash
# ایجاد کاربر برای اجرای برنامه (اختیاری اما توصیه می‌شود)
useradd -m -s /bin/bash miniapp
chown -R miniapp:miniapp /var/www/miniappshop
```

## مرحله ۴: تنظیم DNS

### تنظیم DNS در Cloudflare یا ارائه‌دهنده دامنه

1. به پنل DNS خود بروید
2. یک رکورد A اضافه کنید:
   - **Type**: A
   - **Name**: @ (یا subdomain مثل `shop`)
   - **Content**: IP سرور شما
   - **TTL**: Auto

مثال:
```
Type: A
Name: shop
Content: 123.45.67.89
TTL: Auto
```

اگر از Cloudflare استفاده می‌کنید:
- Proxy را روی "DNS only" (خاکستری) قرار دهید تا SSL کار کند

## مرحله ۵: تنظیم Nginx

### ایجاد فایل تنظیمات Nginx

```bash
nano /etc/nginx/sites-available/miniappshop
```

محتوای فایل:

```nginx
# Redirect HTTP to HTTPS
server {
    listen 80;
    server_name your-domain.com www.your-domain.com;
    
    location /.well-known/acme-challenge/ {
        root /var/www/html;
    }
    
    location / {
        return 301 https://$server_name$request_uri;
    }
}

# HTTPS Server
server {
    listen 443 ssl http2;
    server_name your-domain.com www.your-domain.com;

    # SSL Configuration (بعد از دریافت گواهینامه)
    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    # Security Headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;

    # Logs
    access_log /var/log/nginx/miniappshop-access.log;
    error_log /var/log/nginx/miniappshop-error.log;

    # Proxy to Node.js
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
        
        # Timeouts
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
}
```

**نکته**: `your-domain.com` را با دامنه واقعی خود جایگزین کنید.

### فعال‌سازی سایت

```bash
# ایجاد لینک سمبلیک
ln -s /etc/nginx/sites-available/miniappshop /etc/nginx/sites-enabled/

# حذف سایت پیش‌فرض (اختیاری)
rm /etc/nginx/sites-enabled/default

# تست تنظیمات
nginx -t

# راه‌اندازی مجدد Nginx
systemctl restart nginx
```

## مرحله ۶: دریافت گواهینامه SSL

```bash
# دریافت گواهینامه SSL رایگان
certbot --nginx -d your-domain.com -d www.your-domain.com

# یا اگر subdomain دارید
certbot --nginx -d shop.your-domain.com
```

در طول فرآیند:
- ایمیل خود را وارد کنید
- شرایط را بپذیرید
- انتخاب کنید که آیا می‌خواهید ایمیل دریافت کنید (اختیاری)

### تمدید خودکار SSL

```bash
# تست تمدید خودکار
certbot renew --dry-run

# تمدید خودکار هر 12 ساعت (به صورت خودکار تنظیم می‌شود)
```

## مرحله ۷: اجرای برنامه با PM2

```bash
cd /var/www/miniappshop

# اجرای برنامه
pm2 start server.js --name miniappshop

# ذخیره تنظیمات PM2
pm2 save

# تنظیم startup script (برای اجرای خودکار بعد از reboot)
pm2 startup
# دستور نمایش داده شده را اجرا کنید
```

### دستورات مفید PM2

```bash
# مشاهده وضعیت
pm2 status

# مشاهده لاگ‌ها
pm2 logs miniappshop

# راه‌اندازی مجدد
pm2 restart miniappshop

# توقف
pm2 stop miniappshop

# حذف
pm2 delete miniappshop

# مانیتورینگ
pm2 monit
```

## مرحله ۸: تنظیمات Firewall

```bash
# نصب UFW (اگر نصب نیست)
apt install ufw -y

# تنظیم قوانین
ufw allow 22/tcp    # SSH
ufw allow 80/tcp    # HTTP
ufw allow 443/tcp   # HTTPS
ufw enable

# بررسی وضعیت
ufw status
```

## مرحله ۹: تنظیمات زرین‌پال

### در پنل زرین‌پال:

1. وارد پنل زرین‌پال شوید
2. به بخش "درگاه پرداخت" بروید
3. درگاه خود را ویرایش کنید یا ایجاد کنید
4. **Callback URL** را تنظیم کنید:
   ```
   https://your-domain.com/payment/callback
   ```
   یا اگر subdomain دارید:
   ```
   https://shop.your-domain.com/payment/callback
   ```
5. دامنه خود را در بخش "دامنه‌های مجاز" اضافه کنید

## مرحله ۱۰: تست برنامه

### ۱. تست دسترسی به سایت

```bash
# از سرور
curl http://localhost:3000

# از مرورگر
https://your-domain.com
```

### ۲. تست API

```bash
# تست دریافت محصولات
curl https://your-domain.com/api/products

# تست دسته‌بندی‌ها
curl https://your-domain.com/api/categories
```

### ۳. تست پرداخت

1. در مرورگر به `https://your-domain.com` بروید
2. ثبت‌نام کنید
3. محصولی به سبد خرید اضافه کنید
4. روی "تسویه حساب" کلیک کنید
5. باید به صفحه پرداخت زرین‌پال هدایت شوید

## عیب‌یابی

### مشکل: سایت باز نمی‌شود

```bash
# بررسی وضعیت Nginx
systemctl status nginx

# بررسی لاگ‌های Nginx
tail -f /var/log/nginx/error.log

# بررسی وضعیت PM2
pm2 status
pm2 logs miniappshop

# بررسی پورت 3000
netstat -tlnp | grep 3000
```

### مشکل: خطای SSL

```bash
# بررسی گواهینامه
certbot certificates

# تمدید دستی
certbot renew
systemctl reload nginx
```

### مشکل: خطای 502 Bad Gateway

```bash
# بررسی اینکه برنامه در حال اجرا است
pm2 status

# بررسی لاگ‌های برنامه
pm2 logs miniappshop --lines 50

# راه‌اندازی مجدد برنامه
pm2 restart miniappshop
```

### مشکل: خطای پرداخت زرین‌پال

1. بررسی کنید که `ZARINPAL_MERCHANT_ID` درست تنظیم شده است
2. بررسی کنید که `ZARINPAL_SANDBOX=false` است
3. بررسی کنید که Callback URL در پنل زرین‌پال درست تنظیم شده است
4. بررسی لاگ‌های سرور:
   ```bash
   pm2 logs miniappshop | grep -i zarinpal
   ```

## به‌روزرسانی برنامه

```bash
cd /var/www/miniappshop

# اگر از Git استفاده می‌کنید
git pull origin main

# نصب dependencies جدید (اگر وجود دارد)
npm install --production

# راه‌اندازی مجدد
pm2 restart miniappshop
```

## پشتیبان‌گیری

### پشتیبان‌گیری از دیتابیس

```bash
# ایجاد پشتیبان
cp /var/www/miniappshop/database.sqlite /var/backups/database-$(date +%Y%m%d).sqlite

# یا با tar
tar -czf /var/backups/miniappshop-$(date +%Y%m%d).tar.gz /var/www/miniappshop/database.sqlite
```

### اسکریپت پشتیبان‌گیری خودکار

```bash
# ایجاد اسکریپت
nano /usr/local/bin/backup-miniappshop.sh
```

محتوای اسکریپت:

```bash
#!/bin/bash
BACKUP_DIR="/var/backups"
DATE=$(date +%Y%m%d_%H%M%S)
SOURCE="/var/www/miniappshop/database.sqlite"

mkdir -p $BACKUP_DIR
cp $SOURCE $BACKUP_DIR/database-$DATE.sqlite

# حذف پشتیبان‌های قدیمی‌تر از 7 روز
find $BACKUP_DIR -name "database-*.sqlite" -mtime +7 -delete

echo "Backup completed: database-$DATE.sqlite"
```

اجرای خودکار با cron:

```bash
# ویرایش crontab
crontab -e

# اضافه کردن این خط (هر روز ساعت 2 صبح)
0 2 * * * /usr/local/bin/backup-miniappshop.sh
```

## امنیت

### 1. تغییر پورت SSH (اختیاری)

```bash
nano /etc/ssh/sshd_config
# تغییر Port 22 به Port 2222 (یا هر پورت دیگر)

systemctl restart sshd
```

### 2. غیرفعال کردن ورود با رمز عبور (استفاده از SSH Key)

```bash
nano /etc/ssh/sshd_config
# تغییر PasswordAuthentication yes به no

systemctl restart sshd
```

### 3. تنظیم fail2ban (برای محافظت از brute force)

```bash
apt install fail2ban -y
systemctl enable fail2ban
systemctl start fail2ban
```

## نکات مهم

1. **هرگز** فایل `.env` را در Git commit نکنید
2. **همیشه** از HTTPS استفاده کنید
3. **JWT_SECRET** را قوی انتخاب کنید
4. **دیتابیس** را به صورت منظم پشتیبان‌گیری کنید
5. **لاگ‌ها** را به صورت منظم بررسی کنید
6. **به‌روزرسانی‌های امنیتی** را نصب کنید

## پشتیبانی

اگر مشکلی داشتید:
1. لاگ‌های PM2 را بررسی کنید: `pm2 logs miniappshop`
2. لاگ‌های Nginx را بررسی کنید: `tail -f /var/log/nginx/error.log`
3. وضعیت سرویس‌ها را بررسی کنید: `systemctl status nginx`

---

**موفق باشید!** 🚀

