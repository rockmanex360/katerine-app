-- The column now holds a key in the image bucket instead of a URL.
ALTER TABLE "MenuItem" RENAME COLUMN "imageUrl" TO "imagePath";
