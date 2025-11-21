require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const { register, verifyCode, login, authenticateToken, resendVerificationCode } = require('./auth');
const { authenticateTelegram } = require('./telegramAuth');
const db = require('./database');
const emailService = require('./emailService');
const axios = require('axios');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Auth routes
app.post('/api/auth/telegram', authenticateTelegram);
app.post('/api/auth/register', register);
app.post('/api/auth/verify', verifyCode);
app.post('/api/auth/login', login);
app.post('/api/auth/resend-code', async (req, res) => {
  const { user_id } = req.body;
  if (!user_id) {
    return res.status(400).json({ error: 'شناسه کاربر الزامی است' });
  }
  
  db.getUserById(user_id, async (err, user) => {
    if (err || !user) {
      return res.status(404).json({ error: 'کاربر یافت نشد' });
    }
    
    db.getUserByEmail(user.email, async (err, fullUser) => {
      if (err || !fullUser) {
        return res.status(404).json({ error: 'کاربر یافت نشد' });
      }
      
      if (fullUser.is_verified) {
        return res.status(400).json({ error: 'حساب کاربری قبلاً تأیید شده است' });
      }
      
      const code = Math.floor(100000 + Math.random() * 900000).toString();
      const expires = new Date(Date.now() + 10 * 60 * 1000);
      
      db.setVerificationCode(user_id, code, expires.toISOString(), async (err) => {
        if (err) {
          return res.status(500).json({ error: 'خطا در ایجاد کد تأیید' });
        }
        
        await emailService.sendVerificationCode(fullUser.email, code);
        res.json({ message: 'کد تأیید مجدداً ارسال شد' });
      });
    });
  });
});

// User routes
app.get('/api/user/profile', authenticateToken, (req, res) => {
  db.getUserById(req.user.userId, (err, user) => {
    if (err || !user) {
      return res.status(404).json({ 
        error: 'کاربر یافت نشد',
        error_en: 'User not found'
      });
    }
    res.json(user);
  });
});

app.put('/api/user/profile', authenticateToken, (req, res) => {
  const { full_name, phone, address } = req.body;
  db.updateUser(req.user.userId, { full_name, phone, address }, (err) => {
    if (err) {
      return res.status(500).json({ 
        error: 'خطا در به‌روزرسانی اطلاعات',
        error_en: 'Error updating profile'
      });
    }
    db.getUserById(req.user.userId, (err, user) => {
      res.json(user);
    });
  });
});

app.delete('/api/user/delete', authenticateToken, (req, res) => {
  const userId = req.user.userId;
  
  // Delete user's cart
  db.clearCart(userId, (err) => {
    if (err) console.error('Error clearing cart:', err);
    
    // Delete user
    db.db.run('DELETE FROM users WHERE id = ?', [userId], (err) => {
      if (err) {
        return res.status(500).json({ 
          error: 'خطا در حذف حساب کاربری',
          error_en: 'Error deleting account'
        });
      }
      res.json({ message: 'حساب کاربری با موفقیت حذف شد', message_en: 'Account deleted successfully' });
    });
  });
});

// Category routes
app.get('/api/categories', (req, res) => {
  db.getCategories((err, categories) => {
    if (err) {
      return res.status(500).json({ 
        error: 'خطا در دریافت دسته‌بندی‌ها',
        error_en: 'Error fetching categories'
      });
    }
    res.json(categories);
  });
});

// Product routes
app.get('/api/products', (req, res) => {
  const filters = {
    category_id: req.query.category_id,
    is_bestseller: req.query.is_bestseller === 'true',
    is_new_arrival: req.query.is_new_arrival === 'true',
    min_price: req.query.min_price,
    max_price: req.query.max_price
  };

  db.getProducts(filters, (err, products) => {
    if (err) {
      return res.status(500).json({ 
        error: 'خطا در دریافت محصولات',
        error_en: 'Error fetching products'
      });
    }
    res.json(products);
  });
});

app.get('/api/products/:id', (req, res) => {
  db.getProductById(req.params.id, (err, product) => {
    if (err) {
      return res.status(500).json({ 
        error: 'خطا در دریافت محصول',
        error_en: 'Error fetching product'
      });
    }
    if (!product) {
      return res.status(404).json({ 
        error: 'محصول یافت نشد',
        error_en: 'Product not found'
      });
    }
    res.json(product);
  });
});

