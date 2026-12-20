// Run against a local preview build. All recordings use Chromium's synthetic microphone.
const port = Number(process.env.PORT ?? 3411);
const origin = new URL(`http://localhost:${port}`).origin;
const script = "We are rehearsing a short reading.";
const title = "Local rehearsal";
const button = (page, name) => page.getByRole("button", { name, exact: true });

async function guest(page, expect) {
  await page.goto("/demo");
  await button(page, "Show library").click();
  await expect(page.getByLabel("Start from a template")).toBeFocused();
  await button(page, "Next").click();
  await button(page, "Show timing").click();
  await expect(page.getByLabel("Target in seconds")).toBeFocused();
  await button(page, "Next").click();
  await button(page, "Find mic").click();
  await expect(page.getByLabel("Microphone input")).toBeFocused();
  await button(page, "Skip tour").click();
  await button(page, "Dark studio").click();
  await page.getByLabel("Script title").fill(title);
  const input = page.getByLabel("Text to read aloud");
  await input.fill(script);
  await expect(page.getByText("Draft saved locally")).toBeVisible();
  await page.reload();
  await expect(input).toHaveValue(script);
  await expect(button(page, "Dark studio")).toHaveAttribute("aria-pressed", "true");
  await expect(button(page, "Studio tour")).toBeVisible();

  await button(page, "Check mic").click();
  await expect(page.getByRole("meter")).toBeVisible();
  await button(page, "End check").click();
  await button(page, "Record a take").click();
  await page.getByText(/Recording 0:0[1-9]/).waitFor();
  await button(page, "Stop recording").click();
  await button(page, "Trim").click();
  await expect(page.locator("fieldset svg path[stroke]")).toBeVisible();
  await page.getByLabel("Start (s)").fill("0.2");
  await page.getByLabel("Fade in").check();
  await button(page, "Loop selection").click();
  await button(page, "Stop loop").click();
  await button(page, "Apply trim").click();
  await button(page, "Favorite Take 1").click();
  await button(page, "Keep on device").click();
  await expect(page.getByText("Kept on device", { exact: true })).toBeVisible();
  await page.reload();
  await expect(button(page, "Favorite Take 1")).toHaveAttribute("aria-pressed", "true");
  await button(page, "Trim").click();
  await expect(page.getByLabel("Start (s)")).toHaveValue("0.2");
  await expect(page.getByLabel("Fade in")).toBeChecked();
  await button(page, "Restore original").click();
  await expect(button(page, "Trim")).toBeEnabled();

  await page.goto("/samples");
  await button(page, "Pin Meera").click();
  await button(page, "Pin Abigail").click();
  await page.reload();
  await expect(button(page, "Play pinned Meera")).toBeVisible();
  await expect(button(page, "Play pinned Abigail")).toBeVisible();
  console.log("Passed studio tour, saved draft, mic check, loop, reversible edits and sample pins.");
}

async function workspace(page, expect) {
  const secretKey = process.env.CLERK_SECRET_KEY;
  const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  if (!secretKey?.startsWith("sk_test_") || !publishableKey?.startsWith("pk_test_") || new URL(page.url()).origin !== origin) {
    throw new Error("Authenticated checks require Clerk test keys and localhost.");
  }
  const { clerk, clerkSetup, setupClerkTestingToken } = await import("@clerk/testing/playwright");
  const { createClerkClient } = await import("@clerk/backend");
  await clerkSetup({ publishableKey });
  const client = createClerkClient({ secretKey });
  const emailAddress = `rehearsal-${Date.now()}+clerk_test@example.com`;
  const user = await client.users.createUser({
    emailAddress: [emailAddress], skipPasswordRequirement: true, skipLegalChecks: true,
  });
  let org;
  try {
    org = await client.organizations.createOrganization({ name: "Rehearsal test", createdBy: user.id });
    await setupClerkTestingToken({ page });
    await page.goto("/sign-in", { waitUntil: "domcontentloaded" });
    await clerk.signIn({ page, emailAddress });
    await page.evaluate(id => window.Clerk.setActive({ organization: id }), org.id);
    await page.goto("/");
    await expect(button(page, "Record a take")).toBeEnabled();
    await expect(button(page, "Favorite Take 1")).toHaveCount(0);
    const input = page.getByLabel("Text to read aloud");
    await expect(input).not.toHaveValue(script);
    await button(page, "Script library").click();
    page.once("dialog", dialog => dialog.accept());
    await button(page, "Copy guest draft to library").click();
    await expect(input).toHaveValue(script);
    await page.reload();
    await expect(input).toHaveValue(script);
    await button(page, "Script library").click();
    await expect(button(page, title)).toHaveCount(1);
    await expect(button(page, "Copy guest draft to library")).toHaveCount(0);
    await input.fill("Account draft");
    await page.goto("/demo");
    await expect(input).toHaveValue(script);
    await expect(button(page, "Favorite Take 1")).toBeVisible();
    console.log("Passed explicit workspace copy and guest script and take isolation.");
  } finally {
    try {
      if (org) await client.organizations.deleteOrganization(org.id);
    } finally {
      await client.users.deleteUser(user.id);
    }
  }
}

async function run() {
  const { chromium, expect } = await import("@playwright/test");
  const browser = await chromium.launch({
    ...(process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : { channel: "chrome" }),
    args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
  });
  try {
    const page = await browser.newPage({ baseURL: origin, viewport: { width: 375, height: 812 } });
    page.setDefaultTimeout(15000);
    await guest(page, expect);
    if (process.env.BROWSER_AUTH === "1") {
      await page.setViewportSize({ width: 1440, height: 900 });
      await workspace(page, expect);
    }
  } finally {
    await browser.close();
  }
}

run().catch(error => {
  console.error(error.errors?.map(e => e.code) ?? error.message.split("\n")[0].slice(0, 160));
  process.exitCode = 1;
});
