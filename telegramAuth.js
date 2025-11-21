const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const db = require('./database');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this';
const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';

// Verify Telegram initData
function verifyTelegramInitData(initData) {
  if (!BOT_TOKEN) {
    console.warn('TELEGRAM_BOT_TOKEN not set, skipping verification');
    return null;
  }

  try {
    // Parse initData
    const urlParams = new URLSearchParams(initData);
    const hash = urlParams.get('hash');
    urlParams.delete('hash');

    // Create data-check-string
    const dataCheckString = Array.from(urlParams.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, value]) => `${key}=${value}`)
      .join('\n');

    // Create secret key
    const secretKey = crypto
      .createHmac('sha256', 'WebAppData')
      .update(BOT_TOKEN)
      .digest();

    // Calculate hash
    const calculatedHash = crypto
      .createHmac('sha256', secretKey)
      .update(dataCheckString)
      .digest('hex');

    // Verify hash
    if (calculatedHash !== hash) {
      console.error('Invalid Telegram initData hash');
      return null;
    }

    // Parse user data
    const userStr = urlParams.get('user');
    if (!userStr) {
      return null;
    }

    const user = JSON.parse(userStr);
    return user;
  } catch (error) {
    console.error('Error verifying Telegram initData:', error);
    return null;
  }
}

// Authenticate user with Telegram
async function authenticateTelegram(req, res) {
  try {
    const { initData } = req.body;

    if (!initData) {
      return res.status(400).json({
        error: 'initData الزامی است',
        error_en: 'initData is required'
      });
    }

    // Verify initData
    const telegramUser = verifyTelegramInitData(initData);
    if (!telegramUser) {
      return res.status(401).json({
        error: 'اطلاعات تلگرام نامعتبر است',
        error_en: 'Invalid Telegram data'
      });
    }

    const telegramUserId = telegramUser.id.toString();
    const firstName = telegramUser.first_name || '';
    const lastName = telegramUser.last_name || '';
    const username = telegramUser.username || null;
    const languageCode = telegramUser.language_code || null;

    // Find or create user
    db.getUserByTelegramId(telegramUserId, (err, existingUser) => {
      if (err) {
        console.error('Error finding user:', err);
        return res.status(500).json({
          error: 'خطا در بررسی کاربر',
          error_en: 'Error checking user'
        });
      }

      if (existingUser) {
        // User exists, update info if needed
        const fullName = `${firstName} ${lastName}`.trim();
        if (existingUser.full_name !== fullName || existingUser.phone !== username) {
          db.updateUser(existingUser.id, {
            full_name: fullName,
            phone: username,
            telegram_user_id: telegramUserId
          }, (err) => {
            if (err) console.error('Error updating user:', err);
          });
        }

        // Generate JWT token
        const token = jwt.sign(
          { userId: existingUser.id, telegramUserId: telegramUserId },
          JWT_SECRET,
          { expiresIn: '30d' }
        );

        return res.json({
          token,
          user: {
            id: existingUser.id,
            full_name: fullName || existingUser.full_name,
            phone: username || existingUser.phone,
            address: existingUser.address,
            balance: existingUser.balance || 0,
            telegram_user_id: telegramUserId
          }
        });
      } else {
        // Create new user
        const fullName = `${firstName} ${lastName}`.trim();
        db.createTelegramUser({
          telegram_user_id: telegramUserId,
          full_name: fullName,
          phone: username,
          address: ''
        }, (err, userId) => {
          if (err) {
            console.error('Error creating user:', err);
            return res.status(500).json({
              error: 'خطا در ایجاد کاربر',
              error_en: 'Error creating user'
            });
          }

          // Generate JWT token
          const token = jwt.sign(
            { userId: userId, telegramUserId: telegramUserId },
            JWT_SECRET,
            { expiresIn: '30d' }
          );

          db.getUserById(userId, (err, newUser) => {
            if (err || !newUser) {
              return res.status(500).json({
                error: 'خطا در دریافت اطلاعات کاربر',
                error_en: 'Error fetching user data'
              });
            }

            res.json({
              token,
              user: {
                id: newUser.id,
                full_name: newUser.full_name,
                phone: newUser.phone,
                address: newUser.address || '',
                balance: newUser.balance || 0,
                telegram_user_id: telegramUserId
              }
            });
          });
        });
      }
    });
  } catch (error) {
    console.error('Error in authenticateTelegram:', error);
    res.status(500).json({
      error: 'خطا در احراز هویت',
      error_en: 'Authentication error'
    });
  }
}

module.exports = {
  authenticateTelegram,
  verifyTelegramInitData
};