// Admin middleware (allow admin without token for simplicity)
function adminMiddleware(req, res, next) {
  // For admin panel, we'll allow access without token
  // In production, you should implement proper admin authentication
  next();
}

// Admin product routes
app.post('/api/admin/products', adminMiddleware, (req, res) => {
  db.createProduct(req.body, (err, productId) => {
    if (err) {
      return res.status(500).json({ 
        error: 'خطا در ایجاد محصول',
        error_en: 'Error creating product'
      });
    }
    db.getProductById(productId, (err, product) => {
      res.json(product);
    });
  });
});

app.put('/api/admin/products/:id', adminMiddleware, (req, res) => {
  db.updateProduct(req.params.id, req.body, (err) => {
    if (err) {
      return res.status(500).json({ 
        error: 'خطا در به‌روزرسانی محصول',
        error_en: 'Error updating product'
      });
    }
    db.getProductById(req.params.id, (err, product) => {
      res.json(product);
    });
  });
});

app.delete('/api/admin/products/:id', adminMiddleware, (req, res) => {
  db.deleteProduct(req.params.id, (err) => {
    if (err) {
      return res.status(500).json({ 
        error: 'خطا در حذف محصول',
        error_en: 'Error deleting product'
      });
    }
    res.json({ message: 'محصول با موفقیت حذف شد', message_en: 'Product deleted successfully' });
  });
});

// Admin category routes
app.post('/api/admin/categories', adminMiddleware, (req, res) => {
  const { name_fa, name_en } = req.body;
  db.db.run(
    'INSERT INTO categories (name_fa, name_en) VALUES (?, ?)',
    [name_fa, name_en || null],
    function(err) {
      if (err) {
        return res.status(500).json({ 
          error: 'خطا در ایجاد دسته‌بندی',
          error_en: 'Error creating category'
        });
      }
      db.db.get('SELECT * FROM categories WHERE id = ?', [this.lastID], (err, category) => {
        res.json(category);
      });
    }
  );
});

app.put('/api/admin/categories/:id', adminMiddleware, (req, res) => {
  const { name_fa, name_en } = req.body;
  db.db.run(
    'UPDATE categories SET name_fa = ?, name_en = ? WHERE id = ?',
    [name_fa, name_en || null, req.params.id],
    (err) => {
      if (err) {
        return res.status(500).json({ 
          error: 'خطا در به‌روزرسانی دسته‌بندی',
          error_en: 'Error updating category'
        });
      }
      db.db.get('SELECT * FROM categories WHERE id = ?', [req.params.id], (err, category) => {
        res.json(category);
      });
    }
  );
});

app.delete('/api/admin/categories/:id', adminMiddleware, (req, res) => {
  // Delete all products in this category first
  db.db.run('DELETE FROM products WHERE category_id = ?', [req.params.id], (err) => {
    if (err) {
      return res.status(500).json({ 
        error: 'خطا در حذف محصولات مرتبط',
        error_en: 'Error deleting related products'
      });
    }
    
    // Then delete the category
    db.db.run('DELETE FROM categories WHERE id = ?', [req.params.id], (err) => {
      if (err) {
        return res.status(500).json({ 
          error: 'خطا در حذف دسته‌بندی',
          error_en: 'Error deleting category'
        });
      }
      res.json({ message: 'دسته‌بندی و محصولات مرتبط با موفقیت حذف شدند', message_en: 'Category and related products deleted successfully' });
    });
  });
});

// Cart routes
app.get('/api/cart', authenticateToken, (req, res) => {
  db.getCart(req.user.userId, (err, cart) => {
    if (err) {
      return res.status(500).json({ 
        error: 'خطا در دریافت سبد خرید',
        error_en: 'Error fetching cart'
      });
    }
    res.json(cart);
  });
});

