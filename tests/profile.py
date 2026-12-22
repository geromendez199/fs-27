from playwright.sync_api import sync_playwright

cases = [
    ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0 Safari/537.36", "desktop-pc"),
    ("Mozilla/5.0 (Macintosh; Intel Mac OS X 13_5) AppleWebKit/605.1.15 Version/17 Safari/605.1.15", "desktop-mac"),
    ("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17 Mobile/15E148 Safari/604.1", "mobile-ios"),
]
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path="/usr/bin/chromium", args=["--enable-unsafe-swiftshader"])
    for agent, expected in cases:
        page = browser.new_page(user_agent=agent, viewport={"width": 390 if "iPhone" in agent else 1440, "height": 844 if "iPhone" in agent else 900}, has_touch="iPhone" in agent)
        page.goto("http://localhost:3000/hud.css")
        profile = page.evaluate("""async()=>{const p=await import('/deviceProfile.js');return {platform:p.deviceProfile.platform,browser:p.deviceProfile.browser,touch:p.deviceProfile.touch}}""")
        assert profile["platform"] == expected, (agent, profile)
        page.close()
    browser.close()
print("OK: PC, macOS and iOS profile detection")
