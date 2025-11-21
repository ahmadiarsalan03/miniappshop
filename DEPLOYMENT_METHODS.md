# راه‌های انتقال فایل‌ها به سرور

این راهنما روش‌های مختلف انتقال فایل‌های پروژه به سرور را توضیح می‌دهد.

---

## 🏆 روش 1: Git (توصیه می‌شود - بهترین روش)

### مزایا:
- ✅ مدیریت نسخه (Version Control)
- ✅ آسان برای به‌روزرسانی
- ✅ امکان Rollback
- ✅ مناسب برای همکاری تیمی
- ✅ رایگان (GitHub, GitLab, Bitbucket)

### مراحل:

#### 1.1. ایجاد Repository

```bash
# در کامپیوتر محلی
cd /path/to/miniappshop

# اگر Git نصب نیست
git init

# اضافه کردن فایل‌ها
git add .

# Commit اولیه
git commit -m "Initial commit"

# ایجاد repository در GitHub/GitLab
# سپس:
git remote add origin https://github.com/yourusername/miniappshop.git
git branch -M main
git push -u origin main
```

#### 1.2. در سرور

```bash
# نصب Git در سرور
sudo apt update
sudo apt install git -y

# Clone پروژه
cd /var/www
git clone https://github.com/yourusername/miniappshop.git
cd miniappshop

# نصب وابستگی‌ها
npm install

# ایجاد فایل .env
nano .env
# مقادیر را وارد کنید

# راه‌اندازی
pm2 start server.js --name miniappshop
```

#### 1.3. به‌روزرسانی در سرور

```bash
cd /var/www/miniappshop
git pull origin main
npm install  # اگر package.json تغییر کرده باشد
pm2 restart miniappshop
```

---

## 📦 روش 2: SCP (Secure Copy)

### مزایا:
- ✅ امن (SSH)
- ✅ ساده و سریع
- ✅ بدون نیاز به Git

### مراحل:

#### 2.1. از کامپیوتر محلی

```bash
# انتقال کل پوشه
scp -r /path/to/miniappshop root@your-server-ip:/var/www/

# یا فقط فایل‌های خاص (بدون node_modules)
cd /path/to/miniappshop
tar -czf miniappshop.tar.gz --exclude='node_modules' --exclude='.git' .
scp miniappshop.tar.gz root@your-server-ip:/var/www/
```

#### 2.2. در سرور

```bash
# اگر فایل tar.gz فرستاده‌اید
cd /var/www
tar -xzf miniappshop.tar.gz
cd miniappshop
npm install
```

---

## 🔄 روش 3: rsync (بهترین برای به‌روزرسانی)

### مزایا:
- ✅ فقط فایل‌های تغییر یافته را انتقال می‌دهد
- ✅ سریع
- ✅ مناسب برای به‌روزرسانی‌های مکرر

### مراحل:

#### 3.1. نصب rsync (اگر نصب نیست)

```bash
# در کامپیوتر محلی (Mac/Linux)
# معمولاً از قبل نصب است

# در Windows: از WSL یا Git Bash استفاده کنید
```

#### 3.2. انتقال فایل‌ها

```bash
# از کامپیوتر محلی
rsync -avz --exclude 'node_modules' --exclude '.git' \
  /path/to/miniappshop/ root@your-server-ip:/var/www/miniappshop/
```

**گزینه‌ها:**
- `-a`: Archive mode (حفظ مجوزها و تاریخ)
- `-v`: Verbose (نمایش جزئیات)
- `-z`: Compression (فشرده‌سازی)
- `--exclude`: حذف پوشه‌های خاص

#### 3.3. در سرور

```bash
cd /var/www/miniappshop
npm install
pm2 restart miniappshop
```

---

## 📁 روش 4: SFTP (با FileZilla یا WinSCP)

### مزایا:
- ✅ رابط گرافیکی
- ✅ مناسب برای مبتدیان
- ✅ امکان ویرایش مستقیم فایل‌ها

### مراحل:

#### 4.1. نصب FileZilla

- دانلود از: https://filezilla-project.org/
- یا WinSCP برای Windows: https://winscp.net/

#### 4.2. اتصال

1. **Host**: `sftp://your-server-ip` یا `your-domain.com`
2. **Username**: `root` یا `your-username`
3. **Password**: رمز عبور سرور
4. **Port**: `22`

#### 4.3. انتقال فایل‌ها

1. پوشه محلی را در سمت چپ باز کنید
2. پوشه `/var/www` را در سمت راست باز کنید
3. فایل‌ها را Drag & Drop کنید
4. **نکته**: `node_modules` را انتقال ندهید

---

## ☁️ روش 5: Cloud Storage (Dropbox, Google Drive)

### مزایا:
- ✅ ساده
- ✅ مناسب برای فایل‌های کوچک

