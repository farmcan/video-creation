"""Run with python3 scripts/video_compare/test_compare.py. No real footage needed."""
import json
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

import build


class CompareTest(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.folder = Path(directory.name)

    def sample(self, name, size, frames=8, fps="24", audio=False):
        path = self.folder / name
        inputs = ["-f", "lavfi", "-i", f"testsrc2=s={size}:r={fps}"]
        if audio:
            inputs += ["-f", "lavfi", "-i", "sine=duration=1", "-c:a", "aac"]
        build.ffmpeg(*inputs, "-frames:v", frames, "-c:v", "libx264", "-threads", 2, path)
        return path

    def compile(self, left, right, *args, fails=False):
        out = self.folder / "compare"
        run = subprocess.run([sys.executable, "-B", build.__file__, "--before", left,
                              "--after", right, "--out", out, *args], capture_output=True, text=True)
        if fails:
            self.assertNotEqual(run.returncode, 0)
            self.assertFalse(out.exists())
            return run.stderr
        self.assertEqual(run.returncode, 0, run.stderr)
        page = (out/"index.html").read_text()
        script = page.split("<script>")[1].split("</script>")[0]
        if shutil.which("node"):
            subprocess.run(["node", "--check"], input=script, text=True, check=True)
        config = json.loads(script.split("const cfg=")[1].split(";\n")[0])
        self.assertTrue((out/"start.jpg").is_file())
        for n, _ in config["presets"]:
            for prefix in "ab":
                self.assertGreater((out/f"{prefix}{n}.png").stat().st_size, 0)
        return config, build.inspect(out/"pair.mp4")

    def test_portrait(self):
        a = self.sample("a.mp4", "720x1280", fps="24000/1001", audio=True)
        b = self.sample("b.mp4", "1080x1920", fps="24000/1001", audio=True)
        cfg, video = self.compile(a,b,"--start","0.1","--roi","0.25,0.5","--preset","2:清晰",
                                  "--preset","6:运动:0.6,0.4","--note","</script>")
        self.assertEqual(cfg["start"], 2)
        self.assertEqual(cfg["note"], "</script>")
        self.assertEqual(cfg["audio"], 0)
        self.assertEqual(video[:4], (1080, 1320, build.Fraction(24000, 1001), 8))
        self.assertEqual(video[4]["codec_name"], "aac")

    def test_landscape(self):
        a = self.sample("left.mp4", "320x180", fps="30")
        b = self.sample("right.mp4", "640x360", fps="30")
        cfg, video = self.compile(a, b, "--roi", "0.5,0.5,0.4,0.4")
        self.assertIsNone(cfg["audio"])
        self.assertEqual(video[:4], (640, 360, 30, 8))
        self.assertIsNone(video[4])

    def test_double_resolution(self):
        a = self.sample("left.mp4", "1280x720", frames=4)
        b = self.sample("right.mp4", "2560x1440", frames=4, audio=True)
        cfg, video = self.compile(a, b, "--start", "0.13")
        self.assertEqual(cfg["presets"], [[3, "起播位置"]])
        self.assertEqual(cfg["audio"], 1)
        self.assertEqual(video[4]["codec_name"], "aac")

    def test_misaligned(self):
        a = self.sample("a.mp4","320x180")
        b = self.sample("b.mp4","320x180",frames=9)
        self.assertIn("帧数不同", self.compile(a,b,fails=True))
        self.assertIn("越界", self.compile(a,a,"--preset","8:过尾",fails=True))
        self.assertIn("没有音轨", self.compile(a,a,"--audio","after",fails=True))


if __name__ == "__main__":
    unittest.main()
