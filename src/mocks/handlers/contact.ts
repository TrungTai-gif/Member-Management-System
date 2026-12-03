import { http, HttpResponse, delay, passthrough } from "msw";
import type { SystemContactInfo } from "../../services/apiContact";
import { initialSystemContact } from "../data/contact.mock";
import { shouldPassthrough } from "../mockConfig";

let currentContact: SystemContactInfo = { ...initialSystemContact };

export const contactHandlers = [
  // 1. Lấy thông tin liên hệ hệ thống: GET /api/Contact
  http.get("/api/Contact", async () => {
    if (shouldPassthrough("contact")) return passthrough();
    await delay(80);
    return HttpResponse.json({ ...currentContact });
  }),

  // 2. Cập nhật thông tin liên hệ hệ thống: PUT /api/Contact
  http.put("/api/Contact", async ({ request }) => {
    if (shouldPassthrough("contact")) return passthrough();
    await delay(100);
    const body = (await request.json()) as Partial<SystemContactInfo>;
    currentContact = {
      hotline:
        body.hotline !== undefined
          ? String(body.hotline).trim()
          : currentContact.hotline,
      website:
        body.website !== undefined
          ? String(body.website).trim()
          : currentContact.website,
      fanpage:
        body.fanpage !== undefined
          ? String(body.fanpage).trim()
          : currentContact.fanpage,
      email:
        body.email !== undefined
          ? String(body.email).trim()
          : currentContact.email,
      address:
        body.address !== undefined
          ? String(body.address).trim()
          : currentContact.address,
      coordinates:
        body.coordinates !== undefined
          ? String(body.coordinates).trim()
          : currentContact.coordinates,
    };
    return HttpResponse.json({ ...currentContact });
  }),
];