app.post('/api/cart', authenticateToken, (req, res) => {
  const { product_id, quantity, price } = req.body;
  // Use provided price if available (for discounted products), otherwise get from product
  if (price) {
    db.addToCartWithPrice(req.user.userId, product_id, quantity || 1, price, (err) => {
      if (err) {
        return res.status(500).json({ 
          error: 'خطا در افزودن به سبد خرید',
          error_en: 'Error adding to cart'
        });
      }
      db.getCart(req.user.userId, (err, cart) => {
        res.json(cart);
      });
    });
  } else {
    db.addToCart(req.user.userId, product_id, quantity || 1, (err) => {
      if (err) {
        return res.status(500).json({ 
          error: 'خطا در افزودن به سبد خرید',
          error_en: 'Error adding to cart'
        });
      }
      db.getCart(req.user.userId, (err, cart) => {
        res.json(cart);
      });
    });
  }
});

app.put('/api/cart/:product_id', authenticateToken, (req, res) => {
  const { quantity } = req.body;
  db.updateCartItem(req.user.userId, req.params.product_id, quantity, (err) => {
    if (err) {
      return res.status(500).json({ 
        error: 'خطا در به‌روزرسانی سبد خرید',
        error_en: 'Error updating cart'
      });
    }
    db.getCart(req.user.userId, (err, cart) => {
      res.json(cart);
    });
  });
});

// Order routes
app.post('/api/orders', authenticateToken, (req, res) => {
  db.getCart(req.user.userId, (err, cartItems) => {
    if (err || !cartItems || cartItems.length === 0) {
      return res.status(400).json({ 
        error: 'سبد خرید خالی است',
        error_en: 'Cart is empty'
      });
    }

    const totalAmount = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const orderItems = cartItems.map(item => ({
      product_id: item.product_id,
      quantity: item.quantity,
      price: item.price
    }));

    db.createOrder(req.user.userId, orderItems, totalAmount, (err, orderId, orderNumber) => {
      if (err) {
        console.error('Error creating order:', err);
        return res.status(500).json({ 
          error: 'خطا در ایجاد سفارش',
          error_en: 'Error creating order'
        });
      }

      // Don't clear cart here - clear it after successful payment
      res.json({ 
        message: 'سفارش با موفقیت ایجاد شد',
        message_en: 'Order created successfully',
        order_id: orderId,
        order_number: orderNumber,
        total_amount: totalAmount
      });
    });
  });
});

app.get('/api/orders', authenticateToken, (req, res) => {
  db.getOrders(req.user.userId, (err, orders) => {
    if (err) {
      return res.status(500).json({ 
        error: 'خطا در دریافت سفارش‌ها',
        error_en: 'Error fetching orders'
      });
    }
    res.json(orders);
  });
});

app.get('/api/orders/:id', authenticateToken, (req, res) => {
  db.db.get(
    `SELECT o.*, 
     (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) as item_count
     FROM orders o
     WHERE o.id = ? AND o.user_id = ?`,
    [req.params.id, req.user.userId],
    (err, order) => {
      if (err) {
        return res.status(500).json({ error: 'خطا در دریافت سفارش' });
      }
      if (!order) {
        return res.status(404).json({ error: 'سفارش یافت نشد' });
      }
      res.json(order);
    }
  );
});

// Zarinpal Payment routes
const ZARINPAL_MERCHANT_ID = process.env.ZARINPAL_MERCHANT_ID || 'your-merchant-id';
// Default to production (real mode) - only use sandbox if explicitly set to 'true'
const ZARINPAL_SANDBOX = process.env.ZARINPAL_SANDBOX === 'true';
const ZARINPAL_BASE_URL = ZARINPAL_SANDBOX 
  ? 'https://sandbox.zarinpal.com/pg/v4/payment'
  : 'https://api.zarinpal.com/pg/v4/payment';

// Callback URL from environment (optional - if not set, will use request domain)
const ZARINPAL_CALLBACK_URL = process.env.ZARINPAL_CALLBACK_URL;

// Sandbox Merchant ID (for testing only)
const SANDBOX_MERCHANT_ID = 'c0cca049-cb22-4977-a8db-4a359c382e98';

