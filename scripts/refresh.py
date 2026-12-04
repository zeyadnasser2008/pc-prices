#!/usr/bin/env python3
"""Reads public product pages from pctech-eg.com (allowed by its robots.txt),
slowly, with an identifying User-Agent. Writes data/pctech.json."""
import json, re, time, urllib.request, datetime, sys
BASE = "https://pctech-eg.com"
UA = "PriceCompareBot/0.1 (personal price tracker; github.com/zeyadnasser2008/pc-prices)"
DELAY = 1.5
MAX = int(sys.argv[1]) if len(sys.argv) > 1 else 400
CATS = [  # (key, label, slug keywords)
 ("gpu", "كروت الشاشة", ["rtx", "gtx", "radeon-rx", "-rx-", "graphics-card", "geforce", "arc-a"]),
 ("cpu", "المعالجات", ["ryzen", "core-i3", "core-i5", "core-i7", "core-i9", "processor", "tray"]),
 ("mb", "الماذربورد", ["motherboard", "-b550", "-b650", "-b760", "-h610", "-a520", "-a620", "-b450", "-z790", "-z890", "-b850"]),
 ("ram", "الرامات", ["ddr4", "ddr5", "-ram"]),
 ("ssd", "التخزين", ["nvme", "-ssd", "m-2", "hdd", "hard-drive"]),
 ("psu", "الباور", ["power-supply", "-psu", "-80-plus", "80plus"]),
 ("case", "الكيسات", ["-case", "mid-tower", "case-"]),
 ("cool", "التبريد", ["cooler", "-fan", "aio", "liquid"]),
]
# plausible EGP ranges per category: outside = flagged as odd
RANGE = {"gpu": (3000, 150000), "cpu": (1000, 60000), "mb": (1500, 40000), "ram": (400, 25000),
         "ssd": (300, 30000), "psu": (500, 15000), "case": (400, 15000), "cool": (150, 15000)}
BUNDLE = ["bundle", "gaming-pc", "gaming-build", "-build-", "laptop", "prebuilt"]

def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read().decode("utf-8", "replace")

def cat_of(slug):
    s = slug.lower()
    if any(b in s for b in BUNDLE): return None
    for k, _, kws in CATS:
        if any(w in s for w in kws): return k
    return None

def main():
    idx = get(BASE + "/sitemap.xml")
    maps = [m for m in re.findall(r"<loc>([^<]+)", idx) if "product" in m]
    urls = []
    for m in maps:
        urls += re.findall(r"<loc>([^<]+)", get(m)); time.sleep(DELAY)
    picked = []
    for u in urls:
        if "/products/" not in u or "/ar/" in u: continue
        c = cat_of(u.rsplit("/", 1)[-1])
        if c: picked.append((u, c))
    picked = picked[:MAX]
    items = []
    for u, c in picked:
        try:
            h = get(u)
            m = re.search(r'<script type="application/ld\+json">(\{"@context":"https://schema.org","@type":"Product".*?)</script>', h, re.S)
            if not m: continue
            d = json.loads(m.group(1)); o = d.get("offers", {})
            if isinstance(o, list): o = o[0]
            price = float(o.get("price", 0))
            if o.get("priceCurrency") != "EGP" or price <= 0: continue
            lo, hi = RANGE[c]
            items.append({"name": d["name"], "url": u, "price": round(price), "cat": c,
                          "inStock": "InStock" in o.get("availability", ""), "odd": not (lo <= price <= hi)})
        except Exception as e:
            print("skip", u, e, file=sys.stderr)
        time.sleep(DELAY)
    out = {"shop": "PC TECH", "site": BASE, "updated": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
           "count": len(items), "items": items}
    if len(items) >= 20:  # never overwrite good data with an empty/broken run
        json.dump(out, open("data/pctech.json", "w"), ensure_ascii=False, indent=1)
        print("wrote", len(items))
    else:
        print("too few items, keeping old data"); sys.exit(1)
main()
