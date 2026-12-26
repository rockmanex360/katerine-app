import { Matches } from 'class-validator';

// A relative key in the image bucket, such as `menu/gyudon`: no URL, no leading
// slash, no `..`, and no character that would break a srcset.
export const IsImagePath = () =>
  Matches(/^(?!http)(?!\/)(?!.*\.\.)[A-Za-z0-9_./-]+$/i, {
    message: 'imagePath must be a relative image key, such as menu/gyudon',
  });
