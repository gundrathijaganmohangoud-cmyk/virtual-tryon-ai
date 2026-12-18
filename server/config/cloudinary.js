const cloudinary = require('cloudinary').v2;
const multer = require('multer');
cloudinary.config({cloud_name: process.env.CLOUDINARY_CLOUD_NAME, api_key: process.env.CLOUDINARY_API_KEY, api_secret: process.env.CLOUDINARY_API_SECRET});
const storage = {
 _handleFile(req, file, cb) {
 const stream = cloudinary.uploader.upload_stream({folder:'virtual-tryon-ai', resource_type:'image', allowed_formats:['jpg','png','webp'], transformation:[{width:1000,height:1000,crop:'limit'}]}, (err,result) => cb(err, result ? {path:result.secure_url, filename:result.public_id} : undefined));
 file.stream.on('error', err => stream.destroy(err));
 file.stream.pipe(stream);
 },
 _removeFile(req,file,cb) {cloudinary.uploader.destroy(file.filename, cb);}
};
const upload = multer({storage, limits:{fileSize:5*1024*1024, files:1, fields:12}, fileFilter(req,file,cb) {cb(null,['image/jpeg','image/png','image/webp'].includes(file.mimetype));}});
module.exports={cloudinary,upload};