### معایب:
- ❌ کند
- ❌ محدودیت حجم
- ❌ مناسب برای پروژه‌های بزرگ نیست

### مراحل:

1. فایل‌ها را در Cloud Storage آپلود کنید
2. در سرور دانلود کنید:

```bash
# مثال با wget
wget https://your-dropbox-link/miniappshop.zip
unzip miniappshop.zip
```

---

## 🎯 مقایسه روش‌ها

| روش | سرعت | امنیت | مدیریت نسخه | به‌روزرسانی | توصیه |
|-----|------|-------|-------------|-------------|-------|
| **Git** | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ✅ | ⭐⭐⭐⭐⭐ | 🏆 بهترین |
| **rsync** | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ❌ | ⭐⭐⭐⭐⭐ | ⭐ عالی |
| **SCP** | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ❌ | ⭐⭐ | ⭐ خوب |
| **SFTP** | ⭐⭐ | ⭐⭐⭐⭐⭐ | ❌ | ⭐⭐ | ⭐ خوب |
| **Cloud** | ⭐ | ⭐⭐⭐ | ❌ | ⭐ | ❌ ضعیف |

---

## 📝 اسکریپت خودکار Deploy

می‌توانید یک اسکریپت برای deploy خودکار ایجاد کنید:

### `deploy.sh` (در کامپیوتر محلی)

```bash
#!/bin/bash

SERVER="root@your-server-ip"
REMOTE_PATH="/var/www/miniappshop"
LOCAL_PATH="/path/to/miniappshop"

echo "🚀 شروع Deploy..."

# انتقال فایل‌ها با rsync
rsync -avz --exclude 'node_modules' --exclude '.git' \
  --exclude 'database.sqlite' --exclude '.env' \
  $LOCAL_PATH/ $SERVER:$REMOTE_PATH/

# اجرای دستورات در سرور
ssh $SERVER << 'ENDSSH'
cd /var/www/miniappshop
npm install --production
pm2 restart miniappshop
echo "✅ Deploy کامل شد!"
ENDSSH

echo "🎉 تمام!"
```

**اجرا:**
```bash
chmod +x deploy.sh
./deploy.sh
```

---

## 🔒 نکات امنیتی

### 1. استفاده از SSH Key (به جای رمز عبور)

```bash
# ایجاد SSH Key
ssh-keygen -t rsa -b 4096

# کپی به سرور
ssh-copy-id root@your-server-ip

# حالا بدون رمز عبور می‌توانید متصل شوید
```

### 2. محافظت از فایل `.env`

```bash
# در .gitignore اضافه کنید
echo ".env" >> .gitignore

# یا در rsync exclude کنید
--exclude '.env'
```

### 3. استفاده از کاربر غیر root

```bash
# ایجاد کاربر جدید
adduser deploy
usermod -aG sudo deploy

# انتقال فایل‌ها به کاربر جدید
chown -R deploy:deploy /var/www/miniappshop
```

---

## ✅ چک‌لیست انتقال

- [ ] فایل `.env` را در سرور ایجاد کرده‌اید
- [ ] `node_modules` را انتقال نداده‌اید
- [ ] `.git` را انتقال نداده‌اید (مگر اینکه بخواهید)
- [ ] `database.sqlite` را backup گرفته‌اید (اگر وجود دارد)
- [ ] مجوزهای فایل‌ها درست است
- [ ] `npm install` را در سرور اجرا کرده‌اید
- [ ] برنامه با PM2 راه‌اندازی شده است

---

## 🎓 توصیه نهایی

**برای پروژه‌های جدی:**
1. از **Git** استفاده کنید (GitHub/GitLab)
2. برای به‌روزرسانی‌های سریع از **rsync** استفاده کنید
3. یک اسکریپت `deploy.sh` ایجاد کنید

**برای شروع سریع:**
- از **SCP** یا **SFTP** استفاده کنید

---

## 📞 مثال کامل با Git

```bash
# ===== در کامپیوتر محلی =====

# 1. ایجاد repository
cd /path/to/miniappshop
git init
git add .
git commit -m "Initial commit"

# 2. Push به GitHub
git remote add origin https://github.com/yourusername/miniappshop.git
git push -u origin main

# ===== در سرور =====

# 3. Clone
cd /var/www
git clone https://github.com/yourusername/miniappshop.git
cd miniappshop

# 4. تنظیمات
nano .env  # مقادیر را وارد کنید

# 5. نصب و راه‌اندازی
npm install
pm2 start server.js --name miniappshop

# ===== به‌روزرسانی بعدی =====

# در کامپیوتر محلی
git add .
git commit -m "Update"
git push

# در سرور
cd /var/www/miniappshop
git pull
npm install  # اگر package.json تغییر کرده
pm2 restart miniappshop
```

---

**موفق باشید! 🚀**

