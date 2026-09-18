const mongoose = require('mongoose');

const foodCourtSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  collegeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'College',
    required: true,
  },
  status: {
    type: String,
    enum: ['OPEN', 'CLOSED'],
    default: 'OPEN',
  }
}, {
  timestamps: true,
});

const FoodCourt = mongoose.model('FoodCourt', foodCourtSchema);
module.exports = FoodCourt;
