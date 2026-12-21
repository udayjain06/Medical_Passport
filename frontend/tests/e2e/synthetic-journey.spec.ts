import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import path from "node:path";

async function followTestEmail(page: Page, purpose: "email_verification" | "password_reset") {
  const link = await page.evaluate(async (value) => {
    const response = await fetch("/api/auth/test/email-link?purpose=" + value);
    if (!response.ok) throw new Error("Local test email was not available");
    return (await response.json() as { url: string }).url;
  }, purpose);
  const url = new URL(link);
  await page.goto(url.pathname + url.search);
}

test("synthetic patient completes the passport journey", async ({ page, browser }) => {
  test.setTimeout(240000);
  const email = "journey-" + Date.now() + "@example.com";
  const password = "Synthetic-journey-passphrase-42";
  await test.step("Signup", async () => {
    await page.goto("/signup");
    await page.getByLabel("Full name").fill("Synthetic Patient");
    await page.getByLabel("Email address").fill(email);
    await page.getByLabel("Password").fill(password);
    await page.getByLabel("I agree to the Terms.").check();
    await page.getByLabel("I acknowledge the Privacy notice.").check();
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
  });
  await test.step("Email verification using local test delivery", async () => {
    await followTestEmail(page, "email_verification");
    await page.getByRole("button", { name: "Verify email" }).click();
    await expect(page.getByRole("status")).toContainText("Your email is verified");
  });
  await test.step("Profile", async () => {
    await page.goto("/profile");
    await page.getByLabel("Blood group (required)").selectOption("Unknown");
    await page.getByRole("button", { name: "Not sure" }).click();
    await page.getByLabel("Contact name").fill("Synthetic Contact");
    await page.getByLabel("Contact phone").fill("+91 90000 00001");
    await page.getByRole("button", { name: "Save profile" }).click();
    await expect(page.getByText("Profile saved.")).toBeVisible();
    await page.reload();
    await expect(page.getByLabel("Blood group (required)")).toHaveValue("Unknown");
    await expect(page.getByLabel("Allergies (required)")).toHaveValue("Not sure");
  });
  await test.step("Upload, OCR, review and timeline", async () => {
    await page.goto("/documents");
    await page.locator('input[type="file"]').setInputFiles(
      path.join(__dirname, "fixtures", "synthetic-lab-report.png"),
    );
    await expect(page.getByText("synthetic-lab-report.png")).toBeVisible();
    await page.getByRole("button", { name: "Details" }).click();
    await page.getByRole("button", { name: "Run OCR and extraction" }).click();
    await expect(page.locator(".candidate").first()).toBeVisible({ timeout: 90000 });
    const fact = page.locator(".candidate").filter({
      hasText: /Diagnosis|Condition|Allergy|Medication|Procedure|Lab result|Unstructured text/,
    }).first();
    await fact.getByRole("button", { name: "Accept", exact: true }).click();
    while (await page.locator(".candidate-pending").count()) {
      await page.locator(".candidate-pending").first().getByRole("button", { name: "Reject", exact: true }).click();
    }
    await page.getByRole("button", { name: /Add 1 accepted to timeline/ }).click();
    await expect(page.getByRole("status").filter({ hasText: "added to your" })).toBeVisible();
    await page.getByRole("button", { name: "Close" }).click();
    await page.goto("/timeline");
    await expect(page.locator(".timeline-item").first()).toBeVisible();
    await page.getByLabel("Event title").fill("Synthetic follow-up");
    await page.getByRole("button", { name: "Add event" }).click();
    await expect(page.getByRole("heading", { name: "Synthetic follow-up" })).toBeVisible();
  });
  await test.step("QR and printable wallet card", async () => {
    await page.goto("/emergency");
    const selectedFields = page.locator(".emergency-fields");
    await selectedFields.getByLabel("Blood group").uncheck();
    await selectedFields.getByLabel("Known allergies").uncheck();
    await selectedFields.getByLabel("Critical conditions").uncheck();
    await selectedFields.getByLabel("Emergency contacts").uncheck();
    await page.locator("#share-expiry").selectOption("8760");
    await page.getByRole("checkbox", { name: /I understand anyone with this QR link/ }).check();
    await page.getByRole("button", { name: "Create emergency QR" }).click();
    await expect(page.getByAltText("Emergency access QR code")).toBeVisible();
    const link = await page.locator(".qr-result a").first().getAttribute("href");
    expect(link).toBeTruthy();
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".wallet-card")).toBeVisible();
    await page.emulateMedia({ media: "screen" });
    await page.evaluate(() => { window.print = () => {}; });
    await page.getByRole("button", { name: "Print wallet card" }).click();
    const publicContext = await browser.newContext();
    const publicPage = await publicContext.newPage();
    try {
      const url = new URL(link!);
      await publicPage.goto(new URL(url.pathname, page.url()).toString());
      await expect(publicPage.getByRole("heading", { name: "Synthetic Patient" })).toBeVisible();
      await expect(publicPage.getByText(/Emergency summary/)).toBeVisible();
      await expect(publicPage.getByText(/Patient-reported information/)).toBeVisible();
      await expect(publicPage.getByRole("heading", { name: "Blood group" })).toHaveCount(0);
      await expect(publicPage.getByRole("heading", { name: "Allergies" })).toHaveCount(0);
      await expect(publicPage.getByRole("heading", { name: "Emergency contacts" })).toHaveCount(0);
      await publicPage.getByRole("combobox", { name: "Language" }).selectOption("hi");
      await expect(publicPage.locator("html")).toHaveAttribute("lang", "hi");
      await expect(publicPage.getByText(/आपातकालीन सारांश/)).toBeVisible();
      await expect(publicPage.getByText(/यह रोगी द्वारा दी गई जानकारी/)).toBeVisible();
    } finally {
      await publicContext.close();
    }
  });
  await test.step("Family profile", async () => {
    await page.goto("/family");
    await page.getByLabel("Full name", { exact: true }).fill("Synthetic Dependent");
    await page.getByLabel("Blood group (required)").selectOption("Unknown");
    await page.getByRole("button", { name: "No known allergies" }).click();
    await page.getByLabel("Emergency contact name (required)").fill("Synthetic Contact");
    await page.getByLabel("Emergency contact phone (required)").fill("+91 90000 00001");
    await page.getByText("I have consent or lawful authority").click();
    await page.getByRole("button", { name: "Add dependent" }).click();
    await expect(page.getByText("Dependent profile created.", { exact: false })).toBeVisible();
    const dependentOption = page.getByLabel("Switch patient profile").locator("option").filter({ hasText: "Synthetic Dependent" });
    await expect(dependentOption).toHaveCount(1);
    await page.getByLabel("Switch patient profile").selectOption(await dependentOption.getAttribute("value") ?? "");
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: "Welcome, Synthetic Dependent" })).toBeVisible();
    await page.getByLabel("Switch patient profile").selectOption("");
  });
  await test.step("Data export and account deletion", async () => {
    await page.goto("/settings/account");
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download export" }).click();
    const download = await downloadPromise;
    const contents = JSON.parse(await readFile((await download.path())!, "utf8"));
    expect(JSON.stringify(contents)).toContain("Synthetic Patient");
    const fhirPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download FHIR Bundle" }).click();
    const fhir = await fhirPromise;
    expect(JSON.parse(await readFile((await fhir.path())!, "utf8")).type).toBe("collection");
    await page.locator("#del-pass").fill(password);
    await page.locator("#del-confirm").fill("DELETE");
    await page.getByRole("button", { name: "Delete account permanently" }).click();
    await expect(page).toHaveURL(/\/$/);
  });
});
