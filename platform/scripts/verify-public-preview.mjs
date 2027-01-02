import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import { mkdir } from "node:fs/promises";
const screenshotDir=process.env.PLATFORM_SCREENSHOT_DIR;

const url = process.env.PLATFORM_PREVIEW_URL;
const toolDir = process.env.BROWSER_TOOL_DIR;
assert(url && /^https:\/\/development-platform-tgg-hub-platform\.[a-z0-9-]+\.workers\.dev\/?$/.test(url),
  "Expected the isolated development Worker URL; refusing any other target");
assert(toolDir, "Missing browser tool directory");
const { chromium } = createRequire(path.join(toolDir, "package.json"))("playwright");


// Verify the server-delivered CSS itself and the actual layout it produces.
async function assertPublicStyles(page, label) {
  const inline = page.locator("style#tgg-hub-global-css");
  assert.equal(await inline.count(), 1, label + ": missing server-rendered global stylesheet");
  const contents = await inline.textContent();
  assert(contents && contents.length > 10000 && contents.includes(".public-shell"),
    label + ": incomplete compiled global stylesheet");
  const shell = page.locator(".public-shell");
  const styled = await shell.evaluate(el => ({
    cobalt: getComputedStyle(el).getPropertyValue("--cobalt").trim(),
    font: getComputedStyle(el).fontFamily,
    padding: parseFloat(getComputedStyle(el).paddingLeft),
    bodyMargin: parseFloat(getComputedStyle(document.body).marginLeft),
    header: getComputedStyle(el.querySelector(".public-header")).display,
  }));
  assert(styled.cobalt, label + ": public styles not applied");
  assert.match(styled.font, /Inter/i, label + ": default font instead of public typography");
  assert(styled.padding >= 13, label + ": missing page gutters");
  assert.equal(styled.bodyMargin, 0, label + ": browser default body margin");
  assert.equal(styled.header, "flex", label + ": header stylesheet absent");
  const logos = page.locator(".public-brand img");
  assert.equal(await logos.count(), 2, label + ": expected theme-specific brand images");
  assert.equal(await logos.filter({visible:true}).count(), 1, label + ": both or neither brand images visible");
  const visibleLogo = logos.filter({visible:true});
  await visibleLogo.evaluate(async el => { await el.decode(); });
  assert(await visibleLogo.evaluate(el => el.naturalWidth > 0), label + ": visible brand image failed to load");
  const logoWidth=await visibleLogo.evaluate(el=>el.getBoundingClientRect().width);
  assert(logoWidth>=170, label + ": brand is disproportionately small");
  const desktop=page.locator(".public-nav-desktop");
  if(await desktop.isVisible()) {
    const rows=await desktop.locator("a").evaluateAll(links=>new Set(links.map(link=>Math.round(link.getBoundingClientRect().top+link.getBoundingClientRect().height/2))).size);
    assert(rows<=2,label+": desktop navigation wraps excessively");
  }
}

