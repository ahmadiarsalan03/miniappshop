#!/bin/bash

# ============================================
# اسکریپت Deploy خودکار برای مینی‌اپ فروشگاه
# ============================================

# رنگ‌ها
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# تنظیمات (تغییر دهید)
SERVER="root@your-server-ip"  # آدرس سرور
REMOTE_PATH="/var/www/miniappshop"  # مسیر در سرور
LOCAL_PATH="$(pwd)"  # مسیر فعلی (پوشه پروژه)

# بررسی تنظیمات
if [ "$SERVER" = "root@your-server-ip" ]; then
    echo -e "${RED}❌ لطفاً تنظیمات را در فایل deploy.sh تغییر دهید!${NC}"
    echo -e "${YELLOW}خط 10: SERVER را تغییر دهید${NC}"
    exit 1
fi

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}🚀 شروع Deploy مینی‌اپ فروشگاه${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# بررسی وجود فایل‌های ضروری
if [ ! -f "package.json" ]; then
    echo -e "${RED}❌ فایل package.json پیدا نشد!${NC}"
    echo "مطمئن شوید که در پوشه پروژه هستید."
    exit 1
fi

echo -e "${GREEN}✓ فایل‌های پروژه پیدا شد${NC}"
echo ""

# انتخاب روش Deploy
echo -e "${YELLOW}روش Deploy را انتخاب کنید:${NC}"
echo "1) rsync (توصیه می‌شود - سریع)"
echo "2) Git (اگر از Git استفاده می‌کنید)"
echo "3) SCP (ساده)"
read -p "انتخاب (1-3): " method

case $method in
    1)
        echo ""
        echo -e "${BLUE}📦 انتقال فایل‌ها با rsync...${NC}"
        
        # بررسی نصب rsync
        if ! command -v rsync &> /dev/null; then
            echo -e "${RED}❌ rsync نصب نشده است!${NC}"
            echo "نصب: sudo apt install rsync (Linux) یا brew install rsync (Mac)"
            exit 1
        fi
        
        rsync -avz --progress \
            --exclude 'node_modules' \
            --exclude '.git' \
            --exclude 'database.sqlite' \
            --exclude '.env' \
            --exclude '*.log' \
            --exclude '.DS_Store' \
            "$LOCAL_PATH/" "$SERVER:$REMOTE_PATH/"
        
        if [ $? -eq 0 ]; then
            echo -e "${GREEN}✓ فایل‌ها با موفقیت انتقال یافتند${NC}"
        else
            echo -e "${RED}❌ خطا در انتقال فایل‌ها${NC}"
            exit 1
        fi
        ;;
    2)
        echo ""
        echo -e "${BLUE}📦 استفاده از Git...${NC}"
        
        # بررسی تغییرات
        if [ -d ".git" ]; then
            echo "بررسی تغییرات Git..."
            git status
            
            read -p "آیا می‌خواهید تغییرات را commit و push کنید؟ (y/n): " commit_choice
            if [ "$commit_choice" = "y" ]; then
                read -p "پیام commit: " commit_msg
                git add .
                git commit -m "$commit_msg"
                git push
            fi
        else
            echo -e "${YELLOW}⚠ پوشه .git پیدا نشد${NC}"
        fi
        
        echo "در سرور دستورات زیر را اجرا کنید:"
        echo "  cd $REMOTE_PATH"
        echo "  git pull"
        echo "  npm install"
        echo "  pm2 restart miniappshop"
        exit 0
        ;;
    3)
        echo ""
        echo -e "${BLUE}📦 انتقال فایل‌ها با SCP...${NC}"
        
        # ایجاد فایل tar.gz
        echo "ایجاد فایل فشرده..."
        tar -czf /tmp/miniappshop-deploy.tar.gz \
            --exclude='node_modules' \
            --exclude='.git' \
            --exclude='database.sqlite' \
            --exclude='.env' \
            --exclude='*.log' \
            .
        
        # انتقال
        scp /tmp/miniappshop-deploy.tar.gz "$SERVER:/tmp/"
        
        # استخراج در سرور
        ssh "$SERVER" << ENDSSH
cd $REMOTE_PATH
tar -xzf /tmp/miniappshop-deploy.tar.gz
rm /tmp/miniappshop-deploy.tar.gz
ENDSSH
        
        # حذف فایل موقت
        rm /tmp/miniappshop-deploy.tar.gz
        
        echo -e "${GREEN}✓ فایل‌ها با موفقیت انتقال یافتند${NC}"
        ;;
    *)
        echo -e "${RED}❌ انتخاب نامعتبر${NC}"
        exit 1
        ;;
esac

echo ""
echo -e "${BLUE}⚙️  اجرای دستورات در سرور...${NC}"

# اجرای دستورات در سرور
ssh "$SERVER" << 'ENDSSH'
cd /var/www/miniappshop

echo "📦 نصب وابستگی‌ها..."
npm install --production

echo "🔄 راه‌اندازی مجدد PM2..."
pm2 restart miniappshop || pm2 start server.js --name miniappshop

echo "📊 وضعیت PM2:"
pm2 status

echo ""
echo "✅ Deploy کامل شد!"
ENDSSH

if [ $? -eq 0 ]; then
    echo ""
    echo -e "${GREEN}========================================${NC}"
    echo -e "${GREEN}🎉 Deploy با موفقیت انجام شد!${NC}"
    echo -e "${GREEN}========================================${NC}"
    echo ""
    echo -e "${BLUE}بررسی لاگ‌ها:${NC}"
    echo "  ssh $SERVER 'pm2 logs miniappshop'"
    echo ""
else
    echo ""
    echo -e "${RED}❌ خطا در Deploy${NC}"
    exit 1
fi

