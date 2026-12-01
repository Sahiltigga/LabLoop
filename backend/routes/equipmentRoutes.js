const express = require('express');
const router = express.Router();
const {
  getEquipment,
  getEquipmentById,
  createEquipment,
  updateEquipment,
  deleteEquipment,
} = require('../controllers/equipmentController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.use(protect);

router.get('/', getEquipment);
router.get('/:id', getEquipmentById);
router.post('/', authorize('admin', 'faculty'), createEquipment);
router.put('/:id', authorize('admin', 'faculty', 'technician'), updateEquipment);
router.delete('/:id', authorize('admin'), deleteEquipment);

module.exports = router;
