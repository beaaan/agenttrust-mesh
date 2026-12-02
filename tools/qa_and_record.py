"""
Playwright E2E visual QA + <2-min HD demo video recorder for AgentTrust Mesh.
Serves the exact static Open Agentic Website with Cognizant's official CORS server.
"""
import base64
import shutil
import socket
import subprocess
import time
import urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
DEMO_DIR = ROOT / "demo"
TMP_DIR = DEMO_DIR / "tmp"
DEMO_DIR.mkdir(parents=True, exist_ok=True)
if TMP_DIR.exists():
    shutil.rmtree(TMP_DIR)
TMP_DIR.mkdir(parents=True, exist_ok=True)


def pick_free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return int(s.getsockname()[1])


PORT = pick_free_port()
BASE_URL = f"http://127.0.0.1:{PORT}"


OPENER = urllib.request.build_opener(urllib.request.ProxyHandler({}))


def wait_ready(url: str, srv: subprocess.Popen, timeout: float = 15.0) -> None:
    end = time.time() + timeout
    while time.time() < end:
        if srv.poll() is not None:
            out, err = srv.communicate()
            raise RuntimeError(f"Server exited early ({srv.returncode}): {out.decode()} {err.decode()}")
        try:
            with OPENER.open(url, timeout=1.0) as r:
                if r.status == 200:
                    return
        except Exception:
            time.sleep(0.2)
    raise RuntimeError(f"Server did not start at {url}")