app.post('/api/payment/request', authenticateToken, async (req, res) => {
  const { order_id, amount, description, callback_url } = req.body;
  
  const isLocalhost = req.get('host')?.includes('localhost') || req.get('host')?.includes('127.0.0.1');
  const useSandbox = ZARINPAL_SANDBOX;
  const baseUrl = useSandbox 
    ? 'https://sandbox.zarinpal.com/pg/v4/payment'
    : 'https://api.zarinpal.com/pg/v4/payment';
  
  // Use sandbox merchant ID only if in sandbox mode and no merchant ID is set
  const merchantId = useSandbox && ZARINPAL_MERCHANT_ID === 'your-merchant-id' 
    ? SANDBOX_MERCHANT_ID 
    : ZARINPAL_MERCHANT_ID;
  
  // Check if merchant ID is valid for production
  if (merchantId === 'your-merchant-id' && !useSandbox) {
    return res.status(400).json({ 
      error: 'Merchant ID تنظیم نشده است. لطفاً ZARINPAL_MERCHANT_ID را در فایل .env تنظیم کنید',
      error_en: 'Merchant ID not configured. Please set ZARINPAL_MERCHANT_ID in .env file'
    });
  }
  
  // Callback URL is required by Zarinpal
  // Priority: 1. callback_url from request, 2. ZARINPAL_CALLBACK_URL from env, 3. Construct from request
  let finalCallbackUrl;
  if (callback_url) {
    finalCallbackUrl = callback_url;
  } else if (ZARINPAL_CALLBACK_URL) {
    finalCallbackUrl = ZARINPAL_CALLBACK_URL;
  } else {
    // Construct from request - use HTTPS for production
    const protocol = isLocalhost ? 'http' : 'https';
    finalCallbackUrl = `${protocol}://${req.get('host')}/payment/callback`;
  }
  
  const requestData = {
    merchant_id: merchantId,
    amount: amount * 10, // Convert to Toman (Zarinpal expects Rials, but we work with Tomans)
    description: description || 'پرداخت سفارش',
    callback_url: finalCallbackUrl
  };
  
  try {
    console.log('Zarinpal Payment Request:', {
      merchant_id: merchantId,
      amount: amount * 10,
      sandbox: useSandbox,
      isLocalhost: isLocalhost,
      callback_url: finalCallbackUrl,
      base_url: baseUrl
    });
    
    const response = await axios.post(`${baseUrl}/request.json`, requestData);

    if (response.data.data && response.data.data.code === 100) {
      const authority = response.data.data.authority;
      
      // Update order with authority
      db.db.run(
        'UPDATE orders SET zarinpal_authority = ? WHERE id = ?',
        [authority, order_id],
        (err) => {
          if (err) {
            console.error('Error updating order:', err);
          }
        }
      );
      
      const paymentUrl = useSandbox
        ? `https://sandbox.zarinpal.com/pg/StartPay/${authority}`
        : `https://www.zarinpal.com/pg/StartPay/${authority}`;
      
      res.json({
        success: true,
        authority,
        payment_url: paymentUrl
      });
    } else {
      const errorCode = response.data.data?.code || 'unknown';
      const errorMessage = response.data.errors || response.data.data?.message || 'خطا در ایجاد درخواست پرداخت';
      
      console.error('Zarinpal API Error:', {
        code: errorCode,
        errors: response.data.errors,
        data: response.data.data
      });
      
      res.status(400).json({
        error: `خطا در ایجاد درخواست پرداخت (کد: ${errorCode})`,
        error_en: `Payment request failed (code: ${errorCode})`,
        code: errorCode,
        details: errorMessage
      });
    }
  } catch (error) {
    console.error('Zarinpal error:', error);
    
    // Better error handling
    if (error.response) {
      const status = error.response.status;
      const errorData = error.response.data;
      
      console.error('Zarinpal API Response Error:', {
        status,
        data: errorData
      });
      
      if (status === 401) {
        return res.status(401).json({ 
          error: 'Merchant ID نامعتبر است. لطفاً Merchant ID صحیح را در فایل .env تنظیم کنید',
          error_en: 'Invalid Merchant ID. Please set the correct ZARINPAL_MERCHANT_ID in .env file',
          hint: ZARINPAL_SANDBOX ? 'برای تست از Merchant ID تست استفاده کنید' : 'برای production از Merchant ID واقعی استفاده کنید'
        });
      }
      
      return res.status(status).json({ 
        error: 'خطا در ارتباط با درگاه پرداخت',
        error_en: 'Error connecting to payment gateway',
        details: errorData
      });
    }
    
    res.status(500).json({ 
      error: 'خطا در ارتباط با درگاه پرداخت',
      error_en: 'Error connecting to payment gateway',
      message: error.message
    });
  }
});

