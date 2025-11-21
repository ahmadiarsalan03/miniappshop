#!/bin/bash

# رنگ‌ها برای خروجی
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}راه‌اندازی سریع مینی‌اپ فروشگاه${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""

# بررسی Node.js
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js نصب نشده است!${NC}"
    echo "لطفاً Node.js را نصب کنید: https://nodejs.org"
    exit 1
fi

echo -e "${GREEN}✓ Node.js پیدا شد: $(node --version)${NC}"

# بررسی npm
if ! command -v npm &> /dev/null; then
    echo -e "${RED}❌ npm نصب نشده است!${NC}"
    exit 1
fi

echo -e "${GREEN}✓ npm پیدا شد: $(npm --version)${NC}"
echo ""

# بررسی فایل .env
if [ ! -f .env ]; then
    echo -e "${YELLOW}⚠ فایل .env وجود ندارد${NC}"
    echo "ایجاد فایل .env..."
    
    cat > .env << EOF
# Server Configuration
PORT=3000
NODE_ENV=development

# JWT Secret (تغییر دهید!)
JWT_SECRET=$(openssl rand -hex 32)

# Telegram Bot Token (از @BotFather دریافت کنید)
TELEGRAM_BOT_TOKEN=

# Database
DB_PATH=./database.sqlite

# Email Configuration (اختیاری)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=
EMAIL_PASS=

# Zarinpal Payment Gateway
ZARINPAL_MERCHANT_ID=
ZARINPAL_SANDBOX=true
ZARINPAL_CALLBACK_URL=http://localhost:3000/api/payment/callback
EOF
    
    echo -e "${GREEN}✓ فایل .env ایجاد شد${NC}"
    echo -e "${YELLOW}⚠ لطفاً فایل .env را ویرایش کنید و مقادیر را تنظیم کنید${NC}"
    echo ""
fi

# نصب وابستگی‌ها
echo "نصب وابستگی‌ها..."
if npm install; then
    echo -e "${GREEN}✓ وابستگی‌ها نصب شدند${NC}"
else
    echo -e "${RED}❌ خطا در نصب وابستگی‌ها${NC}"
    exit 1
fi

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}راه‌اندازی کامل شد!${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo "مراحل بعدی:"
echo "1. فایل .env را ویرایش کنید"
echo "2. Bot Token را از @BotFather دریافت کنید"
echo "3. دستور زیر را اجرا کنید:"
echo ""
echo -e "${YELLOW}   npm start${NC}"
echo ""
echo "یا برای محیط توسعه:"
echo -e "${YELLOW}   npm run dev${NC}"
echo ""

