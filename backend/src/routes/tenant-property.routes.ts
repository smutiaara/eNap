import { Router, type RequestHandler } from "express";
import multer from "multer";
import { devAuth } from "../middlewares/devAuth.middleware.js";
import { requireRole } from "../middlewares/role.middleware.js";
import { addTenantRoom, appendTenantPhoto, blockTenantRoom, createTenantProperty, findTenantProperty, listTenantProperties, newRoom,
  propertyChanges, propertyInput, removeTenantPhoto, roomBlock, roomChanges, selectTenantCover, unblockTenantRoom,
  updateTenantCover, updateTenantProperty, updateTenantRoom } from "../services/tenantProperty.service.js";
import { AppError } from "../utils/AppError.js";

const router = Router();
const photo = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 3 * 1024 * 1024, files: 1, fields: 13, fieldSize: 10000 },
  fileFilter: (_req, file, callback) => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
      return callback(new AppError(400, "Choose a JPG, PNG or WebP photo."));
    }
    callback(null, true);
  },
}).single("photo");

router.use(devAuth, requireRole("TENANT"));

router.get("/", async (req, res, next) => {
  try {
    res.json(await listTenantProperties(req.user!.id));
  } catch (error) { next(error); }
});

function readId(value: string | string[]) {
  if (typeof value !== "string") throw new AppError(404, "Property or room not found.");
  const id = Number(value);
  if (!/^[1-9][0-9]*$/.test(value) || id > 2147483647) throw new AppError(404, "Property or room not found.");
  return id;
}

router.get("/:id", async (req, res) => {
  const property = await findTenantProperty(req.user!.id, readId(req.params.id));
  if (!property) throw new AppError(404, "Property not found.");
  res.json(property);
});

router.patch("/:id", async (req, res) => {
  const input = propertyChanges.safeParse(req.body);
  if (!input.success) throw new AppError(400, "Check the property details and try again.");
  await updateTenantProperty(req.user!.id, readId(req.params.id), input.data);
  res.sendStatus(204);
});

router.patch("/:id/rooms/:roomId", async (req, res) => {
  const input = roomChanges.safeParse(req.body);
  if (!input.success) throw new AppError(400, "Check the room details and enter a positive nightly price.");
  await updateTenantRoom(req.user!.id, readId(req.params.id), readId(req.params.roomId), input.data);
  res.sendStatus(204);
});

router.post("/:id/rooms", async (req, res) => {
  const input = newRoom.safeParse(req.body);
  if (!input.success) throw new AppError(400, "Check the room details and use positive whole numbers.");
  const room = await addTenantRoom(req.user!.id, readId(req.params.id), input.data);
  res.status(201).json(room);
});

router.post("/:id/rooms/:roomId/blocks", async (req, res) => {
  const input = roomBlock.safeParse(req.body);
  if (!input.success) throw new AppError(400, "Choose a valid date range starting today or later.");
  await blockTenantRoom(req.user!.id, readId(req.params.id), readId(req.params.roomId), input.data);
  res.sendStatus(204);
});

router.delete("/:id/rooms/:roomId/blocks/:blockId", async (req, res) => {
  await unblockTenantRoom(req.user!.id, readId(req.params.id), readId(req.params.roomId), readId(req.params.blockId));
  res.sendStatus(204);
});

const readPhoto: RequestHandler = (req, res, next) => {
  photo(req, res, (error: unknown) => {
    if (error instanceof multer.MulterError) return next(new AppError(400, "Choose one photo up to 3 MB."));
    next(error);
  });
};

router.patch("/:id/cover", readPhoto, async (req, res) => {
  if (!req.file?.size) throw new AppError(400, "Choose a cover photo first.");
  res.json(await updateTenantCover(req.user!.id, readId(req.params.id), req.file.buffer));
});

router.post("/:id/photos", readPhoto, async (req, res) => {
  if (!req.file?.size) throw new AppError(400, "Choose a photo first.");
  res.status(201).json(await appendTenantPhoto(req.user!.id, readId(req.params.id), req.file.buffer));
});

router.post("/:id/rooms/:roomId/photos", readPhoto, async (req, res) => {
  if (!req.file?.size) throw new AppError(400, "Choose a photo first.");
  res.status(201).json(await appendTenantPhoto(req.user!.id, readId(req.params.id), req.file.buffer, readId(req.params.roomId)));
});

function readPhotoUrl(photo: unknown) {
  if (typeof photo !== "string") throw new AppError(400, "Choose a photo from this gallery.");
  return photo;
}

router.patch("/:id/photos/cover", async (req, res) => {
  res.json(await selectTenantCover(req.user!.id, readId(req.params.id), readPhotoUrl(req.body?.photo)));
});

router.delete("/:id/photos", async (req, res) => {
  res.json(await removeTenantPhoto(req.user!.id, readId(req.params.id), readPhotoUrl(req.body?.photo)));
});

router.delete("/:id/rooms/:roomId/photos", async (req, res) => {
  res.json(await removeTenantPhoto(req.user!.id, readId(req.params.id), readPhotoUrl(req.body?.photo), readId(req.params.roomId)));
});

router.post("/", readPhoto, async (req, res, next) => {
  const input = propertyInput.safeParse(req.body);
  if (!input.success) return next(new AppError(400, "Check the property and room details. Price, guests and units must be positive whole numbers."));
  try {
    const property = await createTenantProperty(req.user!.id, input.data, req.file?.buffer);
    res.status(201).json(property);
  } catch (error) { next(error); }
});

export default router;
