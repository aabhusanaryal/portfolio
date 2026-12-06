// Logo prep for the letterfield: any raster render of a logo -> high-contrast white silhouette on transparent.
// usage: swift scripts/prep-logo.swift <in.png> <out.png> [close=0] [dilate=0] [thresh=0.5] [preview.png]
//   ink = (1 - luminance) * alpha, so dark marks are solid and white shapes inside them (hostman's H) become holes.
//   close  : dilate then erode by N px. merges fine detail (108's leaves) into readable masses without fattening the outline.
//   dilate : thickens thin strokes by N px.
import Foundation
import CoreGraphics
import ImageIO
import UniformTypeIdentifiers

let a = CommandLine.arguments
guard a.count >= 3 else { print("usage: prep-logo <in> <out> [close] [dilate] [thresh]"); exit(1) }
let closeR = a.count > 3 ? Int(a[3])! : 0, dilR = a.count > 4 ? Int(a[4])! : 0, th = a.count > 5 ? Float(a[5])! : 0.5

let src = CGImageSourceCreateWithURL(URL(fileURLWithPath: a[1]) as CFURL, nil)!
let img = CGImageSourceCreateImageAtIndex(src, 0, nil)!
let W = img.width, H = img.height
var buf = [UInt8](repeating: 0, count: W * H * 4)
let ctx = CGContext(data: &buf, width: W, height: H, bitsPerComponent: 8, bytesPerRow: W * 4,
                    space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
ctx.setFillColor(CGColor(red: 1, green: 1, blue: 1, alpha: 1)); ctx.fill(CGRect(x: 0, y: 0, width: W, height: H))  // flatten on white
ctx.draw(img, in: CGRect(x: 0, y: 0, width: W, height: H))

var m = [UInt8](repeating: 0, count: W * H)
for i in 0..<(W * H) {
    let l = (0.2126 * Float(buf[i*4]) + 0.7152 * Float(buf[i*4+1]) + 0.0722 * Float(buf[i*4+2])) / 255
    m[i] = (1 - l) > th ? 1 : 0
}
// square max/min filters, separable
func morph(_ m: [UInt8], _ r: Int, _ grow: Bool) -> [UInt8] {
    if r <= 0 { return m }
    var t = m, o = m
    for y in 0..<H { for x in 0..<W {
        var v: UInt8 = grow ? 0 : 1
        for k in max(0, x - r)...min(W - 1, x + r) { let s = m[y * W + k]; if grow ? s == 1 : s == 0 { v = grow ? 1 : 0; break } }
        t[y * W + x] = v } }
    for y in 0..<H { for x in 0..<W {
        var v: UInt8 = grow ? 0 : 1
        for k in max(0, y - r)...min(H - 1, y + r) { let s = t[k * W + x]; if grow ? s == 1 : s == 0 { v = grow ? 1 : 0; break } }
        o[y * W + x] = v } }
    return o
}
m = morph(morph(m, closeR, true), closeR, false)
m = morph(m, dilR, true)

// crop to the ink, pad 4%, square-ish canvas
var x0 = W, y0 = H, x1 = 0, y1 = 0
for y in 0..<H { for x in 0..<W where m[y * W + x] == 1 { x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y) } }
let pad = Int(Float(max(x1 - x0, y1 - y0)) * 0.04), cw = x1 - x0 + 1 + 2 * pad, ch = y1 - y0 + 1 + 2 * pad
var out = [UInt8](repeating: 0, count: cw * ch * 4)
for y in 0..<ch { for x in 0..<cw {
    let sx = x + x0 - pad, sy = y + y0 - pad
    let on = sx >= 0 && sy >= 0 && sx < W && sy < H && m[sy * W + sx] == 1
    let o = (y * cw + x) * 4; out[o] = 255; out[o+1] = 255; out[o+2] = 255; out[o+3] = on ? 255 : 0
} }
let octx = CGContext(data: &out, width: cw, height: ch, bitsPerComponent: 8, bytesPerRow: cw * 4,
                     space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
let dest = CGImageDestinationCreateWithURL(URL(fileURLWithPath: a[2]) as CFURL, UTType.png.identifier as CFString, 1, nil)!
CGImageDestinationAddImage(dest, octx.makeImage()!, nil); CGImageDestinationFinalize(dest)
if a.count > 6 {  // optional preview: white on black, opaque, so it can be eyeballed
    var pv = out; for i in 0..<(cw * ch) { let on = pv[i*4+3] == 255; pv[i*4] = on ? 255 : 0; pv[i*4+1] = pv[i*4]; pv[i*4+2] = pv[i*4]; pv[i*4+3] = 255 }
    let pctx = CGContext(data: &pv, width: cw, height: ch, bitsPerComponent: 8, bytesPerRow: cw * 4,
                         space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
    let pd = CGImageDestinationCreateWithURL(URL(fileURLWithPath: a[6]) as CFURL, UTType.png.identifier as CFString, 1, nil)!
    CGImageDestinationAddImage(pd, pctx.makeImage()!, nil); CGImageDestinationFinalize(pd)
}
print("ok \(a[2]) \(cw)x\(ch)")
