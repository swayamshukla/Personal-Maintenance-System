const fs = require('fs');
const Picture = require('../models/Picture');
const { saveFile, deleteFile, resolveLocalPath } = require('../config/storage');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { logActivity } = require('../utils/activityLogger');
const { escapeRegex } = require('../utils/helpers');

const listPictures = asyncHandler(async (req, res) => {
  const { search = '', album = '' } = req.query;
  const query = { user: req.user._id };

  if (album && album !== 'All') {
    query.album = album;
  }

  if (search.trim()) {
    const rx = new RegExp(escapeRegex(search.trim()), 'i');
    query.$or = [{ title: rx }, { description: rx }, { album: rx }, { originalName: rx }];
  }

  const [pictures, albums] = await Promise.all([
    Picture.find(query).sort({ uploadDate: -1, createdAt: -1 }),
    Picture.distinct('album', { user: req.user._id }),
  ]);

  res.json({
    success: true,
    count: pictures.length,
    albums: albums.filter(Boolean).sort((a, b) => a.localeCompare(b)),
    pictures,
  });
});

const uploadNewPictures = asyncHandler(async (req, res) => {
  const files = req.files || [];
  if (!files.length) {
    throw new AppError('Please select at least one image to upload.', 400);
  }

  const { title = '', description = '', album = 'General' } = req.body;
  const cleanAlbum = (album || 'General').trim() || 'General';

  const created = [];
  for (let i = 0; i < files.length; i += 1) {
    const file = files[i];
    const stored = await saveFile(file, 'pictures', 'image');

    const fallbackTitle = file.originalname.replace(/\.[^.]+$/, '');
    const picTitle = title.trim()
      ? files.length > 1
        ? `${title.trim()} (${i + 1})`
        : title.trim()
      : fallbackTitle;

    const pic = await Picture.create({
      user: req.user._id,
      title: picTitle,
      description: description.trim(),
      album: cleanAlbum,
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      storageProvider: stored.storageProvider,
      storageKey: stored.storageKey,
      fileUrl: stored.fileUrl,
      resourceType: stored.resourceType,
      uploadDate: new Date(),
    });

    created.push(pic);
  }

  await logActivity({
    userId: req.user._id,
    type: 'picture',
    action: 'uploaded',
    title:
      created.length === 1
        ? created[0].title
        : `${created.length} pictures added to ${cleanAlbum}`,
    description:
      created.length === 1
        ? `Added picture to album "${cleanAlbum}"`
        : `Uploaded ${created.length} pictures`,
    referenceId: created[0]._id,
    meta: { count: created.length, album: cleanAlbum },
  });

  res.status(201).json({
    success: true,
    message:
      created.length === 1
        ? 'Picture uploaded successfully.'
        : `${created.length} pictures uploaded successfully.`,
    pictures: created,
  });
});

const updatePicture = asyncHandler(async (req, res) => {
  const { title, description, album } = req.body;
  const pic = await Picture.findOne({ _id: req.params.id, user: req.user._id });
  if (!pic) {
    throw new AppError('Picture not found.', 404);
  }

  if (title !== undefined) pic.title = title.trim();
  if (description !== undefined) pic.description = description.trim();
  if (album !== undefined) pic.album = album.trim() || 'General';

  await pic.save();

  res.json({
    success: true,
    message: 'Picture updated successfully.',
    picture: pic,
  });
});

const servePictureFile = asyncHandler(async (req, res) => {
  const pic = await Picture.findOne({ _id: req.params.id, user: req.user._id });
  if (!pic) {
    throw new AppError('Picture not found.', 404);
  }

  if (pic.storageProvider === 'cloudinary' && pic.fileUrl) {
    return res.redirect(pic.fileUrl);
  }

  const filePath = resolveLocalPath(pic.storageKey);
  if (!fs.existsSync(filePath)) {
    throw new AppError('Stored picture file not found on server.', 404);
  }

  res.setHeader('Content-Type', pic.mimeType || 'image/jpeg');
  res.setHeader('Cache-Control', 'private, max-age=3600');
  res.sendFile(filePath);
});

const deletePicture = asyncHandler(async (req, res) => {
  const pic = await Picture.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!pic) {
    throw new AppError('Picture not found.', 404);
  }

  await deleteFile(pic);

  res.json({
    success: true,
    message: 'Picture deleted successfully.',
  });
});

module.exports = {
  listPictures,
  uploadNewPictures,
  updatePicture,
  servePictureFile,
  deletePicture,
};