app.post('/api/payment/verify', authenticateToken, async (req, res) => {
  const { authority, order_id } = req.body;
  
  const useSandbox = ZARINPAL_SANDBOX;
  const baseUrl = useSandbox 
    ? 'https://sandbox.zarinpal.com/pg/v4/payment'
    : 'https://api.zarinpal.com/pg/v4/payment';
  
  // Use sandbox merchant ID only if in sandbox mode and no merchant ID is set
  const merchantId = useSandbox && ZARINPAL_MERCHANT_ID === 'your-merchant-id' 
    ? SANDBOX_MERCHANT_ID 
    : ZARINPAL_MERCHANT_ID;
  
  try {
    // Get order amount
    db.db.get('SELECT total_amount FROM orders WHERE id = ? AND user_id = ?', 
      [order_id, req.user.userId], 
      async (err, order) => {
        if (err || !order) {
          return res.status(404).json({ error: 'سفارش یافت نشد' });
        }
        
        try {
          const response = await axios.post(`${baseUrl}/verify.json`, {
            merchant_id: merchantId,
            amount: order.total_amount * 10,
            authority
          });
          
          if (response.data.data && response.data.data.code === 100) {
            const refId = response.data.data.ref_id;
            
            // Update order
            db.updateOrderPayment(order_id, authority, refId, (err) => {
              if (err) {
                return res.status(500).json({ error: 'خطا در به‌روزرسانی سفارش' });
              }
              
              // Clear cart after successful payment
              db.clearCart(req.user.userId, () => {});
              
              res.json({
                success: true,
                ref_id: refId,
                message: 'پرداخت با موفقیت انجام شد'
              });
            });
          } else {
            const errorCode = response.data.data?.code || 'unknown';
            res.status(400).json({
              error: `پرداخت ناموفق بود (کد: ${errorCode})`,
              error_en: `Payment verification failed (code: ${errorCode})`,
              code: errorCode
            });
          }
        } catch (verifyError) {
          console.error('Zarinpal verify API error:', verifyError);
          if (verifyError.response) {
            return res.status(verifyError.response.status).json({
              error: 'خطا در تأیید پرداخت',
              error_en: 'Error verifying payment',
              details: verifyError.response.data
            });
          }
          throw verifyError;
        }
      }
    );
  } catch (error) {
    console.error('Zarinpal verify error:', error);
    res.status(500).json({ 
      error: 'خطا در تأیید پرداخت',
      error_en: 'Error verifying payment',
      message: error.message
    });
  }
});

// Ticket routes
app.post('/api/tickets', authenticateToken, (req, res) => {
  const { order_id, subject, message } = req.body;
  
  if (!subject || !message) {
    return res.status(400).json({ error: 'موضوع و پیام الزامی است' });
  }
  
  db.createTicket(req.user.userId, order_id || null, subject, (err, ticketId, ticketNumber) => {
    if (err) {
      return res.status(500).json({ error: 'خطا در ایجاد تیکت' });
    }
    
    // Add first message
    db.addTicketMessage(ticketId, req.user.userId, false, message, (err) => {
      if (err) {
        return res.status(500).json({ error: 'خطا در افزودن پیام' });
      }
      
      res.json({
        message: 'تیکت با موفقیت ایجاد شد',
        ticket_id: ticketId,
        ticket_number: ticketNumber
      });
    });
  });
});

app.get('/api/tickets', authenticateToken, (req, res) => {
  db.getTickets(req.user.userId, (err, tickets) => {
    if (err) {
      return res.status(500).json({ error: 'خطا در دریافت تیکت‌ها' });
    }
    res.json(tickets);
  });
});

