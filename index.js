const nodemailer = require('nodemailer');

// Safelist of origins allowed to invoke this API
const ALLOWED_ORIGINS = [
  'https://naveenh.in',
  'https://www.naveenh.in',
  'http://localhost:3000',
  'http://localhost:5500',
  'http://localhost:8080',
  'http://127.0.0.1:5500',
  'http://127.0.0.1:3000'
];

/**
 * HTTP Google Cloud Function to handle contact form submissions and email them via Gmail SMTP.
 * 
 * @param {Object} req Cloud Function request context.
 * @param {Object} res Cloud Function response context.
 */
exports.contactForm = async (req, res) => {
  const origin = req.headers.origin;

  // Set dynamic CORS headers if origin is in the allowed safelist
  if (ALLOWED_ORIGINS.includes(origin)) {
    res.set('Access-Control-Allow-Origin', origin);
  } else {
    // Default fallback (doesn't allow cross-origin requests from random sites)
    res.set('Access-Control-Allow-Origin', 'https://naveenh.in');
  }

  res.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.set('Access-Control-Allow-Headers', 'Content-Type');

  // Handle preflight CORS OPTIONS requests instantly
  if (req.method === 'OPTIONS') {
    return res.status(204).send('');
  }

  // Enforce POST requests only
  if (req.method !== 'POST') {
    return res.status(405).json({
      status: 'error',
      message: 'Method Not Allowed. Only POST requests are accepted.'
    });
  }

  // Retrieve and validate input fields
  const { name, email, subject, message } = req.body || {};

  if (!name || !name.trim()) {
    return res.status(400).json({ status: 'error', message: 'Name is a required field.' });
  }
  if (!email || !email.trim() || !email.includes('@')) {
    return res.status(400).json({ status: 'error', message: 'A valid email address is required.' });
  }
  if (!subject || !subject.trim()) {
    return res.status(400).json({ status: 'error', message: 'Subject is a required field.' });
  }
  if (!message || !message.trim()) {
    return res.status(400).json({ status: 'error', message: 'Message is a required field.' });
  }

  // Ensure Gmail SMTP credentials are configured
  const gmailUser = (process.env.GMAIL_USER || 'naveen.h760@gmail.com').trim();
  const appPassword = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
  if (!appPassword) {
    console.error('Configuration Error: GMAIL_APP_PASSWORD environment variable is not defined.');
    return res.status(500).json({
      status: 'error',
      message: 'Internal Server Error. API service configuration is incomplete.'
    });
  }

  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
      user: gmailUser,
      pass: appPassword
    }
  });

  const cleanName = name.trim().replace(/[\r\n"]/g, '');
  const cleanEmail = email.trim().replace(/[\r\n]/g, '');
  const cleanSubject = subject.trim().replace(/[\r\n]+/g, ' ');

  // Construct the email payload
  const emailPayload = {
    from: `"Portfolio Contact Form" <${gmailUser}>`,
    to: gmailUser,
    replyTo: `"${cleanName}" <${cleanEmail}>`,
    subject: `New Lead: ${cleanSubject}`,
    text: `You have received a new message from your website contact form.\n\n` +
          `----------------------------------------\n` +
          `Sender Details:\n` +
          `Name:  ${cleanName}\n` +
          `Email: ${cleanEmail}\n` +
          `----------------------------------------\n\n` +
          `Message:\n` +
          `${message.trim()}\n`
  };

  try {
    console.log(`Attempting to send contact email from ${cleanEmail} regarding: ${cleanSubject}`);
    const info = await transporter.sendMail(emailPayload);
    console.log('Contact form email successfully dispatched via Gmail SMTP:', info.messageId);
    return res.status(200).json({
      status: 'success',
      message: 'Your message has been sent successfully!'
    });
  } catch (error) {
    console.error('Failed to dispatch email through Gmail SMTP:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Failed to send message. Please try again later.'
    });
  }
};
