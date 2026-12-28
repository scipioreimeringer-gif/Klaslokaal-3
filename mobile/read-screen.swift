// Reads the words in a picture of the simulator, so that the trial build can check what the app shows.
// swift read-screen.swift start.png Google  → fails when "Google" is not on the screen
import AppKit
import Vision

let args = CommandLine.arguments
guard args.count > 1, let image = NSImage(contentsOfFile: args[1])?.cgImage(forProposedRect: nil, context: nil, hints: nil) else {
    print("::error::no picture"); exit(1)
}
let request = VNRecognizeTextRequest()
request.recognitionLevel = .accurate
try VNImageRequestHandler(cgImage: image).perform([request])
let text = (request.results ?? []).compactMap { $0.topCandidates(1).first?.string }.joined(separator: " | ")
print("::notice title=\(args[1])::\(text.prefix(600))")
if args.count > 2, !text.localizedCaseInsensitiveContains(args[2]) { print("::error::\(args[2]) is not on the screen"); exit(1) }