// Reproduce a missing external stylesheet and absent hydration on a clean mobile document.
// No CSS or JS resource may be responsible for the initial public layout.
async function verifyStandaloneMobileDocument(browser) {
  const context = await browser.newContext({
    viewport: {width:390,height:844}, deviceScaleFactor:2, isMobile:true,
    hasTouch:true, javaScriptEnabled:false,
    userAgent:"Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  });
  try {
    const page = await context.newPage();
    await page.route("**/*", route =>
      ["stylesheet","script"].includes(route.request().resourceType()) ? route.abort() : route.continue());
    const response = await page.goto(new URL("/",url).href,{waitUntil:"load"});
    assert(response?.ok(),"Standalone mobile HTML unavailable");
    assert((await response.text()).includes('id="tgg-hub-global-css"'),"Styles absent from initial HTML");
    await assertPublicStyles(page,"Standalone mobile");
    const dimensions = await page.evaluate(()=>({
      viewport:document.documentElement.clientWidth,
      width:document.documentElement.scrollWidth,
      hero:parseFloat(getComputedStyle(document.querySelector(".public-hero h1")).fontSize),
    }));
    assert.equal(dimensions.viewport,390);
    assert(dimensions.width<=391,"Unstyled oversized content");
    assert(dimensions.hero>=28&&dimensions.hero<=32,"Incorrect mobile hero typography");
    assert(await page.locator(".public-nav-mobile").isVisible());
    assert(!(await page.locator(".public-nav-desktop").isVisible()));
    console.log("PASS standalone Android-sized document with external CSS and JavaScript blocked");
  } finally { await context.close(); }
}

const browser = await chromium.launch({ headless: true });
const detailRoutes = [];
const routes = ["/", "/portfolio", "/services", "/partnerships", "/resources", "/about", "/contact", "/developers"];
try {
  await verifyStandaloneMobileDocument(browser);
  const apiPage=await browser.newPage();
  try{
    const spec=await apiPage.request.get(new URL("/api/v1/openapi.json",url).href);
    assert(spec.ok(),"OpenAPI document unavailable");
    assert.equal((await spec.json()).openapi,"3.1.0");
    const invalid=await apiPage.request.get(new URL("/api/v1/portfolio?limit=51",url).href);
    assert.equal(invalid.status(),400);
    assert.equal(invalid.headers()["content-type"],"application/problem+json");
    const privateResponse=await apiPage.request.get(new URL("/api/admin/relationships",url).href);
    assert([401,403].includes(privateResponse.status()),"Unauthenticated relationship workspace must be denied");
    const privateMedia=await apiPage.request.get(new URL("/api/admin/media",url).href);
    assert([401,403].includes(privateMedia.status()),"Unauthenticated media inventory must be denied");
    for(const path of ["/api/admin/audit","/api/admin/site-content?kind=service","/api/admin/site-content?kind=service&id=00000000-0000-4000-8000-000000000000"]){
      const denied=await apiPage.request.get(new URL(path,url).href);
      assert([401,403].includes(denied.status()),"Unauthenticated administration must be denied: "+path);
    }
    const publicResult=await apiPage.request.get(new URL("/api/v1/portfolio?limit=1",url).href);
    {
      assert.notEqual(publicResult.status(),503,"Public API readiness required after migration 0009");
      assert(publicResult.ok(),"Public portfolio API unexpected status");
      const body=await publicResult.json();assert.equal(body.data.length,1);assert(body.pagination.nextCursor);
      assert.equal(publicResult.headers()["access-control-allow-origin"],"*");
      const etag=publicResult.headers().etag;assert(etag);
      const cached=await apiPage.request.get(new URL("/api/v1/portfolio?limit=1",url).href,{headers:{"If-None-Match":etag}});assert.equal(cached.status(),304);
      const next=await apiPage.request.get(new URL("/api/v1/portfolio?limit=1&cursor="+encodeURIComponent(body.pagination.nextCursor),url).href);
      assert(next.ok());assert.notEqual((await next.json()).data[0].id,body.data[0].id);
      const excluded=await apiPage.request.get(new URL("/api/v1/portfolio/beyond-the-page",url).href);assert.equal(excluded.status(),404);
      const organisation=await apiPage.request.get(new URL("/api/v1/organisation",url).href);
      assert(organisation.ok());assert((await organisation.json()).data);
      for(const resource of ["services","partnerships","resources","classifications","relationships"]){
        const response=await apiPage.request.get(new URL("/api/v1/"+resource+"?limit=50",url).href);
        assert(response.ok(), resource+" public API unavailable");
        const collection=await response.json();
        assert(Array.isArray(collection.data));assert(collection.data.length<=50);
        if(["services","partnerships","resources"].includes(resource))for(const entry of collection.data){
          const detail=await apiPage.request.get(new URL("/api/v1/"+resource+"/"+encodeURIComponent(entry.slug),url).href);
          assert(detail.ok());assert.equal((await detail.json()).data.slug,entry.slug);
          detailRoutes.push({route:"/"+resource+"/"+entry.slug,title:entry.title,resource});
        }
      }
      console.log("PASS live public API collections, pagination, CORS, ETag, validation, access boundary and withdrawal");
    }
  }finally{await apiPage.close();}
  for (const width of [320, 390, 768, 920, 1024, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: width<=600?2:1, isMobile:width<=600,hasTouch:width<=600 });
    try {
      for (const route of routes) {
        const response = await page.goto(new URL(route, url).href, { waitUntil: "domcontentloaded" });
        assert(response?.ok(), `${width}px ${route}: HTTP error`);
        await page.locator("main h1").waitFor({state:"visible"});
        await page.evaluate(() => document.fonts.ready);
        await assertPublicStyles(page, `${width}px ${route}`);
        const dimensions = await page.evaluate(() => ({
          viewport: document.documentElement.clientWidth,
          content: document.documentElement.scrollWidth,
        }));
        assert.equal(dimensions.viewport,width,`${width}px ${route}: device-width viewport mismatch`);
        assert(dimensions.content <= dimensions.viewport + 1, `${width}px ${route}: page overflows ${JSON.stringify(dimensions)}`);
        if(screenshotDir && [390,768,1440].includes(width)) {
          await mkdir(screenshotDir,{recursive:true});
          for(const img of await page.locator("main img").all()) {await img.scrollIntoViewIfNeeded();await img.evaluate(el=>el.decode());}
          await page.evaluate(()=>window.scrollTo(0,0));
          await page.screenshot({path:path.join(screenshotDir,`${width}-${route.slice(1)||"home"}.png`),fullPage:true,animations:"disabled"});
        }
        if(route === "/" || route === "/portfolio") {
          const gaps=await page.locator(".public-work-card:not(:has(.public-product-visual)),.public-portfolio-entry:not(:has(.public-product-visual))").evaluateAll(cards=>cards.map(card=>card.getBoundingClientRect().height-card.firstElementChild.getBoundingClientRect().height));
          assert(gaps.every(gap=>gap<=4),`${width}px ${route}: text-only portfolio card stretched unnecessarily`);
        }

        if (route === "/") {
          const mobile = page.locator(".public-nav-mobile");
          const desktop = page.locator(".public-nav-desktop");
          assert.equal(await mobile.isVisible(), width < 920, `${width}px: mobile menu visibility`);
          assert.equal(await desktop.isVisible(), width >= 920, `${width}px: desktop nav visibility`);
          const cards = page.locator(".public-work-card[data-work-slug]");
          const slugs = await cards.evaluateAll(items=>items.map(item=>item.getAttribute("data-work-slug")));
          assert(slugs.length>0 && new Set(slugs).size===slugs.length,"Homepage work must be unique and published");
          assert.equal(await page.locator(".public-showcase-item").count(),0,"Duplicate showcase remains");
          if(width<=600){const heading=await page.locator(".public-hero h1").evaluate(el=>parseFloat(getComputedStyle(el).fontSize));assert(heading>=28&&heading<=32,"Mobile hero typography is oversized");}
          for (const img of await page.locator(".public-work-card img").all()) {
            await img.scrollIntoViewIfNeeded();
            await img.evaluate(async element => { await element.decode(); });
            assert(await img.evaluate(element => element.naturalWidth > 0), "Product image failed to load");
          }
          if (width < 920) {
            await page.locator(".public-brand").scrollIntoViewIfNeeded();
            const toggle = mobile.locator("summary");
            const links = mobile.locator("nav");
            assert.equal(await links.isVisible(), false);
            const initialY = await page.locator(".public-hero").evaluate(element => element.getBoundingClientRect().top + window.scrollY);
            await toggle.click();
            assert(await links.isVisible(), "Mobile links did not open");
            const hrefs = await links.locator("a").evaluateAll(items => items.map(item=>item.getAttribute("href")));
            const desktopHrefs = await desktop.locator("a").evaluateAll(items => items.map(item=>item.getAttribute("href")));
            assert.deepEqual(hrefs, desktopHrefs, "Mobile and desktop navigation differ");
            assert(hrefs.length > 0);
            const openedY = await page.locator(".public-hero").evaluate(element => element.getBoundingClientRect().top + window.scrollY);
            assert(openedY > initialY, "Menu overlays content rather than expanding in-flow");
            assert(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), "Expanded navigation overflows");
            await toggle.press("Escape");
            assert.equal(await links.isVisible(), false, "Escape did not close the menu");
            // The toggle is a native detail disclosure, and remains keyboard focusable.
            assert(await toggle.evaluate(el => el === document.activeElement), "Toggle did not regain focus");
          }
        }
        if (["/services","/partnerships"].includes(route)) assert.equal(await page.locator(".public-contact-form").count(),0,"Listing page must not duplicate detail form");
        const footerHrefs=await page.locator("footer a[href]").evaluateAll(items=>items.map(x=>x.getAttribute("href")));
        assert.equal(footerHrefs.filter(x=>x==="/contact").length,1,"Duplicate contact links");
        assert.equal(footerHrefs.filter(x=>x==="/about").length,1,"Duplicate about links");
        if (route === "/contact") {
          const form = page.locator(".public-contact-form");
          assert.equal(await form.getAttribute("action"), "/api/enquiries");
          assert.equal(await form.evaluate(el => el.checkValidity()), false);
          await form.getByLabel("Your name").fill("Browser QA");
          await form.getByLabel("Email address").fill("qa@example.com");
          await form.locator("textarea[name=message]").fill("Automated layout verification. Not sent.");
          await form.getByRole("checkbox").check();
          assert.equal(await form.evaluate(el=>el.checkValidity()), true);
          if (width === 390) {
            // Intercept the submission locally. Never persist fixture data on the live preview.
            let payload;
            await page.route("**/api/enquiries", async request => {
              payload = request.request().postDataJSON();
              await request.fulfill({status:201,contentType:"application/json",body:JSON.stringify({reference:"TGG-00112233445566778899AABB"})});
            });
            await form.getByRole("button",{name:"Submit enquiry"}).click();
            await form.getByText("Your enquiry has been received.").waitFor({state:"visible"});
            assert.equal(payload.type,"general");
            assert.equal(payload.privacy,true);
            assert.match(payload.submissionId,/^[0-9a-f-]{36}$/i);
            await page.unroute("**/api/enquiries");
            const privateResponse=await page.request.get(new URL("/api/admin/enquiries",url).href);
            assert([401,403].includes(privateResponse.status()),"Unauthenticated enquiry list must be denied");
          }
        }
        if (route === "/portfolio" && width === 390) {
          await page.getByRole("searchbox", {name:"Search"}).fill("Ag");
          await page.getByRole("list",{name:"Portfolio suggestions"}).getByRole("link",{name:/Agoré/}).waitFor({state:"visible"});
          await page.getByRole("searchbox", {name:"Search"}).fill("Agoré");
          await page.locator(".public-filter-toggle").click();
          await page.getByRole("group",{name:"Type",exact:true}).getByRole("checkbox",{name:"Product",exact:true}).check();
          await page.getByRole("button",{name:"Apply filters"}).click();
          await page.waitForURL(u=>u.searchParams.get("q")==="Agoré"&&u.searchParams.get("type")==="product");
          assert(await page.getByRole("group",{name:"Type",exact:true}).getByRole("checkbox",{name:"Product",exact:true}).isChecked());
        }
        if(route==="/developers"&&width===390){
          await page.getByRole("button",{name:"Send GET request"}).click();
          await page.getByText(/^HTTP 200 · GET \/api\/v1\/portfolio/).waitFor({state:"visible"});
          const payload=JSON.parse(await page.getByLabel("API response").textContent());
          assert(Array.isArray(payload.data));
        }
        console.log(`PASS ${width}px ${route}`);
      }
      for(const detail of detailRoutes){
        const response=await page.goto(new URL(detail.route,url).href,{waitUntil:"domcontentloaded"});
        assert(response?.ok(),detail.route+" unavailable");
        assert.equal(await page.locator("main h1").textContent(),detail.title);
        await assertPublicStyles(page, `${width}px ${detail.route}`);
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
        if(width===390&&detail.resource!=="resources"){
          const form=page.locator(".public-contact-form");
          assert(await form.getByText("Regarding: "+detail.title,{exact:true}).isVisible());
          assert.equal(await form.locator("select[name=topic]").count(),0,"Context form must not ask for the selected topic again");
          await form.locator("input[name=context-0]").fill("Context fixture (intercepted)");
          await form.getByLabel("Your name").fill("Browser QA");
          await form.getByLabel("Email address").fill("qa@example.com");
          await form.locator("textarea[name=message]").fill("Automated context verification. Not sent.");
          await form.getByRole("checkbox").check();
          let payload;
          await page.route("**/api/enquiries",async request=>{
            payload=request.request().postDataJSON();
            await request.fulfill({status:201,contentType:"application/json",body:JSON.stringify({reference:"TGG-00112233445566778899AABB"})});
          });
          await form.getByRole("button",{name:/Submit (service enquiry|collaboration proposal)/}).click();
          await form.getByText("Your enquiry has been received.").waitFor({state:"visible"});
          assert.equal(payload.type,detail.resource==="services"?"service":"partnership");
          assert(payload.message.startsWith("Regarding: "+detail.title+"\n\n"));
          assert(payload.message.includes("Context fixture (intercepted)"));
          assert.notEqual(payload.topic,"other");
          await page.unroute("**/api/enquiries");
        }
        console.log(`PASS ${width}px ${detail.route}`);
      }
      if(width===390){
        // Explicit appearance choice persists between public documents.
        await page.goto(new URL("/",url).href,{waitUntil:"domcontentloaded"});
        const theme=page.getByRole("combobox",{name:"Appearance"});
        await theme.selectOption("dark");
        await page.waitForFunction(()=>document.documentElement.dataset.appearance==="dark");
        await page.goto(new URL("/portfolio",url).href,{waitUntil:"domcontentloaded"});
        await page.waitForFunction(()=>document.documentElement.dataset.appearance==="dark");
        assert.equal(await page.locator(".public-shell").evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(12, 20, 32)");
        assert(await page.locator(".public-brand .brand-on-dark").isVisible());
        assert(!(await page.locator(".public-brand .brand-on-light").isVisible()));
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
        await page.emulateMedia({colorScheme:"light"});
        await page.getByRole("combobox",{name:"Appearance"}).selectOption("system");
        await page.waitForFunction(()=>document.documentElement.dataset.appearance==="light");
        await page.emulateMedia({colorScheme:"dark"});
        await page.waitForFunction(()=>document.documentElement.dataset.appearance==="dark");
        await page.getByRole("combobox",{name:"Appearance"}).selectOption("light");
        await page.waitForFunction(()=>document.documentElement.dataset.appearance==="light");
        console.log("PASS appearance choice, persistence, system preference, dark branding and layout");
      }
    } finally { await page.close(); }
  }
} finally { await browser.close(); }