def main() -> None:
    srv = subprocess.Popen(
        ["node", "tools/serve_local.mjs", "--port", str(PORT)],
        cwd=str(ROOT),
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    try:
        wait_ready(f"{BASE_URL}/agent-manifest.json", srv)

        console_errors: list[str] = []
        page_errors: list[str] = []
        http_errors: list[str] = []
        frames: list[tuple[float, Path]] = []

        def attach(pg):
            def on_console(m):
                if m.type == "error":
                    loc_url = (m.location or {}).get("url", "")
                    if "local.adguard.org" in loc_url:
                        return
                    if "ERR_CONNECTION_REFUSED" in m.text and (not loc_url or "127.0.0.1" not in loc_url):
                        return
                    console_errors.append(f"{m.text} ({loc_url})")
            pg.on("console", on_console)
            pg.on("pageerror", lambda e: page_errors.append(str(e)))
            pg.on("response", lambda r: http_errors.append(f"{r.status} {r.url}") if r.status >= 400 and BASE_URL in r.url else None)

        with sync_playwright() as p:
            try:
                browser = p.chromium.launch(headless=True, channel="msedge")
            except Exception:
                browser = p.chromium.launch(headless=True)

            # 1. Mobile Responsive QA (390x844)
            ctx_m = browser.new_context(viewport={"width": 390, "height": 844})
            # Verify all Open Agentic Web public endpoints via browser fetch (incl. CORS header)
            for ep in ("/agent-manifest.json", "/agenttrust_mesh.network.json", "/.well-known/nsdeploy.json", "/agent-mcp.json", "/sdk/agent-trust.js"):
                r_api = ctx_m.request.get(f"{BASE_URL}{ep}")
                assert r_api.status == 200, f"Endpoint failed: {ep} ({r_api.status})"
                assert r_api.headers.get("access-control-allow-origin") == "*", f"Missing CORS on {ep}"

            mp = ctx_m.new_page()
            attach(mp)
            mp.goto(f"{BASE_URL}/", wait_until="load")
            mp.wait_for_function("() => document.querySelector('#self-audit-pill')?.textContent?.includes('100/100')", timeout=10000)
            mp.wait_for_timeout(400)
            overflow_w = mp.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
            assert overflow_w <= 2, f"Mobile horizontal overflow: {overflow_w}px"
            mp.screenshot(path=str(DEMO_DIR / "mobile-view.png"))
            ctx_m.close()

            # 2. Desktop Recorded Walkthrough (1280x720 -> <60s HD MP4)
            ctx = browser.new_context(viewport={"width": 1280, "height": 720})
            page = ctx.new_page()
            attach(page)
            cdp = ctx.new_cdp_session(page)
            t0 = time.monotonic()

            def on_frame(params):
                idx = len(frames)
                fp = TMP_DIR / f"f_{idx:05d}.png"
                fp.write_bytes(base64.b64decode(params["data"]))
                frames.append((time.monotonic() - t0, fp))
                try:
                    cdp.send("Page.screencastFrameAck", {"sessionId": params["sessionId"]})
                except Exception:
                    pass

            cdp.on("Page.screencastFrame", on_frame)
            cdp.send("Page.startScreencast", {"format": "png", "maxWidth": 1280, "maxHeight": 720, "everyNthFrame": 1})

            page.goto(f"{BASE_URL}/", wait_until="load")
            page.wait_for_function("() => document.querySelector('#self-audit-pill')?.textContent?.includes('100/100')", timeout=10000)
            page.wait_for_timeout(900)
            self_pill = page.get_by_test_id("self-audit-pill").inner_text()
            assert "100/100" in self_pill, f"Expected 100/100 self-audit, got: {self_pill}"
            page.screenshot(path=str(DEMO_DIR / "desktop-mesh.png"))

            # Click sample chip: Audit & rank all peers
            page.get_by_test_id("chip-audit").click()
            page.wait_for_timeout(1400)

            # Click sample chip: Sign Tidewhistle Guesthouse AgentFacts
            page.get_by_test_id("chip-sign").click()
            page.wait_for_timeout(1400)
            assert "ECDSA VERIFIED" in page.get_by_test_id("status-tidewhistle_guesthouse").inner_text()

            # Click sample chip: Simulate manifest tamper attack on Little Oven Pizza
            page.get_by_test_id("chip-tamper").click()
            page.wait_for_timeout(1600)
            assert "TAMPER DETECTED" in page.get_by_test_id("status-little_oven_pizza").inner_text()
            page.screenshot(path=str(DEMO_DIR / "tamper-alert.png"))

            # Click sample chip: Negotiate safe read-only peers
            page.get_by_test_id("chip-compare").click()
            page.wait_for_timeout(1400)

            # Switch to Official Cognizant BYOK Runtime tab (shows Otari/OpenRouter config!)
            page.get_by_test_id("tab-byok").click()
            page.wait_for_timeout(1500)
            page.screenshot(path=str(DEMO_DIR / "byok-runtime.png"))

            # Switch to Community SDK tab
            page.get_by_test_id("tab-sdk").click()
            page.wait_for_timeout(1400)

            cdp.send("Page.stopScreencast")
            ctx.close()
            browser.close()

        assert not console_errors, f"Console errors: {console_errors}"
        assert not page_errors, f"Page errors: {page_errors}"
        assert not http_errors, f"HTTP >=400 errors: {http_errors}"

        concat = TMP_DIR / "frames.txt"
        lines = []
        for i, (ts, fp) in enumerate(frames):
            nxt = frames[i + 1][0] if i + 1 < len(frames) else ts + 0.5
            dur = max(0.033, min(1.5, nxt - ts))
            pstr = str(fp).replace("\\", "/")
            lines.append(f"file '{pstr}'")
            lines.append(f"duration {dur:.4f}")
        lines.append(f"file '{str(frames[-1][1]).replace(chr(92), '/')}'")
        concat.write_text("\n".join(lines), encoding="utf-8")

        mp4 = DEMO_DIR / "agenttrust-demo.mp4"
        subprocess.check_call(
            [
                "ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(concat),
                "-vf", "fps=25,scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2",
                "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
                str(mp4),
            ],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        shutil.rmtree(TMP_DIR, ignore_errors=True)

        dur = float(
            subprocess.check_output(
                ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", str(mp4)]
            ).decode("utf-8").strip()
        )
        assert dur < 115.0, f"Demo video exceeds 2-min Devpost cap: {dur:.1f}s"
        mb = mp4.stat().st_size / (1024 * 1024)
        print(f"[QA PASS] {len(frames)} frames -> {mp4} ({dur:.1f}s, {mb:.2f} MB) | 0 errors, 100/100 self-audit, ECDSA verify + tamper catch verified")
    finally:
        srv.terminate()
        try:
            srv.wait(timeout=3)
        except Exception:
            srv.kill()


if __name__ == "__main__":
    main()
