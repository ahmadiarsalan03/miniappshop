const nodemailer = require('nodemailer');

class EmailService {
  constructor() {
    this.transporter = null;
    this.init();
  }

  init() {
    if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      this.transporter = nodemailer.createTransport({
        host: process.env.EMAIL_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.EMAIL_PORT) || 587,
        secure: false,
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS
        }
      });
    } else {
      console.warn('Email configuration not found. Email verification will be disabled.');
      console.warn('For development, verification codes will be logged to console.');
    }
  }

  async sendVerificationCode(email, code) {
    const message = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'کد تأیید ثبت‌نام - Verification Code',
      html: this.getVerificationEmailTemplate(code)
    };

    if (this.transporter) {
      try {
        await this.transporter.sendMail(message);
        return true;
      } catch (error) {
        console.error('Error sending email:', error);
        return false;
      }
    } else {
      // Development mode: log to console
      console.log('\n=== EMAIL VERIFICATION CODE ===');
      console.log(`To: ${email}`);
      console.log(`Code: ${code}`);
      console.log('==============================\n');
      return true;
    }
  }

  getVerificationEmailTemplate(code) {
    return `
<!DOCTYPE html>
<html dir="rtl" lang="fa">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
        body { font-family: 'Segoe UI', Tahoma, Arial, sans-serif; margin: 0; padding: 0; background: #f5f5f5; }
        .container { max-width: 600px; margin: 20px auto; background: white; border-radius: 10px; overflow: hidden; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        .header { background: linear-gradient(135deg, #4CAF50 0%, #45a049 100%); color: white; padding: 30px; text-align: center; }
        .header h1 { margin: 0; font-size: 24px; }
        .content { padding: 30px; }
        .code-box { background: linear-gradient(135deg, #f5f5f5 0%, #e8e8e8 100%); border: 2px dashed #4CAF50; border-radius: 10px; padding: 30px; text-align: center; margin: 20px 0; }
        .code { font-size: 42px; font-weight: bold; color: #4CAF50; letter-spacing: 8px; font-family: 'Courier New', monospace; }
        .info { background: #e3f2fd; border-right: 4px solid #2196F3; padding: 15px; border-radius: 5px; margin: 20px 0; }
        .footer { background: #f5f5f5; padding: 20px; text-align: center; color: #666; font-size: 12px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>کد تأیید ثبت‌نام</h1>
        </div>
        <div class="content">
            <p style="font-size: 16px; color: #333;">سلام،</p>
            <p style="font-size: 16px; color: #333;">کد تأیید شما برای تکمیل ثبت‌نام:</p>
            <div class="code-box">
                <div class="code">${code}</div>
            </div>
            <div class="info">
                <strong>⚠️ توجه:</strong> این کد به مدت <strong>10 دقیقه</strong> معتبر است. لطفاً آن را در اختیار دیگران قرار ندهید.
            </div>
            <p style="font-size: 14px; color: #666;">اگر شما این درخواست را انجام نداده‌اید، لطفاً این ایمیل را نادیده بگیرید.</p>
        </div>
        <div class="footer">
            <p>این یک ایمیل خودکار است. لطفاً به این ایمیل پاسخ ندهید.</p>
        </div>
    </div>
</body>
</html>
    `;
  }

  async sendTicketReply(email, ticketNumber, subject, reply, ticketUrl) {
    const message = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: `پاسخ به تیکت شما - ${ticketNumber}`,
      html: this.getTicketReplyEmailTemplate(ticketNumber, subject, reply, ticketUrl)
    };

    if (this.transporter) {
      try {
        await this.transporter.sendMail(message);
        return true;
      } catch (error) {
        console.error('Error sending ticket reply email:', error);
        return false;
      }
    } else {
      console.log('\n=== TICKET REPLY EMAIL ===');
      console.log(`To: ${email}`);
      console.log(`Ticket: ${ticketNumber}`);
      console.log(`Reply: ${reply.substring(0, 100)}...`);
      console.log('==========================\n');
      return true;
    }
  }

  getTicketReplyEmailTemplate(ticketNumber, subject, reply, ticketUrl) {
    return `
<!DOCTYPE html>
<html dir="rtl" lang="fa">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
        body { font-family: 'Segoe UI', Tahoma, Arial, sans-serif; margin: 0; padding: 0; background: #f5f5f5; }
        .container { max-width: 600px; margin: 20px auto; background: white; border-radius: 10px; overflow: hidden; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        .header { background: linear-gradient(135deg, #2196F3 0%, #1976D2 100%); color: white; padding: 30px; text-align: center; }
        .header h1 { margin: 0; font-size: 24px; }
        .content { padding: 30px; }
        .ticket-info { background: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0; }
        .reply-box { background: #e3f2fd; border-right: 4px solid #2196F3; padding: 20px; border-radius: 5px; margin: 20px 0; line-height: 1.8; }
        .button { display: inline-block; background: #4CAF50; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        .footer { background: #f5f5f5; padding: 20px; text-align: center; color: #666; font-size: 12px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>پاسخ به تیکت شما</h1>
        </div>
        <div class="content">
            <p style="font-size: 16px; color: #333;">سلام،</p>
            <p style="font-size: 16px; color: #333;">پاسخ جدیدی برای تیکت شما دریافت شده است:</p>
            <div class="ticket-info">
                <p><strong>شماره تیکت:</strong> ${ticketNumber}</p>
                <p><strong>موضوع:</strong> ${subject}</p>
            </div>
            <div class="reply-box">
                ${reply.replace(/\n/g, '<br>')}
            </div>
            <div style="text-align: center;">
                <a href="${ticketUrl || '#'}" class="button">مشاهده تیکت</a>
            </div>
        </div>
        <div class="footer">
            <p>این یک ایمیل خودکار است. لطفاً به این ایمیل پاسخ ندهید.</p>
        </div>
    </div>
</body>
</html>
    `;
  }
}

module.exports = new EmailService();

