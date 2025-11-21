const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'database.sqlite');

class Database {
  constructor() {
    this.db = new sqlite3.Database(DB_PATH, (err) => {
      if (err) {
        console.error('Error opening database:', err.message);
      } else {
        console.log('Connected to SQLite database');
        this.initTables(() => {
          // Run migrations after all tables are created
          setTimeout(() => {
            this.runMigrations();
          }, 500);
        });
      }
    });
  }

  initTables(callback) {
    this.db.serialize(() => {
      // Users table
      this.db.run(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE,
        password TEXT,
        full_name TEXT,
        phone TEXT,
        address TEXT,
        balance REAL DEFAULT 0,
        is_verified INTEGER DEFAULT 0,
        verification_code TEXT,
        verification_code_expires DATETIME,
        telegram_user_id TEXT UNIQUE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `, (err) => {
      if (err) console.error('Error creating users table:', err);
    });

      // Categories table
      this.db.run(`
      CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name_fa TEXT NOT NULL,
        name_en TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `, (err) => {
      if (err) console.error('Error creating categories table:', err);
    });

      // Products table
      this.db.run(`
      CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name_fa TEXT NOT NULL,
        name_en TEXT,
        description_fa TEXT,
        description_en TEXT,
        price REAL NOT NULL,
        category_id INTEGER,
        image_url TEXT,
        stock INTEGER DEFAULT 0,
        is_bestseller INTEGER DEFAULT 0,
        is_new_arrival INTEGER DEFAULT 0,
        discount_percent REAL DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (category_id) REFERENCES categories(id)
      )
    `, (err) => {
      if (err) console.error('Error creating products table:', err);
    });

      // Cart table
      this.db.run(`
      CREATE TABLE IF NOT EXISTS cart (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        product_id INTEGER NOT NULL,
        quantity INTEGER DEFAULT 1,
        price REAL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (product_id) REFERENCES products(id),
        UNIQUE(user_id, product_id)
      )
    `, (err) => {
      if (err) console.error('Error creating cart table:', err);
    });

      // Orders table
      this.db.run(`
      CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_number TEXT,
        user_id INTEGER NOT NULL,
        total_amount REAL NOT NULL,
        status TEXT DEFAULT 'pending',
        payment_status TEXT DEFAULT 'unpaid',
        zarinpal_authority TEXT,
        zarinpal_ref_id TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `, (err) => {
      if (err) console.error('Error creating orders table:', err);
    });
    
      // Create unique index on order_number (if not exists)
      this.db.run(`
        CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_order_number ON orders(order_number)
      `, (err) => {
        if (err) console.error('Error creating order_number index:', err);
      });

      // Tickets table
      this.db.run(`
      CREATE TABLE IF NOT EXISTS tickets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ticket_number TEXT UNIQUE NOT NULL,
        user_id INTEGER NOT NULL,
        order_id INTEGER,
        subject TEXT NOT NULL,
        status TEXT DEFAULT 'open',
        priority TEXT DEFAULT 'normal',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (order_id) REFERENCES orders(id)
      )
    `, (err) => {
      if (err) console.error('Error creating tickets table:', err);
    });

      // Ticket messages table
      this.db.run(`
      CREATE TABLE IF NOT EXISTS ticket_messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ticket_id INTEGER NOT NULL,
        user_id INTEGER,
        is_admin INTEGER DEFAULT 0,
        message TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (ticket_id) REFERENCES tickets(id),
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `, (err) => {
      if (err) console.error('Error creating ticket_messages table:', err);
    });

      // Order items table
      this.db.run(`
      CREATE TABLE IF NOT EXISTS order_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_id INTEGER NOT NULL,
        product_id INTEGER NOT NULL,
        quantity INTEGER NOT NULL,
        price REAL NOT NULL,
        FOREIGN KEY (order_id) REFERENCES orders(id),
        FOREIGN KEY (product_id) REFERENCES products(id)
      )
    `, (err) => {
      if (err) console.error('Error creating order_items table:', err);
    });

      // Insert default categories
      this.db.run(`
      INSERT OR IGNORE INTO categories (name_fa, name_en) VALUES
      ('کالاهای جدید', 'New Arrivals'),
      ('پرفروش‌ترین‌ها', 'Bestsellers'),
      ('کالاهای خانگی', 'Home Goods'),
      ('پوشاک', 'Apparel')
    `, (err) => {
      if (err) console.error('Error inserting categories:', err);
    });

      // Insert sample products
      this.db.run(`
      INSERT OR IGNORE INTO products (name_fa, name_en, description_fa, price, category_id, stock, is_bestseller, is_new_arrival) VALUES
      ('محصول نمونه ۱', 'Sample Product 1', 'توضیحات محصول نمونه ۱', 100000, 1, 10, 1, 1),
      ('محصول نمونه ۲', 'Sample Product 2', 'توضیحات محصول نمونه ۲', 150000, 2, 5, 1, 0),
      ('محصول نمونه ۳', 'Sample Product 3', 'توضیحات محصول نمونه ۳', 200000, 3, 8, 0, 1)
    `, (err) => {
      if (err) {
        console.error('Error inserting sample products:', err);
      }
      console.log('All tables created successfully');
      // Run migrations after all tables are created
      if (callback) {
        callback();
      }
    });
    }); // End of serialize
  }

  runMigrations() {
    console.log('Running migrations...');
    // Wait a bit to ensure all CREATE TABLE statements are complete
    setTimeout(() => {
      // Check if orders table exists first
      this.db.all("SELECT name FROM sqlite_master WHERE type='table' AND name='orders'", (err, tables) => {
        if (err) {
          console.error('Error checking for orders table:', err);
          return;
        }
        
        if (tables.length === 0) {
          // Table doesn't exist yet, it will be created with new schema
          console.log('Orders table will be created with new schema');
          return;
        }
        
        console.log('Orders table exists, checking columns...');
      
      // Table exists, check columns
      this.db.all("PRAGMA table_info(orders)", (err, columns) => {
        if (err) {
          console.error('Error checking orders table columns:', err);
          return;
        }
        
        const columnNames = columns.map(col => col.name);
        const hasOrderNumber = columnNames.includes('order_number');
        const hasZarinpalAuthority = columnNames.includes('zarinpal_authority');
        const hasZarinpalRefId = columnNames.includes('zarinpal_ref_id');
        
        // Migration 1: Add order_number to orders table
        if (!hasOrderNumber) {
          console.log('Running migration: Adding order_number column...');
          this.db.run(`
            ALTER TABLE orders ADD COLUMN order_number TEXT
          `, (err) => {
            if (err) {
              console.error('Migration error (order_number):', err);
            } else {
              console.log('✓ Added order_number column to orders table');
              // Update existing orders
              this.db.all('SELECT id FROM orders WHERE order_number IS NULL', (err, orders) => {
                if (!err && orders && orders.length > 0) {
                  console.log(`Updating ${orders.length} existing orders with order numbers...`);
                  orders.forEach(order => {
                    const orderNumber = this.generateOrderNumber();
                    this.db.run('UPDATE orders SET order_number = ? WHERE id = ?', [orderNumber, order.id], (err) => {
                      if (err) {
                        console.error('Error updating order number for order', order.id, err);
                      }
                    });
                  });
                }
              });
            }
          });
        }

        // Migration 2: Add zarinpal columns to orders table
        if (!hasZarinpalAuthority) {
          console.log('Running migration: Adding zarinpal_authority column...');
          this.db.run(`
            ALTER TABLE orders ADD COLUMN zarinpal_authority TEXT
          `, (err) => {
            if (err) {
              console.error('Migration error (zarinpal_authority):', err);
            } else {
              console.log('✓ Added zarinpal_authority column to orders table');
            }
          });
        }

        if (!hasZarinpalRefId) {
          console.log('Running migration: Adding zarinpal_ref_id column...');
          this.db.run(`
            ALTER TABLE orders ADD COLUMN zarinpal_ref_id TEXT
          `, (err) => {
            if (err) {
              console.error('Migration error (zarinpal_ref_id):', err);
            } else {
              console.log('✓ Added zarinpal_ref_id column to orders table');
            }
          });
        }
        
        // Migration 3: Add discount_percent to products table
        this.db.all("SELECT name FROM sqlite_master WHERE type='table' AND name='products'", (err, productTables) => {
          if (err) {
            console.error('Error checking for products table:', err);
            return;
          }
          
          if (productTables.length === 0) {
            console.log('Products table will be created with new schema');
            return;
          }
          
          this.db.all("PRAGMA table_info(products)", (err, productColumns) => {
            if (err) {
              console.error('Error checking products table columns:', err);
              return;
            }
            
            const productColumnNames = productColumns.map(col => col.name);
            const hasDiscountPercent = productColumnNames.includes('discount_percent');
            
            if (!hasDiscountPercent) {
              console.log('Running migration: Adding discount_percent column...');
              this.db.run(`
                ALTER TABLE products ADD COLUMN discount_percent REAL DEFAULT 0
              `, (err) => {
                if (err) {
                  console.error('Migration error (discount_percent):', err);
                } else {
                  console.log('✓ Added discount_percent column to products table');
                }
              });
            }
          });
        });
        
        // Migration 4: Add price to cart table
        this.db.all("SELECT name FROM sqlite_master WHERE type='table' AND name='cart'", (err, cartTables) => {
          if (err) {
            console.error('Error checking for cart table:', err);
            return;
          }
          
          if (cartTables.length === 0) {
            console.log('Cart table will be created with new schema');
            return;
          }
          
          this.db.all("PRAGMA table_info(cart)", (err, cartColumns) => {
            if (err) {
              console.error('Error checking cart table columns:', err);
              return;
            }
            
            const cartColumnNames = cartColumns.map(col => col.name);
            const hasPrice = cartColumnNames.includes('price');
            
            if (!hasPrice) {
              console.log('Running migration: Adding price column to cart table...');
              this.db.run(`
                ALTER TABLE cart ADD COLUMN price REAL
              `, (err) => {
                if (err) {
                  console.error('Migration error (cart price):', err);
                } else {
                  console.log('✓ Added price column to cart table');
                }
              });
            }
          });
        });
        
        // Migration 5: Make telegram_user_id unique
        this.db.all("SELECT name FROM sqlite_master WHERE type='table' AND name='users'", (err, userTables) => {
          if (err) {
            console.error('Error checking for users table:', err);
            return;
          }
          
          if (userTables.length === 0) {
            return;
          }
          
          this.db.all("SELECT name FROM sqlite_master WHERE type='index' AND name='idx_telegram_user_id'", (err, indexes) => {
            if (err) {
              console.error('Error checking indexes:', err);
              return;
            }
            
            if (indexes.length === 0) {
              console.log('Running migration: Adding unique index for telegram_user_id...');
              this.db.run(`
                CREATE UNIQUE INDEX IF NOT EXISTS idx_telegram_user_id ON users(telegram_user_id)
              `, (err) => {
                if (err) {
                  console.error('Migration error (telegram_user_id index):', err);
                } else {
                  console.log('✓ Added unique index for telegram_user_id');
                }
              });
            }
          });
        });
        
        if (hasOrderNumber && hasZarinpalAuthority && hasZarinpalRefId) {
          console.log('All order migrations already applied');
        }
      });
      });
    }, 500); // Wait 500ms to ensure tables are created
  }

  // User methods
  createUser(email, password, callback) {
    const bcrypt = require('bcryptjs');
    bcrypt.hash(password, 10, (err, hash) => {
      if (err) return callback(err);
      this.db.run(
        'INSERT INTO users (email, password) VALUES (?, ?)',
        [email, hash],
        function(err) {
          callback(err, this.lastID);
        }
      );
    });
  }

  getUserByEmail(email, callback) {
    this.db.get('SELECT * FROM users WHERE email = ?', [email], callback);
  }

  getUserByTelegramId(telegramUserId, callback) {
    this.db.get('SELECT * FROM users WHERE telegram_user_id = ?', [telegramUserId], callback);
  }

  getUserById(id, callback) {
    this.db.get('SELECT id, email, full_name, phone, address, balance, telegram_user_id FROM users WHERE id = ?', [id], callback);
  }

  createTelegramUser(userData, callback) {
    const { telegram_user_id, full_name, phone, address } = userData;
    this.db.run(
      `INSERT INTO users (telegram_user_id, full_name, phone, address, is_verified, balance)
       VALUES (?, ?, ?, ?, 1, 0)`,
      [telegram_user_id, full_name || null, phone || null, address || null],
      function(err) {
        if (err) {
          return callback(err);
        }
        callback(null, this.lastID);
      }
    );
  }

  updateUser(id, data, callback) {
    const fields = [];
    const values = [];
    Object.keys(data).forEach(key => {
      if (key !== 'id' && key !== 'password') {
        fields.push(`${key} = ?`);
        values.push(data[key]);
      }
    });
    values.push(id);
    this.db.run(
      `UPDATE users SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      values,
      callback
    );
  }

  setVerificationCode(userId, code, expires, callback) {
    this.db.run(
      'UPDATE users SET verification_code = ?, verification_code_expires = ? WHERE id = ?',
      [code, expires, userId],
      callback
    );
  }

  verifyUser(userId, callback) {
    this.db.run(
      'UPDATE users SET is_verified = 1, verification_code = NULL, verification_code_expires = NULL WHERE id = ?',
      [userId],
      callback
    );
  }

  // Product methods
  getProducts(filters = {}, callback) {
    let query = 'SELECT p.*, c.name_fa as category_name_fa FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE 1=1';
    const params = [];

    if (filters.category_id) {
      query += ' AND p.category_id = ?';
      params.push(filters.category_id);
    }

    if (filters.is_bestseller) {
      query += ' AND p.is_bestseller = 1';
    }

    if (filters.is_new_arrival) {
      query += ' AND p.is_new_arrival = 1';
    }

    if (filters.min_price) {
      query += ' AND p.price >= ?';
      params.push(filters.min_price);
    }

    if (filters.max_price) {
      query += ' AND p.price <= ?';
      params.push(filters.max_price);
    }

    query += ' ORDER BY p.created_at DESC';

    this.db.all(query, params, callback);
  }

  getProductById(id, callback) {
    this.db.get(
      'SELECT p.*, c.name_fa as category_name_fa FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE p.id = ?',
      [id],
      callback
    );
  }

  createProduct(product, callback) {
    this.db.run(
      `INSERT INTO products (name_fa, name_en, description_fa, description_en, price, category_id, image_url, stock, is_bestseller, is_new_arrival, discount_percent)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        product.name_fa,
        product.name_en || null,
        product.description_fa || null,
        product.description_en || null,
        product.price,
        product.category_id || null,
        product.image_url || null,
        product.stock || 0,
        product.is_bestseller || 0,
        product.is_new_arrival || 0,
        product.discount_percent || 0
      ],
      function(err) {
        callback(err, this.lastID);
      }
    );
  }

  updateProduct(id, product, callback) {
    this.db.run(
      `UPDATE products SET 
        name_fa = ?, name_en = ?, description_fa = ?, description_en = ?,
        price = ?, category_id = ?, image_url = ?, stock = ?,
        is_bestseller = ?, is_new_arrival = ?, discount_percent = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [
        product.name_fa,
        product.name_en || null,
        product.description_fa || null,
        product.description_en || null,
        product.price,
        product.category_id || null,
        product.image_url || null,
        product.stock || 0,
        product.is_bestseller || 0,
        product.is_new_arrival || 0,
        product.discount_percent || 0,
        id
      ],
      callback
    );
  }

  deleteProduct(id, callback) {
    this.db.run('DELETE FROM products WHERE id = ?', [id], callback);
  }

  // Category methods
  getCategories(callback) {
    this.db.all('SELECT * FROM categories ORDER BY name_fa', callback);
  }

  // Cart methods
  getCart(userId, callback) {
    this.db.all(
      `SELECT c.*, p.name_fa, p.name_en, p.price, p.image_url, p.stock
       FROM cart c
       JOIN products p ON c.product_id = p.id
       WHERE c.user_id = ?`,
      [userId],
      callback
    );
  }

  addToCart(userId, productId, quantity, callback) {
    this.db.run(
      `INSERT INTO cart (user_id, product_id, quantity)
       VALUES (?, ?, ?)
       ON CONFLICT(user_id, product_id) DO UPDATE SET quantity = quantity + ?`,
      [userId, productId, quantity, quantity],
      function(err) {
        callback(err, this.lastID);
      }
    );
  }

  addToCartWithPrice(userId, productId, quantity, price, callback) {
    this.db.run(
      `INSERT INTO cart (user_id, product_id, quantity, price)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(user_id, product_id) DO UPDATE SET quantity = quantity + ?, price = ?`,
      [userId, productId, quantity, price, quantity, price],
      function(err) {
        callback(err, this.lastID);
      }
    );
  }

  updateCartItem(userId, productId, quantity, callback) {
    if (quantity <= 0) {
      this.db.run('DELETE FROM cart WHERE user_id = ? AND product_id = ?', [userId, productId], callback);
    } else {
      this.db.run(
        'UPDATE cart SET quantity = ? WHERE user_id = ? AND product_id = ?',
        [quantity, userId, productId],
        callback
      );
    }
  }

  clearCart(userId, callback) {
    this.db.run('DELETE FROM cart WHERE user_id = ?', [userId], callback);
  }

  // Generate order number
  generateOrderNumber() {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    return `ORD-${timestamp}-${random}`;
  }

  // Generate ticket number
  generateTicketNumber() {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    return `TKT-${timestamp}-${random}`;
  }

  // Order methods
  createOrder(userId, items, totalAmount, callback) {
    const orderNumber = this.generateOrderNumber();
    const self = this;
    this.db.serialize(() => {
      this.db.run(
        'INSERT INTO orders (order_number, user_id, total_amount, status, payment_status) VALUES (?, ?, ?, ?, ?)',
        [orderNumber, userId, totalAmount, 'pending', 'unpaid'],
        function(err) {
          if (err) return callback(err);
          const orderId = this.lastID;
          
          const stmt = self.db.prepare('INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)');
          items.forEach(item => {
            stmt.run([orderId, item.product_id, item.quantity, item.price]);
          });
          stmt.finalize((err) => {
            callback(err, orderId, orderNumber);
          });
        }
      );
    });
  }

  getOrderByNumber(orderNumber, callback) {
    this.db.get('SELECT * FROM orders WHERE order_number = ?', [orderNumber], callback);
  }

  updateOrderPayment(orderId, authority, refId, callback) {
    this.db.run(
      'UPDATE orders SET zarinpal_authority = ?, zarinpal_ref_id = ?, payment_status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [authority, refId, 'paid', orderId],
      callback
    );
  }

  getOrders(userId, callback) {
    this.db.all(
      `SELECT o.*, 
       (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) as item_count
       FROM orders o
       WHERE o.user_id = ?
       ORDER BY o.created_at DESC`,
      [userId],
      callback
    );
  }

  updateOrderStatus(orderId, status, paymentStatus, callback) {
    this.db.run(
      'UPDATE orders SET status = ?, payment_status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [status, paymentStatus, orderId],
      callback
    );
  }

  // Ticket methods
  createTicket(userId, orderId, subject, callback) {
    const ticketNumber = this.generateTicketNumber();
    this.db.run(
      'INSERT INTO tickets (ticket_number, user_id, order_id, subject, status) VALUES (?, ?, ?, ?, ?)',
      [ticketNumber, userId, orderId || null, subject, 'open'],
      function(err) {
        callback(err, this.lastID, ticketNumber);
      }
    );
  }

  getTickets(userId, callback) {
    this.db.all(
      `SELECT t.*, o.order_number,
       (SELECT COUNT(*) FROM ticket_messages tm WHERE tm.ticket_id = t.id) as message_count,
       (SELECT MAX(created_at) FROM ticket_messages tm WHERE tm.ticket_id = t.id) as last_message_at
       FROM tickets t
       LEFT JOIN orders o ON t.order_id = o.id
       WHERE t.user_id = ?
       ORDER BY t.created_at DESC`,
      [userId],
      callback
    );
  }

  getTicketById(ticketId, callback) {
    this.db.get(
      `SELECT t.*, o.order_number, u.email, u.full_name
       FROM tickets t
       LEFT JOIN orders o ON t.order_id = o.id
       LEFT JOIN users u ON t.user_id = u.id
       WHERE t.id = ?`,
      [ticketId],
      callback
    );
  }

  getTicketMessages(ticketId, callback) {
    this.db.all(
      `SELECT tm.*, u.full_name, u.email
       FROM ticket_messages tm
       LEFT JOIN users u ON tm.user_id = u.id
       WHERE tm.ticket_id = ?
       ORDER BY tm.created_at ASC`,
      [ticketId],
      callback
    );
  }

  addTicketMessage(ticketId, userId, isAdmin, message, callback) {
    this.db.run(
      'INSERT INTO ticket_messages (ticket_id, user_id, is_admin, message) VALUES (?, ?, ?, ?)',
      [ticketId, userId, isAdmin ? 1 : 0, message],
      (err) => {
        if (err) return callback(err);
        // Update ticket updated_at
        this.db.run('UPDATE tickets SET updated_at = CURRENT_TIMESTAMP WHERE id = ?', [ticketId], () => {});
        callback(null, this.lastID);
      }
    );
  }

  updateTicketStatus(ticketId, status, callback) {
    this.db.run(
      'UPDATE tickets SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [status, ticketId],
      callback
    );
  }

  // Admin ticket methods
  getAllTickets(callback) {
    this.db.all(
      `SELECT t.*, o.order_number, u.email, u.full_name,
       (SELECT COUNT(*) FROM ticket_messages tm WHERE tm.ticket_id = t.id) as message_count,
       (SELECT MAX(created_at) FROM ticket_messages tm WHERE tm.ticket_id = t.id) as last_message_at
       FROM tickets t
       LEFT JOIN orders o ON t.order_id = o.id
       LEFT JOIN users u ON t.user_id = u.id
       ORDER BY t.created_at DESC`,
      callback
    );
  }
}

module.exports = new Database();