app.get('/api/tickets/:id', authenticateToken, (req, res) => {
  db.getTicketById(req.params.id, (err, ticket) => {
    if (err) {
      return res.status(500).json({ error: 'خطا در دریافت تیکت' });
    }
    if (!ticket || ticket.user_id !== req.user.userId) {
      return res.status(404).json({ error: 'تیکت یافت نشد' });
    }
    
    db.getTicketMessages(req.params.id, (err, messages) => {
      if (err) {
        return res.status(500).json({ error: 'خطا در دریافت پیام‌ها' });
      }
      res.json({ ...ticket, messages });
    });
  });
});

app.post('/api/tickets/:id/messages', authenticateToken, (req, res) => {
  const { message } = req.body;
  
  if (!message) {
    return res.status(400).json({ error: 'پیام الزامی است' });
  }
  
  db.getTicketById(req.params.id, (err, ticket) => {
    if (err || !ticket || ticket.user_id !== req.user.userId) {
      return res.status(404).json({ error: 'تیکت یافت نشد' });
    }
    
    if (ticket.status === 'closed') {
      return res.status(400).json({ error: 'این تیکت بسته شده است' });
    }
    
    db.addTicketMessage(req.params.id, req.user.userId, false, message, (err) => {
      if (err) {
        return res.status(500).json({ error: 'خطا در افزودن پیام' });
      }
      
      res.json({ message: 'پیام با موفقیت افزوده شد' });
    });
  });
});

// Admin ticket routes
app.get('/api/admin/tickets', adminMiddleware, (req, res) => {
  db.getAllTickets((err, tickets) => {
    if (err) {
      return res.status(500).json({ error: 'خطا در دریافت تیکت‌ها' });
    }
    res.json(tickets);
  });
});

app.get('/api/admin/tickets/:id', adminMiddleware, (req, res) => {
  db.getTicketById(req.params.id, (err, ticket) => {
    if (err || !ticket) {
      return res.status(404).json({ error: 'تیکت یافت نشد' });
    }
    
    db.getTicketMessages(req.params.id, (err, messages) => {
      if (err) {
        return res.status(500).json({ error: 'خطا در دریافت پیام‌ها' });
      }
      res.json({ ...ticket, messages });
    });
  });
});

app.post('/api/admin/tickets/:id/reply', adminMiddleware, async (req, res) => {
  const { message } = req.body;
  
  if (!message) {
    return res.status(400).json({ error: 'پیام الزامی است' });
  }
  
  db.getTicketById(req.params.id, async (err, ticket) => {
    if (err || !ticket) {
      return res.status(404).json({ error: 'تیکت یافت نشد' });
    }
    
    db.addTicketMessage(req.params.id, null, true, message, async (err) => {
      if (err) {
        return res.status(500).json({ error: 'خطا در افزودن پاسخ' });
      }
      
      // Update ticket status
      if (ticket.status === 'open') {
        db.updateTicketStatus(req.params.id, 'in-progress', () => {});
      }
      
      // Send email to user
      db.getUserById(ticket.user_id, async (err, user) => {
        if (!err && user) {
          const ticketUrl = `${req.protocol}://${req.get('host')}/tickets/${req.params.id}`;
          await emailService.sendTicketReply(user.email, ticket.ticket_number, ticket.subject, message, ticketUrl);
        }
      });
      
      res.json({ message: 'پاسخ با موفقیت ارسال شد' });
    });
  });
});

app.put('/api/admin/tickets/:id/status', adminMiddleware, (req, res) => {
  const { status } = req.body;
  
  if (!['open', 'in-progress', 'closed'].includes(status)) {
    return res.status(400).json({ error: 'وضعیت نامعتبر است' });
  }
  
  db.updateTicketStatus(req.params.id, status, (err) => {
    if (err) {
      return res.status(500).json({ error: 'خطا در به‌روزرسانی وضعیت' });
    }
    res.json({ message: 'وضعیت تیکت به‌روزرسانی شد' });
  });
});

// Payment callback route (for Zarinpal redirect)
app.get('/payment/callback', (req, res) => {
  const { Authority, Status } = req.query;
  
  if (Status === 'OK' && Authority) {
    // Redirect to frontend with payment info
    res.redirect(`/?payment=success&authority=${Authority}`);
  } else {
    res.redirect('/?payment=failed');
  }
});

// Serve frontend
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Open http://localhost:${PORT} in your browser`);
});

