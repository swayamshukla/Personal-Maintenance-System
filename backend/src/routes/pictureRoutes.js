const express = require('express');
const { z } = require('zod');
const {
  listPictures,
  uploadNewPictures,
  updatePicture,
  servePictureFile,
  deletePicture,
} = require('../controllers/pictureController');
const { protect } = require('../middleware/auth');
const { uploadPictures } = require('../middleware/upload');
const { validateBody } = require('../middleware/validate');

const router = express.Router();

const updatePicSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  description: z.string().trim().max(500).optional(),
  album: z.string().trim().min(1).max(60).optional(),
});

router.use(protect);

router.get('/', listPictures);
router.post('/', uploadPictures.array('files', 10), uploadNewPictures);
router.get('/:id/file', servePictureFile);
router.put('/:id', validateBody(updatePicSchema), updatePicture);
router.delete('/:id', deletePicture);

module.exports = router;
