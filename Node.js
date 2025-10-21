// In your backend route (e.g., routes/orders.js)
const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const nodemailer = require('nodemailer');
app.use('/api/orders', require('./routes/orders'));

// Email transporter configuration
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// Create new order
router.post('/', async (req, res) => {
    try {
        const { customer, items, paymentMethod, subtotal, shipping, tax, total, sendEmail } = req.body;
        
        // Create order in database
        const order = new Order({
            customer,
            items,
            paymentMethod,
            subtotal,
            shipping,
            tax,
            total,
            status: 'processing'
        });
        
        const savedOrder = await order.save();
        
        // Send confirmation email if requested
        if (sendEmail) {
            const mailOptions = {
                from: process.env.EMAIL_USER,
                to: customer.email,
                subject: 'Your AgriSales Order Confirmation',
                html: generateOrderEmail(savedOrder)
            };
            
            await transporter.sendMail(mailOptions);
        }
        
        res.status(201).json(savedOrder);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Email template generator
function generateOrderEmail(order) {
    return `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #4bc0a0;">Thank you for your order!</h2>
            <p>Your order #${order._id} has been received and is being processed.</p>
            
            <h3>Order Summary</h3>
            <table style="width: 100%; border-collapse: collapse;">
                ${order.items.map(item => `
                    <tr>
                        <td style="padding: 8px; border-bottom: 1px solid #ddd;">
                            <img src="https://yourdomain.com/images/${item.image}" alt="${item.name}" width="50" style="margin-right: 10px;">
                            ${item.name} (${item.quantity} × $${item.price.toFixed(2)})
                        </td>
                        <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right;">
                            $${(item.price * item.quantity).toFixed(2)}
                        </td>
                    </tr>
                `).join('')}
            </table>
            
            <div style="margin-top: 20px;">
                <p><strong>Subtotal:</strong> $${order.subtotal.toFixed(2)}</p>
                <p><strong>Shipping:</strong> $${order.shipping.toFixed(2)}</p>
                <p><strong>Tax:</strong> $${order.tax.toFixed(2)}</p>
                <p><strong>Total:</strong> $${order.total.toFixed(2)}</p>
            </div>
            
            <div style="margin-top: 30px;">
                <p>Shipping to:</p>
                <p>${order.customer.name}<br>
                ${order.customer.address}<br>
                ${order.customer.city}, ${order.customer.state} ${order.customer.zip}<br>
                ${order.customer.country}</p>
            </div>
            
            <p style="margin-top: 30px;">If you have any questions, please contact our support team.</p>
            
            <p>Thanks for shopping with us!</p>
            <p><strong>The AgriSales Team</strong></p>
        </div>
    `;
}

module.exports = router;