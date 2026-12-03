#!/usr/bin/env python3
"""Upload design/assets/products to OxidStore and attach them, using only an MCP token.

Needs a backend with POST /api/v1/mcp/media. The token needs the `catalog` scope.
Safe to run again: images already attached are skipped.

    OXID_MCP_TOKEN=... python3 scripts/upload-images.py
"""
import getpass
import json
import os
import pathlib
import urllib.error
import urllib.request
import uuid

API = os.environ.get("OXID_API", "http://localhost:5150").rstrip("/")
ASSETS = pathlib.Path(__file__).resolve().parent.parent / "design" / "assets" / "products"
VARIANT_FILES = {
    "BTL-600-SODA": "soda-pop-bottle.png",
    "BTL-600-PINK": "soda-pop-bottle-pink.png",
    "BTL-600-YUJA": "soda-pop-bottle-yuja.png",
    "BTL-600-LIME": "soda-pop-bottle-lime.png",
}


def request(path, data=None, headers=None):
    req = urllib.request.Request(API + path, data=data, headers=headers or {})
    try:
        with urllib.request.urlopen(req, timeout=60) as res:
            return res.read().decode()
    except urllib.error.HTTPError as err:
        raise SystemExit(f"{path}: HTTP {err.code} {err.read().decode()[:300]}")


def mcp(token, name, arguments):
    body = {"jsonrpc": "2.0", "id": 1, "method": "tools/call",
            "params": {"name": name, "arguments": arguments}}
    text = request("/api/v1/mcp", json.dumps(body).encode(), {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json",
        "Accept": "application/json, text/event-stream",
    })
    if text.startswith(("event:", "data:")):
        text = [line[5:] for line in text.splitlines() if line.startswith("data:")][-1]
    reply = json.loads(text)
    if "error" in reply or reply["result"].get("isError"):
        raise SystemExit(f"{name}: {json.dumps(reply)[:300]}")
    return json.loads(reply["result"]["content"][0]["text"])


def upload(token, path, fields):
    boundary = uuid.uuid4().hex
    parts = [
        f"--{boundary}\r\nContent-Disposition: form-data; name=\"{k}\"\r\n\r\n{v}\r\n".encode()
        for k, v in fields.items()
    ]
    parts.append(
        f"--{boundary}\r\nContent-Disposition: form-data; name=\"file\"; "
        f"filename=\"{path.name}\"\r\nContent-Type: image/png\r\n\r\n".encode()
    )
    parts.append(path.read_bytes() + f"\r\n--{boundary}--\r\n".encode())
    return json.loads(request("/api/v1/mcp/media", b"".join(parts), {
        "Authorization": f"Bearer {token}",
        "Content-Type": f"multipart/form-data; boundary={boundary}",
    }))


def main():
    token = os.environ.get("OXID_MCP_TOKEN") or getpass.getpass("MCP token: ")
    for product in mcp(token, "list_products", {"per_page": 100})["items"]:
        slug = product["slug"]
        variants = {v["sku"]: v["id"] for v in product["variants"]}
        if slug == "soda-pop-bottle":
            wanted = [(name, variants.get(sku)) for sku, name in VARIANT_FILES.items()]
        else:
            wanted = [(f"{slug}.png", None)]
        if product["images"]:
            print("skipped, already has images:", slug)
            continue
        for position, (name, variant_id) in enumerate(wanted):
            path = ASSETS / name
            if not path.exists():
                continue
            fields = {"product_id": product["id"], "position": position, "alt_text": product["title"]}
            if variant_id:
                fields["variant_id"] = variant_id
            upload(token, path, fields)
            print("uploaded", name)


if __name__ == "__main__":
    main()
