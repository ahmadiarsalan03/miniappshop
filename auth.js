const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const db = require('./database');
const emailService = require('./emailService');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this';

// Generate verification code
function generateVerificationCode() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// Password validation
function validatePassword(password) {
  if (password.length < 8) {
    return 'رمز عبور باید حداقل ۸ کاراکتر باشد';
  }
  if (/^\d/.test(password)) {
    return 'رمز عبور نباید با عدد شروع شود';
  }
  if (!/[a-z]/.test(password)) {
    return 'رمز عبور باید شامل حرف کوچک باشد';
  }
  if (!/[A-Z]/.test(password)) {
    return 'رمز عبور باید شامل حرف بزرگ باشد';
  }
  return null;
}

// Register user
async function register(req, res) {
  try {
    const { email, password, full_name, phone, address } = req.body;

    if (!email || !password || !full_name || !phone || !address) {
      return res.status(400).json({ 
        error: 'تمام فیلدها الزامی است',
        error_en: 'All fields are required'
      });
    }

    // Validate password
    const passwordError = validatePassword(password);
    if (passwordError) {
      return res.status(400).json({ 
        error: passwordError,
        error_en: 'Invalid password format'
      });
    }

    // Check if user exists
    db.getUserByEmail(email, async (err, user) => {
      if (err) {
        return res.status(500).json({ 
          error: 'خطا در بررسی کاربر',
          error_en: 'Error checking user'
        });
      }

      if (user) {
        return res.status(400).json({ 
          error: 'این ایمیل قبلاً ثبت شده است',
          error_en: 'Email already registered'
        });
      }

      // Create user
      db.createUser(email, password, async (err, userId) => {
        if (err) {
          return res.status(500).json({ 
            error: 'خطا در ایجاد حساب کاربری',
            error_en: 'Error creating account'
          });
        }

        // Update user info
        db.updateUser(userId, { full_name, phone, address }, (err) => {
          if (err) {
            console.error('Error updating user info:', err);
          }
        });

        // Generate and send verification code
        const code = generateVerificationCode();
        const expires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

        db.setVerificationCode(userId, code, expires.toISOString(), async (err) => {
          if (err) {
            return res.status(500).json({ 
              error: 'خطا در ایجاد کد تأیید',
              error_en: 'Error generating verification code'
            });
          }

          await emailService.sendVerificationCode(email, code);

          res.json({ 
            message: 'کد تأیید به ایمیل شما ارسال شد',
            message_en: 'Verification code sent to your email',
            user_id: userId
          });
        });
      });
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'خطا در سرور',
      error_en: 'Server error'
    });
  }
}

// Verify code and complete registration
function verifyCode(req, res) {
  try {
    const { user_id, code } = req.body;

    if (!user_id || !code) {
      return res.status(400).json({ 
        error: 'کد تأیید الزامی است',
        error_en: 'Verification code is required'
      });
    }

    db.getUserById(user_id, (err, user) => {
      if (err || !user) {
        return res.status(404).json({ 
          error: 'کاربر یافت نشد',
          error_en: 'User not found'
        });
      }

      db.getUserByEmail(user.email, (err, fullUser) => {
        if (err || !fullUser) {
          return res.status(404).json({ 
            error: 'کاربر یافت نشد',
            error_en: 'User not found'
          });
        }

        if (fullUser.is_verified) {
          return res.status(400).json({ 
            error: 'حساب کاربری قبلاً تأیید شده است',
            error_en: 'Account already verified'
          });
        }

        if (!fullUser.verification_code || fullUser.verification_code !== code) {
          return res.status(400).json({ 
            error: 'کد تأیید نامعتبر است',
            error_en: 'Invalid verification code'
          });
        }

        const expires = new Date(fullUser.verification_code_expires);
        if (expires < new Date()) {
          return res.status(400).json({ 
            error: 'کد تأیید منقضی شده است',
            error_en: 'Verification code expired'
          });
        }

        // Verify user
        db.verifyUser(user_id, (err) => {
          if (err) {
            return res.status(500).json({ 
              error: 'خطا در تأیید حساب کاربری',
              error_en: 'Error verifying account'
            });
          }

          // Generate JWT token
          const token = jwt.sign(
            { userId: user_id, email: fullUser.email },
            JWT_SECRET,
            { expiresIn: '30d' }
          );

          res.json({ 
            message: 'حساب کاربری با موفقیت تأیید شد',
            message_en: 'Account verified successfully',
            token,
            user: {
              id: user_id,
              email: fullUser.email,
              full_name: fullUser.full_name,
              phone: fullUser.phone,
              address: fullUser.address,
              balance: fullUser.balance
            }
          });
        });
      });
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'خطا در سرور',
      error_en: 'Server error'
    });
  }
}

// Login
function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ 
        error: 'ایمیل و رمز عبور الزامی است',
        error_en: 'Email and password are required'
      });
    }

    // Skip password validation for admin login (handled in frontend)
    // For regular users, validate password format
    if (email !== 'admin') {
      const passwordError = validatePassword(password);
      if (passwordError) {
        return res.status(400).json({ 
          error: passwordError,
          error_en: 'Invalid password format'
        });
      }
    }

    db.getUserByEmail(email, (err, user) => {
      if (err) {
        return res.status(500).json({ 
          error: 'خطا در بررسی کاربر',
          error_en: 'Error checking user'
        });
      }

      if (!user) {
        return res.status(401).json({ 
          error: 'ایمیل یا رمز عبور اشتباه است',
          error_en: 'Invalid email or password'
        });
      }

      if (!user.is_verified) {
        return res.status(401).json({ 
          error: 'لطفاً ابتدا حساب کاربری خود را تأیید کنید',
          error_en: 'Please verify your account first'
        });
      }

      bcrypt.compare(password, user.password, (err, isMatch) => {
        if (err || !isMatch) {
          return res.status(401).json({ 
            error: 'ایمیل یا رمز عبور اشتباه است',
            error_en: 'Invalid email or password'
          });
        }

        const token = jwt.sign(
          { userId: user.id, email: user.email },
          JWT_SECRET,
          { expiresIn: '30d' }
        );

        res.json({ 
          message: 'ورود موفقیت‌آمیز بود',
          message_en: 'Login successful',
          token,
          user: {
            id: user.id,
            email: user.email,
            full_name: user.full_name,
            phone: user.phone,
            address: user.address,
            balance: user.balance
          }
        });
      });
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'خطا در سرور',
      error_en: 'Server error'
    });
  }
}

// Middleware to verify JWT token
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ 
      error: 'دسترسی غیرمجاز',
      error_en: 'Unauthorized'
    });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ 
        error: 'توکن نامعتبر',
        error_en: 'Invalid token'
      });
    }
    req.user = user;
    next();
  });
}

module.exports = {
  register,
  verifyCode,
  login,
  authenticateToken
};

