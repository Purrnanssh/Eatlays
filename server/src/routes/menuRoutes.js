const express = require('express');
const router = express.Router();
const { getAllDishes, addMenuItem, updateMenuItem, deleteMenuItem } = require('../controllers/menuController');
const { protect, authorizeVendor } = require('../middleware/authMiddleware');

router.route('/dishes')
  .get(getAllDishes);

router.route('/')
  .post(protect, authorizeVendor, addMenuItem);

router.route('/:id')
  .put(protect, authorizeVendor, updateMenuItem)
  .delete(protect, authorizeVendor, deleteMenuItem);

module.exports = router;
