const express = require('express');
const router = express.Router();
const {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getProducts,
  getProductById,
  adminGetProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} = require('../../controllers/minuteman/productController');
const { protect, authorizeAdmin } = require('../../middleware/authMiddleware');

// Public / Student routes (Privacy-Protected)
router.get('/categories', getCategories);
router.get('/products', getProducts);
router.get('/products/:id', getProductById);

// Admin Category routes
router.post('/admin/categories', protect, authorizeAdmin, createCategory);
router.put('/admin/categories/:id', protect, authorizeAdmin, updateCategory);
router.delete('/admin/categories/:id', protect, authorizeAdmin, deleteCategory);

// Admin Product routes
router.get('/admin/products', protect, authorizeAdmin, adminGetProducts);
router.post('/admin/products', protect, authorizeAdmin, createProduct);
router.put('/admin/products/:id', protect, authorizeAdmin, updateProduct);
router.delete('/admin/products/:id', protect, authorizeAdmin, deleteProduct);

module.exports = router;
