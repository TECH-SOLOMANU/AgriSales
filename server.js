const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bodyParser = require('body-parser');
const app = express();

// Middleware
app.use(cors());
app.use(bodyParser.json());

// MongoDB Connection - Updated for MongoDB Driver 4.0.0+
const connectDB = async () => {
  try {
    const options = {
      serverSelectionTimeoutMS: 5000, // Timeout after 5s instead of 30s
      family: 4 // Use IPv4, skip trying IPv6
    };

    await mongoose.connect('mongodb://127.0.0.1:27017/agrisales', options);
    
    // Event listeners for connection status
    mongoose.connection.on('connected', () => {
      console.log('Mongoose connected to DB');
    });
    
    mongoose.connection.on('error', (err) => {
      console.error('Mongoose connection error:', err);
    });
    
    mongoose.connection.on('disconnected', () => {
      console.log('Mongoose disconnected');
    });
    
    console.log('Connected to MongoDB');
  } catch (err) {
    console.error('MongoDB initial connection error:', err);
    process.exit(1); // Exit process with failure
  }
};

// Connect to database
connectDB();

// Rest of your code remains the same...
const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  category: {
    type: String,
    required: true
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  description: String,
  image: String,
  stock: {
    type: Number,
    default: 0,
    min: 0
  }
});

const Product = mongoose.model('Product', productSchema);

// API Routes
app.get('/api/products', async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.json(products);
  } catch (err) {
    console.error('Error fetching products:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

app.post('/api/products', async (req, res) => {
  try {
    const { name, category, price } = req.body;
    
    if (!name || !category || !price) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const product = new Product({
      name,
      category,
      price,
      description: req.body.description || '',
      image: req.body.image || 'default-product.jpg',
      stock: req.body.stock || 0
    });

    const newProduct = await product.save();
    res.status(201).json(newProduct);
  } catch (err) {
    console.error('Error creating product:', err);
    res.status(400).json({ 
      message: err.message.includes('validation') 
        ? 'Validation error' 
        : 'Error creating product'
    });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Something went wrong!' });
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});