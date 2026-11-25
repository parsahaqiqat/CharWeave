import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { admin, enrollTestAdmin, identifier } from "./fixture.mjs";

test("signed-in users create and move issues across board and list views", async ({
  page,
}) => {
  const uid = identifier();
  const workspace = `Engineering ${uid}`;
  const project = `Product foundation ${uid}`;
  const key = `C${uid.toUpperCase()}`;
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (
      message.type() === "error" &&
      /Content Security Policy/i.test(message.text())
    )
      errors.push(message.text());
  });

  await page.goto("/");
  const setup = await page.request.get("/api/v1/auth/setup");
  expect(setup.ok()).toBeTruthy();
  const { required } = (await setup.json()).data;
  if (required) {
    await expect(
      page.getByRole("heading", { name: "Create the first administrator" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Check setup" }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Sign in" })).toHaveCount(0);
  }
  enrollTestAdmin();
  await expect(
    page.getByRole("heading", { name: "Sign in to CharWeave" }),
  ).toBeVisible({ timeout: 12000 });
  const loginA11y = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(loginA11y.violations.map(({ id }) => id)).toEqual([]);
  await page.getByLabel("Username").fill(admin.username);
  await page.getByLabel("Password", { exact: true }).fill(admin.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByRole("button", { name: "New workspace" }).click();
  await page.getByLabel("Workspace name").fill(workspace);
  await page.getByLabel("Workspace slug").fill(`engineering-${uid}`);
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Create workspace" })
    .click();
  await expect(
    page.getByRole("heading", { name: "No projects yet" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Create project" }).click();
  await page.getByLabel("Project name").fill(project);
  await page.getByLabel("Project key").fill(key);
  await page
    .getByLabel("Description")
    .fill("Delivery work for the product foundation.");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Create project" })
    .click();
  await expect(page.getByRole("heading", { name: project })).toBeVisible();

  await page.getByRole("button", { name: "New issue", exact: true }).click();
  await page
    .getByLabel("Title", { exact: true })
    .fill("Ship the first workspace");
  await page
    .getByRole("dialog")
    .getByLabel("Description")
    .fill("Test the first-run workflow.");
  await page.getByRole("dialog").getByLabel("Priority").selectOption("high");
  await page.getByRole("button", { name: "Create issue" }).click();
  await expect(page.getByRole("dialog", { name: `${key}-1` })).toBeVisible();
  const status = page.getByLabel("Issue status");
  await status.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("button", { name: "In progress", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(status).toHaveText("In progress");
  await page.getByRole("button", { name: "Edit issue" }).click();
  await page
    .getByLabel("Title", { exact: true })
    .fill("Ship the workspace foundation");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(
    page.getByRole("heading", { name: "Ship the workspace foundation" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  const card = page
    .getByRole("region", { name: "In progress", exact: true })
    .locator("article");
  await card.dragTo(page.getByRole("region", { name: "Done", exact: true }));
  await expect(
    page
      .getByRole("region", { name: "Done", exact: true })
      .getByRole("button", { name: "Ship the workspace foundation" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page
      .getByRole("region", { name: "Done", exact: true })
      .getByRole("button", { name: "Ship the workspace foundation" }),
  ).toBeVisible();
  const boardA11y = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(boardA11y.violations.map(({ id }) => id)).toEqual([]);

  await page.getByRole("button", { name: "List", exact: true }).click();
  await expect(
    page.getByRole("row", { name: /Ship the workspace foundation.*Done/ }),
  ).toBeVisible();
  await page
    .getByRole("textbox", { name: "Search issues" })
    .fill("wrong result");
  await expect(
    page.getByRole("heading", { name: "No matching issues" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page.getByRole("table")).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Open navigation" }).click();
  await expect(
    page.getByRole("complementary", { name: "Workspace navigation" }),
  ).toBeVisible();
  await page
    .getByRole("complementary", { name: "Workspace navigation" })
    .getByRole("button", { name: "Close navigation" })
    .click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
  await page.locator("summary[aria-label='Account menu']").click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(
    page.getByRole("heading", { name: "Sign in to CharWeave" }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});
