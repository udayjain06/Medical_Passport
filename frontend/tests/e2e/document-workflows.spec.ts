import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

function syntheticPdf(): Buffer {
  const stream = [
    "BT", "/F1 12 Tf", "50 780 Td", "(Patient name: Synthetic Patient) Tj",
    "0 -24 Td", "(Date: 15 Jan 2026) Tj", "0 -24 Td", "(Diagnosis: Sample observation) Tj", "ET",
  ].join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`,
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(pdf));
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xref = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${offsets.length}\n0000000000 65535 f \n`;
  pdf += offsets.slice(1).map(offset => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(pdf);
}

test("contacts and document review drafts persist", async ({ page }) => {
  await page.goto("/signup");
  await page.getByLabel("Full name").fill("Synthetic Patient");
  await page.getByLabel("Email address").fill(`workflow-${Date.now()}@example.com`);
  await page.getByLabel("Password").fill("Synthetic-workflow-passphrase-42");
  await page.getByLabel("I agree to the Terms.").check();
  await page.getByLabel("I acknowledge the Privacy notice.").check();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  await page.goto("/profile");
  await page.getByLabel("Blood group (required)").selectOption("Unknown");
  await page.getByRole("button", { name: "Not sure" }).click();
  await page.getByLabel("Contact name").fill("First Contact");
  await page.getByLabel("Contact phone").fill("+91 98765 43210");
  await page.getByRole("button", { name: "Add contact" }).click();
  const second = page.getByRole("group", { name: "Contact 2" });
  await second.getByLabel("Contact name").fill("Second Contact");
  await second.getByLabel("Contact phone").fill("+91 98765 43211");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Profile saved.")).toBeVisible();
  await page.getByLabel("Full name").fill("Synthetic Patient Edited");
  await page.getByRole("button", { name: "Save profile" }).click();
  await page.reload();
  await expect(page.getByRole("group", { name: "Contact 2" }).getByLabel("Contact name")).toHaveValue("Second Contact");

  await page.goto("/documents");
  await page.getByLabel("Category", { exact: true }).selectOption("Blood Report");
  await page.getByLabel("Document date (optional)").fill("2026-01-15");
  const pdf = syntheticPdf();
  await page.locator('input[type="file"]').setInputFiles({ name: "synthetic-workflow.pdf", mimeType: "application/pdf", buffer: pdf });
  await page.getByRole("button", { name: /synthetic-workflow.pdf/ }).click();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download document" }).click();
  const download = await downloadPromise;
  expect(await readFile((await download.path())!)).toEqual(pdf);
  await page.getByRole("button", { name: "Run OCR and extraction" }).click();
  await page.getByLabel("Diagnosis text").fill("Edited sample observation");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved.")).toBeVisible();
  await page.getByRole("button", { name: "Close" }).click();
  await page.getByRole("button", { name: /synthetic-workflow.pdf/ }).click();
  await expect(page.getByLabel("Diagnosis text")).toHaveValue("Edited sample observation");
});
