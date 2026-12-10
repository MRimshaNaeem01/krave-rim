import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';
import * as streamifier from 'streamifier';

@Injectable()
export class UploadsService {
  private enabled: boolean;
  constructor(private config: ConfigService) {
    const cloud = config.get<string>('CLOUDINARY_CLOUD_NAME');
    const key = config.get<string>('CLOUDINARY_API_KEY');
    const secret = config.get<string>('CLOUDINARY_API_SECRET');
    this.enabled = !!(cloud && key && secret);
    if (this.enabled) {
      cloudinary.config({ cloud_name: cloud, api_key: key, api_secret: secret, secure: true });
    }
  }

  async uploadImage(file: Express.Multer.File, folder: string) {
    if (!file) throw new BadRequestException('File is required');
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    if (!allowed.includes(file.mimetype)) throw new BadRequestException('Only JPG, PNG, WEBP images are allowed');
    if (file.size > 5 * 1024 * 1024) throw new BadRequestException('Max file size is 5MB');

    if (!this.enabled) {
      // Dev fallback: return a data URL placeholder marker (not persisted to cloud). 
      // This keeps local dev usable without Cloudinary credentials.
      const base64 = file.buffer.toString('base64');
      const dataUrl = `data:${file.mimetype};base64,${base64}`;
      return { url: dataUrl, publicId: null, provider: 'local-fallback' };
    }

    const result: any = await new Promise((resolve, reject) => {
      const upload = cloudinary.uploader.upload_stream(
        { folder: `kraverim/${folder}`, resource_type: 'image', transformation: [{ quality: 'auto', fetch_format: 'auto' }] },
        (error, res) => (error ? reject(error) : resolve(res)),
      );
      streamifier.createReadStream(file.buffer).pipe(upload);
    });
    return { url: result.secure_url, publicId: result.public_id, provider: 'cloudinary' };
  }
}
