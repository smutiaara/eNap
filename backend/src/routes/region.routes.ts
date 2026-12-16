import { Router, type Response } from "express";
import { fetchRegions } from "../services/region.service.js";

const router = Router();

async function sendRegions(path: string, response: Response) {
  try {
    const regions = await fetchRegions(path);
    response.set("Cache-Control", "public, max-age=3600").json(regions.map(({ id, name }) => ({ id, name })));
  } catch {
    response.status(502).json({ message: "Could not load regions. Please try again." });
  }
}

router.get("/provinces", (_request, response) => sendRegions("provinces.json", response));
router.get("/regencies/:provinceId", (request, response) => {
  const { provinceId } = request.params;
  if (!/^\d{2}$/.test(provinceId)) {
    response.status(400).json({ message: "Choose a valid province." });
    return;
  }
  return sendRegions(`regencies/${provinceId}.json`, response);
});

export default router;
