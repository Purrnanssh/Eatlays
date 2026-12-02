const mongoose = require('mongoose');

const minuteManSettingSchema = new mongoose.Schema({
  isServiceEnabled: {
    type: Boolean,
    default: true,
  },
  defaultDeliveryFee: {
    type: Number,
    default: 1000, // 1000 paise = ₹10.00
    min: 0,
    validate: {
      validator: Number.isInteger,
      message: 'defaultDeliveryFee must be an integer in paise',
    },
  },
  defaultPartnerPayout: {
    type: Number,
    default: 1500, // 1500 paise = ₹15.00
    min: 0,
    validate: {
      validator: Number.isInteger,
      message: 'defaultPartnerPayout must be an integer in paise',
    },
  },
  primaryAcceptanceWindowSeconds: {
    type: Number,
    default: 15,
    min: 5,
  },
  fallbackAcceptanceWindowSeconds: {
    type: Number,
    default: 30,
    min: 10,
  },
  maxActiveOrdersPerPartner: {
    type: Number,
    default: 2,
    min: 1,
  },
  payAfterDeliveryEnabled: {
    type: Boolean,
    default: true,
  },
  maxPayAfterDeliveryOrderValue: {
    type: Number,
    default: 30000, // 30000 paise = ₹300.00
    min: 5000,
    validate: {
      validator: Number.isInteger,
      message: 'maxPayAfterDeliveryOrderValue must be an integer in paise',
    },
  },
  reservationExpiryMinutes: {
    type: Number,
    default: 15, // Default 15 minutes before unfulfilled reservation expires
    min: 1,
  },
  maxOverdueAllowed: {
    type: Number,
    default: 0,
  },
  maintenanceMode: {
    type: Boolean,
    default: false,
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('MinuteManSetting', minuteManSettingSchema);
