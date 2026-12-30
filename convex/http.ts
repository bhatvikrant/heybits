import { httpRouter } from "convex/server";
import { auth } from "./auth";
import { download, preflight, upload } from "./photos";

const http = httpRouter();
auth.addHttpRoutes(http);
http.route({ path: "/photo", method: "GET", handler: download });
http.route({ path: "/photo", method: "POST", handler: upload });
http.route({ path: "/photo", method: "OPTIONS", handler: preflight });

export default http;
