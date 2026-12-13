"""Check the static Pages build with Python Playwright and Chromium."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from playwright.sync_api import sync_playwright, expect


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check(page, url):
    page.set_default_timeout(4000)
    page.goto(url)
    intro = page.locator(".intro")
    nodes = page.locator(".node")
    listing = page.locator(".sectionList")
    page.wait_for_selector("h1")
    page.evaluate("document.fonts.ready")

    # A partial wheel movement must settle, even when reversed mid-transition.
    page.evaluate("scrollTo(0, document.scrollingElement.scrollHeight)")
    page.wait_for_function("getComputedStyle(document.querySelector('.intro')).opacity < .7")
    page.evaluate("scrollTo(0,0)")
    expect(intro).to_have_css("opacity", "1")
    expect(nodes).to_have_count(0)
    page.locator(".intro a").click()
    expect(nodes.first).to_have_css("opacity", "1")
    expect(nodes).to_have_count(5)

    def switch(mode):
        page.locator(".mapTop").get_by_text(mode, exact=True).click()

    switch("Список")
    page.wait_for_timeout(100)
    switch("Карта")
    expect(nodes.first).to_have_css("opacity", "1")
    expect(listing).to_have_count(0)
    switch("Список")
    expect(listing).to_have_css("opacity", "1")
    expect(nodes).to_have_count(0)
    switch("Карта")
    expect(nodes.first).to_have_css("opacity", "1")
    nodes.nth(2).click()
    page.locator(".contents .line").first.click()
    page.go_back()
    page.locator(".back").click()
    expect(intro).to_have_css("opacity", "0", timeout=400)
    expect(nodes).to_have_count(5)
    page.reload()
    expect(nodes.first).to_have_css("opacity", "1")

    for width, height in [(320, 568), (375, 667), (568, 320), (844, 390),
                          (768, 1024), (1440, 900), (1920, 1080)]:
        page.set_viewport_size(dict(width=width, height=height))
        page.wait_for_timeout(150)
        expect(nodes).to_have_count(5)
        assert page.evaluate("""() => {
          const top = document.querySelector('header').getBoundingClientRect().bottom
          return [...document.querySelectorAll('.node span, .mapTop')].every(el=>{
            const r = el.getBoundingClientRect()
            return r.top >= top && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight
          })
        }"""), (width, height)

    page.emulate_media(reduced_motion="reduce")
    page.evaluate("scrollTo(0,0)")
    expect(intro).to_have_css("opacity", "1", timeout=400)
    page.locator(".intro a").click()
    expect(nodes.first).to_have_css("opacity", "1", timeout=400)
    switch("Список")
    expect(listing).to_have_css("opacity", "1", timeout=300)


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1]
    handler = partial(Handler, directory=str(root / "dist"))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=which("chromium"))
        errors = []
        page = browser.new_page()
        page.on("pageerror", lambda error: errors.append(str(error)))
        check(page, f"http://127.0.0.1:{server.server_port}/")
        assert not errors, errors
        browser.close()
        server.shutdown()
        print("Motion checks passed")
