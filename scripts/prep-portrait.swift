// Portrait prep for the letterfield: person segmentation + eye alignment + grayscale.
// usage: swift scripts/prep-portrait.swift <in.png> <out.png> [size] [headW]
// Output RGBA: R = luminance (contrast-stretched inside the person), G = person mask, B = 0, A = 255.
// Eyes land at fixed positions so two portraits cross-dissolve face-on-face.
import Foundation
import Vision
import CoreGraphics
import ImageIO
import UniformTypeIdentifiers

let args = CommandLine.arguments
guard args.count >= 3 else { print("usage: prep-portrait <in> <out> [size]"); exit(1) }
let size = args.count > 3 ? Int(args[3])! : 512
let headW = args.count > 4 ? CGFloat(Double(args[4])!) : 0.92  // head ellipse half-width, in face widths
let S = CGFloat(size)

func load(_ p: String) -> CGImage {
    let src = CGImageSourceCreateWithURL(URL(fileURLWithPath: p) as CFURL, nil)!
    return CGImageSourceCreateImageAtIndex(src, 0, nil)!
}
let img = load(args[1])
let W = CGFloat(img.width), H = CGFloat(img.height)

// 1. person mask
let seg = VNGeneratePersonSegmentationRequest()
seg.qualityLevel = .accurate
seg.outputPixelFormat = kCVPixelFormatType_OneComponent8
// 2. eyes
let face = VNDetectFaceLandmarksRequest()
try VNImageRequestHandler(cgImage: img, options: [:]).perform([seg, face])

guard let f = face.results?.first, let lm = f.landmarks, let le = lm.leftPupil ?? lm.leftEye, let re = lm.rightPupil ?? lm.rightEye else {
    print("no face in \(args[1])"); exit(2)
}
func centroid(_ r: VNFaceLandmarkRegion2D) -> CGPoint {
    let pts = r.pointsInImage(imageSize: CGSize(width: W, height: H))
    let s = pts.reduce(CGPoint.zero) { CGPoint(x: $0.x + $1.x, y: $0.y + $1.y) }
    return CGPoint(x: s.x / CGFloat(pts.count), y: s.y / CGFloat(pts.count)) // Vision: origin bottom-left
}
var a = centroid(le), b = centroid(re)
if a.x > b.x { swap(&a, &b) }

// mask -> CGImage at source size
let mb = seg.results!.first!.pixelBuffer
CVPixelBufferLockBaseAddress(mb, .readOnly)
let mw = CVPixelBufferGetWidth(mb), mh = CVPixelBufferGetHeight(mb), mbpr = CVPixelBufferGetBytesPerRow(mb)
let mdata = Data(bytes: CVPixelBufferGetBaseAddress(mb)!, count: mbpr * mh)
CVPixelBufferUnlockBaseAddress(mb, .readOnly)
let maskImg = CGImage(width: mw, height: mh, bitsPerComponent: 8, bitsPerPixel: 8, bytesPerRow: mbpr,
                      space: CGColorSpaceCreateDeviceGray(), bitmapInfo: CGBitmapInfo(rawValue: 0),
                      provider: CGDataProvider(data: mdata as CFData)!, decode: nil, shouldInterpolate: true, intent: .defaultIntent)!

// similarity transform: eyes -> fixed targets (CG coords, origin bottom-left)
let tA = CGPoint(x: S * 0.385, y: S * 0.56), tB = CGPoint(x: S * 0.615, y: S * 0.56)
let dSrc = hypot(b.x - a.x, b.y - a.y), dDst = hypot(tB.x - tA.x, tB.y - tA.y)
let sc = dDst / dSrc
let ang = atan2(tB.y - tA.y, tB.x - tA.x) - atan2(b.y - a.y, b.x - a.x)
let mid = CGPoint(x: (a.x + b.x) / 2, y: (a.y + b.y) / 2), tMid = CGPoint(x: (tA.x + tB.x) / 2, y: (tA.y + tB.y) / 2)
var T = CGAffineTransform(translationX: tMid.x, y: tMid.y).rotated(by: ang).scaledBy(x: sc, y: sc).translatedBy(x: -mid.x, y: -mid.y)

func render(_ im: CGImage, _ gray: Bool) -> [UInt8] {
    var buf = [UInt8](repeating: 0, count: size * size * 4)
    let ctx = CGContext(data: &buf, width: size, height: size, bitsPerComponent: 8, bytesPerRow: size * 4,
                        space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
    ctx.interpolationQuality = .high
    ctx.concatenate(T)
    ctx.draw(im, in: CGRect(x: 0, y: 0, width: W, height: H))
    return buf
}
let px = render(img, false), mk = render(maskImg, true)

// luminance + mask, contrast stretch on person pixels (2nd..98th percentile)
let n = size * size
var lum = [Float](repeating: 0, count: n), m = [Float](repeating: 0, count: n)
for i in 0..<n {
    let r = Float(px[i*4]), g = Float(px[i*4+1]), bl = Float(px[i*4+2])
    lum[i] = (0.2126 * r + 0.7152 * g + 0.0722 * bl) / 255
    m[i] = Float(mk[i*4]) / 255
}
// head ellipse above the chin, free below it: drops background the segmenter lets in
let fb = f.boundingBox, fr = CGRect(x: fb.minX * W, y: fb.minY * H, width: fb.width * W, height: fb.height * H).applying(T)
let fcx = Float(fr.midX), fcy = Float(fr.midY + fr.height * 0.12), rx = Float(fr.width * headW), ry = Float(fr.height * 0.9), chin = Float(fr.midY - fr.height * 0.15)
for i in 0..<n {
    let x = Float(i % size), y = Float(size - 1 - i / size)
    let w = max(0, min(1, (y - chin) / Float(S * 0.1)))   // fade the cutoff in over 10% of the frame
    if w == 0 { continue }
    let d = sqrt(pow((x - fcx) / rx, 2) + pow((y - fcy) / ry, 2))
    let e = max(0, min(1, (1.08 - d) / 0.16))
    m[i] *= 1 - w + w * e
}
let inside = (0..<n).filter { m[$0] > 0.5 }.map { lum[$0] }.sorted()
let lo = inside.isEmpty ? 0 : inside[inside.count * 2 / 100], hi = inside.isEmpty ? 1 : inside[inside.count * 98 / 100]
var out = [UInt8](repeating: 255, count: n * 4)
for i in 0..<n {
    let l = max(0, min(1, (lum[i] - lo) / max(0.001, hi - lo)))
    out[i*4] = UInt8(l * m[i] * 255); out[i*4+1] = UInt8(m[i] * 255); out[i*4+2] = 0
}
let octx = CGContext(data: &out, width: size, height: size, bitsPerComponent: 8, bytesPerRow: size * 4,
                     space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
let dest = CGImageDestinationCreateWithURL(URL(fileURLWithPath: args[2]) as CFURL, UTType.png.identifier as CFString, 1, nil)!
CGImageDestinationAddImage(dest, octx.makeImage()!, nil)
CGImageDestinationFinalize(dest)
print("ok \(args[2]) eyes \(a) \(b) scale \(sc) person-lum \(lo)...\(hi)")
