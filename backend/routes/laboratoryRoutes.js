const express = require('express');
const router = express.Router();
const {
  getLaboratories,
  getLaboratoryById,
  createLaboratory,
  updateLaboratory,
  deleteLaboratory,
} = require('../controllers/laboratoryController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.use(protect);

router.get('/', getLaboratories);
router.get('/:id', getLaboratoryById);
router.post('/', authorize('admin', 'faculty'), createLaboratory);
router.put('/:id', authorize('admin', 'faculty'), updateLaboratory);
router.delete('/:id', authorize('admin'), deleteLaboratory);

module.exports = router;
