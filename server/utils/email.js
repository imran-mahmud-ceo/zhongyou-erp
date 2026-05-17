/**
 * email.js — Nodemailer Email Utility
 * Sends transactional emails (password reset OTP, PO notifications, overdue alerts)
 */
const nodemailer = require('nodemailer');
const { logger } = require('./logger');

// Create reusable transporter
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: process.env.SMTP_PORT === '465', // true for 465, false for others
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

/**
 * Send a generic email
 * @param {object} options - { to, subject, html, text? }
 */
const sendEmail = async ({ to, subject, html, text }) => {
  try {
    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM || '"Zhong You ERP" <noreply@zhongyou.com>',
      to,
      subject,
      html,
      text: text || html.replace(/<[^>]*>/g, ''), // Strip HTML for text fallback
    });
    logger.info(`Email sent to ${to}: ${info.messageId}`);
    return info;
  } catch (err) {
    logger.error(`Failed to send email to ${to}: ${err.message}`);
    throw err;
  }
};

/**
 * Send password reset OTP email
 * @param {string} to - recipient email
 * @param {string} name - recipient name
 * @param {string} otp - 6-digit OTP
 */
const sendPasswordResetOTP = async (to, name, otp) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #f4f6f8; padding: 20px;">
      <div style="background: #1B4F72; padding: 20px; border-radius: 8px 8px 0 0; text-align: center;">
        <h1 style="color: #D4AC0D; margin: 0;">Zhong You Textile</h1>
        <p style="color: #fff; margin: 4px 0 0;">ERP System — Password Reset</p>
      </div>
      <div style="background: #fff; padding: 30px; border-radius: 0 0 8px 8px;">
        <p style="color: #333;">Hello <strong>${name}</strong>,</p>
        <p style="color: #555;">Your password reset OTP is:</p>
        <div style="text-align: center; margin: 30px 0;">
          <span style="font-size: 42px; font-weight: bold; letter-spacing: 12px; color: #1B4F72; background: #f4f6f8; padding: 16px 24px; border-radius: 8px;">${otp}</span>
        </div>
        <p style="color: #888; font-size: 14px;">This OTP expires in <strong>10 minutes</strong>. Do not share it with anyone.</p>
        <p style="color: #888; font-size: 12px;">If you did not request a password reset, please ignore this email.</p>
      </div>
    </div>
  `;
  return sendEmail({ to, subject: 'Zhong You ERP — Password Reset OTP', html });
};

/**
 * Send PO notification to supplier
 * @param {string} to - supplier email
 * @param {object} po - Purchase Order object
 * @param {string} pdfPath - path to generated PDF
 */
const sendPOEmail = async (to, po, pdfPath) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: #1B4F72; padding: 20px; text-align: center;">
        <h1 style="color: #D4AC0D; margin: 0;">Zhong You Textile Co. Ltd.</h1>
      </div>
      <div style="padding: 24px;">
        <p>Dear Valued Supplier,</p>
        <p>Please find attached our Purchase Order <strong>${po.poNumber}</strong> for your kind attention.</p>
        <table style="width:100%; border-collapse:collapse; margin: 16px 0;">
          <tr><td style="padding:8px; background:#f4f6f8; font-weight:bold;">PO Number</td><td style="padding:8px;">${po.poNumber}</td></tr>
          <tr><td style="padding:8px; background:#f4f6f8; font-weight:bold;">PO Date</td><td style="padding:8px;">${new Date(po.poDate).toLocaleDateString()}</td></tr>
          <tr><td style="padding:8px; background:#f4f6f8; font-weight:bold;">Total Amount</td><td style="padding:8px;">${po.currency} ${po.totalAmount.toLocaleString()}</td></tr>
          <tr><td style="padding:8px; background:#f4f6f8; font-weight:bold;">Expected Delivery</td><td style="padding:8px;">${new Date(po.expectedDelivery).toLocaleDateString()}</td></tr>
        </table>
        <p>Please confirm receipt and send your PI at your earliest convenience.</p>
        <br/>
        <p>Best regards,<br/><strong>Zhong You Textile Co. Ltd.</strong><br/>Dhaka, Bangladesh</p>
      </div>
    </div>
  `;

  const mailOptions = {
    to,
    subject: `Purchase Order ${po.poNumber} — Zhong You Textile Co. Ltd.`,
    html,
  };

  // Attach PDF if provided
  if (pdfPath) {
    mailOptions.attachments = [{ filename: `${po.poNumber}.pdf`, path: pdfPath }];
  }

  return sendEmail(mailOptions);
};

module.exports = { sendEmail, sendPasswordResetOTP, sendPOEmail };
