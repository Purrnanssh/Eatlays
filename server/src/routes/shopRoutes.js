const express = require('express');
const router = express.Router();
const { getShops, getShopById, createShop, updateShop, getMyShop } = require('../controllers/shopController');
const { getMenuByShop } = require('../controllers/menuController');
const { protect, authorizeAdmin, authorizeVendor } = require('../middleware/authMiddleware');

router.route('/')
  .get(getShops)
  .post(protect, authorizeAdmin, createShop);

router.route('/my-shop')
  .get(protect, authorizeVendor, getMyShop);

router.route('/:id')
  .get(getShopById)
  .put(protect, authorizeVendor, updateShop);

router.route('/:shopId/menu')
  .get(getMenuByShop);

module.exports = router;
