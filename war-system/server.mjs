import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { networkInterfaces } from "node:os";
import { Room } from "./src/rooms.js";
const page = readFileSync(new URL("./Ashen-Pass.html", import.meta.url)),
  rooms = new Map(),
  port = Number(process.env.PORT || 4173),
  host = process.env.HOST || "127.0.0.1";
let last = Date.now();
setInterval(() => {
  let now = Date.now();
  for (let [code, r] of rooms) {
    r.step((now - last) / 1000);
    if (!r.people.length) rooms.delete(code);
  }
  last = now;
}, 100);
createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "GET" && req.url.split("?")[0] === "/") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    return res.end(page);
  }
  if (
    req.method !== "POST" ||
    req.url !== "/api/room" ||
    req.headers["content-type"] !== "application/json" ||
    req.headers["sec-fetch-site"] === "cross-site"
  ) {
    res.writeHead(404);
    return res.end();
  }
  res.setHeader("Content-Type", "application/json");
  try {
    let data = "";
    req.setEncoding("utf8");
    for await (let s of req) {
      data += s;
      if (data.length > 32768) throw Error("Request too large");
    }
    let a = JSON.parse(data),
      code = a.code,
      token = a.token;
    if (a.type === "create") {
      if (rooms.size >= 8) throw Error("All rooms in use");
      do {
        code = randomBytes(4).toString("hex").toUpperCase();
      } while (rooms.has(code));
      rooms.set(code, new Room(a));
    }
    let r = rooms.get(code);
    if (!r) throw Error("Room unavailable. Check the code and server.");
    let join = a.type === "create" || a.type === "join";
    if (join) token = randomBytes(24).toString("hex");
    res.end(
      JSON.stringify({
        code,
        token,
        state: join ? r.join(a.name, token) : r.act(token, a),
      }),
    );
  } catch (e) {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: e.message }));
  }
}).listen(port, host, () => {
  console.log(
    "Open http://" +
      (host === "0.0.0.0" ? "127.0.0.1" : host) +
      ":" +
      port +
      "/",
  );
  if (host === "0.0.0.0")
    for (const n of Object.values(networkInterfaces()).flat())
      if (!n.internal && n.family === "IPv4")
        console.log("LAN http://" + n.address + ":" + port + "/");
});
